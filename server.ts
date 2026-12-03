import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  appRoot,
  getDatabaseBackupSnapshot,
  saveDatabase,
  store,
  type AppSettings,
  type DbAd,
  type DbNotification,
  type DbRaffleRound,
  type DbRedeemCode,
  type DbSpecialTask,
  type DbUser,
  type WeeklyPrizeWinner,
} from './server/db.ts';

const rawPort = process.env.PORT;
const PORT: number | string = rawPort && /^\d+$/.test(rawPort) ? Number(rawPort) : rawPort || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  const buckets = new Map<string, RateLimitBucket>();
  let lastPrune = Date.now();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (now - lastPrune > options.windowMs) {
      for (const [key, val] of buckets.entries()) {
        if (val.resetAt <= now) {
          buckets.delete(key);
        }
      }
      lastPrune = now;
    }
    const clientKey = req.ip || req.socket.remoteAddress || 'unknown';
    const existing = buckets.get(clientKey);
    if (!existing || existing.resetAt <= now) {
      buckets.set(clientKey, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      res.status(429).json({ error: options.message });
      return;
    }
    existing.count += 1;
    next();
  };
}

const authLoginLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: 'অনেকবার লগইন চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
});

const authRegisterLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'অনেকবার রেজিস্ট্রেশন চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
});

const sensitiveActionLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: 'অল্প সময়ে অনেক রিকুয়েস্ট পাঠানো হয়েছে। দয়া করে একটু অপেক্ষা করুন।',
});

const VALID_DURATIONS = [10, 15, 20, 30, 45, 60];
const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
const VALID_AVATARS = new Set([
  'cyber_miner',
  'gold_crown',
  'robo_bot',
  'diamond_ace',
  'rocket_pilot',
  'phoenix_wing',
  'emerald_shield',
  'thunder_bolt',
]);

interface QuizQuestionDef {
  id: number;
  questionBn: string;
  optionsBn: string[];
  correctIndex: number;
}

const QUIZ_BANK: QuizQuestionDef[] = [
  {
    id: 1,
    questionBn: 'বাংলাদেশের স্বাধীনতার দিবস কোন তারিখে পালিত হয়?',
    optionsBn: ['২১ ফেব্রুয়ারি', '২৬ মার্চ', '১৬ ডিসেম্বর', '৭ মার্চ'],
    correctIndex: 1,
  },
  {
    id: 2,
    questionBn: 'ইন্টারনেটের ওয়েব ঠিকানার শুরুতে নিরাপদ সংযোগের জন্য কোনটি থাকে?',
    optionsBn: ['FTP://', 'HTTPS://', 'MAIL://', 'DNS://'],
    correctIndex: 1,
  },
  {
    id: 3,
    questionBn: 'বিকাশ ও নগদ কোন ধরনের আর্থিক সেবা?',
    optionsBn: ['মোবাইল ফিন্যান্সিয়াল সার্ভিস', 'কুরিয়ার সার্ভিস', 'টেলিকম প্যাকেজ', 'ই-কমার্স স্টোর'],
    correctIndex: 0,
  },
  {
    id: 4,
    questionBn: '১ মেগাবাইট (MB) সমান কত কিলোবাইট (KB)?',
    optionsBn: ['৫০০ KB', '১০০০ MB', '১০২৪ KB', '২০৪৮ KB'],
    correctIndex: 2,
  },
  {
    id: 5,
    questionBn: '19-20 Ad mining-এ প্রতিদিন কয়েন জমানোর সবচেয়ে দ্রুত উপায় কোনটি?',
    optionsBn: ['রেফারেল ও নিয়মিত এড দেখা', 'শুধু লগআউট করে থাকা', 'পাসওয়ার্ড শেয়ার করা', 'একই ভুল পাসওয়ার্ড দেওয়া'],
    correctIndex: 0,
  },
  {
    id: 6,
    questionBn: 'বাংলাদেশের জাতীয় ফল কোনটি?',
    optionsBn: ['আম', 'কাঁঠাল', 'লিচু', 'কলা'],
    correctIndex: 1,
  },
  {
    id: 7,
    questionBn: 'কম্পিউটারের মস্তিষ্ক কাকে বলা হয়?',
    optionsBn: ['RAM', 'CPU', 'Monitor', 'Mouse'],
    correctIndex: 1,
  },
  {
    id: 8,
    questionBn: 'পৃথিবীর সবচেয়ে বড় মহাসাগর কোনটি?',
    optionsBn: ['আটলান্টিক', 'ভারত মহাসাগর', 'প্রশান্ত মহাসাগর', 'আর্কটিক'],
    correctIndex: 2,
  },
  {
    id: 9,
    questionBn: 'একটি সপ্তাহে মোট কত ঘন্টা থাকে?',
    optionsBn: ['১৪৪ ঘন্টা', '১৬৮ ঘন্টা', '১৮০ ঘন্টা', '১২০ ঘন্টা'],
    correctIndex: 1,
  },
  {
    id: 10,
    questionBn: 'VIP Gold লেভেলে উঠলে কী সুবিধা পাওয়া যায়?',
    optionsBn: ['কম এড রিওয়ার্ড', 'প্রতি এডে বাড়তি বোনাস ও কম উইথড্র ফি', 'অটো লগআউট', 'কয়েন কমে যায়'],
    correctIndex: 1,
  },
  {
    id: 11,
    questionBn: 'বাংলাদেশের মুদ্রার নাম কী?',
    optionsBn: ['রুপি', 'দিনার', 'টাকা', 'রিয়াল'],
    correctIndex: 2,
  },
  {
    id: 12,
    questionBn: 'সৌরজগতের সবচেয়ে বড় গ্রহ কোনটি?',
    optionsBn: ['মঙ্গল', 'বৃহস্পতি', 'শনি', 'পৃথিবী'],
    correctIndex: 1,
  },
];

interface AuthenticatedRequest extends Request {
  authUser?: DbUser;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(userId: number): string {
  const payloadObj = {
    uid: userId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyToken(token: string): number | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      uid?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.uid !== 'number' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}

function generateShortCode(length = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function generateUniqueUid(): string {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateShortCode(4);
    if (!store.users.some((u) => u.uid === candidate)) {
      return candidate;
    }
  }
  return generateShortCode(6);
}

function sanitizeHttpUrl(rawUrl: string): { valid: boolean; url: string; domain: string } {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, url: '', domain: '' };
    }
    return {
      valid: true,
      url: parsed.toString(),
      domain: parsed.hostname.replace(/^www\./, ''),
    };
  } catch {
    return { valid: false, url: '', domain: '' };
  }
}

function normalizeIp(rawIp: string): string {
  let ip = rawIp.trim();
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  if (ip === '::1') {
    ip = '127.0.0.1';
  }
  return ip.slice(0, 64);
}

function getClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return normalizeIp(cfIp);
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return normalizeIp(xff);
  const xReal = req.headers['x-real-ip'];
  if (typeof xReal === 'string' && xReal.trim()) return normalizeIp(xReal);
  const reqIp = req.ip || req.socket?.remoteAddress || '';
  return reqIp ? normalizeIp(reqIp) : '';
}

function getDeviceId(req: Request, bodyDeviceId?: unknown): string {
  const headerVal = req.headers['x-device-id'];
  const raw =
    typeof bodyDeviceId === 'string' && bodyDeviceId.trim()
      ? bodyDeviceId
      : typeof headerVal === 'string'
      ? headerVal
      : '';
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned.slice(0, 64);
}

function getIsoWeekKey(dhakaMs: number): string {
  const d = new Date(dhakaMs);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getDhakaDateInfo(ts = Date.now()) {
  const dhakaMs = ts + 6 * 60 * 60 * 1000;
  const d = new Date(dhakaMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const today = `${y}-${m}-${day}`;
  const month = `${y}-${m}`;
  const week = getIsoWeekKey(dhakaMs);
  const prevWeek = getIsoWeekKey(dhakaMs - 7 * 24 * 60 * 60 * 1000);

  const yd = new Date(dhakaMs - 24 * 60 * 60 * 1000);
  const yesterday = `${yd.getUTCFullYear()}-${String(yd.getUTCMonth() + 1).padStart(2, '0')}-${String(
    yd.getUTCDate()
  ).padStart(2, '0')}`;

  return { today, yesterday, week, prevWeek, month };
}

function getLastNDhakaDates(daysCount = 7): { date: string; label: string }[] {
  const now = Date.now();
  const list: { date: string; label: string }[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const dhakaMs = now - i * 24 * 60 * 60 * 1000 + 6 * 60 * 60 * 1000;
    const d = new Date(dhakaMs);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    list.push({ date: `${y}-${m}-${day}`, label: `${day}/${m}` });
  }
  return list;
}

function getActiveHappyHourInfo() {
  const endsAt = Number.parseInt(store.settings.happy_hour_ends_at || '0', 10) || 0;
  const now = Date.now();
  if (endsAt <= now) {
    return { active: false, multiplier: 1, endsAt: 0 };
  }
  const rawMult = Number.parseFloat(store.settings.happy_hour_multiplier || '2') || 2;
  const multiplier = Math.max(1, Math.min(5, rawMult));
  return {
    active: multiplier > 1,
    multiplier,
    endsAt,
  };
}

function computeRaffleJackpot(round: DbRaffleRound): number {
  const ticketRevenue = round.total_tickets * round.ticket_cost;
  const poolFromTickets = Math.floor((ticketRevenue * Math.max(0, 100 - round.house_cut_pct)) / 100);
  return round.base_pool + poolFromTickets;
}

function getOrCreateOpenRaffleRound(): DbRaffleRound {
  const open = store.raffles.find((r) => r.status === 'open');
  if (open) return open;

  store.counters.raffleId += 1;
  const ticketCost = Math.max(1, Number.parseInt(store.settings.raffle_ticket_cost, 10) || 10);
  const basePool = Math.max(0, Number.parseInt(store.settings.raffle_base_pool, 10) || 50);
  const houseCutPct = Math.max(
    0,
    Math.min(80, Number.parseInt(store.settings.raffle_house_cut_pct, 10) || 20)
  );
  const round: DbRaffleRound = {
    id: store.counters.raffleId,
    title: `জ্যাকপট রাউন্ড #${store.counters.raffleId}`,
    ticket_cost: ticketCost,
    base_pool: basePool,
    house_cut_pct: houseCutPct,
    status: 'open',
    tickets: [],
    total_tickets: 0,
    created_at: Date.now(),
    drawn_at: null,
  };
  store.raffles.push(round);
  if (store.raffles.length > 30) {
    const idx = store.raffles.findIndex((r) => r.status === 'drawn');
    if (idx !== -1) store.raffles.splice(idx, 1);
  }
  saveDatabase();
  return round;
}

function sanitizeRaffleRound(round: DbRaffleRound, userId?: number) {
  const myEntry = userId ? round.tickets.find((t) => t.user_id === userId) : undefined;
  const myTickets = myEntry ? myEntry.count : 0;
  const jackpotPool = computeRaffleJackpot(round);
  const myChancePct =
    round.total_tickets > 0 ? Math.round((myTickets / round.total_tickets) * 1000) / 10 : 0;
  return {
    id: round.id,
    title: round.title,
    ticket_cost: round.ticket_cost,
    base_pool: round.base_pool,
    house_cut_pct: round.house_cut_pct,
    status: round.status,
    total_tickets: round.total_tickets,
    participants_count: round.tickets.length,
    jackpot_pool: jackpotPool,
    my_tickets: myTickets,
    my_chance_pct: myChancePct,
    winner_uid: round.winner_uid,
    winner_name: round.winner_name,
    winner_prize: round.winner_prize,
    created_at: round.created_at,
    drawn_at: round.drawn_at ?? null,
  };
}

function ensureNotMaintenance(req: AuthenticatedRequest, res: Response): boolean {
  if (store.settings.maintenance_mode === 'true' && req.authUser?.role !== 'admin') {
    res.status(503).json({
      error:
        store.settings.maintenance_message?.trim() ||
        'সাইট আপডেট ও মেইনটেন্যান্সের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
    });
    return false;
  }
  return true;
}

function getWeeklyPrizeAmounts() {
  const p1 = Math.max(0, Number.parseInt(store.settings.weekly_prize_1_coins, 10) || 0);
  const p2 = Math.max(0, Number.parseInt(store.settings.weekly_prize_2_coins, 10) || 0);
  const p3 = Math.max(0, Number.parseInt(store.settings.weekly_prize_3_coins, 10) || 0);
  return [p1, p2, p3] as const;
}

function awardWeeklyPrizesForWeek(weekKey: string, persist = true) {
  if (store.settings.weekly_prize_enabled === 'false') return null;
  if (store.weekly_prize_history.some((h) => h.week === weekKey)) return null;

  const top3 = store.users
    .filter(
      (u) =>
        u.status === 'active' &&
        u.weekly_ads_week === weekKey &&
        (u.weekly_coins_earned ?? 0) > 0
    )
    .sort(
      (a, b) =>
        (b.weekly_coins_earned ?? 0) - (a.weekly_coins_earned ?? 0) ||
        (b.weekly_ads_count ?? 0) - (a.weekly_ads_count ?? 0)
    )
    .slice(0, 3);

  if (top3.length === 0) return null;

  const prizes = getWeeklyPrizeAmounts();
  const winners: WeeklyPrizeWinner[] = [];

  top3.forEach((winnerUser, idx) => {
    const prizeCoins = prizes[idx] ?? 0;
    if (prizeCoins > 0) {
      winnerUser.coins += prizeCoins;
      winnerUser.xp = (winnerUser.xp ?? 0) + 50;
      pushNotification(
        winnerUser.id,
        `সাপ্তাহিক লিডারবোর্ড #${idx + 1} পুরস্কার!`,
        `${weekKey} সপ্তাহের সেরা #${idx + 1} হয়ে +${prizeCoins} বোনাস কয়েন জিতেছেন!`,
        'reward'
      );
    }
    winners.push({
      rank: idx + 1,
      uid: winnerUser.uid,
      name: winnerUser.name,
      ads_viewed: winnerUser.weekly_ads_count ?? 0,
      coins_earned: winnerUser.weekly_coins_earned ?? 0,
      prize_coins: prizeCoins,
    });
  });

  const record = {
    week: weekKey,
    awarded_at: Date.now(),
    winners,
  };
  store.weekly_prize_history.push(record);
  if (store.weekly_prize_history.length > 12) {
    store.weekly_prize_history.splice(0, store.weekly_prize_history.length - 12);
  }
  if (persist) saveDatabase();
  return record;
}

function settlePreviousWeekPrizes(): void {
  const { prevWeek } = getDhakaDateInfo();
  awardWeeklyPrizesForWeek(prevWeek, true);
}

function rolloverUserPeriods(user: DbUser) {
  const { today, week, prevWeek, month } = getDhakaDateInfo();
  if (user.weekly_ads_week && user.weekly_ads_week !== week) {
    if (user.weekly_ads_week === prevWeek) {
      awardWeeklyPrizesForWeek(prevWeek, false);
    }
    user.weekly_ads_week = week;
    user.weekly_ads_count = 0;
    user.weekly_coins_earned = 0;
  } else if (!user.weekly_ads_week) {
    user.weekly_ads_week = week;
    user.weekly_ads_count = 0;
    user.weekly_coins_earned = 0;
  }

  if (user.daily_ads_date !== today) {
    user.daily_ads_date = today;
    user.daily_ads_count = 0;
    user.daily_coins_earned = 0;
    user.daily_mission_claimed = false;
  }
  if (user.monthly_ads_month !== month) {
    user.monthly_ads_month = month;
    user.monthly_ads_count = 0;
    user.monthly_coins_earned = 0;
  }
  return { today, week, month };
}

function getUserVipInfo(user: DbUser) {
  const s = store.settings;
  const silverAds = Math.max(1, Number.parseInt(s.vip_silver_ads, 10) || 50);
  const silverRefs = Math.max(1, Number.parseInt(s.vip_silver_refs, 10) || 3);
  const silverBonusPct = Math.max(0, Math.min(100, Number.parseInt(s.vip_silver_bonus_pct, 10) || 10));
  const silverFeePct = Math.max(0, Math.min(50, Number.parseFloat(s.vip_silver_fee_pct) || 0));

  const goldAds = Math.max(silverAds, Number.parseInt(s.vip_gold_ads, 10) || 200);
  const goldRefs = Math.max(silverRefs, Number.parseInt(s.vip_gold_refs, 10) || 10);
  const goldBonusPct = Math.max(0, Math.min(100, Number.parseInt(s.vip_gold_bonus_pct, 10) || 20));
  const goldFeePct = Math.max(0, Math.min(50, Number.parseFloat(s.vip_gold_fee_pct) || 0));

  const bronzeFeePct = Math.max(0, Math.min(50, Number.parseFloat(s.vip_bronze_fee_pct) || 0));

  const isGold = user.total_ads_viewed >= goldAds || user.referral_count >= goldRefs;
  const isSilver =
    !isGold && (user.total_ads_viewed >= silverAds || user.referral_count >= silverRefs);

  if (isGold) {
    return {
      tier: 'gold' as const,
      label: 'Gold',
      bonusPercent: goldBonusPct,
      withdrawFeePercent: goldFeePct,
      nextTierLabel: null as string | null,
      nextTargetAds: goldAds,
      nextTargetRefs: goldRefs,
    };
  }
  if (isSilver) {
    return {
      tier: 'silver' as const,
      label: 'Silver',
      bonusPercent: silverBonusPct,
      withdrawFeePercent: silverFeePct,
      nextTierLabel: 'Gold' as string | null,
      nextTargetAds: goldAds,
      nextTargetRefs: goldRefs,
    };
  }
  return {
    tier: 'bronze' as const,
    label: 'Bronze',
    bonusPercent: 0,
    withdrawFeePercent: bronzeFeePct,
    nextTierLabel: 'Silver' as string | null,
    nextTargetAds: silverAds,
    nextTargetRefs: silverRefs,
  };
}

const SPIN_PRIZES = [5, 10, 15, 25, 40, 60, 100, 200] as const;
const SPIN_WEIGHTS = [24, 24, 20, 14, 9, 5, 3, 1] as const;

const ACHIEVEMENT_DEFS = [
  {
    id: 'first_ad',
    titleBn: 'প্রথম মাইনার',
    titleEn: 'First Miner',
    descBn: 'প্রথম ১টি এড দেখুন',
    descEn: 'Watch your first ad',
    metric: 'ads' as const,
    target: 1,
    rewardCoins: 10,
  },
  {
    id: 'ads_25',
    titleBn: 'ব্রোঞ্জ মাইনার',
    titleEn: 'Bronze Miner',
    descBn: 'মোট ২৫টি এড দেখুন',
    descEn: 'Watch 25 total ads',
    metric: 'ads' as const,
    target: 25,
    rewardCoins: 25,
  },
  {
    id: 'ads_100',
    titleBn: 'সিলভার মাইনার',
    titleEn: 'Silver Miner',
    descBn: 'মোট ১০০টি এড দেখুন',
    descEn: 'Watch 100 total ads',
    metric: 'ads' as const,
    target: 100,
    rewardCoins: 75,
  },
  {
    id: 'ads_500',
    titleBn: 'মাস্টার মাইনার',
    titleEn: 'Master Miner',
    descBn: 'মোট ৫০০টি এড দেখুন',
    descEn: 'Watch 500 total ads',
    metric: 'ads' as const,
    target: 500,
    rewardCoins: 250,
  },
  {
    id: 'streak_7',
    titleBn: '৭ দিন স্ট্রিক',
    titleEn: '7-Day Streak',
    descBn: 'টানা ৭ দিন ডেইলি চেক-ইন করুন',
    descEn: 'Check in 7 days in a row',
    metric: 'streak' as const,
    target: 7,
    rewardCoins: 50,
  },
  {
    id: 'ref_5',
    titleBn: 'টিম লিডার',
    titleEn: 'Team Leader',
    descBn: '৫ জন বন্ধুকে সফলভাবে রেফার করুন',
    descEn: 'Refer 5 active friends',
    metric: 'referrals' as const,
    target: 5,
    rewardCoins: 100,
  },
] as const;

function getMinerLevelInfo(user: DbUser) {
  const totalXp =
    (user.xp ?? 0) +
    user.total_ads_viewed * 15 +
    (user.referral_count ?? 0) * 50 +
    (user.checkin_streak ?? 0) * 20 +
    (user.total_spins_used ?? 0) * 10;

  // Progressive levels: Lv1 = 0..149, Lv2 = 150..399, Lv3 = 400..799, ...
  let level = 1;
  let currentLevelFloor = 0;
  let nextLevelXp = 150;
  while (totalXp >= nextLevelXp && level < 50) {
    level += 1;
    currentLevelFloor = nextLevelXp;
    nextLevelXp = currentLevelFloor + level * 150;
  }
  const span = Math.max(1, nextLevelXp - currentLevelFloor);
  const progressPct = Math.min(100, Math.round(((totalXp - currentLevelFloor) / span) * 100));

  const title =
    level >= 20
      ? 'Diamond Bot'
      : level >= 12
      ? 'Cyber Miner'
      : level >= 7
      ? 'Gold Rig'
      : level >= 4
      ? 'Silver Digger'
      : level >= 2
      ? 'Active Miner'
      : 'Rookie Miner';

  return {
    level,
    title,
    xp: totalXp,
    currentLevelFloor,
    nextLevelXp,
    progressPct,
  };
}

function getAchievementStatuses(user: DbUser) {
  const claimedSet = new Set(user.claimed_badges ?? []);
  return ACHIEVEMENT_DEFS.map((def) => {
    const progress =
      def.metric === 'ads'
        ? user.total_ads_viewed
        : def.metric === 'streak'
        ? user.checkin_streak ?? 0
        : user.referral_count ?? 0;
    const unlocked = progress >= def.target;
    const claimed = claimedSet.has(def.id);
    return {
      ...def,
      progress: Math.min(progress, def.target),
      unlocked,
      claimed,
    };
  });
}

function pushNotification(
  userId: number,
  title: string,
  message: string,
  type: DbNotification['type'] = 'system'
): void {
  store.counters.notificationId += 1;
  store.notifications.push({
    id: store.counters.notificationId,
    user_id: userId,
    title: title.slice(0, 80),
    message: message.slice(0, 240),
    type,
    read: false,
    created_at: Date.now(),
  });
  // Keep global notifications array compact
  if (store.notifications.length > 3000) {
    store.notifications.splice(0, store.notifications.length - 3000);
  }
}

function ensureDailyFreeSpin(user: DbUser): boolean {
  if (store.settings.spin_enabled === 'false') return false;
  const { today } = getDhakaDateInfo();
  if (user.last_free_spin_date === today) return false;
  const dailyFree = Math.max(0, Math.min(10, Number.parseInt(store.settings.spin_daily_free, 10) || 1));
  user.last_free_spin_date = today;
  if (dailyFree > 0) {
    user.spin_tickets = (user.spin_tickets ?? 0) + dailyFree;
  }
  return true;
}

function sanitizeUser(user: DbUser, includeAdminMeta = false) {
  const { today, week, month } = getDhakaDateInfo();
  const isToday = user.daily_ads_date === today;
  const isThisWeek = user.weekly_ads_week === week;
  const isThisMonth = user.monthly_ads_month === month;
  const unreadCount = store.notifications.filter((n) => n.user_id === user.id && !n.read).length;

  return {
    id: user.id,
    uid: user.uid,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    coins: user.coins,
    total_ads_viewed: user.total_ads_viewed,
    total_views_received: user.total_views_received,
    auto_play_expires_at: user.auto_play_expires_at,
    referred_by_uid: user.referred_by_uid ?? null,
    referral_count: user.referral_count ?? 0,
    referral_coins_earned: user.referral_coins_earned ?? 0,
    referral_blocked_reason: user.referral_blocked_reason ?? null,
    last_checkin_date: user.last_checkin_date || '',
    checkin_streak: user.checkin_streak ?? 0,
    daily_ads_date: today,
    daily_ads_count: isToday ? user.daily_ads_count : 0,
    daily_coins_earned: isToday ? user.daily_coins_earned : 0,
    daily_mission_claimed: isToday ? Boolean(user.daily_mission_claimed) : false,
    weekly_ads_week: week,
    weekly_ads_count: isThisWeek ? user.weekly_ads_count ?? 0 : 0,
    weekly_coins_earned: isThisWeek ? user.weekly_coins_earned ?? 0 : 0,
    monthly_ads_month: month,
    monthly_ads_count: isThisMonth ? user.monthly_ads_count : 0,
    monthly_coins_earned: isThisMonth ? user.monthly_coins_earned : 0,
    today_date: today,
    current_week: week,
    current_month: month,
    vip: getUserVipInfo(user),
    spin_tickets: user.spin_tickets ?? 0,
    spin_ads_progress: user.spin_ads_progress ?? 0,
    total_spins_used: user.total_spins_used ?? 0,
    claimed_badges: user.claimed_badges ?? [],
    miner_level: getMinerLevelInfo(user),
    achievements: getAchievementStatuses(user),
    unread_notifications: unreadCount,
    last_mystery_box_at: user.last_mystery_box_at ?? 0,
    avatar_id: user.avatar_id || 'cyber_miner',
    last_tap_game_at: user.last_tap_game_at ?? 0,
    quiz_answered_today: user.quiz_date === today ? user.quiz_count ?? 0 : 0,
    created_at: user.created_at,
    ...(includeAdminMeta
      ? {
          register_ip: user.register_ip || '',
          last_ip: user.last_ip || '',
          device_id: user.device_id || '',
        }
      : {}),
  };
}

function extractBearerUser(req: AuthenticatedRequest): DbUser | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId) return null;
  const user = store.users.find((u) => u.id === userId) || null;
  if (!user || user.status === 'banned') return null;
  return user;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'অনুগ্রহ করে আগে লগইন করুন।' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'অ্যাডমিন অ্যাক্সেসের জন্য লগইন করুন।' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'শুধুমাত্র অ্যাডমিনের জন্য অনুমোদিত।' });
    return;
  }
  req.authUser = user;
  next();
}

function getActiveUserLinkCounts(): Map<number, number> {
  const counts = new Map<number, number>();
  for (const ad of store.ads) {
    if (!ad.is_admin_ad && ad.owner_id !== null && ad.status === 'active') {
      counts.set(ad.owner_id, (counts.get(ad.owner_id) || 0) + 1);
    }
  }
  return counts;
}

function getDurationPricing(seconds: number): { rewardCoins: number; ownerCostCoins: number } {
  const s = store.settings;
  const fallbackCost = Math.max(1, Number.parseInt(s.owner_view_cost_coins, 10) || 5);
  const map: Record<number, { reward: string; cost: string }> = {
    10: { reward: s.reward_10s_coins, cost: s.cost_10s_coins },
    15: { reward: s.reward_15s_coins, cost: s.cost_15s_coins },
    20: { reward: s.reward_20s_coins, cost: s.cost_20s_coins },
    30: { reward: s.reward_30s_coins, cost: s.cost_30s_coins },
    45: { reward: s.reward_45s_coins, cost: s.cost_45s_coins },
    60: { reward: s.reward_60s_coins, cost: s.cost_60s_coins },
  };
  const entry = map[seconds];
  if (entry) {
    return {
      rewardCoins: Math.max(1, Number.parseInt(entry.reward, 10) || Math.max(5, seconds)),
      ownerCostCoins: Math.max(1, Number.parseInt(entry.cost, 10) || fallbackCost),
    };
  }
  return {
    rewardCoins: Math.max(5, seconds),
    ownerCostCoins: fallbackCost,
  };
}

function calculateRewardForDuration(seconds: number): number {
  return getDurationPricing(seconds).rewardCoins;
}

function getUserHourlyClickStats(userId: number, now: number) {
  const hourMs = 60 * 60 * 1000;
  const maxClicks = Math.max(0, Number.parseInt(store.settings.hourly_max_clicks, 10) || 0);
  const recentCompleted = store.view_sessions
    .filter((s) => s.user_id === userId && s.completed_at !== null && now - s.completed_at < hourMs)
    .sort((a, b) => (a.completed_at ?? 0) - (b.completed_at ?? 0));

  const clicksCount = recentCompleted.length;
  let nextSlotSeconds = 0;
  if (maxClicks > 0 && clicksCount >= maxClicks && recentCompleted[0]?.completed_at) {
    nextSlotSeconds = Math.max(1, Math.ceil((hourMs - (now - recentCompleted[0].completed_at)) / 1000));
  }

  return {
    clicksCount,
    maxClicks,
    nextSlotSeconds,
  };
}

function getConfiguredPlans() {
  const coinsPer10Bdt = Math.max(
    1,
    Number.parseInt(store.settings.coins_per_10_bdt, 10) || 100
  );
  const resolveCoins = (customCoinsRaw: string | undefined, bdt: number) => {
    const custom = Number.parseInt(customCoinsRaw || '0', 10);
    if (Number.isFinite(custom) && custom > 0) return custom;
    return Math.round((bdt / 10) * coinsPer10Bdt);
  };
  const bdt1 = Math.max(1, Number.parseFloat(store.settings.plan_7d_bdt) || 150);
  const bdt2 = Math.max(1, Number.parseFloat(store.settings.plan_15d_bdt) || 280);
  const bdt3 = Math.max(1, Number.parseFloat(store.settings.plan_30d_bdt) || 500);
  return [
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_1_days, 10) || 7),
      bdt: bdt1,
      coins: resolveCoins(store.settings.plan_1_coins, bdt1),
    },
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_2_days, 10) || 15),
      bdt: bdt2,
      coins: resolveCoins(store.settings.plan_2_coins, bdt2),
    },
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_3_days, 10) || 30),
      bdt: bdt3,
      coins: resolveCoins(store.settings.plan_3_coins, bdt3),
    },
  ];
}

function ensureDefaultAdminSeeded(): void {
  const hasAdmin = store.users.some((u) => u.role === 'admin');
  if (hasAdmin) return;

  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || 'lol@gmail.com').trim().toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || '123lol';

  const existing = store.users.find((u) => u.email === adminEmail);
  if (existing) {
    existing.role = 'admin';
    saveDatabase();
    return;
  }

  store.counters.userId += 1;
  store.users.push({
    id: store.counters.userId,
    uid: 'ADMN',
    name: 'Admin',
    email: adminEmail,
    password_hash: hashPassword(adminPassword),
    role: 'admin',
    status: 'active',
    coins: 1000,
    total_ads_viewed: 0,
    total_views_received: 0,
    auto_play_expires_at: Date.now() + 30 * 24 * 60 * 60 * 1000,
    referred_by_id: null,
    referred_by_uid: null,
    referral_count: 0,
    referral_coins_earned: 0,
    last_checkin_date: '',
    checkin_streak: 0,
    daily_ads_date: '',
    daily_ads_count: 0,
    daily_coins_earned: 0,
    daily_mission_claimed: false,
    monthly_ads_month: '',
    monthly_ads_count: 0,
    monthly_coins_earned: 0,
    weekly_ads_week: '',
    weekly_ads_count: 0,
    weekly_coins_earned: 0,
    spin_tickets: 0,
    spin_ads_progress: 0,
    total_spins_used: 0,
    claimed_badges: [],
    xp: 0,
    avatar_id: 'gold_crown',
    last_mystery_box_at: 0,
    quiz_date: '',
    quiz_count: 0,
    quiz_answered_ids: [],
    last_tap_game_at: 0,
    created_at: Date.now(),
  });
  saveDatabase();
}

async function startServer() {
  ensureDefaultAdminSeeded();
  const app = express();
  app.set('trust proxy', true);

  const basePrefixRaw = (process.env.PASSENGER_BASE_URI || process.env.BASE_PATH || '').trim();
  const basePrefix =
    basePrefixRaw && basePrefixRaw !== '/'
      ? '/' + basePrefixRaw.replace(/^\/+|\/+$/g, '')
      : '';
  if (basePrefix) {
    app.use((req, _res, next) => {
      if (req.url === basePrefix || req.url.startsWith(`${basePrefix}/`)) {
        req.url = req.url.slice(basePrefix.length) || '/';
      }
      next();
    });
  }

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, db: 'sqlite', timestamp: Date.now() });
  });

  app.get('/api/public/settings', (_req, res) => {
    res.json({ settings: store.settings });
  });

  app.post('/api/auth/register', authRegisterLimiter, (req, res) => {
    const { name, email, password, referralCode, deviceId: bodyDeviceId } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
      referralCode?: unknown;
      deviceId?: unknown;
    };

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      res.status(400).json({ error: 'সব তথ্য সঠিকভাবে দিন।' });
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2 || cleanName.length > 60) {
      res.status(400).json({ error: 'নাম ২ থেকে ৬০ অক্ষরের মধ্যে হতে হবে।' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      res.status(400).json({ error: 'সঠিক ইমেইল অ্যাড্রেস দিন।' });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    if (store.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: 'এই ইমেইল দিয়ে আগেই একাউন্ট খোলা হয়েছে।' });
      return;
    }

    const clientIp = getClientIp(req);
    const deviceId = getDeviceId(req, bodyDeviceId);
    const welcomeBonus = Math.max(
      0,
      Number.parseInt(store.settings.welcome_bonus_coins, 10) || 0
    );

    let referrer: DbUser | null = null;
    if (typeof referralCode === 'string' && referralCode.trim().length > 0) {
      const cleanRef = referralCode.trim().toUpperCase();
      referrer = store.users.find((u) => u.uid === cleanRef && u.status === 'active') || null;
    }

    let referralStatus: 'credited' | 'blocked' | 'none' = 'none';
    let referralBlockedReason: string | null = null;
    let referralMessage = '';

    if (referrer) {
      const enforceAntiFraud = store.settings.prevent_same_ip_device_referral !== 'false';
      if (enforceAntiFraud) {
        const sameIpAsReferrer =
          Boolean(clientIp) &&
          (referrer.register_ip === clientIp || referrer.last_ip === clientIp);
        const sameDeviceAsReferrer =
          Boolean(deviceId) && referrer.device_id === deviceId;
        const deviceAlreadyRegistered =
          Boolean(deviceId) && store.users.some((u) => u.device_id === deviceId);
        const ipAlreadyUsedForReferral =
          Boolean(clientIp) &&
          store.users.some(
            (u) => u.referred_by_id !== null && u.register_ip === clientIp
          );

        if (
          sameIpAsReferrer ||
          sameDeviceAsReferrer ||
          deviceAlreadyRegistered ||
          ipAlreadyUsedForReferral
        ) {
          referralStatus = 'blocked';
          referralBlockedReason =
            sameDeviceAsReferrer || deviceAlreadyRegistered ? 'same_device' : 'same_ip';
          referralMessage =
            'একই ডিভাইস বা একই IP থেকে রেফারেল কাউন্ট হয় না — তাই রেফারেল বোনাস যোগ করা হয়নি।';
          referrer = null;
        }
      }
    }

    store.counters.userId += 1;
    const newUser: DbUser = {
      id: store.counters.userId,
      uid: generateUniqueUid(),
      name: cleanName,
      email: cleanEmail,
      password_hash: hashPassword(password),
      role: 'user',
      status: 'active',
      coins: welcomeBonus,
      total_ads_viewed: 0,
      total_views_received: 0,
      auto_play_expires_at: 0,
      referred_by_id: referrer ? referrer.id : null,
      referred_by_uid: referrer ? referrer.uid : null,
      referral_count: 0,
      referral_coins_earned: 0,
      last_checkin_date: '',
      checkin_streak: 0,
      daily_ads_date: '',
      daily_ads_count: 0,
      daily_coins_earned: 0,
      daily_mission_claimed: false,
      monthly_ads_month: '',
      monthly_ads_count: 0,
      monthly_coins_earned: 0,
      register_ip: clientIp,
      last_ip: clientIp,
      device_id: deviceId,
      referral_blocked_reason: referralBlockedReason,
      spin_tickets: store.settings.spin_enabled === 'false' ? 0 : Math.max(0, Number.parseInt(store.settings.spin_daily_free, 10) || 1),
      last_free_spin_date: getDhakaDateInfo().today,
      spin_ads_progress: 0,
      total_spins_used: 0,
      claimed_badges: [],
      xp: 0,
      created_at: Date.now(),
    };

    if (referrer) {
      const refSignupBonus = Math.max(
        0,
        Number.parseInt(store.settings.referral_signup_bonus_coins, 10) || 0
      );
      referrer.referral_count += 1;
      if (refSignupBonus > 0) {
        referrer.coins += refSignupBonus;
        referrer.referral_coins_earned += refSignupBonus;
      }
      pushNotification(
        referrer.id,
        'নতুন রেফারেল বোনাস!',
        `${cleanName} (${newUser.uid}) আপনার রেফারেল লিংকে জয়েন করেছেন${refSignupBonus > 0 ? ` — +${refSignupBonus} কয়েন যোগ হয়েছে` : ''}।`,
        'referral'
      );
      referralStatus = 'credited';
      referralMessage = `রেফারেল সফল! ${referrer.name} (${referrer.uid}) টিমে যুক্ত হয়েছেন।`;
    }

    store.users.push(newUser);
    pushNotification(
      newUser.id,
      'স্বাগতম 19-20 Ad mining-এ!',
      `আপনার একাউন্ট তৈরি হয়েছে${welcomeBonus > 0 ? ` এবং +${welcomeBonus} ওয়েলকাম কয়েন দেওয়া হয়েছে` : ''}।`,
      'system'
    );
    saveDatabase();

    const token = signToken(newUser.id);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      referralStatus,
      referralMessage,
    });
  });

  app.post('/api/auth/login', authLoginLimiter, (req, res) => {
    const { email, password, deviceId: bodyDeviceId } = req.body as {
      email?: unknown;
      password?: unknown;
      deviceId?: unknown;
    };
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'ইমেইল এবং পাসওয়ার্ড দিন।' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'ইমেইল অথবা পাসওয়ার্ড ভুল হয়েছে।' });
      return;
    }
    if (user.status === 'banned') {
      res.status(403).json({ error: 'আপনার একাউন্ট সাময়িকভাবে স্থগিত করা হয়েছে।' });
      return;
    }

    const clientIp = getClientIp(req);
    const deviceId = getDeviceId(req, bodyDeviceId);
    if (clientIp) user.last_ip = clientIp;
    if (deviceId) user.device_id = deviceId;
    ensureDailyFreeSpin(user);
    saveDatabase();

    const token = signToken(user.id);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (ensureDailyFreeSpin(user)) {
      saveDatabase();
    }
    res.json({ user: sanitizeUser(user) });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { name, avatarId } = req.body as { name?: unknown; avatarId?: unknown };

    if (typeof name === 'string') {
      const cleanName = name.trim();
      if (cleanName.length < 2 || cleanName.length > 60) {
        res.status(400).json({ error: 'নাম ২ থেকে ৬০ অক্ষরের মধ্যে হতে হবে।' });
        return;
      }
      user.name = cleanName;
    }

    if (typeof avatarId === 'string') {
      if (!VALID_AVATARS.has(avatarId)) {
        res.status(400).json({ error: 'অবৈধ অবতার নির্বাচন করা হয়েছে।' });
        return;
      }
      user.avatar_id = avatarId;
    }

    saveDatabase();
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/change-password', requireAuth, sensitiveActionLimiter, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: unknown;
      newPassword?: unknown;
    };

    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, user.password_hash)) {
      res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
      return;
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    user.password_hash = hashPassword(newPassword);
    saveDatabase();
    res.json({ ok: true });
  });

  // Home Ad Feed (configurable per-ad cooldown & hourly click stats)
  app.get('/api/ads', (req: AuthenticatedRequest, res) => {
    const currentUser = extractBearerUser(req);
    if (currentUser && ensureDailyFreeSpin(currentUser)) {
      saveDatabase();
    }
    const requireMin5 = store.settings.require_min_5_links === 'true';
    const linkCounts = getActiveUserLinkCounts();
    const now = Date.now();
    const cooldownMin = Math.max(1, Number.parseInt(store.settings.ad_cooldown_minutes, 10) || 60);
    const cooldownMs = cooldownMin * 60 * 1000;

    const latestCompletedByAd = new Map<number, number>();
    if (currentUser) {
      for (const s of store.view_sessions) {
        if (
          s.user_id === currentUser.id &&
          s.completed_at !== null &&
          now - s.completed_at < cooldownMs
        ) {
          const prev = latestCompletedByAd.get(s.ad_id) || 0;
          if (s.completed_at > prev) {
            latestCompletedByAd.set(s.ad_id, s.completed_at);
          }
        }
      }
    }

    const currentVip = currentUser ? getUserVipInfo(currentUser) : null;
    const happyHour = getActiveHappyHourInfo();
    const visibleAds = store.ads
      .filter((ad) => {
        if (ad.status !== 'active') return false;
        if (ad.is_admin_ad) return true;
        if (ad.owner_id === null) return false;
        const owner = store.users.find((u) => u.id === ad.owner_id);
        if (!owner || owner.status === 'banned') return false;
        const { ownerCostCoins } = getDurationPricing(ad.duration_seconds);
        // User ads stop showing when owner's coins run out for this ad duration
        if (owner.coins < ownerCostCoins) return false;
        if (requireMin5 && (linkCounts.get(owner.id) || 0) < 5) return false;
        return true;
      })
      .sort((a, b) => {
        const aPinned = a.is_pinned ? 1 : 0;
        const bPinned = b.is_pinned ? 1 : 0;
        if (bPinned !== aPinned) return bPinned - aPinned;
        const aBoosted = (a.boost_expires_at || 0) > now ? 1 : 0;
        const bBoosted = (b.boost_expires_at || 0) > now ? 1 : 0;
        if (bBoosted !== aBoosted) return bBoosted - aBoosted;
        if (bBoosted === 1 && b.boost_expires_at !== a.boost_expires_at) {
          return (b.boost_expires_at || 0) - (a.boost_expires_at || 0);
        }
        return b.created_at - a.created_at;
      })
      .map((ad) => {
        const lastCompleted = latestCompletedByAd.get(ad.id) || 0;
        const remainingMs = lastCompleted > 0 ? Math.max(0, cooldownMs - (now - lastCompleted)) : 0;
        const pricing = getDurationPricing(ad.duration_seconds);
        const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
        const vipBonus = currentVip ? Math.floor((baseReward * currentVip.bonusPercent) / 100) : 0;
        const happyBonus = happyHour.active
          ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1))
          : 0;
        const isBoosted = (ad.boost_expires_at || 0) > now;
        return {
          id: ad.id,
          owner_uid: ad.owner_uid,
          code: ad.code,
          title: ad.title,
          url: ad.url,
          domain: ad.domain,
          duration_seconds: ad.duration_seconds,
          base_reward_coins: baseReward,
          vip_bonus_coins: vipBonus,
          happy_hour_bonus_coins: happyBonus,
          reward_coins: baseReward + vipBonus + happyBonus,
          owner_cost_coins: pricing.ownerCostCoins,
          is_admin_ad: ad.is_admin_ad,
          is_boosted: isBoosted,
          boost_expires_at: ad.boost_expires_at || 0,
          views_count: ad.views_count,
          is_own: currentUser ? ad.owner_id === currentUser.id : false,
          cooldown_active: remainingMs > 0,
          cooldown_remaining_seconds: Math.ceil(remainingMs / 1000),
        };
      });

    const hourlyStats = currentUser
      ? getUserHourlyClickStats(currentUser.id, now)
      : {
          clicksCount: 0,
          maxClicks: Math.max(0, Number.parseInt(store.settings.hourly_max_clicks, 10) || 0),
          nextSlotSeconds: 0,
        };

    res.json({ ads: visibleAds, hourlyStats, happyHour });
  });

  app.post('/api/ads/:id/start-view', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId);

    if (!ad || ad.status !== 'active') {
      res.status(404).json({ error: 'এই এডটি বর্তমানে পাওয়া যাচ্ছে না।' });
      return;
    }
    if (ad.owner_id === user.id) {
      res.status(400).json({ error: 'নিজের এডে ক্লিক করে কয়েন নেওয়া যাবে না।' });
      return;
    }

    const pricing = getDurationPricing(ad.duration_seconds);
    if (!ad.is_admin_ad && ad.owner_id !== null) {
      const owner = store.users.find((u) => u.id === ad.owner_id);
      if (!owner || owner.status === 'banned' || owner.coins < pricing.ownerCostCoins) {
        res.status(400).json({ error: 'এই এডের মালিকের কয়েন শেষ হয়ে গেছে।' });
        return;
      }
    }

    const now = Date.now();
    const hourlyStats = getUserHourlyClickStats(user.id, now);
    if (hourlyStats.maxClicks > 0 && hourlyStats.clicksCount >= hourlyStats.maxClicks) {
      const waitMin = Math.max(1, Math.ceil(hourlyStats.nextSlotSeconds / 60));
      res.status(429).json({
        error: `১ ঘন্টায় সর্বোচ্চ ${hourlyStats.maxClicks}টি এড ক্লিক লিমিট পূর্ণ হয়েছে। ${waitMin} মিনিট পর আবার দেখতে পারবেন।`,
      });
      return;
    }

    const cooldownMin = Math.max(1, Number.parseInt(store.settings.ad_cooldown_minutes, 10) || 60);
    const cooldownMs = cooldownMin * 60 * 1000;
    const recentSession = store.view_sessions.find(
      (s) =>
        s.user_id === user.id &&
        s.ad_id === adId &&
        s.completed_at !== null &&
        now - s.completed_at < cooldownMs
    );
    if (recentSession && recentSession.completed_at !== null) {
      const remainingMin = Math.ceil((cooldownMs - (now - recentSession.completed_at)) / 60000);
      res.status(429).json({
        error: `এই এডটি দেখেছেন। ${remainingMin} মিনিট পর আবার এই এডটি দেখতে পারবেন (বাকি এডগুলো দেখা যাবে)।`,
      });
      return;
    }

    const sessionId = crypto.randomUUID();
    store.view_sessions.push({
      id: sessionId,
      user_id: user.id,
      ad_id: adId,
      started_at: now,
      ad_clicked: false,
      completed_at: null,
      coins_awarded: 0,
    });

    if (store.view_sessions.length > 5000) {
      store.view_sessions.splice(0, store.view_sessions.length - 5000);
    }
    saveDatabase();

    const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
    const vipInfo = getUserVipInfo(user);
    const vipBonus = Math.floor((baseReward * vipInfo.bonusPercent) / 100);
    const happyHour = getActiveHappyHourInfo();
    const happyBonus = happyHour.active
      ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1))
      : 0;
    const rewardCoins = baseReward + vipBonus + happyBonus;
    res.json({
      sessionId,
      durationSeconds: ad.duration_seconds,
      rewardCoins,
      url: ad.url,
      requireAdClick: store.settings.require_ad_click !== 'false',
    });
  });

  app.post('/api/ads/:id/mark-clicked', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const { sessionId } = req.body as { sessionId?: unknown };

    if (typeof sessionId !== 'string' || !sessionId) {
      res.status(400).json({ error: 'অবৈধ ভিউ সেশন।' });
      return;
    }

    const session = store.view_sessions.find(
      (s) => s.id === sessionId && s.user_id === user.id && s.ad_id === adId
    );
    if (!session) {
      res.status(404).json({ error: 'ভিউ সেশন খুঁজে পাওয়া যায়নি।' });
      return;
    }

    session.ad_clicked = true;
    saveDatabase();
    res.json({ ok: true });
  });

  app.post('/api/ads/:id/complete-view', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const { sessionId, adClicked, isAutoPlay } = req.body as {
      sessionId?: unknown;
      adClicked?: unknown;
      isAutoPlay?: unknown;
    };

    if (typeof sessionId !== 'string' || !sessionId) {
      res.status(400).json({ error: 'অবৈধ ভিউ সেশন।' });
      return;
    }

    const ad = store.ads.find((a) => a.id === adId);
    const session = store.view_sessions.find(
      (s) => s.id === sessionId && s.user_id === user.id && s.ad_id === adId
    );

    if (!ad || !session) {
      res.status(404).json({ error: 'ভিউ সেশন খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (session.completed_at !== null) {
      res.status(400).json({ error: 'এই ভিউয়ের কয়েন ইতিমধ্যে যোগ হয়েছে।' });
      return;
    }

    const now = Date.now();
    const elapsedMs = now - session.started_at;
    if (elapsedMs < (ad.duration_seconds - 1) * 1000) {
      res.status(400).json({ error: 'নির্ধারিত সময় শেষ হওয়ার আগে কয়েন দাবি করা যাবে না।' });
      return;
    }

    const isSubscribedAutoPlay = Boolean(
      isAutoPlay === true &&
        user.auto_play_expires_at > now &&
        store.settings.auto_play_enabled === 'true'
    );
    if (adClicked === true) {
      session.ad_clicked = true;
    }
    if (store.settings.require_ad_click !== 'false' && !isSubscribedAutoPlay && !session.ad_clicked) {
      res.status(400).json({ error: 'কয়েন পেতে হলে আগে এড লিংকে ক্লিক করতে হবে!' });
      return;
    }

    const pricing = getDurationPricing(ad.duration_seconds);
    const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
    const vipInfo = getUserVipInfo(user);
    const vipBonus = Math.floor((baseReward * vipInfo.bonusPercent) / 100);
    const happyHour = getActiveHappyHourInfo();
    const happyBonus = happyHour.active
      ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1))
      : 0;
    const rewardCoins = baseReward + vipBonus + happyBonus;

    session.completed_at = now;
    session.coins_awarded = rewardCoins;

    const { today } = rolloverUserPeriods(user);

    user.coins += rewardCoins;
    user.total_ads_viewed += 1;
    user.daily_ads_count += 1;
    user.daily_coins_earned += rewardCoins;
    user.weekly_ads_count = (user.weekly_ads_count ?? 0) + 1;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + rewardCoins;
    user.monthly_ads_count += 1;
    user.monthly_coins_earned += rewardCoins;
    ad.views_count += 1;

    // Record daily view analytics & coin spend per ad
    if (!ad.daily_views || typeof ad.daily_views !== 'object') {
      ad.daily_views = {};
    }
    ad.daily_views[today] = (ad.daily_views[today] || 0) + 1;
    const dateKeys = Object.keys(ad.daily_views).sort();
    if (dateKeys.length > 14) {
      for (const oldKey of dateKeys.slice(0, dateKeys.length - 14)) {
        delete ad.daily_views[oldKey];
      }
    }

    if (store.settings.spin_enabled !== 'false') {
      const adsPerTicket = Math.max(
        1,
        Number.parseInt(store.settings.spin_ads_per_ticket, 10) || 10
      );
      user.spin_ads_progress = (user.spin_ads_progress ?? 0) + 1;
      if (user.spin_ads_progress >= adsPerTicket) {
        const earnedTickets = Math.floor(user.spin_ads_progress / adsPerTicket);
        user.spin_ads_progress = user.spin_ads_progress % adsPerTicket;
        user.spin_tickets = (user.spin_tickets ?? 0) + earnedTickets;
        pushNotification(
          user.id,
          'লাকি স্পিন টিকিট!',
          `${adsPerTicket}টি এড দেখা সম্পন্ন হওয়ায় +${earnedTickets}টি ফ্রি স্পিন টিকিট পেয়েছেন!`,
          'reward'
        );
      }
    }

    // Award referral commission % to referrer if applicable
    if (user.referred_by_id !== null) {
      const commissionPct = Math.max(
        0,
        Math.min(50, Number.parseFloat(store.settings.referral_commission_percent) || 0)
      );
      const commissionCoins = Math.floor((rewardCoins * commissionPct) / 100);
      if (commissionCoins > 0) {
        const referrer = store.users.find(
          (u) => u.id === user.referred_by_id && u.status === 'active'
        );
        if (referrer) {
          referrer.coins += commissionCoins;
          referrer.referral_coins_earned += commissionCoins;
        }
      }
    }

    if (!ad.is_admin_ad && ad.owner_id !== null) {
      const owner = store.users.find((u) => u.id === ad.owner_id);
      if (owner) {
        owner.total_views_received += 1;
        owner.coins = Math.max(0, owner.coins - pricing.ownerCostCoins);
        ad.coins_spent_total = (ad.coins_spent_total ?? 0) + pricing.ownerCostCoins;
      }
    }

    saveDatabase();
    res.json({
      coinsEarned: rewardCoins,
      user: sanitizeUser(user),
      hourlyStats: getUserHourlyClickStats(user.id, now),
    });
  });

  // Spin Wheel, Achievement Badges & Live Notifications APIs
  app.post('/api/spin', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (store.settings.spin_enabled === 'false') {
      res.status(403).json({ error: 'লাকি স্পিন হুইল বর্তমানে বন্ধ রয়েছে।' });
      return;
    }

    ensureDailyFreeSpin(user);
    if ((user.spin_tickets ?? 0) < 1) {
      const target = Math.max(1, Number.parseInt(store.settings.spin_ads_per_ticket, 10) || 10);
      res.status(400).json({
        error: `আপনার কোনো স্পিন টিকিট নেই। প্রতিদিন ফ্রি অথবা প্রতি ${target}টি এড দেখলে ১টি স্পিন টিকিট পাবেন।`,
      });
      return;
    }

    const totalWeight = SPIN_WEIGHTS.reduce((acc, w) => acc + w, 0);
    let roll = crypto.randomInt(0, totalWeight);
    let segmentIndex = 0;
    for (let i = 0; i < SPIN_WEIGHTS.length; i++) {
      if (roll < SPIN_WEIGHTS[i]) {
        segmentIndex = i;
        break;
      }
      roll -= SPIN_WEIGHTS[i];
    }

    const prizeCoins = SPIN_PRIZES[segmentIndex];
    rolloverUserPeriods(user);

    user.spin_tickets = Math.max(0, (user.spin_tickets ?? 0) - 1);
    user.total_spins_used = (user.total_spins_used ?? 0) + 1;
    user.coins += prizeCoins;
    user.daily_coins_earned += prizeCoins;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + prizeCoins;
    user.monthly_coins_earned += prizeCoins;

    pushNotification(
      user.id,
      'লাকি স্পিন জয়!',
      `লাকি হুইল ঘুরিয়ে +${prizeCoins} বোনাস কয়েন জিতেছেন!`,
      'reward'
    );
    saveDatabase();

    res.json({
      segmentIndex,
      prizeCoins,
      user: sanitizeUser(user),
    });
  });

  app.post('/api/badges/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { badgeId } = req.body as { badgeId?: unknown };
    if (typeof badgeId !== 'string') {
      res.status(400).json({ error: 'সঠিক ব্যাজ আইডি দিন।' });
      return;
    }

    const statuses = getAchievementStatuses(user);
    const badge = statuses.find((b) => b.id === badgeId);
    if (!badge) {
      res.status(404).json({ error: 'ব্যাজটি খুঁজে পাওয়া যায়নি।' });
      return;
    }
    if (!badge.unlocked) {
      res.status(400).json({ error: 'এই ব্যাজটির শর্ত এখনো পূরণ হয়নি।' });
      return;
    }
    if (badge.claimed) {
      res.status(400).json({ error: 'এই ব্যাজের বোনাস ইতিমধ্যে নেওয়া হয়েছে।' });
      return;
    }

    rolloverUserPeriods(user);
    user.claimed_badges = [...(user.claimed_badges ?? []), badge.id];
    user.coins += badge.rewardCoins;
    user.daily_coins_earned += badge.rewardCoins;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + badge.rewardCoins;
    user.monthly_coins_earned += badge.rewardCoins;
    user.xp = (user.xp ?? 0) + 40;

    pushNotification(
      user.id,
      'ব্যাজ আনলক বোনাস!',
      `"${badge.titleBn}" ব্যাজ অর্জনের জন্য +${badge.rewardCoins} কয়েন যোগ হয়েছে।`,
      'reward'
    );
    saveDatabase();

    res.json({
      badgeId: badge.id,
      coinsAwarded: badge.rewardCoins,
      user: sanitizeUser(user),
    });
  });

  // Hourly Mystery Box
  app.post('/api/rewards/mystery-box', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (store.settings.mystery_box_enabled === 'false') {
      res.status(403).json({ error: 'মিস্ট্রি বক্স বর্তমানে বন্ধ রয়েছে।' });
      return;
    }

    const now = Date.now();
    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.mystery_box_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1000;
    const lastOpened = user.last_mystery_box_at ?? 0;
    if (lastOpened > 0 && now - lastOpened < cooldownMs) {
      const remainingMins = Math.max(1, Math.ceil((cooldownMs - (now - lastOpened)) / 60000));
      res.status(400).json({
        error: `পরবর্তী মিস্ট্রি বক্স খুলতে আরও প্রায় ${remainingMins} মিনিট অপেক্ষা করুন।`,
      });
      return;
    }

    const minCoins = Math.max(1, Number.parseInt(store.settings.mystery_box_min_coins, 10) || 5);
    const maxCoins = Math.max(
      minCoins,
      Number.parseInt(store.settings.mystery_box_max_coins, 10) || 30
    );
    const rewardCoins = crypto.randomInt(minCoins, maxCoins + 1);

    rolloverUserPeriods(user);
    user.last_mystery_box_at = now;
    user.coins += rewardCoins;
    user.daily_coins_earned += rewardCoins;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + rewardCoins;
    user.monthly_coins_earned += rewardCoins;
    user.xp = (user.xp ?? 0) + 15;

    pushNotification(
      user.id,
      'মাইনিং ট্রেজার বক্স!',
      `ট্রেজার বক্স খুলে +${rewardCoins} বোনাস কয়েন পেয়েছেন!`,
      'reward'
    );
    saveDatabase();

    res.json({
      coinsAwarded: rewardCoins,
      nextBoxAt: now + cooldownMs,
      user: sanitizeUser(user),
    });
  });

  // Special Tasks / Offers
  const taskStartTimestamps = new Map<string, number>();

  app.get('/api/tasks', (req: AuthenticatedRequest, res) => {
    const currentUser = extractBearerUser(req);
    const tasks = store.special_tasks
      .filter((t) => t.status === 'active')
      .sort((a, b) => b.created_at - a.created_at)
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        url: t.url,
        platform: t.platform,
        reward_coins: t.reward_coins,
        total_completed: t.completed_user_ids.length,
        completed: currentUser ? t.completed_user_ids.includes(currentUser.id) : false,
        created_at: t.created_at,
      }));
    res.json({ tasks });
  });

  app.post('/api/tasks/:id/start', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const taskId = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === taskId && t.status === 'active');
    if (!task) {
      res.status(404).json({ error: 'টাস্কটি পাওয়া যায়নি।' });
      return;
    }
    if (task.completed_user_ids.includes(user.id)) {
      res.status(400).json({ error: 'আপনি ইতিমধ্যে এই টাস্কটি সম্পন্ন করেছেন।' });
      return;
    }
    taskStartTimestamps.set(`${user.id}:${task.id}`, Date.now());
    res.json({ ok: true, waitSeconds: 5 });
  });

  app.post('/api/tasks/:id/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const taskId = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === taskId && t.status === 'active');
    if (!task) {
      res.status(404).json({ error: 'টাস্কটি পাওয়া যায়নি।' });
      return;
    }
    if (task.completed_user_ids.includes(user.id)) {
      res.status(400).json({ error: 'আপনি ইতিমধ্যে এই টাস্কের কয়েন নিয়েছেন।' });
      return;
    }

    const key = `${user.id}:${task.id}`;
    const startedAt = taskStartTimestamps.get(key);
    if (!startedAt || Date.now() - startedAt < 4000) {
      res.status(400).json({
        error: 'আগে টাস্ক লিংকে ভিজিট করে অন্তত ৫ সেকেন্ড অপেক্ষা করুন, তারপর ক্লেইম করুন।',
      });
      return;
    }
    taskStartTimestamps.delete(key);

    rolloverUserPeriods(user);
    task.completed_user_ids.push(user.id);
    user.coins += task.reward_coins;
    user.daily_coins_earned += task.reward_coins;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + task.reward_coins;
    user.monthly_coins_earned += task.reward_coins;
    user.xp = (user.xp ?? 0) + 25;

    pushNotification(
      user.id,
      'স্পেশাল টাস্ক সম্পন্ন!',
      `"${task.title}" টাস্ক সম্পন্ন করে +${task.reward_coins} কয়েন পেয়েছেন।`,
      'reward'
    );
    saveDatabase();

    res.json({
      taskId: task.id,
      coinsAwarded: task.reward_coins,
      user: sanitizeUser(user),
    });
  });

  // Coin Raffle Draw, Daily Quiz & Fast Tap Miner Arcade APIs
  const tapGameSessions = new Map<string, { userId: number; startedAt: number }>();

  function buildQuizPayload(user: DbUser | null) {
    const { today } = getDhakaDateInfo();
    const enabled = store.settings.quiz_enabled !== 'false';
    const dailyLimit = Math.max(1, Math.min(12, Number.parseInt(store.settings.quiz_daily_limit, 10) || 3));
    const rewardCoins = Math.max(1, Number.parseInt(store.settings.quiz_reward_coins, 10) || 10);

    let answeredToday = 0;
    let answeredIds: number[] = [];
    if (user && user.quiz_date === today) {
      answeredToday = user.quiz_count ?? 0;
      answeredIds = Array.isArray(user.quiz_answered_ids) ? user.quiz_answered_ids : [];
    }

    const availableQuestions = QUIZ_BANK.filter((q) => !answeredIds.includes(q.id));
    const nextQ =
      enabled && answeredToday < dailyLimit && availableQuestions.length > 0
        ? availableQuestions[(answeredToday + (user?.id ?? 0)) % availableQuestions.length]
        : null;

    return {
      enabled,
      answeredToday,
      dailyLimit,
      rewardCoins,
      question: nextQ
        ? { id: nextQ.id, questionBn: nextQ.questionBn, optionsBn: nextQ.optionsBn }
        : null,
    };
  }

  app.get('/api/games/overview', (req: AuthenticatedRequest, res) => {
    const user = extractBearerUser(req);
    const activeRound = getOrCreateOpenRaffleRound();
    const maxPerUser = Math.max(
      1,
      Number.parseInt(store.settings.raffle_max_tickets_per_user, 10) || 20
    );
    const recentWinners = store.raffles
      .filter((r) => r.status === 'drawn' && r.winner_uid)
      .sort((a, b) => (b.drawn_at || 0) - (a.drawn_at || 0))
      .slice(0, 5)
      .map((r) => sanitizeRaffleRound(r, user?.id));

    const tapCooldownMin = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const tapMaxCoins = Math.max(1, Number.parseInt(store.settings.tap_game_max_coins, 10) || 20);
    const lastTapAt = user?.last_tap_game_at ?? 0;
    const nextTapAt = lastTapAt > 0 ? lastTapAt + tapCooldownMin * 60 * 1000 : 0;

    res.json({
      raffle: {
        enabled: store.settings.raffle_enabled !== 'false',
        maxTicketsPerUser: maxPerUser,
        activeRound: sanitizeRaffleRound(activeRound, user?.id),
        recentWinners,
      },
      quiz: buildQuizPayload(user),
      tapGame: {
        enabled: store.settings.tap_game_enabled !== 'false',
        cooldownMinutes: tapCooldownMin,
        maxCoins: tapMaxCoins,
        lastPlayedAt: lastTapAt,
        nextPlayAt: nextTapAt,
      },
    });
  });

  app.post('/api/raffle/buy', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    if (store.settings.raffle_enabled === 'false') {
      res.status(403).json({ error: 'লটারি / র‍্যাফেল ড্র বর্তমানে বন্ধ রয়েছে।' });
      return;
    }

    const rawCount = Number((req.body as { count?: unknown }).count ?? 1);
    const count = Math.floor(rawCount);
    const maxPerUser = Math.max(
      1,
      Number.parseInt(store.settings.raffle_max_tickets_per_user, 10) || 20
    );
    if (!Number.isFinite(count) || count < 1 || count > maxPerUser) {
      res.status(400).json({ error: `একবারে ১ থেকে ${maxPerUser}টি টিকিট কিনতে পারবেন।` });
      return;
    }

    const round = getOrCreateOpenRaffleRound();
    const existing = round.tickets.find((t) => t.user_id === user.id);
    const currentMine = existing ? existing.count : 0;
    if (currentMine + count > maxPerUser) {
      res.status(400).json({
        error: `এক রাউন্ডে সর্বোচ্চ ${maxPerUser}টি টিকিট কেনা যায় (আপনার আছে ${currentMine}টি)।`,
      });
      return;
    }

    const totalCost = count * round.ticket_cost;
    if (user.coins < totalCost) {
      res.status(400).json({ error: `${count}টি টিকিটের জন্য ${totalCost} কয়েন প্রয়োজন।` });
      return;
    }

    user.coins -= totalCost;
    user.xp = (user.xp ?? 0) + count * 5;
    if (existing) {
      existing.count += count;
      existing.name = user.name;
    } else {
      round.tickets.push({
        user_id: user.id,
        uid: user.uid,
        name: user.name,
        count,
      });
    }
    round.total_tickets += count;
    saveDatabase();

    res.json({
      countBought: count,
      totalCost,
      activeRound: sanitizeRaffleRound(round, user.id),
      user: sanitizeUser(user),
    });
  });

  app.post('/api/games/quiz/answer', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    if (store.settings.quiz_enabled === 'false') {
      res.status(403).json({ error: 'ডেইলি কুইজ বর্তমানে বন্ধ রয়েছে।' });
      return;
    }

    const { questionId, selectedIndex } = req.body as {
      questionId?: unknown;
      selectedIndex?: unknown;
    };
    const qId = Number(questionId);
    const ansIdx = Number(selectedIndex);
    const question = QUIZ_BANK.find((q) => q.id === qId);
    if (!question || !Number.isInteger(ansIdx) || ansIdx < 0 || ansIdx >= question.optionsBn.length) {
      res.status(400).json({ error: 'সঠিক প্রশ্ন ও উত্তর নির্বাচন করুন।' });
      return;
    }

    const { today } = rolloverUserPeriods(user);
    if (user.quiz_date !== today) {
      user.quiz_date = today;
      user.quiz_count = 0;
      user.quiz_answered_ids = [];
    }

    const dailyLimit = Math.max(1, Math.min(12, Number.parseInt(store.settings.quiz_daily_limit, 10) || 3));
    if ((user.quiz_count ?? 0) >= dailyLimit) {
      res.status(400).json({ error: `আজকের সর্বোচ্চ ${dailyLimit}টি কুইজ শেষ হয়েছে। আগামীকাল আবার খেলুন!` });
      return;
    }
    if ((user.quiz_answered_ids ?? []).includes(question.id)) {
      res.status(400).json({ error: 'এই প্রশ্নের উত্তর আজ ইতিমধ্যে দিয়েছেন।' });
      return;
    }

    user.quiz_count = (user.quiz_count ?? 0) + 1;
    user.quiz_answered_ids = [...(user.quiz_answered_ids ?? []), question.id];

    const rewardCoins = Math.max(1, Number.parseInt(store.settings.quiz_reward_coins, 10) || 10);
    const correct = ansIdx === question.correctIndex;
    let coinsAwarded = 0;

    if (correct) {
      coinsAwarded = rewardCoins;
      user.coins += rewardCoins;
      user.daily_coins_earned += rewardCoins;
      user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + rewardCoins;
      user.monthly_coins_earned += rewardCoins;
      user.xp = (user.xp ?? 0) + 15;
    }

    saveDatabase();
    res.json({
      correct,
      correctIndex: question.correctIndex,
      coinsAwarded,
      user: sanitizeUser(user),
      quiz: buildQuizPayload(user),
    });
  });

  app.post('/api/games/tap/start', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    if (store.settings.tap_game_enabled === 'false') {
      res.status(403).json({ error: 'ট্যাপ মাইনিং গেম বর্তমানে বন্ধ রয়েছে।' });
      return;
    }

    const now = Date.now();
    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1000;
    const lastPlayed = user.last_tap_game_at ?? 0;
    if (lastPlayed > 0 && now - lastPlayed < cooldownMs) {
      const remMins = Math.max(1, Math.ceil((cooldownMs - (now - lastPlayed)) / 60000));
      res.status(400).json({ error: `পরবর্তী ট্যাপ চ্যালেঞ্জ খেলতে আরও ${remMins} মিনিট অপেক্ষা করুন।` });
      return;
    }

    const sessionId = crypto.randomUUID();
    tapGameSessions.set(sessionId, { userId: user.id, startedAt: now });
    if (tapGameSessions.size > 1000) {
      const oldest = tapGameSessions.keys().next().value;
      if (oldest) tapGameSessions.delete(oldest);
    }
    res.json({ sessionId, durationSeconds: 10 });
  });

  app.post('/api/games/tap/claim', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser!;
    const { sessionId, taps } = req.body as { sessionId?: unknown; taps?: unknown };
    if (typeof sessionId !== 'string' || !sessionId) {
      res.status(400).json({ error: 'অবৈধ গেম সেশন।' });
      return;
    }
    const sess = tapGameSessions.get(sessionId);
    if (!sess || sess.userId !== user.id) {
      res.status(400).json({ error: 'গেম সেশন পাওয়া যায়নি বা মেয়াদ শেষ হয়েছে।' });
      return;
    }

    const now = Date.now();
    if (now - sess.startedAt < 8500) {
      res.status(400).json({ error: 'গেমের ১০ সেকেন্ড সম্পূর্ণ করুন!' });
      return;
    }
    tapGameSessions.delete(sessionId);

    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1000;
    const lastPlayed = user.last_tap_game_at ?? 0;
    if (lastPlayed > 0 && now - lastPlayed < cooldownMs) {
      res.status(400).json({ error: 'গেম কুলডাউন চলছে।' });
      return;
    }

    const cleanTaps = Math.min(120, Math.max(0, Math.floor(Number(taps) || 0)));
    const maxCoins = Math.max(1, Number.parseInt(store.settings.tap_game_max_coins, 10) || 20);
    const coinsAwarded =
      cleanTaps < 5 ? 0 : Math.min(maxCoins, Math.max(1, Math.round((cleanTaps / 50) * maxCoins)));

    rolloverUserPeriods(user);
    user.last_tap_game_at = now;
    user.coins += coinsAwarded;
    user.daily_coins_earned += coinsAwarded;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + coinsAwarded;
    user.monthly_coins_earned += coinsAwarded;
    user.xp = (user.xp ?? 0) + 15;

    if (coinsAwarded > 0) {
      pushNotification(
        user.id,
        'ট্যাপ মাইনিং রিওয়ার্ড!',
        `${cleanTaps} ট্যাপ করে +${coinsAwarded} বোনাস কয়েন জিতেছেন!`,
        'reward'
      );
    }
    saveDatabase();

    res.json({
      taps: cleanTaps,
      coinsAwarded,
      nextPlayAt: now + cooldownMs,
      user: sanitizeUser(user),
    });
  });

  app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const items = store.notifications
      .filter((n) => n.user_id === user.id)
      .sort((a, b) => b.created_at - a.created_at)
      .slice(0, 30);
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({ notifications: items, unreadCount });
  });

  app.post('/api/notifications/read', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { id } = req.body as { id?: unknown };
    let changed = false;
    for (const n of store.notifications) {
      if (n.user_id === user.id && !n.read) {
        if (id === undefined || n.id === Number(id)) {
          n.read = true;
          changed = true;
        }
      }
    }
    if (changed) saveDatabase();
    res.json({ ok: true });
  });

  app.post('/api/notifications/clear', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { id, ids } = req.body as { id?: unknown; ids?: unknown };
    const before = store.notifications.length;
    if (Array.isArray(ids) && ids.length > 0) {
      const idSet = new Set(ids.map((v) => Number(v)).filter((v) => Number.isFinite(v)));
      store.notifications = store.notifications.filter(
        (n) => !(n.user_id === user.id && idSet.has(n.id))
      );
    } else if (id !== undefined && id !== null) {
      const targetId = Number(id);
      store.notifications = store.notifications.filter(
        (n) => !(n.user_id === user.id && n.id === targetId)
      );
    } else {
      store.notifications = store.notifications.filter((n) => n.user_id !== user.id);
    }
    if (store.notifications.length !== before) {
      saveDatabase();
    }
    res.json({ ok: true });
  });

  // Referrals, Daily Check-in, Daily Mission & Leaderboard APIs
  app.get('/api/referrals', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const referrals = store.users
      .filter((u) => u.referred_by_id === user.id)
      .sort((a, b) => b.created_at - a.created_at)
      .map((u) => ({
        uid: u.uid,
        name: u.name,
        total_ads_viewed: u.total_ads_viewed,
        created_at: u.created_at,
      }));
    res.json({
      referralCount: user.referral_count,
      referralCoinsEarned: user.referral_coins_earned,
      referrals,
    });
  });

  app.post('/api/rewards/checkin', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { today, yesterday } = getDhakaDateInfo();

    if (user.last_checkin_date === today) {
      res.status(400).json({ error: 'আজকের ডেইলি চেক-ইন বোনাস ইতিমধ্যে নিয়েছেন!' });
      return;
    }

    const nextStreak = user.last_checkin_date === yesterday ? user.checkin_streak + 1 : 1;
    const baseCheckin = Math.max(
      1,
      Number.parseInt(store.settings.daily_checkin_coins, 10) || 20
    );
    const streakBonus = Math.min(30, (nextStreak - 1) * 5);
    const totalAwarded = baseCheckin + streakBonus;

    rolloverUserPeriods(user);
    user.last_checkin_date = today;
    user.checkin_streak = nextStreak;
    user.coins += totalAwarded;
    user.daily_coins_earned += totalAwarded;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + totalAwarded;
    user.monthly_coins_earned += totalAwarded;

    saveDatabase();
    res.json({
      coinsAwarded: totalAwarded,
      streak: nextStreak,
      user: sanitizeUser(user),
    });
  });

  app.post('/api/rewards/claim-mission', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { today } = getDhakaDateInfo();
    const targetAds = Math.max(
      1,
      Number.parseInt(store.settings.daily_mission_target_ads, 10) || 20
    );
    const missionReward = Math.max(
      1,
      Number.parseInt(store.settings.daily_mission_reward_coins, 10) || 100
    );

    if (user.daily_ads_date !== today) {
      res.status(400).json({ error: `মিশন পূরণ করতে আজ কমপক্ষে ${targetAds}টি এড দেখুন।` });
      return;
    }
    if (user.daily_mission_claimed) {
      res.status(400).json({ error: 'আজকের মিশন রিওয়ার্ড ইতিমধ্যে দাবি করেছেন!' });
      return;
    }
    if (user.daily_ads_count < targetAds) {
      res.status(400).json({
        error: `আরও ${targetAds - user.daily_ads_count}টি এড দেখলে মিশন রিওয়ার্ড পাবেন।`,
      });
      return;
    }

    rolloverUserPeriods(user);
    user.daily_mission_claimed = true;
    user.coins += missionReward;
    user.daily_coins_earned += missionReward;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + missionReward;
    user.monthly_coins_earned += missionReward;

    saveDatabase();
    res.json({
      coinsAwarded: missionReward,
      user: sanitizeUser(user),
    });
  });

  app.get('/api/leaderboard', (_req, res) => {
    settlePreviousWeekPrizes();
    const { today, week, month } = getDhakaDateInfo();
    const [prize1, prize2, prize3] = getWeeklyPrizeAmounts();

    const daily = store.users
      .filter((u) => u.status === 'active' && u.daily_ads_date === today && u.daily_coins_earned > 0)
      .sort((a, b) => b.daily_coins_earned - a.daily_coins_earned || b.daily_ads_count - a.daily_ads_count)
      .slice(0, 10)
      .map((u, idx) => ({
        rank: idx + 1,
        uid: u.uid,
        name: u.name,
        avatar_id: u.avatar_id || 'cyber_miner',
        ads_viewed: u.daily_ads_count,
        coins_earned: u.daily_coins_earned,
      }));

    const weekly = store.users
      .filter(
        (u) =>
          u.status === 'active' &&
          u.weekly_ads_week === week &&
          (u.weekly_coins_earned ?? 0) > 0
      )
      .sort(
        (a, b) =>
          (b.weekly_coins_earned ?? 0) - (a.weekly_coins_earned ?? 0) ||
          (b.weekly_ads_count ?? 0) - (a.weekly_ads_count ?? 0)
      )
      .slice(0, 10)
      .map((u, idx) => ({
        rank: idx + 1,
        uid: u.uid,
        name: u.name,
        avatar_id: u.avatar_id || 'cyber_miner',
        ads_viewed: u.weekly_ads_count ?? 0,
        coins_earned: u.weekly_coins_earned ?? 0,
      }));

    const monthly = store.users
      .filter((u) => u.status === 'active' && u.monthly_ads_month === month && u.monthly_coins_earned > 0)
      .sort(
        (a, b) =>
          b.monthly_coins_earned - a.monthly_coins_earned || b.monthly_ads_count - a.monthly_ads_count
      )
      .slice(0, 10)
      .map((u, idx) => ({
        rank: idx + 1,
        uid: u.uid,
        name: u.name,
        avatar_id: u.avatar_id || 'cyber_miner',
        ads_viewed: u.monthly_ads_count,
        coins_earned: u.monthly_coins_earned,
      }));

    const latestPrizeRecord =
      store.weekly_prize_history.length > 0
        ? store.weekly_prize_history[store.weekly_prize_history.length - 1]
        : null;

    res.json({
      today,
      week,
      month,
      daily,
      weekly,
      monthly,
      weeklyPrizes: {
        enabled: store.settings.weekly_prize_enabled !== 'false',
        prize1,
        prize2,
        prize3,
        currentWeekAwarded: store.weekly_prize_history.some((h) => h.week === week),
      },
      lastWinners: latestPrizeRecord,
    });
  });

  // User Adsterra Links (Profile Section, max 10) + 7-Day ROI Analytics
  app.get('/api/my-links', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const links = store.ads
      .filter((ad) => ad.owner_id === user.id && !ad.is_admin_ad)
      .sort((a, b) => b.created_at - a.created_at);

    const last7Days = getLastNDhakaDates(7);
    const dailySeries = last7Days.map((day) => {
      const views = links.reduce((sum, link) => sum + (link.daily_views?.[day.date] || 0), 0);
      return { date: day.date, label: day.label, views };
    });
    const viewsLast7Days = dailySeries.reduce((sum, item) => sum + item.views, 0);
    const totalViewsAllTime = links.reduce((sum, link) => sum + link.views_count, 0);
    const totalCoinsSpent = links.reduce((sum, link) => sum + (link.coins_spent_total ?? 0), 0);
    const avgCostPerView =
      totalViewsAllTime > 0 ? Math.round((totalCoinsSpent / totalViewsAllTime) * 10) / 10 : 0;
    const topLink = [...links].sort((a, b) => b.views_count - a.views_count)[0] ?? null;

    res.json({
      links,
      analytics: {
        totalViewsAllTime,
        viewsLast7Days,
        totalCoinsSpent,
        avgCostPerView,
        topLinkTitle: topLink ? topLink.title : null,
        topLinkViews: topLink ? topLink.views_count : 0,
        dailySeries,
      },
    });
  });

  app.post('/api/my-links', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const userLinks = store.ads.filter((ad) => ad.owner_id === user.id && !ad.is_admin_ad);
    if (userLinks.length >= 10) {
      res.status(400).json({ error: 'আপনি সর্বোচ্চ ১০টি এডস্টেরা লিংক অ্যাড করতে পারবেন।' });
      return;
    }

    const { url, title, durationSeconds } = req.body as {
      url?: unknown;
      title?: unknown;
      durationSeconds?: unknown;
    };

    if (typeof url !== 'string') {
      res.status(400).json({ error: 'সঠিক এডস্টেরা লিংক দিন।' });
      return;
    }

    const parsedUrl = sanitizeHttpUrl(url);
    if (!parsedUrl.valid) {
      res.status(400).json({ error: 'লিংকটি অবশ্যই https:// অথবা http:// দিয়ে শুরু হতে হবে।' });
      return;
    }

    const duration = Number(durationSeconds);
    if (!VALID_DURATIONS.includes(duration)) {
      res.status(400).json({ error: 'সঠিক সেকেন্ড নির্বাচন করুন (10, 15, 20, 30, 45, 60)।' });
      return;
    }

    const cleanTitle =
      typeof title === 'string' && title.trim().length > 0
        ? title.trim().slice(0, 80)
        : parsedUrl.domain;

    store.counters.adId += 1;
    const newAd: DbAd = {
      id: store.counters.adId,
      owner_id: user.id,
      owner_uid: user.uid,
      code: user.uid,
      title: cleanTitle,
      url: parsedUrl.url,
      domain: parsedUrl.domain,
      duration_seconds: duration,
      reward_coins: calculateRewardForDuration(duration),
      is_admin_ad: false,
      status: 'active',
      views_count: 0,
      boost_expires_at: 0,
      is_pinned: false,
      created_at: Date.now(),
    };

    store.ads.push(newAd);
    saveDatabase();

    res.status(201).json({ link: newAd });
  });

  app.post('/api/my-links/:id/boost', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);

    if (!ad) {
      res.status(404).json({ error: 'লিংকটি পাওয়া যায়নি।' });
      return;
    }
    if (ad.status !== 'active') {
      res.status(400).json({ error: 'বুস্ট করতে হলে লিংকটি আগে Active থাকতে হবে।' });
      return;
    }

    const boostCost = Math.max(1, Number.parseInt(store.settings.boost_cost_coins, 10) || 50);
    const boostHours = Math.max(1, Number.parseInt(store.settings.boost_duration_hours, 10) || 6);

    if (user.coins < boostCost) {
      res.status(400).json({
        error: `এড বুস্ট করতে ${boostCost} কয়েন প্রয়োজন। আপনার আছে ${user.coins} কয়েন।`,
      });
      return;
    }

    user.coins -= boostCost;
    const baseTime = Math.max(Date.now(), ad.boost_expires_at || 0);
    ad.boost_expires_at = baseTime + boostHours * 60 * 60 * 1000;
    saveDatabase();

    res.json({
      link: ad,
      user: sanitizeUser(user),
      boostHours,
      boostCost,
    });
  });

  app.patch('/api/my-links/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);

    if (!ad) {
      res.status(404).json({ error: 'লিংকটি পাওয়া যায়নি।' });
      return;
    }

    const { status, durationSeconds, title } = req.body as {
      status?: unknown;
      durationSeconds?: unknown;
      title?: unknown;
    };

    if (status === 'active' || status === 'paused') {
      ad.status = status;
    }
    if (durationSeconds !== undefined) {
      const dur = Number(durationSeconds);
      if (VALID_DURATIONS.includes(dur)) {
        ad.duration_seconds = dur;
        ad.reward_coins = calculateRewardForDuration(dur);
      }
    }
    if (typeof title === 'string' && title.trim().length > 0) {
      ad.title = title.trim().slice(0, 80);
    }

    saveDatabase();
    res.json({ link: ad });
  });

  app.delete('/api/my-links/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const adId = Number.parseInt(String(req.params.id), 10);
    const idx = store.ads.findIndex((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);

    if (idx === -1) {
      res.status(404).json({ error: 'লিংকটি পাওয়া যায়নি।' });
      return;
    }

    store.ads.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });

  // Wallet, Withdrawals (bKash/Nagad), Recharges & Auto-Play Subscriptions
  app.get('/api/wallet', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const withdrawals = store.withdrawals
      .filter((w) => w.user_id === user.id)
      .sort((a, b) => b.created_at - a.created_at);
    const payments = store.payments
      .filter((p) => p.user_id === user.id)
      .sort((a, b) => b.created_at - a.created_at);
    res.json({ withdrawals, payments });
  });

  app.post('/api/wallet/withdraw', requireAuth, sensitiveActionLimiter, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { gateway, accountNumber, coinsAmount } = req.body as {
      gateway?: unknown;
      accountNumber?: unknown;
      coinsAmount?: unknown;
    };

    if (gateway !== 'bkash' && gateway !== 'nagad') {
      res.status(400).json({ error: 'পেমেন্ট গেটওয়ে হিসেবে বিকাশ বা নগদ নির্বাচন করুন।' });
      return;
    }
    if (typeof accountNumber !== 'string' || !BD_PHONE_REGEX.test(accountNumber.trim())) {
      res.status(400).json({ error: 'সঠিক ১১ ডিজিটের বিকাশ/নগদ মোবাইল নম্বর দিন (01XXXXXXXXX)।' });
      return;
    }

    const coins = Math.floor(Number(coinsAmount));
    const minWithdraw = Math.max(
      10,
      Number.parseInt(store.settings.min_withdraw_coins, 10) || 500
    );
    const coinsPer10Bdt = Math.max(
      1,
      Number.parseInt(store.settings.coins_per_10_bdt, 10) || 100
    );

    if (!Number.isFinite(coins) || coins < minWithdraw) {
      res.status(400).json({ error: `সর্বনিম্ন ${minWithdraw} কয়েন উইথড্র করা যাবে।` });
      return;
    }
    if (coins > user.coins) {
      res.status(400).json({ error: 'আপনার একাউন্টে পর্যাপ্ত কয়েন নেই।' });
      return;
    }

    const vipInfo = getUserVipInfo(user);
    const grossBdt = Number(((coins / coinsPer10Bdt) * 10).toFixed(2));
    const feePct = vipInfo.withdrawFeePercent;
    const feeBdt = (grossBdt * feePct) / 100;
    const bdtAmount = Number(Math.max(0, grossBdt - feeBdt).toFixed(2));

    user.coins -= coins;
    store.counters.withdrawalId += 1;
    const validGateway: 'bkash' | 'nagad' = gateway;
    const withdrawal = {
      id: store.counters.withdrawalId,
      user_id: user.id,
      user_uid: user.uid,
      user_name: user.name,
      gateway: validGateway,
      account_number: accountNumber.trim(),
      coins_amount: coins,
      gross_bdt_amount: grossBdt,
      fee_percent: feePct,
      bdt_amount: bdtAmount,
      status: 'pending' as const,
      admin_note: '',
      created_at: Date.now(),
      processed_at: null,
    };

    store.withdrawals.push(withdrawal);
    saveDatabase();

    res.status(201).json({ withdrawal, user: sanitizeUser(user) });
  });

  app.post('/api/wallet/payment', requireAuth, sensitiveActionLimiter, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { type, planDays, bdtAmount, gateway, senderNumber, trxId } = req.body as {
      type?: unknown;
      planDays?: unknown;
      bdtAmount?: unknown;
      gateway?: unknown;
      senderNumber?: unknown;
      trxId?: unknown;
    };

    if (type !== 'recharge' && type !== 'subscription') {
      res.status(400).json({ error: 'পেমেন্টের ধরন সঠিক নয়।' });
      return;
    }
    if (gateway !== 'bkash' && gateway !== 'nagad') {
      res.status(400).json({ error: 'বিকাশ বা নগদ নির্বাচন করুন।' });
      return;
    }
    if (typeof senderNumber !== 'string' || !BD_PHONE_REGEX.test(senderNumber.trim())) {
      res.status(400).json({ error: 'সঠিক প্রেরক মোবাইল নম্বর দিন (01XXXXXXXXX)।' });
      return;
    }
    if (typeof trxId !== 'string' || trxId.trim().length < 4 || trxId.trim().length > 40) {
      res.status(400).json({ error: 'সঠিক Transaction ID (TrxID) দিন।' });
      return;
    }

    const cleanTrx = trxId.trim().toUpperCase();
    if (store.payments.some((p) => p.trx_id === cleanTrx && p.status !== 'rejected')) {
      res.status(409).json({ error: 'এই Transaction ID ইতিমধ্যে ব্যবহার করা হয়েছে।' });
      return;
    }

    let finalBdt = Number(bdtAmount);
    let finalPlanDays = 0;
    let finalCoins = 0;

    if (type === 'subscription') {
      if (store.settings.auto_play_enabled !== 'true') {
        res.status(403).json({ error: 'অটো-প্লে সাবস্ক্রিপশন বর্তমানে বন্ধ আছে।' });
        return;
      }
      const days = Number(planDays);
      const matchedPlan = getConfiguredPlans().find((p) => p.days === days);
      if (!matchedPlan) {
        res.status(400).json({ error: 'সঠিক সাবস্ক্রিপশন প্ল্যান নির্বাচন করুন।' });
        return;
      }
      finalBdt = matchedPlan.bdt;
      finalPlanDays = matchedPlan.days;
    } else {
      if (!Number.isFinite(finalBdt) || finalBdt < 10 || finalBdt > 50000) {
        res.status(400).json({ error: 'সর্বনিম্ন ১০ টাকা থেকে রিচার্জ করা যাবে।' });
        return;
      }
      const coinsPer10Bdt = Math.max(
        1,
        Number.parseInt(store.settings.coins_per_10_bdt, 10) || 100
      );
      finalCoins = Math.round((finalBdt / 10) * coinsPer10Bdt);
    }

    store.counters.paymentId += 1;
    const validType: 'recharge' | 'subscription' = type;
    const validGateway: 'bkash' | 'nagad' = gateway;
    const payment = {
      id: store.counters.paymentId,
      user_id: user.id,
      user_uid: user.uid,
      user_name: user.name,
      type: validType,
      plan_days: finalPlanDays,
      coins_amount: finalCoins,
      bdt_amount: finalBdt,
      gateway: validGateway,
      sender_number: senderNumber.trim(),
      trx_id: cleanTrx,
      status: 'pending' as const,
      admin_note: '',
      created_at: Date.now(),
      processed_at: null,
    };

    store.payments.push(payment);
    saveDatabase();

    res.status(201).json({ payment });
  });

  app.post('/api/wallet/subscribe-with-coins', requireAuth, (_req: AuthenticatedRequest, res) => {
    res.status(403).json({
      error: 'কয়েন দিয়ে অটো-প্লে সাবস্ক্রিপশন কেনা যাবে না — শুধুমাত্র বিকাশ / নগদ দিয়ে কিনুন।',
    });
  });

  app.post('/api/wallet/subscribe-with-coins-legacy-unused', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    if (store.settings.auto_play_enabled !== 'true') {
      res.status(403).json({ error: 'অটো-প্লে সাবস্ক্রিপশন বর্তমানে বন্ধ আছে।' });
      return;
    }
    if (store.settings.allow_coin_subscription === 'false') {
      res.status(403).json({ error: 'কয়েন দিয়ে সাবস্ক্রিপশন বর্তমানে বন্ধ আছে।' });
      return;
    }

    const { planDays } = req.body as { planDays?: unknown };
    const days = Number(planDays);
    const matchedPlan = getConfiguredPlans().find((p) => p.days === days);
    if (!matchedPlan) {
      res.status(400).json({ error: 'সঠিক প্ল্যান নির্বাচন করুন।' });
      return;
    }
    const requiredCoins = Math.max(1, matchedPlan.coins);

    if (user.coins < requiredCoins) {
      res.status(400).json({ error: `এই প্ল্যানের জন্য ${requiredCoins} কয়েন প্রয়োজন।` });
      return;
    }

    user.coins -= requiredCoins;
    const baseTime = Math.max(Date.now(), user.auto_play_expires_at || 0);
    user.auto_play_expires_at = baseTime + days * 24 * 60 * 60 * 1000;
    pushNotification(
      user.id,
      'অটো-প্লে সাবস্ক্রিপশন চালু হয়েছে!',
      `${requiredCoins} কয়েন দিয়ে ${days} দিনের অটো-প্লে সাবস্ক্রিপশন সফলভাবে চালু হয়েছে।`,
      'payment'
    );
    saveDatabase();

    res.json({ user: sanitizeUser(user) });
  });

  // User Redeem Code Claim
  app.post('/api/redeem', requireAuth, sensitiveActionLimiter, (req: AuthenticatedRequest, res) => {
    const user = req.authUser!;
    const { code } = req.body as { code?: unknown };

    if (typeof code !== 'string') {
      res.status(400).json({ error: 'সঠিক রিডিম কোড দিন।' });
      return;
    }

    const cleanCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,24}$/.test(cleanCode)) {
      res.status(400).json({ error: 'সঠিক রিডিম কোড দিন।' });
      return;
    }

    const redeem = store.redeem_codes.find((r) => r.code === cleanCode);
    if (!redeem || redeem.status !== 'active') {
      res.status(404).json({ error: 'রিডিম কোডটি সঠিক নয় অথবা বন্ধ রয়েছে।' });
      return;
    }

    const now = Date.now();
    if (redeem.expires_at > 0 && now > redeem.expires_at) {
      res.status(400).json({ error: 'এই রিডিম কোডের মেয়াদ শেষ হয়ে গেছে।' });
      return;
    }

    if (redeem.used_user_ids.includes(user.id)) {
      res.status(400).json({ error: 'আপনি ইতিমধ্যে এই রিডিম কোডটি ব্যবহার করেছেন।' });
      return;
    }

    if (redeem.used_user_ids.length >= redeem.max_uses) {
      res.status(400).json({ error: 'এই রিডিম কোডটির ব্যবহার লিমিট শেষ হয়ে গেছে।' });
      return;
    }

    rolloverUserPeriods(user);
    redeem.used_user_ids.push(user.id);
    user.coins += redeem.coins_reward;
    user.daily_coins_earned += redeem.coins_reward;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + redeem.coins_reward;
    user.monthly_coins_earned += redeem.coins_reward;
    saveDatabase();

    res.json({
      code: redeem.code,
      coinsAwarded: redeem.coins_reward,
      user: sanitizeUser(user),
    });
  });

  // Admin Panel APIs
  app.get('/api/admin/backup', requireAdmin, (_req, res) => {
    const snapshot = getDatabaseBackupSnapshot();
    const dateTag = snapshot.exportedAt.slice(0, 10);
    res.setHeader('Content-Disposition', `attachment; filename="admint-backup-${dateTag}.json"`);
    res.json(snapshot);
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const users = store.users
      .map((u) => ({
        ...sanitizeUser(u, true),
        links_count: store.ads.filter((a) => a.owner_id === u.id && !a.is_admin_ad).length,
      }))
      .sort((a, b) => b.created_at - a.created_at);

    const ads = [...store.ads].sort(
      (a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || b.created_at - a.created_at
    );
    const withdrawals = [...store.withdrawals].sort((a, b) => b.created_at - a.created_at);
    const payments = [...store.payments].sort((a, b) => b.created_at - a.created_at);
    const redeemCodes = [...store.redeem_codes].sort((a, b) => b.created_at - a.created_at);
    const specialTasks = [...store.special_tasks].sort((a, b) => b.created_at - a.created_at);
    const weeklyPrizeHistory = [...store.weekly_prize_history].sort(
      (a, b) => b.awarded_at - a.awarded_at
    );

    const activeRaffle = sanitizeRaffleRound(getOrCreateOpenRaffleRound());
    const raffleHistory = store.raffles
      .filter((r) => r.status === 'drawn')
      .sort((a, b) => (b.drawn_at || 0) - (a.drawn_at || 0))
      .slice(0, 10)
      .map((r) => sanitizeRaffleRound(r));

    res.json({
      users,
      ads,
      withdrawals,
      payments,
      redeemCodes,
      specialTasks,
      weeklyPrizeHistory,
      activeRaffle,
      raffleHistory,
      settings: store.settings,
    });
  });

  app.post('/api/admin/redeem-codes', requireAdmin, (req, res) => {
    const { code, coinsReward, maxUses, expireDays } = req.body as {
      code?: unknown;
      coinsReward?: unknown;
      maxUses?: unknown;
      expireDays?: unknown;
    };

    let finalCode = '';
    if (typeof code === 'string' && code.trim().length > 0) {
      const normalized = code.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{2,24}$/.test(normalized)) {
        res.status(400).json({
          error: 'কোড ২ থেকে ২৪ অক্ষরের (ইংরেজি অক্ষর, সংখ্যা, - বা _) হতে হবে।',
        });
        return;
      }
      finalCode = normalized;
    } else {
      for (let attempt = 0; attempt < 20; attempt++) {
        const candidate = `GIFT${generateShortCode(4)}`;
        if (!store.redeem_codes.some((r) => r.code === candidate)) {
          finalCode = candidate;
          break;
        }
      }
    }

    if (!finalCode || store.redeem_codes.some((r) => r.code === finalCode)) {
      res.status(409).json({ error: 'এই রিডিম কোডটি ইতিমধ্যে আছে। অন্য কোড দিন।' });
      return;
    }

    const coins = Math.floor(Number(coinsReward));
    if (!Number.isFinite(coins) || coins < 1 || coins > 100000) {
      res.status(400).json({ error: 'কয়েন ১ থেকে ১,০০,০০০ এর মধ্যে হতে হবে।' });
      return;
    }

    const max = Math.floor(Number(maxUses));
    if (!Number.isFinite(max) || max < 1 || max > 100000) {
      res.status(400).json({ error: 'সর্বোচ্চ ব্যবহারকারী সংখ্যা কমপক্ষে ১ হতে হবে।' });
      return;
    }

    const days = Number(expireDays);
    const expiresAt =
      Number.isFinite(days) && days > 0
        ? Date.now() + Math.min(3650, days) * 24 * 60 * 60 * 1000
        : 0;

    store.counters.redeemCodeId += 1;
    const item: DbRedeemCode = {
      id: store.counters.redeemCodeId,
      code: finalCode,
      coins_reward: coins,
      max_uses: max,
      used_user_ids: [],
      status: 'active',
      created_at: Date.now(),
      expires_at: expiresAt,
    };

    store.redeem_codes.push(item);
    saveDatabase();
    res.status(201).json({ redeemCode: item });
  });

  app.patch('/api/admin/redeem-codes/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const item = store.redeem_codes.find((r) => r.id === id);
    if (!item) {
      res.status(404).json({ error: 'রিডিম কোড পাওয়া যায়নি।' });
      return;
    }

    const { status, maxUses, coinsReward } = req.body as {
      status?: unknown;
      maxUses?: unknown;
      coinsReward?: unknown;
    };

    if (status === 'active' || status === 'paused') {
      item.status = status;
    }
    if (typeof maxUses === 'number' && Number.isFinite(maxUses) && maxUses >= 1) {
      item.max_uses = Math.min(100000, Math.floor(maxUses));
    }
    if (typeof coinsReward === 'number' && Number.isFinite(coinsReward) && coinsReward >= 1) {
      item.coins_reward = Math.min(100000, Math.floor(coinsReward));
    }

    saveDatabase();
    res.json({ redeemCode: item });
  });

  app.delete('/api/admin/redeem-codes/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const idx = store.redeem_codes.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'রিডিম কোড পাওয়া যায়নি।' });
      return;
    }
    store.redeem_codes.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });

  app.post('/api/admin/ads', requireAdmin, (req: AuthenticatedRequest, res) => {
    const admin = req.authUser!;
    const { title, url, durationSeconds, rewardCoins, code, isPinned } = req.body as {
      title?: unknown;
      url?: unknown;
      durationSeconds?: unknown;
      rewardCoins?: unknown;
      code?: unknown;
      isPinned?: unknown;
    };

    if (typeof url !== 'string') {
      res.status(400).json({ error: 'সঠিক এড লিংক দিন।' });
      return;
    }
    const parsed = sanitizeHttpUrl(url);
    if (!parsed.valid) {
      res.status(400).json({ error: 'লিংক অবশ্যই http:// বা https:// হতে হবে।' });
      return;
    }

    const duration = Math.max(5, Math.min(300, Math.floor(Number(durationSeconds) || 15)));
    const reward = Math.max(1, Math.min(10000, Math.floor(Number(rewardCoins) || duration)));
    const cleanTitle =
      typeof title === 'string' && title.trim().length > 0
        ? title.trim().slice(0, 80)
        : parsed.domain;
    const cleanCode =
      typeof code === 'string' && /^[A-Za-z0-9]{2,8}$/.test(code.trim())
        ? code.trim().toUpperCase()
        : generateShortCode(4);

    store.counters.adId += 1;
    const newAd: DbAd = {
      id: store.counters.adId,
      owner_id: admin.id,
      owner_uid: 'ADMN',
      code: cleanCode,
      title: cleanTitle,
      url: parsed.url,
      domain: parsed.domain,
      duration_seconds: duration,
      reward_coins: reward,
      is_admin_ad: true,
      status: 'active',
      views_count: 0,
      boost_expires_at: 0,
      is_pinned: isPinned === true,
      created_at: Date.now(),
    };

    store.ads.push(newAd);
    saveDatabase();
    res.status(201).json({ ad: newAd });
  });

  app.patch('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId);
    if (!ad) {
      res.status(404).json({ error: 'এড পাওয়া যায়নি।' });
      return;
    }

    const { status, durationSeconds, rewardCoins, title, boostHours, clearBoost, isPinned } =
      req.body as {
        status?: unknown;
        durationSeconds?: unknown;
        rewardCoins?: unknown;
        title?: unknown;
        boostHours?: unknown;
        clearBoost?: unknown;
        isPinned?: unknown;
      };

    if (status === 'active' || status === 'paused') {
      ad.status = status;
    }
    if (durationSeconds !== undefined) {
      const dur = Math.max(5, Math.min(300, Math.floor(Number(durationSeconds) || ad.duration_seconds)));
      ad.duration_seconds = dur;
    }
    if (rewardCoins !== undefined) {
      ad.reward_coins = Math.max(1, Math.min(10000, Math.floor(Number(rewardCoins) || ad.reward_coins)));
    }
    if (typeof title === 'string' && title.trim().length > 0) {
      ad.title = title.trim().slice(0, 80);
    }
    if (clearBoost === true) {
      ad.boost_expires_at = 0;
    } else if (typeof boostHours === 'number' && Number.isFinite(boostHours) && boostHours > 0) {
      const base = Math.max(Date.now(), ad.boost_expires_at || 0);
      ad.boost_expires_at = base + Math.min(720, boostHours) * 60 * 60 * 1000;
    }
    if (typeof isPinned === 'boolean') {
      ad.is_pinned = isPinned;
    }

    saveDatabase();
    res.json({ ad });
  });

  app.delete('/api/admin/ads/:id', requireAdmin, (req, res) => {
    const adId = Number.parseInt(String(req.params.id), 10);
    const idx = store.ads.findIndex((a) => a.id === adId);
    if (idx === -1) {
      res.status(404).json({ error: 'এড পাওয়া যায়নি।' });
      return;
    }
    store.ads.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });

  app.patch('/api/admin/users/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = Number.parseInt(String(req.params.id), 10);
    const target = store.users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'ইউজার পাওয়া যায়নি।' });
      return;
    }

    const { coinsDelta, setCoins, addAutoPlayDays, setAutoPlayDays, clearAutoPlay, status, role } = req.body as {
      coinsDelta?: unknown;
      setCoins?: unknown;
      addAutoPlayDays?: unknown;
      setAutoPlayDays?: unknown;
      clearAutoPlay?: unknown;
      status?: unknown;
      role?: unknown;
    };

    if (typeof coinsDelta === 'number' && Number.isFinite(coinsDelta)) {
      target.coins = Math.max(0, Math.round(target.coins + coinsDelta));
    }
    if (typeof setCoins === 'number' && Number.isFinite(setCoins)) {
      target.coins = Math.max(0, Math.round(setCoins));
    }
    if (typeof setAutoPlayDays === 'number' && Number.isFinite(setAutoPlayDays) && setAutoPlayDays > 0) {
      const days = Math.min(3650, Math.max(1, Math.round(setAutoPlayDays)));
      target.auto_play_expires_at = Date.now() + days * 24 * 60 * 60 * 1000;
      pushNotification(
        target.id,
        'অটো-প্লে চালু হয়েছে!',
        `অ্যাডমিন আপনার একাউন্টে ${days} দিনের অটো-প্লে চালু করেছেন।`,
        'system'
      );
    } else if (typeof addAutoPlayDays === 'number' && Number.isFinite(addAutoPlayDays) && addAutoPlayDays > 0) {
      const days = Math.min(3650, Math.max(1, Math.round(addAutoPlayDays)));
      const base = Math.max(Date.now(), target.auto_play_expires_at || 0);
      target.auto_play_expires_at = base + days * 24 * 60 * 60 * 1000;
      pushNotification(
        target.id,
        'অটো-প্লে চালু হয়েছে!',
        `অ্যাডমিন আপনার একাউন্টে ${days} দিনের অটো-প্লে চালু করেছেন।`,
        'system'
      );
    }
    if (clearAutoPlay === true) {
      target.auto_play_expires_at = 0;
      pushNotification(
        target.id,
        'অটো-প্লে বন্ধ হয়েছে',
        'অ্যাডমিন আপনার একাউন্টের অটো-প্লে সুবিধা বন্ধ করেছেন।',
        'system'
      );
    }
    if (status === 'active' || status === 'banned') {
      if (target.id === req.authUser!.id && status === 'banned') {
        res.status(400).json({ error: 'নিজের এডমিন একাউন্ট ব্যান করা যাবে না।' });
        return;
      }
      target.status = status;
    }
    if (role === 'user' || role === 'admin') {
      if (target.id === req.authUser!.id && role === 'user') {
        res.status(400).json({ error: 'নিজের অ্যাডমিন রোল রিমুভ করা যাবে না।' });
        return;
      }
      target.role = role;
    }

    saveDatabase();
    res.json({ user: sanitizeUser(target) });
  });

  app.post('/api/admin/withdrawals/:id/process', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const withdrawal = store.withdrawals.find((w) => w.id === id);
    if (!withdrawal) {
      res.status(404).json({ error: 'উইথড্র রিকুয়েস্ট পাওয়া যায়নি।' });
      return;
    }
    if (withdrawal.status !== 'pending') {
      res.status(400).json({ error: 'এই রিকুয়েস্ট ইতিমধ্যে প্রসেস করা হয়েছে।' });
      return;
    }

    const { action, adminNote } = req.body as { action?: unknown; adminNote?: unknown };
    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ error: 'সঠিক অ্যাকশন দিন।' });
      return;
    }

    withdrawal.status = action === 'approve' ? 'approved' : 'rejected';
    withdrawal.admin_note =
      typeof adminNote === 'string' ? adminNote.trim().slice(0, 160) : '';
    withdrawal.processed_at = Date.now();

    if (action === 'reject') {
      const user = store.users.find((u) => u.id === withdrawal.user_id);
      if (user) {
        user.coins += withdrawal.coins_amount;
      }
      pushNotification(
        withdrawal.user_id,
        'উইথড্র বাতিল হয়েছে',
        `আপনার ৳${withdrawal.bdt_amount} (${withdrawal.gateway}) উইথড্র বাতিল করে ${withdrawal.coins_amount} কয়েন ফেরত দেওয়া হয়েছে।`,
        'withdrawal'
      );
    } else {
      pushNotification(
        withdrawal.user_id,
        'উইথড্র সম্পন্ন হয়েছে!',
        `আপনার ৳${withdrawal.bdt_amount} (${withdrawal.gateway}: ${withdrawal.account_number}) পেমেন্ট অ্যাপ্রুভ করা হয়েছে।`,
        'withdrawal'
      );
    }

    saveDatabase();
    res.json({ withdrawal });
  });

  app.post('/api/admin/payments/:id/process', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const payment = store.payments.find((p) => p.id === id);
    if (!payment) {
      res.status(404).json({ error: 'পেমেন্ট রিকুয়েস্ট পাওয়া যায়নি।' });
      return;
    }
    if (payment.status !== 'pending') {
      res.status(400).json({ error: 'এই পেমেন্ট ইতিমধ্যে প্রসেস করা হয়েছে।' });
      return;
    }

    const { action, adminNote } = req.body as { action?: unknown; adminNote?: unknown };
    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ error: 'সঠিক অ্যাকশন দিন।' });
      return;
    }

    payment.status = action === 'approve' ? 'approved' : 'rejected';
    payment.admin_note =
      typeof adminNote === 'string' ? adminNote.trim().slice(0, 160) : '';
    payment.processed_at = Date.now();

    if (action === 'approve') {
      const user = store.users.find((u) => u.id === payment.user_id);
      if (user) {
        if (payment.type === 'recharge') {
          user.coins += payment.coins_amount;
          pushNotification(
            user.id,
            'রিচার্জ সফল হয়েছে!',
            `আপনার ৳${payment.bdt_amount} রিচার্জ অ্যাপ্রুভ হয়ে +${payment.coins_amount} কয়েন যোগ হয়েছে।`,
            'payment'
          );
        } else if (payment.type === 'subscription') {
          const base = Math.max(Date.now(), user.auto_play_expires_at || 0);
          user.auto_play_expires_at = base + payment.plan_days * 24 * 60 * 60 * 1000;
          pushNotification(
            user.id,
            'অটো-প্লে চালু হয়েছে!',
            `আপনার ${payment.plan_days} দিনের অটো-প্লে সাবস্ক্রিপশন অ্যাপ্রুভ করা হয়েছে।`,
            'payment'
          );
        }
      }
    } else {
      pushNotification(
        payment.user_id,
        'পেমেন্ট রিকুয়েস্ট বাতিল',
        `আপনার ৳${payment.bdt_amount} (${payment.trx_id}) পেমেন্ট যাচাই করা যায়নি।`,
        'payment'
      );
    }

    saveDatabase();
    res.json({ payment });
  });

  app.post('/api/admin/broadcast', requireAdmin, (req, res) => {
    const { title, message } = req.body as { title?: unknown; message?: unknown };
    if (
      typeof title !== 'string' ||
      title.trim().length < 2 ||
      typeof message !== 'string' ||
      message.trim().length < 2
    ) {
      res.status(400).json({ error: 'নোটিফিকেশনের শিরোনাম এবং বার্তা সঠিকভাবে দিন।' });
      return;
    }
    const cleanTitle = title.trim().slice(0, 80);
    const cleanMsg = message.trim().slice(0, 240);
    let sentCount = 0;
    for (const u of store.users) {
      if (u.status === 'active') {
        pushNotification(u.id, cleanTitle, cleanMsg, 'system');
        sentCount += 1;
      }
    }
    saveDatabase();
    res.json({ sentCount });
  });

  // Admin Special Tasks Management
  app.post('/api/admin/tasks', requireAdmin, (req, res) => {
    const { title, description, url, platform, rewardCoins } = req.body as {
      title?: unknown;
      description?: unknown;
      url?: unknown;
      platform?: unknown;
      rewardCoins?: unknown;
    };

    if (typeof title !== 'string' || title.trim().length < 2) {
      res.status(400).json({ error: 'টাস্কের শিরোনাম দিন।' });
      return;
    }
    if (typeof url !== 'string') {
      res.status(400).json({ error: 'সঠিক লিংক দিন।' });
      return;
    }
    const parsedUrl = sanitizeHttpUrl(url);
    if (!parsedUrl.valid) {
      res.status(400).json({ error: 'লিংক অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।' });
      return;
    }

    const validPlatforms = ['telegram', 'youtube', 'website', 'social'] as const;
    const cleanPlatform = validPlatforms.includes(platform as (typeof validPlatforms)[number])
      ? (platform as DbSpecialTask['platform'])
      : 'website';
    const reward = Math.max(1, Math.min(100000, Math.floor(Number(rewardCoins) || 25)));

    store.counters.taskId += 1;
    const task: DbSpecialTask = {
      id: store.counters.taskId,
      title: title.trim().slice(0, 80),
      description:
        typeof description === 'string' && description.trim().length > 0
          ? description.trim().slice(0, 200)
          : parsedUrl.domain,
      url: parsedUrl.url,
      platform: cleanPlatform,
      reward_coins: reward,
      completed_user_ids: [],
      status: 'active',
      created_at: Date.now(),
    };
    store.special_tasks.push(task);
    saveDatabase();
    res.status(201).json({ task });
  });

  app.patch('/api/admin/tasks/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === id);
    if (!task) {
      res.status(404).json({ error: 'টাস্কটি পাওয়া যায়নি।' });
      return;
    }
    const { status, rewardCoins, title } = req.body as {
      status?: unknown;
      rewardCoins?: unknown;
      title?: unknown;
    };
    if (status === 'active' || status === 'paused') {
      task.status = status;
    }
    if (typeof rewardCoins === 'number' && Number.isFinite(rewardCoins) && rewardCoins >= 1) {
      task.reward_coins = Math.min(100000, Math.floor(rewardCoins));
    }
    if (typeof title === 'string' && title.trim().length >= 2) {
      task.title = title.trim().slice(0, 80);
    }
    saveDatabase();
    res.json({ task });
  });

  app.delete('/api/admin/tasks/:id', requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const idx = store.special_tasks.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'টাস্কটি পাওয়া যায়নি।' });
      return;
    }
    store.special_tasks.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });

  app.post('/api/admin/weekly-prizes/award-now', requireAdmin, (_req, res) => {
    const { week } = getDhakaDateInfo();
    if (store.settings.weekly_prize_enabled === 'false') {
      res.status(400).json({ error: 'সাপ্তাহিক পুরস্কার সিস্টেম বর্তমানে বন্ধ রয়েছে।' });
      return;
    }
    if (store.weekly_prize_history.some((h) => h.week === week)) {
      res.status(400).json({ error: `এই সপ্তাহের (${week}) পুরস্কার ইতিমধ্যে বিতরণ করা হয়েছে।` });
      return;
    }
    const record = awardWeeklyPrizesForWeek(week, true);
    if (!record) {
      res.status(400).json({ error: 'এই সপ্তাহে পুরস্কার দেওয়ার মতো কোনো সক্রিয় আয়কারী পাওয়া যায়নি।' });
      return;
    }
    res.json({ record });
  });

  app.post('/api/admin/happy-hour', requireAdmin, (req, res) => {
    const { hours, multiplier } = req.body as { hours?: unknown; multiplier?: unknown };
    const cleanHours = Number(hours) || 0;
    const cleanMult = Math.max(1.5, Math.min(5, Number(multiplier) || 2));

    if (cleanHours <= 0) {
      store.settings.happy_hour_ends_at = '0';
      saveDatabase();
      res.json({ settings: store.settings, active: false });
      return;
    }

    const cappedHours = Math.min(72, cleanHours);
    const endsAt = Date.now() + Math.round(cappedHours * 60 * 60 * 1000);
    store.settings.happy_hour_multiplier = String(cleanMult);
    store.settings.happy_hour_ends_at = String(endsAt);

    for (const u of store.users) {
      if (u.status === 'active') {
        pushNotification(
          u.id,
          `হ্যাপি আওয়ার ${cleanMult}x চালু!`,
          `আগামী ${cappedHours} ঘন্টা সব এড দেখলেই পাবেন ${cleanMult}x কয়েন বোনাস!`,
          'reward'
        );
      }
    }
    saveDatabase();
    res.json({ settings: store.settings, active: true, endsAt, multiplier: cleanMult });
  });

  app.post('/api/admin/raffle/draw', requireAdmin, (_req, res) => {
    const round = getOrCreateOpenRaffleRound();
    if (round.total_tickets < 1 || round.tickets.length === 0) {
      res.status(400).json({ error: 'এখনো কেউ এই রাউন্ডের লটারি টিকিট কেনেনি।' });
      return;
    }

    let roll = crypto.randomInt(0, round.total_tickets);
    let winningTicket = round.tickets[0];
    for (const entry of round.tickets) {
      if (roll < entry.count) {
        winningTicket = entry;
        break;
      }
      roll -= entry.count;
    }

    const prizeCoins = computeRaffleJackpot(round);
    const winner = store.users.find((u) => u.id === winningTicket.user_id);
    if (winner) {
      rolloverUserPeriods(winner);
      winner.coins += prizeCoins;
      winner.daily_coins_earned += prizeCoins;
      winner.weekly_coins_earned = (winner.weekly_coins_earned ?? 0) + prizeCoins;
      winner.monthly_coins_earned += prizeCoins;
      winner.xp = (winner.xp ?? 0) + 100;
    }

    round.status = 'drawn';
    round.drawn_at = Date.now();
    round.winner_uid = winningTicket.uid;
    round.winner_name = winningTicket.name;
    round.winner_prize = prizeCoins;

    for (const u of store.users) {
      if (u.status === 'active') {
        pushNotification(
          u.id,
          winner && u.id === winner.id ? 'অভিনন্দন! আপনি জ্যাকপট জিতেছেন!' : 'র‍্যাফেল জ্যাকপট রেজাল্ট!',
          winner && u.id === winner.id
            ? `"${round.title}" লটারি ড্র-তে আপনি +${prizeCoins} জ্যাকপট কয়েন জিতেছেন!`
            : `"${round.title}" জ্যাকপট (${prizeCoins} কয়েন) জিতেছেন ${winningTicket.name} (${winningTicket.uid})!`,
          'reward'
        );
      }
    }

    const nextRound = getOrCreateOpenRaffleRound();
    saveDatabase();

    res.json({
      drawnRound: sanitizeRaffleRound(round),
      activeRaffle: sanitizeRaffleRound(nextRound),
    });
  });

  app.post('/api/admin/change-password', requireAdmin, sensitiveActionLimiter, (req: AuthenticatedRequest, res) => {
    const admin = req.authUser!;
    const { currentPassword, newPassword, newEmail } = req.body as {
      currentPassword?: unknown;
      newPassword?: unknown;
      newEmail?: unknown;
    };

    if (typeof currentPassword !== 'string' || !verifyPassword(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়।' });
      return;
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' });
      return;
    }

    if (typeof newEmail === 'string' && newEmail.trim().length > 0) {
      const cleanEmail = newEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
        res.status(400).json({ error: 'সঠিক ইমেইল অ্যাড্রেস দিন।' });
        return;
      }
      const conflict = store.users.find((u) => u.email === cleanEmail && u.id !== admin.id);
      if (conflict) {
        res.status(409).json({ error: 'এই ইমেইল অন্য একাউন্টে ব্যবহৃত হচ্ছে।' });
        return;
      }
      admin.email = cleanEmail;
    }

    admin.password_hash = hashPassword(newPassword);
    saveDatabase();
    res.json({ user: sanitizeUser(admin) });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const incoming = req.body as Partial<AppSettings>;
    const allowedKeys: (keyof AppSettings)[] = [
      'bkash_number',
      'nagad_number',
      'coins_per_10_bdt',
      'min_withdraw_coins',
      'owner_view_cost_coins',
      'welcome_bonus_coins',
      'require_min_5_links',
      'auto_play_enabled',
      'plan_1_days',
      'plan_2_days',
      'plan_3_days',
      'plan_7d_bdt',
      'plan_15d_bdt',
      'plan_30d_bdt',
      'plan_1_coins',
      'plan_2_coins',
      'plan_3_coins',
      'allow_coin_subscription',
      'referral_signup_bonus_coins',
      'referral_commission_percent',
      'daily_checkin_coins',
      'daily_mission_target_ads',
      'daily_mission_reward_coins',
      'hourly_max_clicks',
      'ad_cooldown_minutes',
      'require_ad_click',
      'reward_10s_coins',
      'reward_15s_coins',
      'reward_20s_coins',
      'reward_30s_coins',
      'reward_45s_coins',
      'reward_60s_coins',
      'cost_10s_coins',
      'cost_15s_coins',
      'cost_20s_coins',
      'cost_30s_coins',
      'cost_45s_coins',
      'cost_60s_coins',
      'boost_cost_coins',
      'boost_duration_hours',
      'vip_bronze_fee_pct',
      'vip_silver_ads',
      'vip_silver_refs',
      'vip_silver_bonus_pct',
      'vip_silver_fee_pct',
      'vip_gold_ads',
      'vip_gold_refs',
      'vip_gold_bonus_pct',
      'vip_gold_fee_pct',
      'prevent_same_ip_device_referral',
      'site_notice_text',
      'spin_enabled',
      'spin_daily_free',
      'spin_ads_per_ticket',
      'mystery_box_enabled',
      'mystery_box_cooldown_minutes',
      'mystery_box_min_coins',
      'mystery_box_max_coins',
      'weekly_prize_enabled',
      'weekly_prize_1_coins',
      'weekly_prize_2_coins',
      'weekly_prize_3_coins',
      'happy_hour_multiplier',
      'happy_hour_ends_at',
      'raffle_enabled',
      'raffle_ticket_cost',
      'raffle_base_pool',
      'raffle_house_cut_pct',
      'raffle_max_tickets_per_user',
      'quiz_enabled',
      'quiz_daily_limit',
      'quiz_reward_coins',
      'tap_game_enabled',
      'tap_game_cooldown_minutes',
      'tap_game_max_coins',
      'maintenance_mode',
      'maintenance_message',
      'popup_enabled',
      'popup_interval_minutes',
      'popup_title',
      'popup_message',
      'popup_cta_text',
      'apk_download_url',
    ];

    for (const key of allowedKeys) {
      if (typeof incoming[key] === 'string') {
        const limit =
          key === 'site_notice_text' ||
          key === 'maintenance_message' ||
          key === 'popup_message' ||
          key === 'apk_download_url'
            ? 320
            : 80;
        const val = incoming[key].trim().slice(0, limit);
        if (key === 'apk_download_url') {
          if (val === '' || /^https?:\/\//i.test(val) || val.startsWith('/')) {
            store.settings[key] = val;
          }
        } else {
          store.settings[key] = val;
        }
      }
    }

    store.settings.allow_coin_subscription = 'false';

    saveDatabase();
    res.json({ settings: store.settings });
  });

  // Always return JSON 404 for unknown /api routes instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Serve Vite middleware in development, or static dist/ (or cpanel_dist/) in production (including cPanel)
  const candidateDistPaths = [
    path.resolve(appRoot, 'dist'),
    path.resolve(appRoot, 'cpanel_dist'),
    path.resolve(process.cwd(), 'dist'),
    path.resolve(process.cwd(), 'cpanel_dist'),
  ];
  const distPath =
    candidateDistPaths.find((p) => fs.existsSync(path.join(p, 'index.html'))) ||
    candidateDistPaths[0];
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (fs.existsSync(path.join(distPath, 'index.html')) &&
      process.env.VITE_DEV !== 'true' &&
      process.argv[1]?.endsWith('server.ts') === false);

  const httpServer = http.createServer(app);

  if (!isProd && process.env.NODE_ENV !== 'production') {
    app.get('/manifest.webmanifest', (_req, res) => {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        name: '19-20 Ad mining',
        short_name: '19-20 Mining',
        description:
          'Adsterra link exchange, timed ad viewing for coins, paid auto-play mining & bKash/Nagad rewards.',
        start_url: '/',
        display: 'standalone',
        display_override: ['standalone', 'minimal-ui'],
        background_color: '#0E1628',
        theme_color: '#0E1628',
        lang: 'en',
        scope: '/',
        id: '/',
        orientation: 'portrait',
        prefer_related_applications: false,
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      });
    });

    app.get('/sw.js', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(
        `self.addEventListener('install', () => { self.skipWaiting(); });\n` +
          `self.addEventListener('activate', (event) => {\n` +
          `  event.waitUntil(\n` +
          `    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())\n` +
          `  );\n` +
          `});\n` +
          `self.addEventListener('fetch', () => {});\n`
      );
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith(`${path.sep}index.html`) ||
            filePath.endsWith(`${path.sep}sw.js`) ||
            filePath.endsWith(`${path.sep}manifest.webmanifest`)
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        },
      })
    );
    app.use('/assets', (_req, res) => {
      res.status(404).type('text/plain').send('Asset not found');
    });
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (!fs.existsSync(indexFile)) {
        res
          .status(500)
          .type('text/plain')
          .send('Frontend build not found (dist/index.html missing). Run npm run build.');
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(indexFile);
    });
  }

  const onListen = () => {
    console.log(`AdMint server running on http://0.0.0.0:${PORT}`);
  };
  if (typeof PORT === 'number') {
    httpServer.listen(PORT, '0.0.0.0', onListen);
  } else {
    httpServer.listen(PORT, onListen);
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
