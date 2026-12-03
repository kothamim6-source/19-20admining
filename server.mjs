// server.ts
import "dotenv/config";
import crypto from "node:crypto";
import fs2 from "node:fs";
import http from "node:http";
import path2 from "node:path";
import express from "express";

// server/db.ts
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
function resolveAppRoot() {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, "package.json")) || fs.existsSync(path.join(cwd, "dist")) || fs.existsSync(path.join(cwd, "cpanel_dist"))) {
    return cwd;
  }
  try {
    const thisFile = fileURLToPath(import.meta.url);
    const thisDir = path.dirname(thisFile);
    if (fs.existsSync(path.join(thisDir, "package.json")) || fs.existsSync(path.join(thisDir, "dist")) || fs.existsSync(path.join(thisDir, "cpanel_dist"))) {
      return thisDir;
    }
    const parentDir = path.dirname(thisDir);
    if (fs.existsSync(path.join(parentDir, "package.json")) || fs.existsSync(path.join(parentDir, "dist")) || fs.existsSync(path.join(parentDir, "cpanel_dist"))) {
      return parentDir;
    }
    return thisDir;
  } catch {
    return cwd;
  }
}
var appRoot = resolveAppRoot();
var dataDir = path.resolve(appRoot, "data");
var legacyJsonFile = path.join(dataDir, "admint-db.json");
var sqliteFile = path.join(dataDir, "admint.db");
var defaultSettings = {
  bkash_number: "01700000000",
  nagad_number: "01800000000",
  coins_per_10_bdt: "100",
  min_withdraw_coins: "500",
  owner_view_cost_coins: "5",
  welcome_bonus_coins: "50",
  require_min_5_links: "false",
  auto_play_enabled: "true",
  plan_1_days: "7",
  plan_2_days: "15",
  plan_3_days: "30",
  plan_7d_bdt: "150",
  plan_15d_bdt: "280",
  plan_30d_bdt: "500",
  plan_1_coins: "0",
  plan_2_coins: "0",
  plan_3_coins: "0",
  allow_coin_subscription: "true",
  referral_signup_bonus_coins: "25",
  referral_commission_percent: "10",
  daily_checkin_coins: "20",
  daily_mission_target_ads: "20",
  daily_mission_reward_coins: "100",
  hourly_max_clicks: "15",
  ad_cooldown_minutes: "60",
  require_ad_click: "true",
  reward_10s_coins: "10",
  reward_15s_coins: "15",
  reward_20s_coins: "20",
  reward_30s_coins: "30",
  reward_45s_coins: "45",
  reward_60s_coins: "60",
  cost_10s_coins: "5",
  cost_15s_coins: "8",
  cost_20s_coins: "12",
  cost_30s_coins: "18",
  cost_45s_coins: "25",
  cost_60s_coins: "35",
  boost_cost_coins: "50",
  boost_duration_hours: "6",
  vip_bronze_fee_pct: "5",
  vip_silver_ads: "50",
  vip_silver_refs: "3",
  vip_silver_bonus_pct: "10",
  vip_silver_fee_pct: "2",
  vip_gold_ads: "200",
  vip_gold_refs: "10",
  vip_gold_bonus_pct: "20",
  vip_gold_fee_pct: "0",
  prevent_same_ip_device_referral: "true",
  site_notice_text: "",
  spin_enabled: "true",
  spin_daily_free: "1",
  spin_ads_per_ticket: "10",
  mystery_box_enabled: "true",
  mystery_box_cooldown_minutes: "120",
  mystery_box_min_coins: "5",
  mystery_box_max_coins: "30",
  weekly_prize_enabled: "true",
  weekly_prize_1_coins: "200",
  weekly_prize_2_coins: "100",
  weekly_prize_3_coins: "50",
  happy_hour_multiplier: "2",
  happy_hour_ends_at: "0",
  raffle_enabled: "true",
  raffle_ticket_cost: "10",
  raffle_base_pool: "50",
  raffle_house_cut_pct: "20",
  raffle_max_tickets_per_user: "20",
  quiz_enabled: "true",
  quiz_daily_limit: "3",
  quiz_reward_coins: "10",
  tap_game_enabled: "true",
  tap_game_cooldown_minutes: "120",
  tap_game_max_coins: "20",
  maintenance_mode: "false",
  maintenance_message: "\u09B8\u09BE\u0987\u099F \u0986\u09AA\u09A1\u09C7\u099F \u0993 \u09AE\u09C7\u0987\u09A8\u099F\u09C7\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09B8\u09C7\u09B0 \u0995\u09BE\u099C \u099A\u09B2\u099B\u09C7\u0964 \u0995\u09BF\u099B\u09C1\u0995\u09CD\u09B7\u09A3 \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964",
  popup_enabled: "false",
  popup_title: "\u09B8\u09CD\u09AA\u09C7\u09B6\u09BE\u09B2 \u09AC\u09CB\u09A8\u09BE\u09B8 \u0985\u09AB\u09BE\u09B0!",
  popup_message: "\u0986\u099C \u09AC\u09C7\u09B6\u09BF \u09AC\u09C7\u09B6\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8 \u0986\u09B0 \u09B2\u09BE\u0995\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8, \u099F\u09CD\u09B0\u09C7\u099C\u09BE\u09B0 \u09AC\u0995\u09CD\u09B8 \u0993 \u09B0\u200D\u09CD\u09AF\u09BE\u09AB\u09C7\u09B2 \u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F \u09A5\u09C7\u0995\u09C7 \u09AC\u09BE\u09DC\u09A4\u09BF \u0995\u09DF\u09C7\u09A8 \u099C\u09BF\u09A4\u09C7 \u09A8\u09BF\u09A8!",
  popup_cta_text: "\u098F\u09A1 \u09A6\u09C7\u0996\u09BE \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09C1\u09A8"
};
function createInitialState() {
  const now = Date.now();
  return {
    counters: {
      userId: 0,
      adId: 5,
      withdrawalId: 0,
      paymentId: 0,
      redeemCodeId: 0,
      notificationId: 0,
      taskId: 0,
      raffleId: 0
    },
    users: [],
    ads: [
      {
        id: 1,
        owner_id: null,
        owner_uid: "ADMN",
        code: "EFEG",
        title: "Featured Partner Offer",
        url: "https://example.com/?ad=efeg",
        domain: "wwp.giriucat.com",
        duration_seconds: 10,
        reward_coins: 10,
        is_admin_ad: true,
        status: "active",
        views_count: 0,
        boost_expires_at: 0,
        created_at: now
      },
      {
        id: 2,
        owner_id: null,
        owner_uid: "ADMN",
        code: "G8XQ",
        title: "Auction Marketplace Spotlight",
        url: "https://example.com/?ad=g8xq",
        domain: "auctionr.org",
        duration_seconds: 15,
        reward_coins: 15,
        is_admin_ad: true,
        status: "active",
        views_count: 0,
        boost_expires_at: 0,
        created_at: now - 1e3
      },
      {
        id: 3,
        owner_id: null,
        owner_uid: "ADMN",
        code: "XL7L",
        title: "Asia Film Streaming Hub",
        url: "https://example.com/?ad=xl7l",
        domain: "asiafilm.org",
        duration_seconds: 20,
        reward_coins: 20,
        is_admin_ad: true,
        status: "active",
        views_count: 0,
        boost_expires_at: 0,
        created_at: now - 2e3
      },
      {
        id: 4,
        owner_id: null,
        owner_uid: "ADMN",
        code: "8UP9",
        title: "Daily Bonus Deals",
        url: "https://example.com/?ad=8up9",
        domain: "auctionr.org",
        duration_seconds: 30,
        reward_coins: 30,
        is_admin_ad: true,
        status: "active",
        views_count: 0,
        boost_expires_at: 0,
        created_at: now - 3e3
      },
      {
        id: 5,
        owner_id: null,
        owner_uid: "ADMN",
        code: "MSPS",
        title: "Sponsored Tech Showcase",
        url: "https://example.com/?ad=msps",
        domain: "wwp.giriucat.com",
        duration_seconds: 15,
        reward_coins: 15,
        is_admin_ad: true,
        status: "active",
        views_count: 0,
        boost_expires_at: 0,
        created_at: now - 4e3
      }
    ],
    view_sessions: [],
    withdrawals: [],
    payments: [],
    redeem_codes: [],
    notifications: [],
    special_tasks: [],
    weekly_prize_history: [],
    raffles: [],
    settings: { ...defaultSettings }
  };
}
function hydrateState(parsed) {
  const initial = createInitialState();
  const rawUsers = Array.isArray(parsed.users) ? parsed.users : [];
  const hydratedUsers = rawUsers.map((u) => ({
    ...u,
    referred_by_id: u.referred_by_id ?? null,
    referred_by_uid: u.referred_by_uid ?? null,
    referral_count: typeof u.referral_count === "number" ? u.referral_count : 0,
    referral_coins_earned: typeof u.referral_coins_earned === "number" ? u.referral_coins_earned : 0,
    last_checkin_date: typeof u.last_checkin_date === "string" ? u.last_checkin_date : "",
    checkin_streak: typeof u.checkin_streak === "number" ? u.checkin_streak : 0,
    daily_ads_date: typeof u.daily_ads_date === "string" ? u.daily_ads_date : "",
    daily_ads_count: typeof u.daily_ads_count === "number" ? u.daily_ads_count : 0,
    daily_coins_earned: typeof u.daily_coins_earned === "number" ? u.daily_coins_earned : 0,
    daily_mission_claimed: Boolean(u.daily_mission_claimed),
    monthly_ads_month: typeof u.monthly_ads_month === "string" ? u.monthly_ads_month : "",
    monthly_ads_count: typeof u.monthly_ads_count === "number" ? u.monthly_ads_count : 0,
    monthly_coins_earned: typeof u.monthly_coins_earned === "number" ? u.monthly_coins_earned : 0,
    register_ip: typeof u.register_ip === "string" ? u.register_ip : "",
    last_ip: typeof u.last_ip === "string" ? u.last_ip : "",
    device_id: typeof u.device_id === "string" ? u.device_id : "",
    referral_blocked_reason: typeof u.referral_blocked_reason === "string" ? u.referral_blocked_reason : null,
    spin_tickets: typeof u.spin_tickets === "number" ? u.spin_tickets : 0,
    last_free_spin_date: typeof u.last_free_spin_date === "string" ? u.last_free_spin_date : "",
    spin_ads_progress: typeof u.spin_ads_progress === "number" ? u.spin_ads_progress : 0,
    total_spins_used: typeof u.total_spins_used === "number" ? u.total_spins_used : 0,
    claimed_badges: Array.isArray(u.claimed_badges) ? u.claimed_badges : [],
    xp: typeof u.xp === "number" ? u.xp : 0,
    last_mystery_box_at: typeof u.last_mystery_box_at === "number" ? u.last_mystery_box_at : 0,
    weekly_ads_week: typeof u.weekly_ads_week === "string" ? u.weekly_ads_week : "",
    weekly_ads_count: typeof u.weekly_ads_count === "number" ? u.weekly_ads_count : 0,
    weekly_coins_earned: typeof u.weekly_coins_earned === "number" ? u.weekly_coins_earned : 0,
    avatar_id: typeof u.avatar_id === "string" && u.avatar_id ? u.avatar_id : "cyber_miner",
    quiz_date: typeof u.quiz_date === "string" ? u.quiz_date : "",
    quiz_count: typeof u.quiz_count === "number" ? u.quiz_count : 0,
    quiz_answered_ids: Array.isArray(u.quiz_answered_ids) ? u.quiz_answered_ids : [],
    last_tap_game_at: typeof u.last_tap_game_at === "number" ? u.last_tap_game_at : 0
  }));
  const rawAds = Array.isArray(parsed.ads) ? parsed.ads : initial.ads;
  const hydratedAds = rawAds.map((a) => ({
    ...a,
    boost_expires_at: typeof a.boost_expires_at === "number" ? a.boost_expires_at : 0,
    is_pinned: Boolean(a.is_pinned),
    daily_views: a.daily_views && typeof a.daily_views === "object" ? { ...a.daily_views } : {},
    coins_spent_total: typeof a.coins_spent_total === "number" ? a.coins_spent_total : 0
  }));
  const rawSessions = Array.isArray(parsed.view_sessions) ? parsed.view_sessions : [];
  const hydratedSessions = rawSessions.map((s) => ({
    ...s,
    ad_clicked: Boolean(s.ad_clicked)
  }));
  const rawRedeemCodes = Array.isArray(parsed.redeem_codes) ? parsed.redeem_codes : [];
  const hydratedRedeemCodes = rawRedeemCodes.map((r) => ({
    ...r,
    used_user_ids: Array.isArray(r.used_user_ids) ? r.used_user_ids : [],
    expires_at: typeof r.expires_at === "number" ? r.expires_at : 0
  }));
  const rawNotifications = Array.isArray(parsed.notifications) ? parsed.notifications : [];
  const rawTasks = Array.isArray(parsed.special_tasks) ? parsed.special_tasks : [];
  const hydratedTasks = rawTasks.map((t) => ({
    ...t,
    completed_user_ids: Array.isArray(t.completed_user_ids) ? t.completed_user_ids : []
  }));
  const rawPrizeHistory = Array.isArray(parsed.weekly_prize_history) ? parsed.weekly_prize_history : [];
  const rawRaffles = Array.isArray(parsed.raffles) ? parsed.raffles : [];
  const hydratedRaffles = rawRaffles.map((r) => ({
    ...r,
    tickets: Array.isArray(r.tickets) ? r.tickets : [],
    total_tickets: typeof r.total_tickets === "number" ? r.total_tickets : 0
  }));
  return {
    counters: { ...initial.counters, ...parsed.counters || {} },
    users: hydratedUsers,
    ads: hydratedAds,
    view_sessions: hydratedSessions,
    withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
    payments: Array.isArray(parsed.payments) ? parsed.payments : [],
    redeem_codes: hydratedRedeemCodes,
    notifications: rawNotifications,
    special_tasks: hydratedTasks,
    weekly_prize_history: rawPrizeHistory,
    raffles: hydratedRaffles,
    settings: { ...defaultSettings, ...parsed.settings || {} }
  };
}
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}
var sqliteDb = new Database(sqliteFile);
sqliteDb.pragma("journal_mode = WAL");
sqliteDb.pragma("synchronous = NORMAL");
sqliteDb.pragma("busy_timeout = 5000");
sqliteDb.exec(`
  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY,
    uid TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    coins INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_users_uid ON users(uid);
  CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

  CREATE TABLE IF NOT EXISTS ads (
    id INTEGER PRIMARY KEY,
    owner_id INTEGER,
    code TEXT NOT NULL,
    status TEXT NOT NULL,
    is_admin_ad INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ads_status ON ads(status);

  CREATE TABLE IF NOT EXISTS view_sessions (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    ad_id INTEGER NOT NULL,
    started_at INTEGER NOT NULL,
    completed_at INTEGER,
    payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_view_sessions_user_ad ON view_sessions(user_id, ad_id);

  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    status TEXT NOT NULL,
    trx_id TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS redeem_codes (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    is_read INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);

  CREATE TABLE IF NOT EXISTS special_tasks (
    id INTEGER PRIMARY KEY,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS weekly_prize_history (
    week TEXT PRIMARY KEY,
    awarded_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS raffles (
    id INTEGER PRIMARY KEY,
    status TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    payload TEXT NOT NULL
  );
`);
var stmtGetMeta = sqliteDb.prepare("SELECT value FROM meta WHERE key = ?");
var stmtUpsertMeta = sqliteDb.prepare(
  "INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
);
var stmtClearSettings = sqliteDb.prepare("DELETE FROM settings");
var stmtInsertSetting = sqliteDb.prepare(
  "INSERT INTO settings (key, value) VALUES (?, ?)"
);
var stmtClearUsers = sqliteDb.prepare("DELETE FROM users");
var stmtInsertUser = sqliteDb.prepare(
  "INSERT INTO users (id, uid, email, role, status, coins, created_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
);
var stmtClearAds = sqliteDb.prepare("DELETE FROM ads");
var stmtInsertAd = sqliteDb.prepare(
  "INSERT INTO ads (id, owner_id, code, status, is_admin_ad, created_at, payload) VALUES (?, ?, ?, ?, ?, ?, ?)"
);
var stmtClearSessions = sqliteDb.prepare("DELETE FROM view_sessions");
var stmtInsertSession = sqliteDb.prepare(
  "INSERT INTO view_sessions (id, user_id, ad_id, started_at, completed_at, payload) VALUES (?, ?, ?, ?, ?, ?)"
);
var stmtClearWithdrawals = sqliteDb.prepare("DELETE FROM withdrawals");
var stmtInsertWithdrawal = sqliteDb.prepare(
  "INSERT INTO withdrawals (id, user_id, status, created_at, payload) VALUES (?, ?, ?, ?, ?)"
);
var stmtClearPayments = sqliteDb.prepare("DELETE FROM payments");
var stmtInsertPayment = sqliteDb.prepare(
  "INSERT INTO payments (id, user_id, status, trx_id, created_at, payload) VALUES (?, ?, ?, ?, ?, ?)"
);
var stmtClearRedeemCodes = sqliteDb.prepare("DELETE FROM redeem_codes");
var stmtInsertRedeemCode = sqliteDb.prepare(
  "INSERT INTO redeem_codes (id, code, status, created_at, payload) VALUES (?, ?, ?, ?, ?)"
);
var stmtClearNotifications = sqliteDb.prepare("DELETE FROM notifications");
var stmtInsertNotification = sqliteDb.prepare(
  "INSERT INTO notifications (id, user_id, is_read, created_at, payload) VALUES (?, ?, ?, ?, ?)"
);
var stmtClearSpecialTasks = sqliteDb.prepare("DELETE FROM special_tasks");
var stmtInsertSpecialTask = sqliteDb.prepare(
  "INSERT INTO special_tasks (id, status, created_at, payload) VALUES (?, ?, ?, ?)"
);
var stmtClearWeeklyHistory = sqliteDb.prepare("DELETE FROM weekly_prize_history");
var stmtInsertWeeklyHistory = sqliteDb.prepare(
  "INSERT INTO weekly_prize_history (week, awarded_at, payload) VALUES (?, ?, ?)"
);
var stmtClearRaffles = sqliteDb.prepare("DELETE FROM raffles");
var stmtInsertRaffle = sqliteDb.prepare(
  "INSERT INTO raffles (id, status, created_at, payload) VALUES (?, ?, ?, ?)"
);
var persistStateTx = sqliteDb.transaction((state) => {
  stmtUpsertMeta.run("counters", JSON.stringify(state.counters));
  stmtClearSettings.run();
  for (const [k, v] of Object.entries(state.settings)) {
    stmtInsertSetting.run(k, String(v ?? ""));
  }
  stmtClearUsers.run();
  for (const u of state.users) {
    stmtInsertUser.run(
      u.id,
      u.uid,
      u.email,
      u.role,
      u.status,
      Math.trunc(u.coins),
      u.created_at,
      JSON.stringify(u)
    );
  }
  stmtClearAds.run();
  for (const a of state.ads) {
    stmtInsertAd.run(
      a.id,
      a.owner_id,
      a.code,
      a.status,
      a.is_admin_ad ? 1 : 0,
      a.created_at,
      JSON.stringify(a)
    );
  }
  stmtClearSessions.run();
  for (const s of state.view_sessions) {
    stmtInsertSession.run(s.id, s.user_id, s.ad_id, s.started_at, s.completed_at, JSON.stringify(s));
  }
  stmtClearWithdrawals.run();
  for (const w of state.withdrawals) {
    stmtInsertWithdrawal.run(w.id, w.user_id, w.status, w.created_at, JSON.stringify(w));
  }
  stmtClearPayments.run();
  for (const p of state.payments) {
    stmtInsertPayment.run(p.id, p.user_id, p.status, p.trx_id, p.created_at, JSON.stringify(p));
  }
  stmtClearRedeemCodes.run();
  for (const r of state.redeem_codes) {
    stmtInsertRedeemCode.run(r.id, r.code, r.status, r.created_at, JSON.stringify(r));
  }
  stmtClearNotifications.run();
  for (const n of state.notifications) {
    stmtInsertNotification.run(n.id, n.user_id, n.read ? 1 : 0, n.created_at, JSON.stringify(n));
  }
  stmtClearSpecialTasks.run();
  for (const t of state.special_tasks) {
    stmtInsertSpecialTask.run(t.id, t.status, t.created_at, JSON.stringify(t));
  }
  stmtClearWeeklyHistory.run();
  for (const w of state.weekly_prize_history) {
    stmtInsertWeeklyHistory.run(w.week, w.awarded_at, JSON.stringify(w));
  }
  stmtClearRaffles.run();
  for (const r of state.raffles) {
    stmtInsertRaffle.run(r.id, r.status, r.created_at, JSON.stringify(r));
  }
});
function readAllPayloads(tableName) {
  const rows = sqliteDb.prepare(`SELECT payload FROM ${tableName}`).all();
  const out = [];
  for (const row of rows) {
    try {
      out.push(JSON.parse(row.payload));
    } catch {
    }
  }
  return out;
}
function loadDatabase() {
  const initializedRow = stmtGetMeta.get("db_initialized");
  if (!initializedRow) {
    if (fs.existsSync(legacyJsonFile)) {
      try {
        const raw = fs.readFileSync(legacyJsonFile, "utf-8");
        const parsed = JSON.parse(raw);
        const migrated = hydrateState(parsed);
        persistStateTx(migrated);
        stmtUpsertMeta.run("db_initialized", "1");
        stmtUpsertMeta.run("migrated_from_json_at", String(Date.now()));
        const backupFile = `${legacyJsonFile}.bak`;
        if (!fs.existsSync(backupFile)) {
          try {
            fs.copyFileSync(legacyJsonFile, backupFile);
          } catch {
          }
        }
        return migrated;
      } catch (err) {
        console.error("Legacy JSON migration failed, initializing fresh SQLite database:", err);
      }
    }
    const initial = createInitialState();
    persistStateTx(initial);
    stmtUpsertMeta.run("db_initialized", "1");
    return initial;
  }
  try {
    const countersRow = stmtGetMeta.get("counters");
    const parsedCounters = countersRow ? JSON.parse(countersRow.value) : {};
    const settingRows = sqliteDb.prepare("SELECT key, value FROM settings").all();
    const loadedSettings = {};
    for (const row of settingRows) {
      loadedSettings[row.key] = row.value;
    }
    return hydrateState({
      counters: { ...createInitialState().counters, ...parsedCounters },
      users: readAllPayloads("users"),
      ads: readAllPayloads("ads"),
      view_sessions: readAllPayloads("view_sessions"),
      withdrawals: readAllPayloads("withdrawals"),
      payments: readAllPayloads("payments"),
      redeem_codes: readAllPayloads("redeem_codes"),
      notifications: readAllPayloads("notifications"),
      special_tasks: readAllPayloads("special_tasks"),
      weekly_prize_history: readAllPayloads("weekly_prize_history"),
      raffles: readAllPayloads("raffles"),
      settings: { ...defaultSettings, ...loadedSettings }
    });
  } catch (err) {
    console.error("Failed to read SQLite database, falling back to defaults:", err);
    const fallback = createInitialState();
    persistStateTx(fallback);
    stmtUpsertMeta.run("db_initialized", "1");
    return fallback;
  }
}
var store = loadDatabase();
function saveDatabase(state = store) {
  try {
    persistStateTx(state);
  } catch (err) {
    console.error("Failed to save SQLite database:", err);
  }
}
function getDatabaseBackupSnapshot() {
  const safeUsers = store.users.map((u) => {
    const { password_hash: _ph, ...rest } = u;
    return rest;
  });
  return {
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    engine: "sqlite",
    stats: {
      users: store.users.length,
      ads: store.ads.length,
      withdrawals: store.withdrawals.length,
      payments: store.payments.length,
      redeem_codes: store.redeem_codes.length,
      special_tasks: store.special_tasks.length,
      raffles: store.raffles.length
    },
    data: {
      counters: { ...store.counters },
      users: safeUsers,
      ads: store.ads,
      view_sessions: store.view_sessions,
      withdrawals: store.withdrawals,
      payments: store.payments,
      redeem_codes: store.redeem_codes,
      notifications: store.notifications,
      special_tasks: store.special_tasks,
      weekly_prize_history: store.weekly_prize_history,
      raffles: store.raffles,
      settings: { ...store.settings }
    }
  };
}

// server.ts
var rawPort = process.env.PORT;
var PORT = rawPort && /^\d+$/.test(rawPort) ? Number(rawPort) : rawPort || 3e3;
var SESSION_SECRET = process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16 ? process.env.SESSION_SECRET.trim() : crypto.randomBytes(32).toString("hex");
function createRateLimiter(options) {
  const buckets = /* @__PURE__ */ new Map();
  let lastPrune = Date.now();
  return (req, res, next) => {
    const now = Date.now();
    if (now - lastPrune > options.windowMs) {
      for (const [key, val] of buckets.entries()) {
        if (val.resetAt <= now) {
          buckets.delete(key);
        }
      }
      lastPrune = now;
    }
    const clientKey = req.ip || req.socket.remoteAddress || "unknown";
    const existing = buckets.get(clientKey);
    if (!existing || existing.resetAt <= now) {
      buckets.set(clientKey, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1e3));
      res.setHeader("Retry-After", String(retrySec));
      res.status(429).json({ error: options.message });
      return;
    }
    existing.count += 1;
    next();
  };
}
var authLoginLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1e3,
  max: 20,
  message: "\u0985\u09A8\u09C7\u0995\u09AC\u09BE\u09B0 \u09B2\u0997\u0987\u09A8 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0995\u09BF\u099B\u09C1\u0995\u09CD\u09B7\u09A3 \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964"
});
var authRegisterLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1e3,
  max: 10,
  message: "\u0985\u09A8\u09C7\u0995\u09AC\u09BE\u09B0 \u09B0\u09C7\u099C\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09C7\u09B6\u09A8 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0995\u09BF\u099B\u09C1\u0995\u09CD\u09B7\u09A3 \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964"
});
var sensitiveActionLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1e3,
  max: 25,
  message: "\u0985\u09B2\u09CD\u09AA \u09B8\u09AE\u09DF\u09C7 \u0985\u09A8\u09C7\u0995 \u09B0\u09BF\u0995\u09C1\u09DF\u09C7\u09B8\u09CD\u099F \u09AA\u09BE\u09A0\u09BE\u09A8\u09CB \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u09A6\u09DF\u09BE \u0995\u09B0\u09C7 \u098F\u0995\u099F\u09C1 \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u09C1\u09A8\u0964"
});
var VALID_DURATIONS = [10, 15, 20, 30, 45, 60];
var BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
var VALID_AVATARS = /* @__PURE__ */ new Set([
  "cyber_miner",
  "gold_crown",
  "robo_bot",
  "diamond_ace",
  "rocket_pilot",
  "phoenix_wing",
  "emerald_shield",
  "thunder_bolt"
]);
var QUIZ_BANK = [
  {
    id: 1,
    questionBn: "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C7\u09B0 \u09B8\u09CD\u09AC\u09BE\u09A7\u09C0\u09A8\u09A4\u09BE\u09B0 \u09A6\u09BF\u09AC\u09B8 \u0995\u09CB\u09A8 \u09A4\u09BE\u09B0\u09BF\u0996\u09C7 \u09AA\u09BE\u09B2\u09BF\u09A4 \u09B9\u09DF?",
    optionsBn: ["\u09E8\u09E7 \u09AB\u09C7\u09AC\u09CD\u09B0\u09C1\u09DF\u09BE\u09B0\u09BF", "\u09E8\u09EC \u09AE\u09BE\u09B0\u09CD\u099A", "\u09E7\u09EC \u09A1\u09BF\u09B8\u09C7\u09AE\u09CD\u09AC\u09B0", "\u09ED \u09AE\u09BE\u09B0\u09CD\u099A"],
    correctIndex: 1
  },
  {
    id: 2,
    questionBn: "\u0987\u09A8\u09CD\u099F\u09BE\u09B0\u09A8\u09C7\u099F\u09C7\u09B0 \u0993\u09DF\u09C7\u09AC \u09A0\u09BF\u0995\u09BE\u09A8\u09BE\u09B0 \u09B6\u09C1\u09B0\u09C1\u09A4\u09C7 \u09A8\u09BF\u09B0\u09BE\u09AA\u09A6 \u09B8\u0982\u09AF\u09CB\u0997\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0995\u09CB\u09A8\u099F\u09BF \u09A5\u09BE\u0995\u09C7?",
    optionsBn: ["FTP://", "HTTPS://", "MAIL://", "DNS://"],
    correctIndex: 1
  },
  {
    id: 3,
    questionBn: "\u09AC\u09BF\u0995\u09BE\u09B6 \u0993 \u09A8\u0997\u09A6 \u0995\u09CB\u09A8 \u09A7\u09B0\u09A8\u09C7\u09B0 \u0986\u09B0\u09CD\u09A5\u09BF\u0995 \u09B8\u09C7\u09AC\u09BE?",
    optionsBn: ["\u09AE\u09CB\u09AC\u09BE\u0987\u09B2 \u09AB\u09BF\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09B8\u09BF\u09DF\u09BE\u09B2 \u09B8\u09BE\u09B0\u09CD\u09AD\u09BF\u09B8", "\u0995\u09C1\u09B0\u09BF\u09DF\u09BE\u09B0 \u09B8\u09BE\u09B0\u09CD\u09AD\u09BF\u09B8", "\u099F\u09C7\u09B2\u09BF\u0995\u09AE \u09AA\u09CD\u09AF\u09BE\u0995\u09C7\u099C", "\u0987-\u0995\u09AE\u09BE\u09B0\u09CD\u09B8 \u09B8\u09CD\u099F\u09CB\u09B0"],
    correctIndex: 0
  },
  {
    id: 4,
    questionBn: "\u09E7 \u09AE\u09C7\u0997\u09BE\u09AC\u09BE\u0987\u099F (MB) \u09B8\u09AE\u09BE\u09A8 \u0995\u09A4 \u0995\u09BF\u09B2\u09CB\u09AC\u09BE\u0987\u099F (KB)?",
    optionsBn: ["\u09EB\u09E6\u09E6 KB", "\u09E7\u09E6\u09E6\u09E6 MB", "\u09E7\u09E6\u09E8\u09EA KB", "\u09E8\u09E6\u09EA\u09EE KB"],
    correctIndex: 2
  },
  {
    id: 5,
    questionBn: "19-20 Ad mining-\u098F \u09AA\u09CD\u09B0\u09A4\u09BF\u09A6\u09BF\u09A8 \u0995\u09DF\u09C7\u09A8 \u099C\u09AE\u09BE\u09A8\u09CB\u09B0 \u09B8\u09AC\u099A\u09C7\u09DF\u09C7 \u09A6\u09CD\u09B0\u09C1\u09A4 \u0989\u09AA\u09BE\u09DF \u0995\u09CB\u09A8\u099F\u09BF?",
    optionsBn: ["\u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u0993 \u09A8\u09BF\u09DF\u09AE\u09BF\u09A4 \u098F\u09A1 \u09A6\u09C7\u0996\u09BE", "\u09B6\u09C1\u09A7\u09C1 \u09B2\u0997\u0986\u0989\u099F \u0995\u09B0\u09C7 \u09A5\u09BE\u0995\u09BE", "\u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09B6\u09C7\u09DF\u09BE\u09B0 \u0995\u09B0\u09BE", "\u098F\u0995\u0987 \u09AD\u09C1\u09B2 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09A6\u09C7\u0993\u09DF\u09BE"],
    correctIndex: 0
  },
  {
    id: 6,
    questionBn: "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C7\u09B0 \u099C\u09BE\u09A4\u09C0\u09DF \u09AB\u09B2 \u0995\u09CB\u09A8\u099F\u09BF?",
    optionsBn: ["\u0986\u09AE", "\u0995\u09BE\u0981\u09A0\u09BE\u09B2", "\u09B2\u09BF\u099A\u09C1", "\u0995\u09B2\u09BE"],
    correctIndex: 1
  },
  {
    id: 7,
    questionBn: "\u0995\u09AE\u09CD\u09AA\u09BF\u0989\u099F\u09BE\u09B0\u09C7\u09B0 \u09AE\u09B8\u09CD\u09A4\u09BF\u09B7\u09CD\u0995 \u0995\u09BE\u0995\u09C7 \u09AC\u09B2\u09BE \u09B9\u09DF?",
    optionsBn: ["RAM", "CPU", "Monitor", "Mouse"],
    correctIndex: 1
  },
  {
    id: 8,
    questionBn: "\u09AA\u09C3\u09A5\u09BF\u09AC\u09C0\u09B0 \u09B8\u09AC\u099A\u09C7\u09DF\u09C7 \u09AC\u09DC \u09AE\u09B9\u09BE\u09B8\u09BE\u0997\u09B0 \u0995\u09CB\u09A8\u099F\u09BF?",
    optionsBn: ["\u0986\u099F\u09B2\u09BE\u09A8\u09CD\u099F\u09BF\u0995", "\u09AD\u09BE\u09B0\u09A4 \u09AE\u09B9\u09BE\u09B8\u09BE\u0997\u09B0", "\u09AA\u09CD\u09B0\u09B6\u09BE\u09A8\u09CD\u09A4 \u09AE\u09B9\u09BE\u09B8\u09BE\u0997\u09B0", "\u0986\u09B0\u09CD\u0995\u099F\u09BF\u0995"],
    correctIndex: 2
  },
  {
    id: 9,
    questionBn: "\u098F\u0995\u099F\u09BF \u09B8\u09AA\u09CD\u09A4\u09BE\u09B9\u09C7 \u09AE\u09CB\u099F \u0995\u09A4 \u0998\u09A8\u09CD\u099F\u09BE \u09A5\u09BE\u0995\u09C7?",
    optionsBn: ["\u09E7\u09EA\u09EA \u0998\u09A8\u09CD\u099F\u09BE", "\u09E7\u09EC\u09EE \u0998\u09A8\u09CD\u099F\u09BE", "\u09E7\u09EE\u09E6 \u0998\u09A8\u09CD\u099F\u09BE", "\u09E7\u09E8\u09E6 \u0998\u09A8\u09CD\u099F\u09BE"],
    correctIndex: 1
  },
  {
    id: 10,
    questionBn: "VIP Gold \u09B2\u09C7\u09AD\u09C7\u09B2\u09C7 \u0989\u09A0\u09B2\u09C7 \u0995\u09C0 \u09B8\u09C1\u09AC\u09BF\u09A7\u09BE \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF?",
    optionsBn: ["\u0995\u09AE \u098F\u09A1 \u09B0\u09BF\u0993\u09DF\u09BE\u09B0\u09CD\u09A1", "\u09AA\u09CD\u09B0\u09A4\u09BF \u098F\u09A1\u09C7 \u09AC\u09BE\u09DC\u09A4\u09BF \u09AC\u09CB\u09A8\u09BE\u09B8 \u0993 \u0995\u09AE \u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u09AB\u09BF", "\u0985\u099F\u09CB \u09B2\u0997\u0986\u0989\u099F", "\u0995\u09DF\u09C7\u09A8 \u0995\u09AE\u09C7 \u09AF\u09BE\u09DF"],
    correctIndex: 1
  },
  {
    id: 11,
    questionBn: "\u09AC\u09BE\u0982\u09B2\u09BE\u09A6\u09C7\u09B6\u09C7\u09B0 \u09AE\u09C1\u09A6\u09CD\u09B0\u09BE\u09B0 \u09A8\u09BE\u09AE \u0995\u09C0?",
    optionsBn: ["\u09B0\u09C1\u09AA\u09BF", "\u09A6\u09BF\u09A8\u09BE\u09B0", "\u099F\u09BE\u0995\u09BE", "\u09B0\u09BF\u09DF\u09BE\u09B2"],
    correctIndex: 2
  },
  {
    id: 12,
    questionBn: "\u09B8\u09CC\u09B0\u099C\u0997\u09A4\u09C7\u09B0 \u09B8\u09AC\u099A\u09C7\u09DF\u09C7 \u09AC\u09DC \u0997\u09CD\u09B0\u09B9 \u0995\u09CB\u09A8\u099F\u09BF?",
    optionsBn: ["\u09AE\u0999\u09CD\u0997\u09B2", "\u09AC\u09C3\u09B9\u09B8\u09CD\u09AA\u09A4\u09BF", "\u09B6\u09A8\u09BF", "\u09AA\u09C3\u09A5\u09BF\u09AC\u09C0"],
    correctIndex: 1
  }
];
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}
function signToken(userId) {
  const payloadObj = {
    uid: userId,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1e3,
    jti: crypto.randomBytes(8).toString("hex")
  };
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}
function verifyToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(payloadB64).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf-8"));
    if (typeof parsed.uid !== "number" || typeof parsed.exp !== "number") return null;
    if (Date.now() > parsed.exp) return null;
    return parsed.uid;
  } catch {
    return null;
  }
}
function generateShortCode(length = 4) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}
function generateUniqueUid() {
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = generateShortCode(4);
    if (!store.users.some((u) => u.uid === candidate)) {
      return candidate;
    }
  }
  return generateShortCode(6);
}
function sanitizeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, url: "", domain: "" };
    }
    return {
      valid: true,
      url: parsed.toString(),
      domain: parsed.hostname.replace(/^www\./, "")
    };
  } catch {
    return { valid: false, url: "", domain: "" };
  }
}
function normalizeIp(rawIp) {
  let ip = rawIp.trim();
  if (ip.includes(",")) {
    ip = ip.split(",")[0].trim();
  }
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  if (ip === "::1") {
    ip = "127.0.0.1";
  }
  return ip.slice(0, 64);
}
function getClientIp(req) {
  const cfIp = req.headers["cf-connecting-ip"];
  if (typeof cfIp === "string" && cfIp.trim()) return normalizeIp(cfIp);
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) return normalizeIp(xff);
  const xReal = req.headers["x-real-ip"];
  if (typeof xReal === "string" && xReal.trim()) return normalizeIp(xReal);
  const reqIp = req.ip || req.socket?.remoteAddress || "";
  return reqIp ? normalizeIp(reqIp) : "";
}
function getDeviceId(req, bodyDeviceId) {
  const headerVal = req.headers["x-device-id"];
  const raw = typeof bodyDeviceId === "string" && bodyDeviceId.trim() ? bodyDeviceId : typeof headerVal === "string" ? headerVal : "";
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, "");
  return cleaned.slice(0, 64);
}
function getIsoWeekKey(dhakaMs) {
  const d = new Date(dhakaMs);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 864e5 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}
function getDhakaDateInfo(ts = Date.now()) {
  const dhakaMs = ts + 6 * 60 * 60 * 1e3;
  const d = new Date(dhakaMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const today = `${y}-${m}-${day}`;
  const month = `${y}-${m}`;
  const week = getIsoWeekKey(dhakaMs);
  const prevWeek = getIsoWeekKey(dhakaMs - 7 * 24 * 60 * 60 * 1e3);
  const yd = new Date(dhakaMs - 24 * 60 * 60 * 1e3);
  const yesterday = `${yd.getUTCFullYear()}-${String(yd.getUTCMonth() + 1).padStart(2, "0")}-${String(
    yd.getUTCDate()
  ).padStart(2, "0")}`;
  return { today, yesterday, week, prevWeek, month };
}
function getLastNDhakaDates(daysCount = 7) {
  const now = Date.now();
  const list = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const dhakaMs = now - i * 24 * 60 * 60 * 1e3 + 6 * 60 * 60 * 1e3;
    const d = new Date(dhakaMs);
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    list.push({ date: `${y}-${m}-${day}`, label: `${day}/${m}` });
  }
  return list;
}
function getActiveHappyHourInfo() {
  const endsAt = Number.parseInt(store.settings.happy_hour_ends_at || "0", 10) || 0;
  const now = Date.now();
  if (endsAt <= now) {
    return { active: false, multiplier: 1, endsAt: 0 };
  }
  const rawMult = Number.parseFloat(store.settings.happy_hour_multiplier || "2") || 2;
  const multiplier = Math.max(1, Math.min(5, rawMult));
  return {
    active: multiplier > 1,
    multiplier,
    endsAt
  };
}
function computeRaffleJackpot(round) {
  const ticketRevenue = round.total_tickets * round.ticket_cost;
  const poolFromTickets = Math.floor(ticketRevenue * Math.max(0, 100 - round.house_cut_pct) / 100);
  return round.base_pool + poolFromTickets;
}
function getOrCreateOpenRaffleRound() {
  const open = store.raffles.find((r) => r.status === "open");
  if (open) return open;
  store.counters.raffleId += 1;
  const ticketCost = Math.max(1, Number.parseInt(store.settings.raffle_ticket_cost, 10) || 10);
  const basePool = Math.max(0, Number.parseInt(store.settings.raffle_base_pool, 10) || 50);
  const houseCutPct = Math.max(
    0,
    Math.min(80, Number.parseInt(store.settings.raffle_house_cut_pct, 10) || 20)
  );
  const round = {
    id: store.counters.raffleId,
    title: `\u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F \u09B0\u09BE\u0989\u09A8\u09CD\u09A1 #${store.counters.raffleId}`,
    ticket_cost: ticketCost,
    base_pool: basePool,
    house_cut_pct: houseCutPct,
    status: "open",
    tickets: [],
    total_tickets: 0,
    created_at: Date.now(),
    drawn_at: null
  };
  store.raffles.push(round);
  if (store.raffles.length > 30) {
    const idx = store.raffles.findIndex((r) => r.status === "drawn");
    if (idx !== -1) store.raffles.splice(idx, 1);
  }
  saveDatabase();
  return round;
}
function sanitizeRaffleRound(round, userId) {
  const myEntry = userId ? round.tickets.find((t) => t.user_id === userId) : void 0;
  const myTickets = myEntry ? myEntry.count : 0;
  const jackpotPool = computeRaffleJackpot(round);
  const myChancePct = round.total_tickets > 0 ? Math.round(myTickets / round.total_tickets * 1e3) / 10 : 0;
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
    drawn_at: round.drawn_at ?? null
  };
}
function ensureNotMaintenance(req, res) {
  if (store.settings.maintenance_mode === "true" && req.authUser?.role !== "admin") {
    res.status(503).json({
      error: store.settings.maintenance_message?.trim() || "\u09B8\u09BE\u0987\u099F \u0986\u09AA\u09A1\u09C7\u099F \u0993 \u09AE\u09C7\u0987\u09A8\u099F\u09C7\u09A8\u09CD\u09AF\u09BE\u09A8\u09CD\u09B8\u09C7\u09B0 \u0995\u09BE\u099C \u099A\u09B2\u099B\u09C7\u0964 \u0995\u09BF\u099B\u09C1\u0995\u09CD\u09B7\u09A3 \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u099A\u09C7\u09B7\u09CD\u099F\u09BE \u0995\u09B0\u09C1\u09A8\u0964"
    });
    return false;
  }
  return true;
}
function getWeeklyPrizeAmounts() {
  const p1 = Math.max(0, Number.parseInt(store.settings.weekly_prize_1_coins, 10) || 0);
  const p2 = Math.max(0, Number.parseInt(store.settings.weekly_prize_2_coins, 10) || 0);
  const p3 = Math.max(0, Number.parseInt(store.settings.weekly_prize_3_coins, 10) || 0);
  return [p1, p2, p3];
}
function awardWeeklyPrizesForWeek(weekKey, persist = true) {
  if (store.settings.weekly_prize_enabled === "false") return null;
  if (store.weekly_prize_history.some((h) => h.week === weekKey)) return null;
  const top3 = store.users.filter(
    (u) => u.status === "active" && u.weekly_ads_week === weekKey && (u.weekly_coins_earned ?? 0) > 0
  ).sort(
    (a, b) => (b.weekly_coins_earned ?? 0) - (a.weekly_coins_earned ?? 0) || (b.weekly_ads_count ?? 0) - (a.weekly_ads_count ?? 0)
  ).slice(0, 3);
  if (top3.length === 0) return null;
  const prizes = getWeeklyPrizeAmounts();
  const winners = [];
  top3.forEach((winnerUser, idx) => {
    const prizeCoins = prizes[idx] ?? 0;
    if (prizeCoins > 0) {
      winnerUser.coins += prizeCoins;
      winnerUser.xp = (winnerUser.xp ?? 0) + 50;
      pushNotification(
        winnerUser.id,
        `\u09B8\u09BE\u09AA\u09CD\u09A4\u09BE\u09B9\u09BF\u0995 \u09B2\u09BF\u09A1\u09BE\u09B0\u09AC\u09CB\u09B0\u09CD\u09A1 #${idx + 1} \u09AA\u09C1\u09B0\u09B8\u09CD\u0995\u09BE\u09B0!`,
        `${weekKey} \u09B8\u09AA\u09CD\u09A4\u09BE\u09B9\u09C7\u09B0 \u09B8\u09C7\u09B0\u09BE #${idx + 1} \u09B9\u09DF\u09C7 +${prizeCoins} \u09AC\u09CB\u09A8\u09BE\u09B8 \u0995\u09DF\u09C7\u09A8 \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8!`,
        "reward"
      );
    }
    winners.push({
      rank: idx + 1,
      uid: winnerUser.uid,
      name: winnerUser.name,
      ads_viewed: winnerUser.weekly_ads_count ?? 0,
      coins_earned: winnerUser.weekly_coins_earned ?? 0,
      prize_coins: prizeCoins
    });
  });
  const record = {
    week: weekKey,
    awarded_at: Date.now(),
    winners
  };
  store.weekly_prize_history.push(record);
  if (store.weekly_prize_history.length > 12) {
    store.weekly_prize_history.splice(0, store.weekly_prize_history.length - 12);
  }
  if (persist) saveDatabase();
  return record;
}
function settlePreviousWeekPrizes() {
  const { prevWeek } = getDhakaDateInfo();
  awardWeeklyPrizesForWeek(prevWeek, true);
}
function rolloverUserPeriods(user) {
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
function getUserVipInfo(user) {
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
  const isSilver = !isGold && (user.total_ads_viewed >= silverAds || user.referral_count >= silverRefs);
  if (isGold) {
    return {
      tier: "gold",
      label: "Gold",
      bonusPercent: goldBonusPct,
      withdrawFeePercent: goldFeePct,
      nextTierLabel: null,
      nextTargetAds: goldAds,
      nextTargetRefs: goldRefs
    };
  }
  if (isSilver) {
    return {
      tier: "silver",
      label: "Silver",
      bonusPercent: silverBonusPct,
      withdrawFeePercent: silverFeePct,
      nextTierLabel: "Gold",
      nextTargetAds: goldAds,
      nextTargetRefs: goldRefs
    };
  }
  return {
    tier: "bronze",
    label: "Bronze",
    bonusPercent: 0,
    withdrawFeePercent: bronzeFeePct,
    nextTierLabel: "Silver",
    nextTargetAds: silverAds,
    nextTargetRefs: silverRefs
  };
}
var SPIN_PRIZES = [5, 10, 15, 25, 40, 60, 100, 200];
var SPIN_WEIGHTS = [24, 24, 20, 14, 9, 5, 3, 1];
var ACHIEVEMENT_DEFS = [
  {
    id: "first_ad",
    titleBn: "\u09AA\u09CD\u09B0\u09A5\u09AE \u09AE\u09BE\u0987\u09A8\u09BE\u09B0",
    titleEn: "First Miner",
    descBn: "\u09AA\u09CD\u09B0\u09A5\u09AE \u09E7\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8",
    descEn: "Watch your first ad",
    metric: "ads",
    target: 1,
    rewardCoins: 10
  },
  {
    id: "ads_25",
    titleBn: "\u09AC\u09CD\u09B0\u09CB\u099E\u09CD\u099C \u09AE\u09BE\u0987\u09A8\u09BE\u09B0",
    titleEn: "Bronze Miner",
    descBn: "\u09AE\u09CB\u099F \u09E8\u09EB\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8",
    descEn: "Watch 25 total ads",
    metric: "ads",
    target: 25,
    rewardCoins: 25
  },
  {
    id: "ads_100",
    titleBn: "\u09B8\u09BF\u09B2\u09AD\u09BE\u09B0 \u09AE\u09BE\u0987\u09A8\u09BE\u09B0",
    titleEn: "Silver Miner",
    descBn: "\u09AE\u09CB\u099F \u09E7\u09E6\u09E6\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8",
    descEn: "Watch 100 total ads",
    metric: "ads",
    target: 100,
    rewardCoins: 75
  },
  {
    id: "ads_500",
    titleBn: "\u09AE\u09BE\u09B8\u09CD\u099F\u09BE\u09B0 \u09AE\u09BE\u0987\u09A8\u09BE\u09B0",
    titleEn: "Master Miner",
    descBn: "\u09AE\u09CB\u099F \u09EB\u09E6\u09E6\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8",
    descEn: "Watch 500 total ads",
    metric: "ads",
    target: 500,
    rewardCoins: 250
  },
  {
    id: "streak_7",
    titleBn: "\u09ED \u09A6\u09BF\u09A8 \u09B8\u09CD\u099F\u09CD\u09B0\u09BF\u0995",
    titleEn: "7-Day Streak",
    descBn: "\u099F\u09BE\u09A8\u09BE \u09ED \u09A6\u09BF\u09A8 \u09A1\u09C7\u0987\u09B2\u09BF \u099A\u09C7\u0995-\u0987\u09A8 \u0995\u09B0\u09C1\u09A8",
    descEn: "Check in 7 days in a row",
    metric: "streak",
    target: 7,
    rewardCoins: 50
  },
  {
    id: "ref_5",
    titleBn: "\u099F\u09BF\u09AE \u09B2\u09BF\u09A1\u09BE\u09B0",
    titleEn: "Team Leader",
    descBn: "\u09EB \u099C\u09A8 \u09AC\u09A8\u09CD\u09A7\u09C1\u0995\u09C7 \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u09B0\u09C7\u09AB\u09BE\u09B0 \u0995\u09B0\u09C1\u09A8",
    descEn: "Refer 5 active friends",
    metric: "referrals",
    target: 5,
    rewardCoins: 100
  }
];
function getMinerLevelInfo(user) {
  const totalXp = (user.xp ?? 0) + user.total_ads_viewed * 15 + (user.referral_count ?? 0) * 50 + (user.checkin_streak ?? 0) * 20 + (user.total_spins_used ?? 0) * 10;
  let level = 1;
  let currentLevelFloor = 0;
  let nextLevelXp = 150;
  while (totalXp >= nextLevelXp && level < 50) {
    level += 1;
    currentLevelFloor = nextLevelXp;
    nextLevelXp = currentLevelFloor + level * 150;
  }
  const span = Math.max(1, nextLevelXp - currentLevelFloor);
  const progressPct = Math.min(100, Math.round((totalXp - currentLevelFloor) / span * 100));
  const title = level >= 20 ? "Diamond Bot" : level >= 12 ? "Cyber Miner" : level >= 7 ? "Gold Rig" : level >= 4 ? "Silver Digger" : level >= 2 ? "Active Miner" : "Rookie Miner";
  return {
    level,
    title,
    xp: totalXp,
    currentLevelFloor,
    nextLevelXp,
    progressPct
  };
}
function getAchievementStatuses(user) {
  const claimedSet = new Set(user.claimed_badges ?? []);
  return ACHIEVEMENT_DEFS.map((def) => {
    const progress = def.metric === "ads" ? user.total_ads_viewed : def.metric === "streak" ? user.checkin_streak ?? 0 : user.referral_count ?? 0;
    const unlocked = progress >= def.target;
    const claimed = claimedSet.has(def.id);
    return {
      ...def,
      progress: Math.min(progress, def.target),
      unlocked,
      claimed
    };
  });
}
function pushNotification(userId, title, message, type = "system") {
  store.counters.notificationId += 1;
  store.notifications.push({
    id: store.counters.notificationId,
    user_id: userId,
    title: title.slice(0, 80),
    message: message.slice(0, 240),
    type,
    read: false,
    created_at: Date.now()
  });
  if (store.notifications.length > 3e3) {
    store.notifications.splice(0, store.notifications.length - 3e3);
  }
}
function ensureDailyFreeSpin(user) {
  if (store.settings.spin_enabled === "false") return false;
  const { today } = getDhakaDateInfo();
  if (user.last_free_spin_date === today) return false;
  const dailyFree = Math.max(0, Math.min(10, Number.parseInt(store.settings.spin_daily_free, 10) || 1));
  user.last_free_spin_date = today;
  if (dailyFree > 0) {
    user.spin_tickets = (user.spin_tickets ?? 0) + dailyFree;
  }
  return true;
}
function sanitizeUser(user, includeAdminMeta = false) {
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
    last_checkin_date: user.last_checkin_date || "",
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
    avatar_id: user.avatar_id || "cyber_miner",
    last_tap_game_at: user.last_tap_game_at ?? 0,
    quiz_answered_today: user.quiz_date === today ? user.quiz_count ?? 0 : 0,
    created_at: user.created_at,
    ...includeAdminMeta ? {
      register_ip: user.register_ip || "",
      last_ip: user.last_ip || "",
      device_id: user.device_id || ""
    } : {}
  };
}
function extractBearerUser(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  const userId = verifyToken(token);
  if (!userId) return null;
  const user = store.users.find((u) => u.id === userId) || null;
  if (!user || user.status === "banned") return null;
  return user;
}
function requireAuth(req, res, next) {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: "\u0985\u09A8\u09C1\u0997\u09CD\u09B0\u09B9 \u0995\u09B0\u09C7 \u0986\u0997\u09C7 \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
    return;
  }
  req.authUser = user;
  next();
}
function requireAdmin(req, res, next) {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: "\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u0985\u09CD\u09AF\u09BE\u0995\u09CD\u09B8\u09C7\u09B8\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u09B2\u0997\u0987\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
    return;
  }
  if (user.role !== "admin") {
    res.status(403).json({ error: "\u09B6\u09C1\u09A7\u09C1\u09AE\u09BE\u09A4\u09CD\u09B0 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF \u0985\u09A8\u09C1\u09AE\u09CB\u09A6\u09BF\u09A4\u0964" });
    return;
  }
  req.authUser = user;
  next();
}
function getActiveUserLinkCounts() {
  const counts = /* @__PURE__ */ new Map();
  for (const ad of store.ads) {
    if (!ad.is_admin_ad && ad.owner_id !== null && ad.status === "active") {
      counts.set(ad.owner_id, (counts.get(ad.owner_id) || 0) + 1);
    }
  }
  return counts;
}
function getDurationPricing(seconds) {
  const s = store.settings;
  const fallbackCost = Math.max(1, Number.parseInt(s.owner_view_cost_coins, 10) || 5);
  const map = {
    10: { reward: s.reward_10s_coins, cost: s.cost_10s_coins },
    15: { reward: s.reward_15s_coins, cost: s.cost_15s_coins },
    20: { reward: s.reward_20s_coins, cost: s.cost_20s_coins },
    30: { reward: s.reward_30s_coins, cost: s.cost_30s_coins },
    45: { reward: s.reward_45s_coins, cost: s.cost_45s_coins },
    60: { reward: s.reward_60s_coins, cost: s.cost_60s_coins }
  };
  const entry = map[seconds];
  if (entry) {
    return {
      rewardCoins: Math.max(1, Number.parseInt(entry.reward, 10) || Math.max(5, seconds)),
      ownerCostCoins: Math.max(1, Number.parseInt(entry.cost, 10) || fallbackCost)
    };
  }
  return {
    rewardCoins: Math.max(5, seconds),
    ownerCostCoins: fallbackCost
  };
}
function calculateRewardForDuration(seconds) {
  return getDurationPricing(seconds).rewardCoins;
}
function getUserHourlyClickStats(userId, now) {
  const hourMs = 60 * 60 * 1e3;
  const maxClicks = Math.max(0, Number.parseInt(store.settings.hourly_max_clicks, 10) || 0);
  const recentCompleted = store.view_sessions.filter((s) => s.user_id === userId && s.completed_at !== null && now - s.completed_at < hourMs).sort((a, b) => (a.completed_at ?? 0) - (b.completed_at ?? 0));
  const clicksCount = recentCompleted.length;
  let nextSlotSeconds = 0;
  if (maxClicks > 0 && clicksCount >= maxClicks && recentCompleted[0]?.completed_at) {
    nextSlotSeconds = Math.max(1, Math.ceil((hourMs - (now - recentCompleted[0].completed_at)) / 1e3));
  }
  return {
    clicksCount,
    maxClicks,
    nextSlotSeconds
  };
}
function getConfiguredPlans() {
  const coinsPer10Bdt = Math.max(
    1,
    Number.parseInt(store.settings.coins_per_10_bdt, 10) || 100
  );
  const resolveCoins = (customCoinsRaw, bdt) => {
    const custom = Number.parseInt(customCoinsRaw || "0", 10);
    if (Number.isFinite(custom) && custom > 0) return custom;
    return Math.round(bdt / 10 * coinsPer10Bdt);
  };
  const bdt1 = Math.max(1, Number.parseFloat(store.settings.plan_7d_bdt) || 150);
  const bdt2 = Math.max(1, Number.parseFloat(store.settings.plan_15d_bdt) || 280);
  const bdt3 = Math.max(1, Number.parseFloat(store.settings.plan_30d_bdt) || 500);
  return [
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_1_days, 10) || 7),
      bdt: bdt1,
      coins: resolveCoins(store.settings.plan_1_coins, bdt1)
    },
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_2_days, 10) || 15),
      bdt: bdt2,
      coins: resolveCoins(store.settings.plan_2_coins, bdt2)
    },
    {
      days: Math.max(1, Number.parseInt(store.settings.plan_3_days, 10) || 30),
      bdt: bdt3,
      coins: resolveCoins(store.settings.plan_3_coins, bdt3)
    }
  ];
}
function ensureDefaultAdminSeeded() {
  const hasAdmin = store.users.some((u) => u.role === "admin");
  if (hasAdmin) return;
  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || "lol@gmail.com").trim().toLowerCase();
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD || "123lol";
  const existing = store.users.find((u) => u.email === adminEmail);
  if (existing) {
    existing.role = "admin";
    saveDatabase();
    return;
  }
  store.counters.userId += 1;
  store.users.push({
    id: store.counters.userId,
    uid: "ADMN",
    name: "Admin",
    email: adminEmail,
    password_hash: hashPassword(adminPassword),
    role: "admin",
    status: "active",
    coins: 1e3,
    total_ads_viewed: 0,
    total_views_received: 0,
    auto_play_expires_at: Date.now() + 30 * 24 * 60 * 60 * 1e3,
    referred_by_id: null,
    referred_by_uid: null,
    referral_count: 0,
    referral_coins_earned: 0,
    last_checkin_date: "",
    checkin_streak: 0,
    daily_ads_date: "",
    daily_ads_count: 0,
    daily_coins_earned: 0,
    daily_mission_claimed: false,
    monthly_ads_month: "",
    monthly_ads_count: 0,
    monthly_coins_earned: 0,
    weekly_ads_week: "",
    weekly_ads_count: 0,
    weekly_coins_earned: 0,
    spin_tickets: 0,
    spin_ads_progress: 0,
    total_spins_used: 0,
    claimed_badges: [],
    xp: 0,
    avatar_id: "gold_crown",
    last_mystery_box_at: 0,
    quiz_date: "",
    quiz_count: 0,
    quiz_answered_ids: [],
    last_tap_game_at: 0,
    created_at: Date.now()
  });
  saveDatabase();
}
async function startServer() {
  ensureDefaultAdminSeeded();
  const app = express();
  app.set("trust proxy", true);
  const basePrefixRaw = (process.env.PASSENGER_BASE_URI || process.env.BASE_PATH || "").trim();
  const basePrefix = basePrefixRaw && basePrefixRaw !== "/" ? "/" + basePrefixRaw.replace(/^\/+|\/+$/g, "") : "";
  if (basePrefix) {
    app.use((req, _res, next) => {
      if (req.url === basePrefix || req.url.startsWith(`${basePrefix}/`)) {
        req.url = req.url.slice(basePrefix.length) || "/";
      }
      next();
    });
  }
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, db: "sqlite", timestamp: Date.now() });
  });
  app.get("/api/public/settings", (_req, res) => {
    res.json({ settings: store.settings });
  });
  app.post("/api/auth/register", authRegisterLimiter, (req, res) => {
    const { name, email, password, referralCode, deviceId: bodyDeviceId } = req.body;
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ error: "\u09B8\u09AC \u09A4\u09A5\u09CD\u09AF \u09B8\u09A0\u09BF\u0995\u09AD\u09BE\u09AC\u09C7 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2 || cleanName.length > 60) {
      res.status(400).json({ error: "\u09A8\u09BE\u09AE \u09E8 \u09A5\u09C7\u0995\u09C7 \u09EC\u09E6 \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09CD\u09AF\u09BE\u09A1\u09CD\u09B0\u09C7\u09B8 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    if (password.length < 6 || password.length > 100) {
      res.status(400).json({ error: "\u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EC \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    if (store.users.some((u) => u.email === cleanEmail)) {
      res.status(409).json({ error: "\u098F\u0987 \u0987\u09AE\u09C7\u0987\u09B2 \u09A6\u09BF\u09DF\u09C7 \u0986\u0997\u09C7\u0987 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F \u0996\u09CB\u09B2\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const clientIp = getClientIp(req);
    const deviceId = getDeviceId(req, bodyDeviceId);
    const welcomeBonus = Math.max(
      0,
      Number.parseInt(store.settings.welcome_bonus_coins, 10) || 0
    );
    let referrer = null;
    if (typeof referralCode === "string" && referralCode.trim().length > 0) {
      const cleanRef = referralCode.trim().toUpperCase();
      referrer = store.users.find((u) => u.uid === cleanRef && u.status === "active") || null;
    }
    let referralStatus = "none";
    let referralBlockedReason = null;
    let referralMessage = "";
    if (referrer) {
      const enforceAntiFraud = store.settings.prevent_same_ip_device_referral !== "false";
      if (enforceAntiFraud) {
        const sameIpAsReferrer = Boolean(clientIp) && (referrer.register_ip === clientIp || referrer.last_ip === clientIp);
        const sameDeviceAsReferrer = Boolean(deviceId) && referrer.device_id === deviceId;
        const deviceAlreadyRegistered = Boolean(deviceId) && store.users.some((u) => u.device_id === deviceId);
        const ipAlreadyUsedForReferral = Boolean(clientIp) && store.users.some(
          (u) => u.referred_by_id !== null && u.register_ip === clientIp
        );
        if (sameIpAsReferrer || sameDeviceAsReferrer || deviceAlreadyRegistered || ipAlreadyUsedForReferral) {
          referralStatus = "blocked";
          referralBlockedReason = sameDeviceAsReferrer || deviceAlreadyRegistered ? "same_device" : "same_ip";
          referralMessage = "\u098F\u0995\u0987 \u09A1\u09BF\u09AD\u09BE\u0987\u09B8 \u09AC\u09BE \u098F\u0995\u0987 IP \u09A5\u09C7\u0995\u09C7 \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u0995\u09BE\u0989\u09A8\u09CD\u099F \u09B9\u09DF \u09A8\u09BE \u2014 \u09A4\u09BE\u0987 \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u09AC\u09CB\u09A8\u09BE\u09B8 \u09AF\u09CB\u0997 \u0995\u09B0\u09BE \u09B9\u09DF\u09A8\u09BF\u0964";
          referrer = null;
        }
      }
    }
    store.counters.userId += 1;
    const newUser = {
      id: store.counters.userId,
      uid: generateUniqueUid(),
      name: cleanName,
      email: cleanEmail,
      password_hash: hashPassword(password),
      role: "user",
      status: "active",
      coins: welcomeBonus,
      total_ads_viewed: 0,
      total_views_received: 0,
      auto_play_expires_at: 0,
      referred_by_id: referrer ? referrer.id : null,
      referred_by_uid: referrer ? referrer.uid : null,
      referral_count: 0,
      referral_coins_earned: 0,
      last_checkin_date: "",
      checkin_streak: 0,
      daily_ads_date: "",
      daily_ads_count: 0,
      daily_coins_earned: 0,
      daily_mission_claimed: false,
      monthly_ads_month: "",
      monthly_ads_count: 0,
      monthly_coins_earned: 0,
      register_ip: clientIp,
      last_ip: clientIp,
      device_id: deviceId,
      referral_blocked_reason: referralBlockedReason,
      spin_tickets: store.settings.spin_enabled === "false" ? 0 : Math.max(0, Number.parseInt(store.settings.spin_daily_free, 10) || 1),
      last_free_spin_date: getDhakaDateInfo().today,
      spin_ads_progress: 0,
      total_spins_used: 0,
      claimed_badges: [],
      xp: 0,
      created_at: Date.now()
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
        "\u09A8\u09A4\u09C1\u09A8 \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u09AC\u09CB\u09A8\u09BE\u09B8!",
        `${cleanName} (${newUser.uid}) \u0986\u09AA\u09A8\u09BE\u09B0 \u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u09B2\u09BF\u0982\u0995\u09C7 \u099C\u09DF\u09C7\u09A8 \u0995\u09B0\u09C7\u099B\u09C7\u09A8${refSignupBonus > 0 ? ` \u2014 +${refSignupBonus} \u0995\u09DF\u09C7\u09A8 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7` : ""}\u0964`,
        "referral"
      );
      referralStatus = "credited";
      referralMessage = `\u09B0\u09C7\u09AB\u09BE\u09B0\u09C7\u09B2 \u09B8\u09AB\u09B2! ${referrer.name} (${referrer.uid}) \u099F\u09BF\u09AE\u09C7 \u09AF\u09C1\u0995\u09CD\u09A4 \u09B9\u09DF\u09C7\u099B\u09C7\u09A8\u0964`;
    }
    store.users.push(newUser);
    pushNotification(
      newUser.id,
      "\u09B8\u09CD\u09AC\u09BE\u0997\u09A4\u09AE 19-20 Ad mining-\u098F!",
      `\u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09A4\u09C8\u09B0\u09BF \u09B9\u09DF\u09C7\u099B\u09C7${welcomeBonus > 0 ? ` \u098F\u09AC\u0982 +${welcomeBonus} \u0993\u09DF\u09C7\u09B2\u0995\u09BE\u09AE \u0995\u09DF\u09C7\u09A8 \u09A6\u09C7\u0993\u09DF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7` : ""}\u0964`,
      "system"
    );
    saveDatabase();
    const token = signToken(newUser.id);
    res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      referralStatus,
      referralMessage
    });
  });
  app.post("/api/auth/login", authLoginLimiter, (req, res) => {
    const { email, password, deviceId: bodyDeviceId } = req.body;
    if (typeof email !== "string" || typeof password !== "string") {
      res.status(400).json({ error: "\u0987\u09AE\u09C7\u0987\u09B2 \u098F\u09AC\u0982 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const user = store.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: "\u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09A5\u09AC\u09BE \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09AD\u09C1\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    if (user.status === "banned") {
      res.status(403).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09B8\u09BE\u09AE\u09DF\u09BF\u0995\u09AD\u09BE\u09AC\u09C7 \u09B8\u09CD\u09A5\u0997\u09BF\u09A4 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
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
  app.get("/api/auth/me", requireAuth, (req, res) => {
    const user = req.authUser;
    if (ensureDailyFreeSpin(user)) {
      saveDatabase();
    }
    res.json({ user: sanitizeUser(user) });
  });
  app.put("/api/auth/profile", requireAuth, (req, res) => {
    const user = req.authUser;
    const { name, avatarId } = req.body;
    if (typeof name === "string") {
      const cleanName = name.trim();
      if (cleanName.length < 2 || cleanName.length > 60) {
        res.status(400).json({ error: "\u09A8\u09BE\u09AE \u09E8 \u09A5\u09C7\u0995\u09C7 \u09EC\u09E6 \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
        return;
      }
      user.name = cleanName;
    }
    if (typeof avatarId === "string") {
      if (!VALID_AVATARS.has(avatarId)) {
        res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u0985\u09AC\u09A4\u09BE\u09B0 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
        return;
      }
      user.avatar_id = avatarId;
    }
    saveDatabase();
    res.json({ user: sanitizeUser(user) });
  });
  app.post("/api/auth/change-password", requireAuth, sensitiveActionLimiter, (req, res) => {
    const user = req.authUser;
    const { currentPassword, newPassword } = req.body;
    if (typeof currentPassword !== "string" || !verifyPassword(currentPassword, user.password_hash)) {
      res.status(401).json({ error: "\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
      return;
    }
    if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: "\u09A8\u09A4\u09C1\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EC \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    user.password_hash = hashPassword(newPassword);
    saveDatabase();
    res.json({ ok: true });
  });
  app.get("/api/ads", (req, res) => {
    const currentUser = extractBearerUser(req);
    if (currentUser && ensureDailyFreeSpin(currentUser)) {
      saveDatabase();
    }
    const requireMin5 = store.settings.require_min_5_links === "true";
    const linkCounts = getActiveUserLinkCounts();
    const now = Date.now();
    const cooldownMin = Math.max(1, Number.parseInt(store.settings.ad_cooldown_minutes, 10) || 60);
    const cooldownMs = cooldownMin * 60 * 1e3;
    const latestCompletedByAd = /* @__PURE__ */ new Map();
    if (currentUser) {
      for (const s of store.view_sessions) {
        if (s.user_id === currentUser.id && s.completed_at !== null && now - s.completed_at < cooldownMs) {
          const prev = latestCompletedByAd.get(s.ad_id) || 0;
          if (s.completed_at > prev) {
            latestCompletedByAd.set(s.ad_id, s.completed_at);
          }
        }
      }
    }
    const currentVip = currentUser ? getUserVipInfo(currentUser) : null;
    const happyHour = getActiveHappyHourInfo();
    const visibleAds = store.ads.filter((ad) => {
      if (ad.status !== "active") return false;
      if (ad.is_admin_ad) return true;
      if (ad.owner_id === null) return false;
      const owner = store.users.find((u) => u.id === ad.owner_id);
      if (!owner || owner.status === "banned") return false;
      const { ownerCostCoins } = getDurationPricing(ad.duration_seconds);
      if (owner.coins < ownerCostCoins) return false;
      if (requireMin5 && (linkCounts.get(owner.id) || 0) < 5) return false;
      return true;
    }).sort((a, b) => {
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
    }).map((ad) => {
      const lastCompleted = latestCompletedByAd.get(ad.id) || 0;
      const remainingMs = lastCompleted > 0 ? Math.max(0, cooldownMs - (now - lastCompleted)) : 0;
      const pricing = getDurationPricing(ad.duration_seconds);
      const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
      const vipBonus = currentVip ? Math.floor(baseReward * currentVip.bonusPercent / 100) : 0;
      const happyBonus = happyHour.active ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1)) : 0;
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
        cooldown_remaining_seconds: Math.ceil(remainingMs / 1e3)
      };
    });
    const hourlyStats = currentUser ? getUserHourlyClickStats(currentUser.id, now) : {
      clicksCount: 0,
      maxClicks: Math.max(0, Number.parseInt(store.settings.hourly_max_clicks, 10) || 0),
      nextSlotSeconds: 0
    };
    res.json({ ads: visibleAds, hourlyStats, happyHour });
  });
  app.post("/api/ads/:id/start-view", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId);
    if (!ad || ad.status !== "active") {
      res.status(404).json({ error: "\u098F\u0987 \u098F\u09A1\u099F\u09BF \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u099A\u09CD\u099B\u09C7 \u09A8\u09BE\u0964" });
      return;
    }
    if (ad.owner_id === user.id) {
      res.status(400).json({ error: "\u09A8\u09BF\u099C\u09C7\u09B0 \u098F\u09A1\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09C7 \u0995\u09DF\u09C7\u09A8 \u09A8\u09C7\u0993\u09DF\u09BE \u09AF\u09BE\u09AC\u09C7 \u09A8\u09BE\u0964" });
      return;
    }
    const pricing = getDurationPricing(ad.duration_seconds);
    if (!ad.is_admin_ad && ad.owner_id !== null) {
      const owner = store.users.find((u) => u.id === ad.owner_id);
      if (!owner || owner.status === "banned" || owner.coins < pricing.ownerCostCoins) {
        res.status(400).json({ error: "\u098F\u0987 \u098F\u09A1\u09C7\u09B0 \u09AE\u09BE\u09B2\u09BF\u0995\u09C7\u09B0 \u0995\u09DF\u09C7\u09A8 \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7 \u0997\u09C7\u099B\u09C7\u0964" });
        return;
      }
    }
    const now = Date.now();
    const hourlyStats = getUserHourlyClickStats(user.id, now);
    if (hourlyStats.maxClicks > 0 && hourlyStats.clicksCount >= hourlyStats.maxClicks) {
      const waitMin = Math.max(1, Math.ceil(hourlyStats.nextSlotSeconds / 60));
      res.status(429).json({
        error: `\u09E7 \u0998\u09A8\u09CD\u099F\u09BE\u09DF \u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A ${hourlyStats.maxClicks}\u099F\u09BF \u098F\u09A1 \u0995\u09CD\u09B2\u09BF\u0995 \u09B2\u09BF\u09AE\u09BF\u099F \u09AA\u09C2\u09B0\u09CD\u09A3 \u09B9\u09DF\u09C7\u099B\u09C7\u0964 ${waitMin} \u09AE\u09BF\u09A8\u09BF\u099F \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u09A6\u09C7\u0996\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8\u0964`
      });
      return;
    }
    const cooldownMin = Math.max(1, Number.parseInt(store.settings.ad_cooldown_minutes, 10) || 60);
    const cooldownMs = cooldownMin * 60 * 1e3;
    const recentSession = store.view_sessions.find(
      (s) => s.user_id === user.id && s.ad_id === adId && s.completed_at !== null && now - s.completed_at < cooldownMs
    );
    if (recentSession && recentSession.completed_at !== null) {
      const remainingMin = Math.ceil((cooldownMs - (now - recentSession.completed_at)) / 6e4);
      res.status(429).json({
        error: `\u098F\u0987 \u098F\u09A1\u099F\u09BF \u09A6\u09C7\u0996\u09C7\u099B\u09C7\u09A8\u0964 ${remainingMin} \u09AE\u09BF\u09A8\u09BF\u099F \u09AA\u09B0 \u0986\u09AC\u09BE\u09B0 \u098F\u0987 \u098F\u09A1\u099F\u09BF \u09A6\u09C7\u0996\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8 (\u09AC\u09BE\u0995\u09BF \u098F\u09A1\u0997\u09C1\u09B2\u09CB \u09A6\u09C7\u0996\u09BE \u09AF\u09BE\u09AC\u09C7)\u0964`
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
      coins_awarded: 0
    });
    if (store.view_sessions.length > 5e3) {
      store.view_sessions.splice(0, store.view_sessions.length - 5e3);
    }
    saveDatabase();
    const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
    const vipInfo = getUserVipInfo(user);
    const vipBonus = Math.floor(baseReward * vipInfo.bonusPercent / 100);
    const happyHour = getActiveHappyHourInfo();
    const happyBonus = happyHour.active ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1)) : 0;
    const rewardCoins = baseReward + vipBonus + happyBonus;
    res.json({
      sessionId,
      durationSeconds: ad.duration_seconds,
      rewardCoins,
      url: ad.url,
      requireAdClick: store.settings.require_ad_click !== "false"
    });
  });
  app.post("/api/ads/:id/mark-clicked", requireAuth, (req, res) => {
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const { sessionId } = req.body;
    if (typeof sessionId !== "string" || !sessionId) {
      res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AD\u09BF\u0989 \u09B8\u09C7\u09B6\u09A8\u0964" });
      return;
    }
    const session = store.view_sessions.find(
      (s) => s.id === sessionId && s.user_id === user.id && s.ad_id === adId
    );
    if (!session) {
      res.status(404).json({ error: "\u09AD\u09BF\u0989 \u09B8\u09C7\u09B6\u09A8 \u0996\u09C1\u0981\u099C\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    session.ad_clicked = true;
    saveDatabase();
    res.json({ ok: true });
  });
  app.post("/api/ads/:id/complete-view", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const { sessionId, adClicked, isAutoPlay } = req.body;
    if (typeof sessionId !== "string" || !sessionId) {
      res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u09AD\u09BF\u0989 \u09B8\u09C7\u09B6\u09A8\u0964" });
      return;
    }
    const ad = store.ads.find((a) => a.id === adId);
    const session = store.view_sessions.find(
      (s) => s.id === sessionId && s.user_id === user.id && s.ad_id === adId
    );
    if (!ad || !session) {
      res.status(404).json({ error: "\u09AD\u09BF\u0989 \u09B8\u09C7\u09B6\u09A8 \u0996\u09C1\u0981\u099C\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (session.completed_at !== null) {
      res.status(400).json({ error: "\u098F\u0987 \u09AD\u09BF\u0989\u09DF\u09C7\u09B0 \u0995\u09DF\u09C7\u09A8 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const now = Date.now();
    const elapsedMs = now - session.started_at;
    if (elapsedMs < (ad.duration_seconds - 1) * 1e3) {
      res.status(400).json({ error: "\u09A8\u09BF\u09B0\u09CD\u09A7\u09BE\u09B0\u09BF\u09A4 \u09B8\u09AE\u09DF \u09B6\u09C7\u09B7 \u09B9\u0993\u09DF\u09BE\u09B0 \u0986\u0997\u09C7 \u0995\u09DF\u09C7\u09A8 \u09A6\u09BE\u09AC\u09BF \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7 \u09A8\u09BE\u0964" });
      return;
    }
    const isSubscribedAutoPlay = Boolean(
      isAutoPlay === true && user.auto_play_expires_at > now && store.settings.auto_play_enabled === "true"
    );
    if (adClicked === true) {
      session.ad_clicked = true;
    }
    if (store.settings.require_ad_click !== "false" && !isSubscribedAutoPlay && !session.ad_clicked) {
      res.status(400).json({ error: "\u0995\u09DF\u09C7\u09A8 \u09AA\u09C7\u09A4\u09C7 \u09B9\u09B2\u09C7 \u0986\u0997\u09C7 \u098F\u09A1 \u09B2\u09BF\u0982\u0995\u09C7 \u0995\u09CD\u09B2\u09BF\u0995 \u0995\u09B0\u09A4\u09C7 \u09B9\u09AC\u09C7!" });
      return;
    }
    const pricing = getDurationPricing(ad.duration_seconds);
    const baseReward = ad.is_admin_ad ? ad.reward_coins : pricing.rewardCoins;
    const vipInfo = getUserVipInfo(user);
    const vipBonus = Math.floor(baseReward * vipInfo.bonusPercent / 100);
    const happyHour = getActiveHappyHourInfo();
    const happyBonus = happyHour.active ? Math.floor((baseReward + vipBonus) * (happyHour.multiplier - 1)) : 0;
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
    if (!ad.daily_views || typeof ad.daily_views !== "object") {
      ad.daily_views = {};
    }
    ad.daily_views[today] = (ad.daily_views[today] || 0) + 1;
    const dateKeys = Object.keys(ad.daily_views).sort();
    if (dateKeys.length > 14) {
      for (const oldKey of dateKeys.slice(0, dateKeys.length - 14)) {
        delete ad.daily_views[oldKey];
      }
    }
    if (store.settings.spin_enabled !== "false") {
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
          "\u09B2\u09BE\u0995\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8 \u099F\u09BF\u0995\u09BF\u099F!",
          `${adsPerTicket}\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09BE \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u09B9\u0993\u09DF\u09BE\u09DF +${earnedTickets}\u099F\u09BF \u09AB\u09CD\u09B0\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8 \u099F\u09BF\u0995\u09BF\u099F \u09AA\u09C7\u09DF\u09C7\u099B\u09C7\u09A8!`,
          "reward"
        );
      }
    }
    if (user.referred_by_id !== null) {
      const commissionPct = Math.max(
        0,
        Math.min(50, Number.parseFloat(store.settings.referral_commission_percent) || 0)
      );
      const commissionCoins = Math.floor(rewardCoins * commissionPct / 100);
      if (commissionCoins > 0) {
        const referrer = store.users.find(
          (u) => u.id === user.referred_by_id && u.status === "active"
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
      hourlyStats: getUserHourlyClickStats(user.id, now)
    });
  });
  app.post("/api/spin", requireAuth, (req, res) => {
    const user = req.authUser;
    if (store.settings.spin_enabled === "false") {
      res.status(403).json({ error: "\u09B2\u09BE\u0995\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8 \u09B9\u09C1\u0987\u09B2 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    ensureDailyFreeSpin(user);
    if ((user.spin_tickets ?? 0) < 1) {
      const target = Math.max(1, Number.parseInt(store.settings.spin_ads_per_ticket, 10) || 10);
      res.status(400).json({
        error: `\u0986\u09AA\u09A8\u09BE\u09B0 \u0995\u09CB\u09A8\u09CB \u09B8\u09CD\u09AA\u09BF\u09A8 \u099F\u09BF\u0995\u09BF\u099F \u09A8\u09C7\u0987\u0964 \u09AA\u09CD\u09B0\u09A4\u09BF\u09A6\u09BF\u09A8 \u09AB\u09CD\u09B0\u09BF \u0985\u09A5\u09AC\u09BE \u09AA\u09CD\u09B0\u09A4\u09BF ${target}\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09B2\u09C7 \u09E7\u099F\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8 \u099F\u09BF\u0995\u09BF\u099F \u09AA\u09BE\u09AC\u09C7\u09A8\u0964`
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
      "\u09B2\u09BE\u0995\u09BF \u09B8\u09CD\u09AA\u09BF\u09A8 \u099C\u09DF!",
      `\u09B2\u09BE\u0995\u09BF \u09B9\u09C1\u0987\u09B2 \u0998\u09C1\u09B0\u09BF\u09DF\u09C7 +${prizeCoins} \u09AC\u09CB\u09A8\u09BE\u09B8 \u0995\u09DF\u09C7\u09A8 \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8!`,
      "reward"
    );
    saveDatabase();
    res.json({
      segmentIndex,
      prizeCoins,
      user: sanitizeUser(user)
    });
  });
  app.post("/api/badges/claim", requireAuth, (req, res) => {
    const user = req.authUser;
    const { badgeId } = req.body;
    if (typeof badgeId !== "string") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09AC\u09CD\u09AF\u09BE\u099C \u0986\u0987\u09A1\u09BF \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const statuses = getAchievementStatuses(user);
    const badge = statuses.find((b) => b.id === badgeId);
    if (!badge) {
      res.status(404).json({ error: "\u09AC\u09CD\u09AF\u09BE\u099C\u099F\u09BF \u0996\u09C1\u0981\u099C\u09C7 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (!badge.unlocked) {
      res.status(400).json({ error: "\u098F\u0987 \u09AC\u09CD\u09AF\u09BE\u099C\u099F\u09BF\u09B0 \u09B6\u09B0\u09CD\u09A4 \u098F\u0996\u09A8\u09CB \u09AA\u09C2\u09B0\u09A3 \u09B9\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (badge.claimed) {
      res.status(400).json({ error: "\u098F\u0987 \u09AC\u09CD\u09AF\u09BE\u099C\u09C7\u09B0 \u09AC\u09CB\u09A8\u09BE\u09B8 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A8\u09C7\u0993\u09DF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    rolloverUserPeriods(user);
    user.claimed_badges = [...user.claimed_badges ?? [], badge.id];
    user.coins += badge.rewardCoins;
    user.daily_coins_earned += badge.rewardCoins;
    user.weekly_coins_earned = (user.weekly_coins_earned ?? 0) + badge.rewardCoins;
    user.monthly_coins_earned += badge.rewardCoins;
    user.xp = (user.xp ?? 0) + 40;
    pushNotification(
      user.id,
      "\u09AC\u09CD\u09AF\u09BE\u099C \u0986\u09A8\u09B2\u0995 \u09AC\u09CB\u09A8\u09BE\u09B8!",
      `"${badge.titleBn}" \u09AC\u09CD\u09AF\u09BE\u099C \u0985\u09B0\u09CD\u099C\u09A8\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF +${badge.rewardCoins} \u0995\u09DF\u09C7\u09A8 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
      "reward"
    );
    saveDatabase();
    res.json({
      badgeId: badge.id,
      coinsAwarded: badge.rewardCoins,
      user: sanitizeUser(user)
    });
  });
  app.post("/api/rewards/mystery-box", requireAuth, (req, res) => {
    const user = req.authUser;
    if (store.settings.mystery_box_enabled === "false") {
      res.status(403).json({ error: "\u09AE\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09BF \u09AC\u0995\u09CD\u09B8 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const now = Date.now();
    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.mystery_box_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1e3;
    const lastOpened = user.last_mystery_box_at ?? 0;
    if (lastOpened > 0 && now - lastOpened < cooldownMs) {
      const remainingMins = Math.max(1, Math.ceil((cooldownMs - (now - lastOpened)) / 6e4));
      res.status(400).json({
        error: `\u09AA\u09B0\u09AC\u09B0\u09CD\u09A4\u09C0 \u09AE\u09BF\u09B8\u09CD\u099F\u09CD\u09B0\u09BF \u09AC\u0995\u09CD\u09B8 \u0996\u09C1\u09B2\u09A4\u09C7 \u0986\u09B0\u0993 \u09AA\u09CD\u09B0\u09BE\u09DF ${remainingMins} \u09AE\u09BF\u09A8\u09BF\u099F \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u09C1\u09A8\u0964`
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
      "\u09AE\u09BE\u0987\u09A8\u09BF\u0982 \u099F\u09CD\u09B0\u09C7\u099C\u09BE\u09B0 \u09AC\u0995\u09CD\u09B8!",
      `\u099F\u09CD\u09B0\u09C7\u099C\u09BE\u09B0 \u09AC\u0995\u09CD\u09B8 \u0996\u09C1\u09B2\u09C7 +${rewardCoins} \u09AC\u09CB\u09A8\u09BE\u09B8 \u0995\u09DF\u09C7\u09A8 \u09AA\u09C7\u09DF\u09C7\u099B\u09C7\u09A8!`,
      "reward"
    );
    saveDatabase();
    res.json({
      coinsAwarded: rewardCoins,
      nextBoxAt: now + cooldownMs,
      user: sanitizeUser(user)
    });
  });
  const taskStartTimestamps = /* @__PURE__ */ new Map();
  app.get("/api/tasks", (req, res) => {
    const currentUser = extractBearerUser(req);
    const tasks = store.special_tasks.filter((t) => t.status === "active").sort((a, b) => b.created_at - a.created_at).map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      url: t.url,
      platform: t.platform,
      reward_coins: t.reward_coins,
      total_completed: t.completed_user_ids.length,
      completed: currentUser ? t.completed_user_ids.includes(currentUser.id) : false,
      created_at: t.created_at
    }));
    res.json({ tasks });
  });
  app.post("/api/tasks/:id/start", requireAuth, (req, res) => {
    const user = req.authUser;
    const taskId = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === taskId && t.status === "active");
    if (!task) {
      res.status(404).json({ error: "\u099F\u09BE\u09B8\u09CD\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (task.completed_user_ids.includes(user.id)) {
      res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u098F\u0987 \u099F\u09BE\u09B8\u09CD\u0995\u099F\u09BF \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09C7\u099B\u09C7\u09A8\u0964" });
      return;
    }
    taskStartTimestamps.set(`${user.id}:${task.id}`, Date.now());
    res.json({ ok: true, waitSeconds: 5 });
  });
  app.post("/api/tasks/:id/claim", requireAuth, (req, res) => {
    const user = req.authUser;
    const taskId = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === taskId && t.status === "active");
    if (!task) {
      res.status(404).json({ error: "\u099F\u09BE\u09B8\u09CD\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (task.completed_user_ids.includes(user.id)) {
      res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u098F\u0987 \u099F\u09BE\u09B8\u09CD\u0995\u09C7\u09B0 \u0995\u09DF\u09C7\u09A8 \u09A8\u09BF\u09DF\u09C7\u099B\u09C7\u09A8\u0964" });
      return;
    }
    const key = `${user.id}:${task.id}`;
    const startedAt = taskStartTimestamps.get(key);
    if (!startedAt || Date.now() - startedAt < 4e3) {
      res.status(400).json({
        error: "\u0986\u0997\u09C7 \u099F\u09BE\u09B8\u09CD\u0995 \u09B2\u09BF\u0982\u0995\u09C7 \u09AD\u09BF\u099C\u09BF\u099F \u0995\u09B0\u09C7 \u0985\u09A8\u09CD\u09A4\u09A4 \u09EB \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1 \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u09C1\u09A8, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0995\u09CD\u09B2\u09C7\u0987\u09AE \u0995\u09B0\u09C1\u09A8\u0964"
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
      "\u09B8\u09CD\u09AA\u09C7\u09B6\u09BE\u09B2 \u099F\u09BE\u09B8\u09CD\u0995 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8!",
      `"${task.title}" \u099F\u09BE\u09B8\u09CD\u0995 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u0995\u09B0\u09C7 +${task.reward_coins} \u0995\u09DF\u09C7\u09A8 \u09AA\u09C7\u09DF\u09C7\u099B\u09C7\u09A8\u0964`,
      "reward"
    );
    saveDatabase();
    res.json({
      taskId: task.id,
      coinsAwarded: task.reward_coins,
      user: sanitizeUser(user)
    });
  });
  const tapGameSessions = /* @__PURE__ */ new Map();
  function buildQuizPayload(user) {
    const { today } = getDhakaDateInfo();
    const enabled = store.settings.quiz_enabled !== "false";
    const dailyLimit = Math.max(1, Math.min(12, Number.parseInt(store.settings.quiz_daily_limit, 10) || 3));
    const rewardCoins = Math.max(1, Number.parseInt(store.settings.quiz_reward_coins, 10) || 10);
    let answeredToday = 0;
    let answeredIds = [];
    if (user && user.quiz_date === today) {
      answeredToday = user.quiz_count ?? 0;
      answeredIds = Array.isArray(user.quiz_answered_ids) ? user.quiz_answered_ids : [];
    }
    const availableQuestions = QUIZ_BANK.filter((q) => !answeredIds.includes(q.id));
    const nextQ = enabled && answeredToday < dailyLimit && availableQuestions.length > 0 ? availableQuestions[(answeredToday + (user?.id ?? 0)) % availableQuestions.length] : null;
    return {
      enabled,
      answeredToday,
      dailyLimit,
      rewardCoins,
      question: nextQ ? { id: nextQ.id, questionBn: nextQ.questionBn, optionsBn: nextQ.optionsBn } : null
    };
  }
  app.get("/api/games/overview", (req, res) => {
    const user = extractBearerUser(req);
    const activeRound = getOrCreateOpenRaffleRound();
    const maxPerUser = Math.max(
      1,
      Number.parseInt(store.settings.raffle_max_tickets_per_user, 10) || 20
    );
    const recentWinners = store.raffles.filter((r) => r.status === "drawn" && r.winner_uid).sort((a, b) => (b.drawn_at || 0) - (a.drawn_at || 0)).slice(0, 5).map((r) => sanitizeRaffleRound(r, user?.id));
    const tapCooldownMin = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const tapMaxCoins = Math.max(1, Number.parseInt(store.settings.tap_game_max_coins, 10) || 20);
    const lastTapAt = user?.last_tap_game_at ?? 0;
    const nextTapAt = lastTapAt > 0 ? lastTapAt + tapCooldownMin * 60 * 1e3 : 0;
    res.json({
      raffle: {
        enabled: store.settings.raffle_enabled !== "false",
        maxTicketsPerUser: maxPerUser,
        activeRound: sanitizeRaffleRound(activeRound, user?.id),
        recentWinners
      },
      quiz: buildQuizPayload(user),
      tapGame: {
        enabled: store.settings.tap_game_enabled !== "false",
        cooldownMinutes: tapCooldownMin,
        maxCoins: tapMaxCoins,
        lastPlayedAt: lastTapAt,
        nextPlayAt: nextTapAt
      }
    });
  });
  app.post("/api/raffle/buy", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    if (store.settings.raffle_enabled === "false") {
      res.status(403).json({ error: "\u09B2\u099F\u09BE\u09B0\u09BF / \u09B0\u200D\u09CD\u09AF\u09BE\u09AB\u09C7\u09B2 \u09A1\u09CD\u09B0 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const rawCount = Number(req.body.count ?? 1);
    const count = Math.floor(rawCount);
    const maxPerUser = Math.max(
      1,
      Number.parseInt(store.settings.raffle_max_tickets_per_user, 10) || 20
    );
    if (!Number.isFinite(count) || count < 1 || count > maxPerUser) {
      res.status(400).json({ error: `\u098F\u0995\u09AC\u09BE\u09B0\u09C7 \u09E7 \u09A5\u09C7\u0995\u09C7 ${maxPerUser}\u099F\u09BF \u099F\u09BF\u0995\u09BF\u099F \u0995\u09BF\u09A8\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8\u0964` });
      return;
    }
    const round = getOrCreateOpenRaffleRound();
    const existing = round.tickets.find((t) => t.user_id === user.id);
    const currentMine = existing ? existing.count : 0;
    if (currentMine + count > maxPerUser) {
      res.status(400).json({
        error: `\u098F\u0995 \u09B0\u09BE\u0989\u09A8\u09CD\u09A1\u09C7 \u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A ${maxPerUser}\u099F\u09BF \u099F\u09BF\u0995\u09BF\u099F \u0995\u09C7\u09A8\u09BE \u09AF\u09BE\u09DF (\u0986\u09AA\u09A8\u09BE\u09B0 \u0986\u099B\u09C7 ${currentMine}\u099F\u09BF)\u0964`
      });
      return;
    }
    const totalCost = count * round.ticket_cost;
    if (user.coins < totalCost) {
      res.status(400).json({ error: `${count}\u099F\u09BF \u099F\u09BF\u0995\u09BF\u099F\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF ${totalCost} \u0995\u09DF\u09C7\u09A8 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8\u0964` });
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
        count
      });
    }
    round.total_tickets += count;
    saveDatabase();
    res.json({
      countBought: count,
      totalCost,
      activeRound: sanitizeRaffleRound(round, user.id),
      user: sanitizeUser(user)
    });
  });
  app.post("/api/games/quiz/answer", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    if (store.settings.quiz_enabled === "false") {
      res.status(403).json({ error: "\u09A1\u09C7\u0987\u09B2\u09BF \u0995\u09C1\u0987\u099C \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const { questionId, selectedIndex } = req.body;
    const qId = Number(questionId);
    const ansIdx = Number(selectedIndex);
    const question = QUIZ_BANK.find((q) => q.id === qId);
    if (!question || !Number.isInteger(ansIdx) || ansIdx < 0 || ansIdx >= question.optionsBn.length) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09AA\u09CD\u09B0\u09B6\u09CD\u09A8 \u0993 \u0989\u09A4\u09CD\u09A4\u09B0 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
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
      res.status(400).json({ error: `\u0986\u099C\u0995\u09C7\u09B0 \u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A ${dailyLimit}\u099F\u09BF \u0995\u09C1\u0987\u099C \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7\u099B\u09C7\u0964 \u0986\u0997\u09BE\u09AE\u09C0\u0995\u09BE\u09B2 \u0986\u09AC\u09BE\u09B0 \u0996\u09C7\u09B2\u09C1\u09A8!` });
      return;
    }
    if ((user.quiz_answered_ids ?? []).includes(question.id)) {
      res.status(400).json({ error: "\u098F\u0987 \u09AA\u09CD\u09B0\u09B6\u09CD\u09A8\u09C7\u09B0 \u0989\u09A4\u09CD\u09A4\u09B0 \u0986\u099C \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A6\u09BF\u09DF\u09C7\u099B\u09C7\u09A8\u0964" });
      return;
    }
    user.quiz_count = (user.quiz_count ?? 0) + 1;
    user.quiz_answered_ids = [...user.quiz_answered_ids ?? [], question.id];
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
      quiz: buildQuizPayload(user)
    });
  });
  app.post("/api/games/tap/start", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    if (store.settings.tap_game_enabled === "false") {
      res.status(403).json({ error: "\u099F\u09CD\u09AF\u09BE\u09AA \u09AE\u09BE\u0987\u09A8\u09BF\u0982 \u0997\u09C7\u09AE \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const now = Date.now();
    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1e3;
    const lastPlayed = user.last_tap_game_at ?? 0;
    if (lastPlayed > 0 && now - lastPlayed < cooldownMs) {
      const remMins = Math.max(1, Math.ceil((cooldownMs - (now - lastPlayed)) / 6e4));
      res.status(400).json({ error: `\u09AA\u09B0\u09AC\u09B0\u09CD\u09A4\u09C0 \u099F\u09CD\u09AF\u09BE\u09AA \u099A\u09CD\u09AF\u09BE\u09B2\u09C7\u099E\u09CD\u099C \u0996\u09C7\u09B2\u09A4\u09C7 \u0986\u09B0\u0993 ${remMins} \u09AE\u09BF\u09A8\u09BF\u099F \u0985\u09AA\u09C7\u0995\u09CD\u09B7\u09BE \u0995\u09B0\u09C1\u09A8\u0964` });
      return;
    }
    const sessionId = crypto.randomUUID();
    tapGameSessions.set(sessionId, { userId: user.id, startedAt: now });
    if (tapGameSessions.size > 1e3) {
      const oldest = tapGameSessions.keys().next().value;
      if (oldest) tapGameSessions.delete(oldest);
    }
    res.json({ sessionId, durationSeconds: 10 });
  });
  app.post("/api/games/tap/claim", requireAuth, (req, res) => {
    if (!ensureNotMaintenance(req, res)) return;
    const user = req.authUser;
    const { sessionId, taps } = req.body;
    if (typeof sessionId !== "string" || !sessionId) {
      res.status(400).json({ error: "\u0985\u09AC\u09C8\u09A7 \u0997\u09C7\u09AE \u09B8\u09C7\u09B6\u09A8\u0964" });
      return;
    }
    const sess = tapGameSessions.get(sessionId);
    if (!sess || sess.userId !== user.id) {
      res.status(400).json({ error: "\u0997\u09C7\u09AE \u09B8\u09C7\u09B6\u09A8 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF \u09AC\u09BE \u09AE\u09C7\u09DF\u09BE\u09A6 \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const now = Date.now();
    if (now - sess.startedAt < 8500) {
      res.status(400).json({ error: "\u0997\u09C7\u09AE\u09C7\u09B0 \u09E7\u09E6 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1 \u09B8\u09AE\u09CD\u09AA\u09C2\u09B0\u09CD\u09A3 \u0995\u09B0\u09C1\u09A8!" });
      return;
    }
    tapGameSessions.delete(sessionId);
    const cooldownMins = Math.max(
      1,
      Number.parseInt(store.settings.tap_game_cooldown_minutes, 10) || 120
    );
    const cooldownMs = cooldownMins * 60 * 1e3;
    const lastPlayed = user.last_tap_game_at ?? 0;
    if (lastPlayed > 0 && now - lastPlayed < cooldownMs) {
      res.status(400).json({ error: "\u0997\u09C7\u09AE \u0995\u09C1\u09B2\u09A1\u09BE\u0989\u09A8 \u099A\u09B2\u099B\u09C7\u0964" });
      return;
    }
    const cleanTaps = Math.min(120, Math.max(0, Math.floor(Number(taps) || 0)));
    const maxCoins = Math.max(1, Number.parseInt(store.settings.tap_game_max_coins, 10) || 20);
    const coinsAwarded = cleanTaps < 5 ? 0 : Math.min(maxCoins, Math.max(1, Math.round(cleanTaps / 50 * maxCoins)));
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
        "\u099F\u09CD\u09AF\u09BE\u09AA \u09AE\u09BE\u0987\u09A8\u09BF\u0982 \u09B0\u09BF\u0993\u09DF\u09BE\u09B0\u09CD\u09A1!",
        `${cleanTaps} \u099F\u09CD\u09AF\u09BE\u09AA \u0995\u09B0\u09C7 +${coinsAwarded} \u09AC\u09CB\u09A8\u09BE\u09B8 \u0995\u09DF\u09C7\u09A8 \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8!`,
        "reward"
      );
    }
    saveDatabase();
    res.json({
      taps: cleanTaps,
      coinsAwarded,
      nextPlayAt: now + cooldownMs,
      user: sanitizeUser(user)
    });
  });
  app.get("/api/notifications", requireAuth, (req, res) => {
    const user = req.authUser;
    const items = store.notifications.filter((n) => n.user_id === user.id).sort((a, b) => b.created_at - a.created_at).slice(0, 30);
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({ notifications: items, unreadCount });
  });
  app.post("/api/notifications/read", requireAuth, (req, res) => {
    const user = req.authUser;
    const { id } = req.body;
    let changed = false;
    for (const n of store.notifications) {
      if (n.user_id === user.id && !n.read) {
        if (id === void 0 || n.id === Number(id)) {
          n.read = true;
          changed = true;
        }
      }
    }
    if (changed) saveDatabase();
    res.json({ ok: true });
  });
  app.post("/api/notifications/clear", requireAuth, (req, res) => {
    const user = req.authUser;
    const { id, ids } = req.body;
    const before = store.notifications.length;
    if (Array.isArray(ids) && ids.length > 0) {
      const idSet = new Set(ids.map((v) => Number(v)).filter((v) => Number.isFinite(v)));
      store.notifications = store.notifications.filter(
        (n) => !(n.user_id === user.id && idSet.has(n.id))
      );
    } else if (id !== void 0 && id !== null) {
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
  app.get("/api/referrals", requireAuth, (req, res) => {
    const user = req.authUser;
    const referrals = store.users.filter((u) => u.referred_by_id === user.id).sort((a, b) => b.created_at - a.created_at).map((u) => ({
      uid: u.uid,
      name: u.name,
      total_ads_viewed: u.total_ads_viewed,
      created_at: u.created_at
    }));
    res.json({
      referralCount: user.referral_count,
      referralCoinsEarned: user.referral_coins_earned,
      referrals
    });
  });
  app.post("/api/rewards/checkin", requireAuth, (req, res) => {
    const user = req.authUser;
    const { today, yesterday } = getDhakaDateInfo();
    if (user.last_checkin_date === today) {
      res.status(400).json({ error: "\u0986\u099C\u0995\u09C7\u09B0 \u09A1\u09C7\u0987\u09B2\u09BF \u099A\u09C7\u0995-\u0987\u09A8 \u09AC\u09CB\u09A8\u09BE\u09B8 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A8\u09BF\u09DF\u09C7\u099B\u09C7\u09A8!" });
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
      user: sanitizeUser(user)
    });
  });
  app.post("/api/rewards/claim-mission", requireAuth, (req, res) => {
    const user = req.authUser;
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
      res.status(400).json({ error: `\u09AE\u09BF\u09B6\u09A8 \u09AA\u09C2\u09B0\u09A3 \u0995\u09B0\u09A4\u09C7 \u0986\u099C \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 ${targetAds}\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09C1\u09A8\u0964` });
      return;
    }
    if (user.daily_mission_claimed) {
      res.status(400).json({ error: "\u0986\u099C\u0995\u09C7\u09B0 \u09AE\u09BF\u09B6\u09A8 \u09B0\u09BF\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09A6\u09BE\u09AC\u09BF \u0995\u09B0\u09C7\u099B\u09C7\u09A8!" });
      return;
    }
    if (user.daily_ads_count < targetAds) {
      res.status(400).json({
        error: `\u0986\u09B0\u0993 ${targetAds - user.daily_ads_count}\u099F\u09BF \u098F\u09A1 \u09A6\u09C7\u0996\u09B2\u09C7 \u09AE\u09BF\u09B6\u09A8 \u09B0\u09BF\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09AA\u09BE\u09AC\u09C7\u09A8\u0964`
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
      user: sanitizeUser(user)
    });
  });
  app.get("/api/leaderboard", (_req, res) => {
    settlePreviousWeekPrizes();
    const { today, week, month } = getDhakaDateInfo();
    const [prize1, prize2, prize3] = getWeeklyPrizeAmounts();
    const daily = store.users.filter((u) => u.status === "active" && u.daily_ads_date === today && u.daily_coins_earned > 0).sort((a, b) => b.daily_coins_earned - a.daily_coins_earned || b.daily_ads_count - a.daily_ads_count).slice(0, 10).map((u, idx) => ({
      rank: idx + 1,
      uid: u.uid,
      name: u.name,
      avatar_id: u.avatar_id || "cyber_miner",
      ads_viewed: u.daily_ads_count,
      coins_earned: u.daily_coins_earned
    }));
    const weekly = store.users.filter(
      (u) => u.status === "active" && u.weekly_ads_week === week && (u.weekly_coins_earned ?? 0) > 0
    ).sort(
      (a, b) => (b.weekly_coins_earned ?? 0) - (a.weekly_coins_earned ?? 0) || (b.weekly_ads_count ?? 0) - (a.weekly_ads_count ?? 0)
    ).slice(0, 10).map((u, idx) => ({
      rank: idx + 1,
      uid: u.uid,
      name: u.name,
      avatar_id: u.avatar_id || "cyber_miner",
      ads_viewed: u.weekly_ads_count ?? 0,
      coins_earned: u.weekly_coins_earned ?? 0
    }));
    const monthly = store.users.filter((u) => u.status === "active" && u.monthly_ads_month === month && u.monthly_coins_earned > 0).sort(
      (a, b) => b.monthly_coins_earned - a.monthly_coins_earned || b.monthly_ads_count - a.monthly_ads_count
    ).slice(0, 10).map((u, idx) => ({
      rank: idx + 1,
      uid: u.uid,
      name: u.name,
      avatar_id: u.avatar_id || "cyber_miner",
      ads_viewed: u.monthly_ads_count,
      coins_earned: u.monthly_coins_earned
    }));
    const latestPrizeRecord = store.weekly_prize_history.length > 0 ? store.weekly_prize_history[store.weekly_prize_history.length - 1] : null;
    res.json({
      today,
      week,
      month,
      daily,
      weekly,
      monthly,
      weeklyPrizes: {
        enabled: store.settings.weekly_prize_enabled !== "false",
        prize1,
        prize2,
        prize3,
        currentWeekAwarded: store.weekly_prize_history.some((h) => h.week === week)
      },
      lastWinners: latestPrizeRecord
    });
  });
  app.get("/api/my-links", requireAuth, (req, res) => {
    const user = req.authUser;
    const links = store.ads.filter((ad) => ad.owner_id === user.id && !ad.is_admin_ad).sort((a, b) => b.created_at - a.created_at);
    const last7Days = getLastNDhakaDates(7);
    const dailySeries = last7Days.map((day) => {
      const views = links.reduce((sum, link) => sum + (link.daily_views?.[day.date] || 0), 0);
      return { date: day.date, label: day.label, views };
    });
    const viewsLast7Days = dailySeries.reduce((sum, item) => sum + item.views, 0);
    const totalViewsAllTime = links.reduce((sum, link) => sum + link.views_count, 0);
    const totalCoinsSpent = links.reduce((sum, link) => sum + (link.coins_spent_total ?? 0), 0);
    const avgCostPerView = totalViewsAllTime > 0 ? Math.round(totalCoinsSpent / totalViewsAllTime * 10) / 10 : 0;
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
        dailySeries
      }
    });
  });
  app.post("/api/my-links", requireAuth, (req, res) => {
    const user = req.authUser;
    const userLinks = store.ads.filter((ad) => ad.owner_id === user.id && !ad.is_admin_ad);
    if (userLinks.length >= 10) {
      res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BF \u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A \u09E7\u09E6\u099F\u09BF \u098F\u09A1\u09B8\u09CD\u099F\u09C7\u09B0\u09BE \u09B2\u09BF\u0982\u0995 \u0985\u09CD\u09AF\u09BE\u09A1 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09AC\u09C7\u09A8\u0964" });
      return;
    }
    const { url, title, durationSeconds } = req.body;
    if (typeof url !== "string") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u098F\u09A1\u09B8\u09CD\u099F\u09C7\u09B0\u09BE \u09B2\u09BF\u0982\u0995 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const parsedUrl = sanitizeHttpUrl(url);
    if (!parsedUrl.valid) {
      res.status(400).json({ error: "\u09B2\u09BF\u0982\u0995\u099F\u09BF \u0985\u09AC\u09B6\u09CD\u09AF\u0987 https:// \u0985\u09A5\u09AC\u09BE http:// \u09A6\u09BF\u09DF\u09C7 \u09B6\u09C1\u09B0\u09C1 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const duration = Number(durationSeconds);
    if (!VALID_DURATIONS.includes(duration)) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09B8\u09C7\u0995\u09C7\u09A8\u09CD\u09A1 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8 (10, 15, 20, 30, 45, 60)\u0964" });
      return;
    }
    const cleanTitle = typeof title === "string" && title.trim().length > 0 ? title.trim().slice(0, 80) : parsedUrl.domain;
    store.counters.adId += 1;
    const newAd = {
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
      status: "active",
      views_count: 0,
      boost_expires_at: 0,
      is_pinned: false,
      created_at: Date.now()
    };
    store.ads.push(newAd);
    saveDatabase();
    res.status(201).json({ link: newAd });
  });
  app.post("/api/my-links/:id/boost", requireAuth, (req, res) => {
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);
    if (!ad) {
      res.status(404).json({ error: "\u09B2\u09BF\u0982\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (ad.status !== "active") {
      res.status(400).json({ error: "\u09AC\u09C1\u09B8\u09CD\u099F \u0995\u09B0\u09A4\u09C7 \u09B9\u09B2\u09C7 \u09B2\u09BF\u0982\u0995\u099F\u09BF \u0986\u0997\u09C7 Active \u09A5\u09BE\u0995\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const boostCost = Math.max(1, Number.parseInt(store.settings.boost_cost_coins, 10) || 50);
    const boostHours = Math.max(1, Number.parseInt(store.settings.boost_duration_hours, 10) || 6);
    if (user.coins < boostCost) {
      res.status(400).json({
        error: `\u098F\u09A1 \u09AC\u09C1\u09B8\u09CD\u099F \u0995\u09B0\u09A4\u09C7 ${boostCost} \u0995\u09DF\u09C7\u09A8 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8\u0964 \u0986\u09AA\u09A8\u09BE\u09B0 \u0986\u099B\u09C7 ${user.coins} \u0995\u09DF\u09C7\u09A8\u0964`
      });
      return;
    }
    user.coins -= boostCost;
    const baseTime = Math.max(Date.now(), ad.boost_expires_at || 0);
    ad.boost_expires_at = baseTime + boostHours * 60 * 60 * 1e3;
    saveDatabase();
    res.json({
      link: ad,
      user: sanitizeUser(user),
      boostHours,
      boostCost
    });
  });
  app.patch("/api/my-links/:id", requireAuth, (req, res) => {
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);
    if (!ad) {
      res.status(404).json({ error: "\u09B2\u09BF\u0982\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    const { status, durationSeconds, title } = req.body;
    if (status === "active" || status === "paused") {
      ad.status = status;
    }
    if (durationSeconds !== void 0) {
      const dur = Number(durationSeconds);
      if (VALID_DURATIONS.includes(dur)) {
        ad.duration_seconds = dur;
        ad.reward_coins = calculateRewardForDuration(dur);
      }
    }
    if (typeof title === "string" && title.trim().length > 0) {
      ad.title = title.trim().slice(0, 80);
    }
    saveDatabase();
    res.json({ link: ad });
  });
  app.delete("/api/my-links/:id", requireAuth, (req, res) => {
    const user = req.authUser;
    const adId = Number.parseInt(String(req.params.id), 10);
    const idx = store.ads.findIndex((a) => a.id === adId && a.owner_id === user.id && !a.is_admin_ad);
    if (idx === -1) {
      res.status(404).json({ error: "\u09B2\u09BF\u0982\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    store.ads.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });
  app.get("/api/wallet", requireAuth, (req, res) => {
    const user = req.authUser;
    const withdrawals = store.withdrawals.filter((w) => w.user_id === user.id).sort((a, b) => b.created_at - a.created_at);
    const payments = store.payments.filter((p) => p.user_id === user.id).sort((a, b) => b.created_at - a.created_at);
    res.json({ withdrawals, payments });
  });
  app.post("/api/wallet/withdraw", requireAuth, sensitiveActionLimiter, (req, res) => {
    const user = req.authUser;
    const { gateway, accountNumber, coinsAmount } = req.body;
    if (gateway !== "bkash" && gateway !== "nagad") {
      res.status(400).json({ error: "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0997\u09C7\u099F\u0993\u09DF\u09C7 \u09B9\u09BF\u09B8\u09C7\u09AC\u09C7 \u09AC\u09BF\u0995\u09BE\u09B6 \u09AC\u09BE \u09A8\u0997\u09A6 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
      return;
    }
    if (typeof accountNumber !== "string" || !BD_PHONE_REGEX.test(accountNumber.trim())) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09E7\u09E7 \u09A1\u09BF\u099C\u09BF\u099F\u09C7\u09B0 \u09AC\u09BF\u0995\u09BE\u09B6/\u09A8\u0997\u09A6 \u09AE\u09CB\u09AC\u09BE\u0987\u09B2 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09A6\u09BF\u09A8 (01XXXXXXXXX)\u0964" });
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
      res.status(400).json({ error: `\u09B8\u09B0\u09CD\u09AC\u09A8\u09BF\u09AE\u09CD\u09A8 ${minWithdraw} \u0995\u09DF\u09C7\u09A8 \u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7\u0964` });
      return;
    }
    if (coins > user.coins) {
      res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F\u09C7 \u09AA\u09B0\u09CD\u09AF\u09BE\u09AA\u09CD\u09A4 \u0995\u09DF\u09C7\u09A8 \u09A8\u09C7\u0987\u0964" });
      return;
    }
    const vipInfo = getUserVipInfo(user);
    const grossBdt = Number((coins / coinsPer10Bdt * 10).toFixed(2));
    const feePct = vipInfo.withdrawFeePercent;
    const feeBdt = grossBdt * feePct / 100;
    const bdtAmount = Number(Math.max(0, grossBdt - feeBdt).toFixed(2));
    user.coins -= coins;
    store.counters.withdrawalId += 1;
    const validGateway = gateway;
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
      status: "pending",
      admin_note: "",
      created_at: Date.now(),
      processed_at: null
    };
    store.withdrawals.push(withdrawal);
    saveDatabase();
    res.status(201).json({ withdrawal, user: sanitizeUser(user) });
  });
  app.post("/api/wallet/payment", requireAuth, sensitiveActionLimiter, (req, res) => {
    const user = req.authUser;
    const { type, planDays, bdtAmount, gateway, senderNumber, trxId } = req.body;
    if (type !== "recharge" && type !== "subscription") {
      res.status(400).json({ error: "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F\u09C7\u09B0 \u09A7\u09B0\u09A8 \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
      return;
    }
    if (gateway !== "bkash" && gateway !== "nagad") {
      res.status(400).json({ error: "\u09AC\u09BF\u0995\u09BE\u09B6 \u09AC\u09BE \u09A8\u0997\u09A6 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
      return;
    }
    if (typeof senderNumber !== "string" || !BD_PHONE_REGEX.test(senderNumber.trim())) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09AA\u09CD\u09B0\u09C7\u09B0\u0995 \u09AE\u09CB\u09AC\u09BE\u0987\u09B2 \u09A8\u09AE\u09CD\u09AC\u09B0 \u09A6\u09BF\u09A8 (01XXXXXXXXX)\u0964" });
      return;
    }
    if (typeof trxId !== "string" || trxId.trim().length < 4 || trxId.trim().length > 40) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 Transaction ID (TrxID) \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const cleanTrx = trxId.trim().toUpperCase();
    if (store.payments.some((p) => p.trx_id === cleanTrx && p.status !== "rejected")) {
      res.status(409).json({ error: "\u098F\u0987 Transaction ID \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    let finalBdt = Number(bdtAmount);
    let finalPlanDays = 0;
    let finalCoins = 0;
    if (type === "subscription") {
      if (store.settings.auto_play_enabled !== "true") {
        res.status(403).json({ error: "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u0986\u099B\u09C7\u0964" });
        return;
      }
      const days = Number(planDays);
      const matchedPlan = getConfiguredPlans().find((p) => p.days === days);
      if (!matchedPlan) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
        return;
      }
      finalBdt = matchedPlan.bdt;
      finalPlanDays = matchedPlan.days;
    } else {
      if (!Number.isFinite(finalBdt) || finalBdt < 10 || finalBdt > 5e4) {
        res.status(400).json({ error: "\u09B8\u09B0\u09CD\u09AC\u09A8\u09BF\u09AE\u09CD\u09A8 \u09E7\u09E6 \u099F\u09BE\u0995\u09BE \u09A5\u09C7\u0995\u09C7 \u09B0\u09BF\u099A\u09BE\u09B0\u09CD\u099C \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7\u0964" });
        return;
      }
      const coinsPer10Bdt = Math.max(
        1,
        Number.parseInt(store.settings.coins_per_10_bdt, 10) || 100
      );
      finalCoins = Math.round(finalBdt / 10 * coinsPer10Bdt);
    }
    store.counters.paymentId += 1;
    const validType = type;
    const validGateway = gateway;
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
      status: "pending",
      admin_note: "",
      created_at: Date.now(),
      processed_at: null
    };
    store.payments.push(payment);
    saveDatabase();
    res.status(201).json({ payment });
  });
  app.post("/api/wallet/subscribe-with-coins", requireAuth, (req, res) => {
    const user = req.authUser;
    if (store.settings.auto_play_enabled !== "true") {
      res.status(403).json({ error: "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u0986\u099B\u09C7\u0964" });
      return;
    }
    if (store.settings.allow_coin_subscription === "false") {
      res.status(403).json({ error: "\u0995\u09DF\u09C7\u09A8 \u09A6\u09BF\u09DF\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u0986\u099B\u09C7\u0964" });
      return;
    }
    const { planDays } = req.body;
    const days = Number(planDays);
    const matchedPlan = getConfiguredPlans().find((p) => p.days === days);
    if (!matchedPlan) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8 \u09A8\u09BF\u09B0\u09CD\u09AC\u09BE\u099A\u09A8 \u0995\u09B0\u09C1\u09A8\u0964" });
      return;
    }
    const requiredCoins = Math.max(1, matchedPlan.coins);
    if (user.coins < requiredCoins) {
      res.status(400).json({ error: `\u098F\u0987 \u09AA\u09CD\u09B2\u09CD\u09AF\u09BE\u09A8\u09C7\u09B0 \u099C\u09A8\u09CD\u09AF ${requiredCoins} \u0995\u09DF\u09C7\u09A8 \u09AA\u09CD\u09B0\u09DF\u09CB\u099C\u09A8\u0964` });
      return;
    }
    user.coins -= requiredCoins;
    const baseTime = Math.max(Date.now(), user.auto_play_expires_at || 0);
    user.auto_play_expires_at = baseTime + days * 24 * 60 * 60 * 1e3;
    pushNotification(
      user.id,
      "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u099A\u09BE\u09B2\u09C1 \u09B9\u09DF\u09C7\u099B\u09C7!",
      `${requiredCoins} \u0995\u09DF\u09C7\u09A8 \u09A6\u09BF\u09DF\u09C7 ${days} \u09A6\u09BF\u09A8\u09C7\u09B0 \u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u09B8\u09AB\u09B2\u09AD\u09BE\u09AC\u09C7 \u099A\u09BE\u09B2\u09C1 \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
      "payment"
    );
    saveDatabase();
    res.json({ user: sanitizeUser(user) });
  });
  app.post("/api/redeem", requireAuth, sensitiveActionLimiter, (req, res) => {
    const user = req.authUser;
    const { code } = req.body;
    if (typeof code !== "string") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const cleanCode = code.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,24}$/.test(cleanCode)) {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const redeem = store.redeem_codes.find((r) => r.code === cleanCode);
    if (!redeem || redeem.status !== "active") {
      res.status(404).json({ error: "\u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1\u099F\u09BF \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF \u0985\u09A5\u09AC\u09BE \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const now = Date.now();
    if (redeem.expires_at > 0 && now > redeem.expires_at) {
      res.status(400).json({ error: "\u098F\u0987 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1\u09C7\u09B0 \u09AE\u09C7\u09DF\u09BE\u09A6 \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7 \u0997\u09C7\u099B\u09C7\u0964" });
      return;
    }
    if (redeem.used_user_ids.includes(user.id)) {
      res.status(400).json({ error: "\u0986\u09AA\u09A8\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u098F\u0987 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1\u099F\u09BF \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u09C7\u099B\u09C7\u09A8\u0964" });
      return;
    }
    if (redeem.used_user_ids.length >= redeem.max_uses) {
      res.status(400).json({ error: "\u098F\u0987 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1\u099F\u09BF\u09B0 \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u09B2\u09BF\u09AE\u09BF\u099F \u09B6\u09C7\u09B7 \u09B9\u09DF\u09C7 \u0997\u09C7\u099B\u09C7\u0964" });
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
      user: sanitizeUser(user)
    });
  });
  app.get("/api/admin/backup", requireAdmin, (_req, res) => {
    const snapshot = getDatabaseBackupSnapshot();
    const dateTag = snapshot.exportedAt.slice(0, 10);
    res.setHeader("Content-Disposition", `attachment; filename="admint-backup-${dateTag}.json"`);
    res.json(snapshot);
  });
  app.get("/api/admin/overview", requireAdmin, (_req, res) => {
    const users = store.users.map((u) => ({
      ...sanitizeUser(u, true),
      links_count: store.ads.filter((a) => a.owner_id === u.id && !a.is_admin_ad).length
    })).sort((a, b) => b.created_at - a.created_at);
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
    const raffleHistory = store.raffles.filter((r) => r.status === "drawn").sort((a, b) => (b.drawn_at || 0) - (a.drawn_at || 0)).slice(0, 10).map((r) => sanitizeRaffleRound(r));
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
      settings: store.settings
    });
  });
  app.post("/api/admin/redeem-codes", requireAdmin, (req, res) => {
    const { code, coinsReward, maxUses, expireDays } = req.body;
    let finalCode = "";
    if (typeof code === "string" && code.trim().length > 0) {
      const normalized = code.trim().toUpperCase();
      if (!/^[A-Z0-9_-]{2,24}$/.test(normalized)) {
        res.status(400).json({
          error: "\u0995\u09CB\u09A1 \u09E8 \u09A5\u09C7\u0995\u09C7 \u09E8\u09EA \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 (\u0987\u0982\u09B0\u09C7\u099C\u09BF \u0985\u0995\u09CD\u09B7\u09B0, \u09B8\u0982\u0996\u09CD\u09AF\u09BE, - \u09AC\u09BE _) \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964"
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
      res.status(409).json({ error: "\u098F\u0987 \u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1\u099F\u09BF \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u0986\u099B\u09C7\u0964 \u0985\u09A8\u09CD\u09AF \u0995\u09CB\u09A1 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const coins = Math.floor(Number(coinsReward));
    if (!Number.isFinite(coins) || coins < 1 || coins > 1e5) {
      res.status(400).json({ error: "\u0995\u09DF\u09C7\u09A8 \u09E7 \u09A5\u09C7\u0995\u09C7 \u09E7,\u09E6\u09E6,\u09E6\u09E6\u09E6 \u098F\u09B0 \u09AE\u09A7\u09CD\u09AF\u09C7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const max = Math.floor(Number(maxUses));
    if (!Number.isFinite(max) || max < 1 || max > 1e5) {
      res.status(400).json({ error: "\u09B8\u09B0\u09CD\u09AC\u09CB\u099A\u09CD\u099A \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0\u0995\u09BE\u09B0\u09C0 \u09B8\u0982\u0996\u09CD\u09AF\u09BE \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09E7 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const days = Number(expireDays);
    const expiresAt = Number.isFinite(days) && days > 0 ? Date.now() + Math.min(3650, days) * 24 * 60 * 60 * 1e3 : 0;
    store.counters.redeemCodeId += 1;
    const item = {
      id: store.counters.redeemCodeId,
      code: finalCode,
      coins_reward: coins,
      max_uses: max,
      used_user_ids: [],
      status: "active",
      created_at: Date.now(),
      expires_at: expiresAt
    };
    store.redeem_codes.push(item);
    saveDatabase();
    res.status(201).json({ redeemCode: item });
  });
  app.patch("/api/admin/redeem-codes/:id", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const item = store.redeem_codes.find((r) => r.id === id);
    if (!item) {
      res.status(404).json({ error: "\u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    const { status, maxUses, coinsReward } = req.body;
    if (status === "active" || status === "paused") {
      item.status = status;
    }
    if (typeof maxUses === "number" && Number.isFinite(maxUses) && maxUses >= 1) {
      item.max_uses = Math.min(1e5, Math.floor(maxUses));
    }
    if (typeof coinsReward === "number" && Number.isFinite(coinsReward) && coinsReward >= 1) {
      item.coins_reward = Math.min(1e5, Math.floor(coinsReward));
    }
    saveDatabase();
    res.json({ redeemCode: item });
  });
  app.delete("/api/admin/redeem-codes/:id", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const idx = store.redeem_codes.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "\u09B0\u09BF\u09A1\u09BF\u09AE \u0995\u09CB\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    store.redeem_codes.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });
  app.post("/api/admin/ads", requireAdmin, (req, res) => {
    const admin = req.authUser;
    const { title, url, durationSeconds, rewardCoins, code, isPinned } = req.body;
    if (typeof url !== "string") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u098F\u09A1 \u09B2\u09BF\u0982\u0995 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const parsed = sanitizeHttpUrl(url);
    if (!parsed.valid) {
      res.status(400).json({ error: "\u09B2\u09BF\u0982\u0995 \u0985\u09AC\u09B6\u09CD\u09AF\u0987 http:// \u09AC\u09BE https:// \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const duration = Math.max(5, Math.min(300, Math.floor(Number(durationSeconds) || 15)));
    const reward = Math.max(1, Math.min(1e4, Math.floor(Number(rewardCoins) || duration)));
    const cleanTitle = typeof title === "string" && title.trim().length > 0 ? title.trim().slice(0, 80) : parsed.domain;
    const cleanCode = typeof code === "string" && /^[A-Za-z0-9]{2,8}$/.test(code.trim()) ? code.trim().toUpperCase() : generateShortCode(4);
    store.counters.adId += 1;
    const newAd = {
      id: store.counters.adId,
      owner_id: admin.id,
      owner_uid: "ADMN",
      code: cleanCode,
      title: cleanTitle,
      url: parsed.url,
      domain: parsed.domain,
      duration_seconds: duration,
      reward_coins: reward,
      is_admin_ad: true,
      status: "active",
      views_count: 0,
      boost_expires_at: 0,
      is_pinned: isPinned === true,
      created_at: Date.now()
    };
    store.ads.push(newAd);
    saveDatabase();
    res.status(201).json({ ad: newAd });
  });
  app.patch("/api/admin/ads/:id", requireAdmin, (req, res) => {
    const adId = Number.parseInt(String(req.params.id), 10);
    const ad = store.ads.find((a) => a.id === adId);
    if (!ad) {
      res.status(404).json({ error: "\u098F\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    const { status, durationSeconds, rewardCoins, title, boostHours, clearBoost, isPinned } = req.body;
    if (status === "active" || status === "paused") {
      ad.status = status;
    }
    if (durationSeconds !== void 0) {
      const dur = Math.max(5, Math.min(300, Math.floor(Number(durationSeconds) || ad.duration_seconds)));
      ad.duration_seconds = dur;
    }
    if (rewardCoins !== void 0) {
      ad.reward_coins = Math.max(1, Math.min(1e4, Math.floor(Number(rewardCoins) || ad.reward_coins)));
    }
    if (typeof title === "string" && title.trim().length > 0) {
      ad.title = title.trim().slice(0, 80);
    }
    if (clearBoost === true) {
      ad.boost_expires_at = 0;
    } else if (typeof boostHours === "number" && Number.isFinite(boostHours) && boostHours > 0) {
      const base = Math.max(Date.now(), ad.boost_expires_at || 0);
      ad.boost_expires_at = base + Math.min(720, boostHours) * 60 * 60 * 1e3;
    }
    if (typeof isPinned === "boolean") {
      ad.is_pinned = isPinned;
    }
    saveDatabase();
    res.json({ ad });
  });
  app.delete("/api/admin/ads/:id", requireAdmin, (req, res) => {
    const adId = Number.parseInt(String(req.params.id), 10);
    const idx = store.ads.findIndex((a) => a.id === adId);
    if (idx === -1) {
      res.status(404).json({ error: "\u098F\u09A1 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    store.ads.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });
  app.patch("/api/admin/users/:id", requireAdmin, (req, res) => {
    const targetId = Number.parseInt(String(req.params.id), 10);
    const target = store.users.find((u) => u.id === targetId);
    if (!target) {
      res.status(404).json({ error: "\u0987\u0989\u099C\u09BE\u09B0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    const { coinsDelta, setCoins, addAutoPlayDays, clearAutoPlay, status, role } = req.body;
    if (typeof coinsDelta === "number" && Number.isFinite(coinsDelta)) {
      target.coins = Math.max(0, Math.round(target.coins + coinsDelta));
    }
    if (typeof setCoins === "number" && Number.isFinite(setCoins)) {
      target.coins = Math.max(0, Math.round(setCoins));
    }
    if (typeof addAutoPlayDays === "number" && Number.isFinite(addAutoPlayDays) && addAutoPlayDays > 0) {
      const days = Math.min(3650, Math.max(1, Math.round(addAutoPlayDays)));
      const base = Math.max(Date.now(), target.auto_play_expires_at || 0);
      target.auto_play_expires_at = base + days * 24 * 60 * 60 * 1e3;
      pushNotification(
        target.id,
        "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u099A\u09BE\u09B2\u09C1 \u09B9\u09DF\u09C7\u099B\u09C7!",
        `\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F\u09C7 ${days} \u09A6\u09BF\u09A8\u09C7\u09B0 \u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u099A\u09BE\u09B2\u09C1 \u0995\u09B0\u09C7\u099B\u09C7\u09A8\u0964`,
        "system"
      );
    }
    if (clearAutoPlay === true) {
      target.auto_play_expires_at = 0;
      pushNotification(
        target.id,
        "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B9\u09DF\u09C7\u099B\u09C7",
        "\u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u0986\u09AA\u09A8\u09BE\u09B0 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F\u09C7\u09B0 \u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09C1\u09AC\u09BF\u09A7\u09BE \u09AC\u09A8\u09CD\u09A7 \u0995\u09B0\u09C7\u099B\u09C7\u09A8\u0964",
        "system"
      );
    }
    if (status === "active" || status === "banned") {
      if (target.id === req.authUser.id && status === "banned") {
        res.status(400).json({ error: "\u09A8\u09BF\u099C\u09C7\u09B0 \u098F\u09A1\u09AE\u09BF\u09A8 \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F \u09AC\u09CD\u09AF\u09BE\u09A8 \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7 \u09A8\u09BE\u0964" });
        return;
      }
      target.status = status;
    }
    if (role === "user" || role === "admin") {
      if (target.id === req.authUser.id && role === "user") {
        res.status(400).json({ error: "\u09A8\u09BF\u099C\u09C7\u09B0 \u0985\u09CD\u09AF\u09BE\u09A1\u09AE\u09BF\u09A8 \u09B0\u09CB\u09B2 \u09B0\u09BF\u09AE\u09C1\u09AD \u0995\u09B0\u09BE \u09AF\u09BE\u09AC\u09C7 \u09A8\u09BE\u0964" });
        return;
      }
      target.role = role;
    }
    saveDatabase();
    res.json({ user: sanitizeUser(target) });
  });
  app.post("/api/admin/withdrawals/:id/process", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const withdrawal = store.withdrawals.find((w) => w.id === id);
    if (!withdrawal) {
      res.status(404).json({ error: "\u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u09B0\u09BF\u0995\u09C1\u09DF\u09C7\u09B8\u09CD\u099F \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (withdrawal.status !== "pending") {
      res.status(400).json({ error: "\u098F\u0987 \u09B0\u09BF\u0995\u09C1\u09DF\u09C7\u09B8\u09CD\u099F \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09AA\u09CD\u09B0\u09B8\u09C7\u09B8 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const { action, adminNote } = req.body;
    if (action !== "approve" && action !== "reject") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    withdrawal.status = action === "approve" ? "approved" : "rejected";
    withdrawal.admin_note = typeof adminNote === "string" ? adminNote.trim().slice(0, 160) : "";
    withdrawal.processed_at = Date.now();
    if (action === "reject") {
      const user = store.users.find((u) => u.id === withdrawal.user_id);
      if (user) {
        user.coins += withdrawal.coins_amount;
      }
      pushNotification(
        withdrawal.user_id,
        "\u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u09AC\u09BE\u09A4\u09BF\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7",
        `\u0986\u09AA\u09A8\u09BE\u09B0 \u09F3${withdrawal.bdt_amount} (${withdrawal.gateway}) \u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u09AC\u09BE\u09A4\u09BF\u09B2 \u0995\u09B0\u09C7 ${withdrawal.coins_amount} \u0995\u09DF\u09C7\u09A8 \u09AB\u09C7\u09B0\u09A4 \u09A6\u09C7\u0993\u09DF\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
        "withdrawal"
      );
    } else {
      pushNotification(
        withdrawal.user_id,
        "\u0989\u0987\u09A5\u09A1\u09CD\u09B0 \u09B8\u09AE\u09CD\u09AA\u09A8\u09CD\u09A8 \u09B9\u09DF\u09C7\u099B\u09C7!",
        `\u0986\u09AA\u09A8\u09BE\u09B0 \u09F3${withdrawal.bdt_amount} (${withdrawal.gateway}: ${withdrawal.account_number}) \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0985\u09CD\u09AF\u09BE\u09AA\u09CD\u09B0\u09C1\u09AD \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
        "withdrawal"
      );
    }
    saveDatabase();
    res.json({ withdrawal });
  });
  app.post("/api/admin/payments/:id/process", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const payment = store.payments.find((p) => p.id === id);
    if (!payment) {
      res.status(404).json({ error: "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B0\u09BF\u0995\u09C1\u09DF\u09C7\u09B8\u09CD\u099F \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    if (payment.status !== "pending") {
      res.status(400).json({ error: "\u098F\u0987 \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09AA\u09CD\u09B0\u09B8\u09C7\u09B8 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    const { action, adminNote } = req.body;
    if (action !== "approve" && action !== "reject") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0985\u09CD\u09AF\u09BE\u0995\u09B6\u09A8 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    payment.status = action === "approve" ? "approved" : "rejected";
    payment.admin_note = typeof adminNote === "string" ? adminNote.trim().slice(0, 160) : "";
    payment.processed_at = Date.now();
    if (action === "approve") {
      const user = store.users.find((u) => u.id === payment.user_id);
      if (user) {
        if (payment.type === "recharge") {
          user.coins += payment.coins_amount;
          pushNotification(
            user.id,
            "\u09B0\u09BF\u099A\u09BE\u09B0\u09CD\u099C \u09B8\u09AB\u09B2 \u09B9\u09DF\u09C7\u099B\u09C7!",
            `\u0986\u09AA\u09A8\u09BE\u09B0 \u09F3${payment.bdt_amount} \u09B0\u09BF\u099A\u09BE\u09B0\u09CD\u099C \u0985\u09CD\u09AF\u09BE\u09AA\u09CD\u09B0\u09C1\u09AD \u09B9\u09DF\u09C7 +${payment.coins_amount} \u0995\u09DF\u09C7\u09A8 \u09AF\u09CB\u0997 \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
            "payment"
          );
        } else if (payment.type === "subscription") {
          const base = Math.max(Date.now(), user.auto_play_expires_at || 0);
          user.auto_play_expires_at = base + payment.plan_days * 24 * 60 * 60 * 1e3;
          pushNotification(
            user.id,
            "\u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u099A\u09BE\u09B2\u09C1 \u09B9\u09DF\u09C7\u099B\u09C7!",
            `\u0986\u09AA\u09A8\u09BE\u09B0 ${payment.plan_days} \u09A6\u09BF\u09A8\u09C7\u09B0 \u0985\u099F\u09CB-\u09AA\u09CD\u09B2\u09C7 \u09B8\u09BE\u09AC\u09B8\u09CD\u0995\u09CD\u09B0\u09BF\u09AA\u09B6\u09A8 \u0985\u09CD\u09AF\u09BE\u09AA\u09CD\u09B0\u09C1\u09AD \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964`,
            "payment"
          );
        }
      }
    } else {
      pushNotification(
        payment.user_id,
        "\u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09B0\u09BF\u0995\u09C1\u09DF\u09C7\u09B8\u09CD\u099F \u09AC\u09BE\u09A4\u09BF\u09B2",
        `\u0986\u09AA\u09A8\u09BE\u09B0 \u09F3${payment.bdt_amount} (${payment.trx_id}) \u09AA\u09C7\u09AE\u09C7\u09A8\u09CD\u099F \u09AF\u09BE\u099A\u09BE\u0987 \u0995\u09B0\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964`,
        "payment"
      );
    }
    saveDatabase();
    res.json({ payment });
  });
  app.post("/api/admin/broadcast", requireAdmin, (req, res) => {
    const { title, message } = req.body;
    if (typeof title !== "string" || title.trim().length < 2 || typeof message !== "string" || message.trim().length < 2) {
      res.status(400).json({ error: "\u09A8\u09CB\u099F\u09BF\u09AB\u09BF\u0995\u09C7\u09B6\u09A8\u09C7\u09B0 \u09B6\u09BF\u09B0\u09CB\u09A8\u09BE\u09AE \u098F\u09AC\u0982 \u09AC\u09BE\u09B0\u09CD\u09A4\u09BE \u09B8\u09A0\u09BF\u0995\u09AD\u09BE\u09AC\u09C7 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const cleanTitle = title.trim().slice(0, 80);
    const cleanMsg = message.trim().slice(0, 240);
    let sentCount = 0;
    for (const u of store.users) {
      if (u.status === "active") {
        pushNotification(u.id, cleanTitle, cleanMsg, "system");
        sentCount += 1;
      }
    }
    saveDatabase();
    res.json({ sentCount });
  });
  app.post("/api/admin/tasks", requireAdmin, (req, res) => {
    const { title, description, url, platform, rewardCoins } = req.body;
    if (typeof title !== "string" || title.trim().length < 2) {
      res.status(400).json({ error: "\u099F\u09BE\u09B8\u09CD\u0995\u09C7\u09B0 \u09B6\u09BF\u09B0\u09CB\u09A8\u09BE\u09AE \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    if (typeof url !== "string") {
      res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u09B2\u09BF\u0982\u0995 \u09A6\u09BF\u09A8\u0964" });
      return;
    }
    const parsedUrl = sanitizeHttpUrl(url);
    if (!parsedUrl.valid) {
      res.status(400).json({ error: "\u09B2\u09BF\u0982\u0995 \u0985\u09AC\u09B6\u09CD\u09AF\u0987 http:// \u09AC\u09BE https:// \u09A6\u09BF\u09DF\u09C7 \u09B6\u09C1\u09B0\u09C1 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    const validPlatforms = ["telegram", "youtube", "website", "social"];
    const cleanPlatform = validPlatforms.includes(platform) ? platform : "website";
    const reward = Math.max(1, Math.min(1e5, Math.floor(Number(rewardCoins) || 25)));
    store.counters.taskId += 1;
    const task = {
      id: store.counters.taskId,
      title: title.trim().slice(0, 80),
      description: typeof description === "string" && description.trim().length > 0 ? description.trim().slice(0, 200) : parsedUrl.domain,
      url: parsedUrl.url,
      platform: cleanPlatform,
      reward_coins: reward,
      completed_user_ids: [],
      status: "active",
      created_at: Date.now()
    };
    store.special_tasks.push(task);
    saveDatabase();
    res.status(201).json({ task });
  });
  app.patch("/api/admin/tasks/:id", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const task = store.special_tasks.find((t) => t.id === id);
    if (!task) {
      res.status(404).json({ error: "\u099F\u09BE\u09B8\u09CD\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    const { status, rewardCoins, title } = req.body;
    if (status === "active" || status === "paused") {
      task.status = status;
    }
    if (typeof rewardCoins === "number" && Number.isFinite(rewardCoins) && rewardCoins >= 1) {
      task.reward_coins = Math.min(1e5, Math.floor(rewardCoins));
    }
    if (typeof title === "string" && title.trim().length >= 2) {
      task.title = title.trim().slice(0, 80);
    }
    saveDatabase();
    res.json({ task });
  });
  app.delete("/api/admin/tasks/:id", requireAdmin, (req, res) => {
    const id = Number.parseInt(String(req.params.id), 10);
    const idx = store.special_tasks.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: "\u099F\u09BE\u09B8\u09CD\u0995\u099F\u09BF \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    store.special_tasks.splice(idx, 1);
    saveDatabase();
    res.json({ ok: true });
  });
  app.post("/api/admin/weekly-prizes/award-now", requireAdmin, (_req, res) => {
    const { week } = getDhakaDateInfo();
    if (store.settings.weekly_prize_enabled === "false") {
      res.status(400).json({ error: "\u09B8\u09BE\u09AA\u09CD\u09A4\u09BE\u09B9\u09BF\u0995 \u09AA\u09C1\u09B0\u09B8\u09CD\u0995\u09BE\u09B0 \u09B8\u09BF\u09B8\u09CD\u099F\u09C7\u09AE \u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8\u09C7 \u09AC\u09A8\u09CD\u09A7 \u09B0\u09DF\u09C7\u099B\u09C7\u0964" });
      return;
    }
    if (store.weekly_prize_history.some((h) => h.week === week)) {
      res.status(400).json({ error: `\u098F\u0987 \u09B8\u09AA\u09CD\u09A4\u09BE\u09B9\u09C7\u09B0 (${week}) \u09AA\u09C1\u09B0\u09B8\u09CD\u0995\u09BE\u09B0 \u0987\u09A4\u09BF\u09AE\u09A7\u09CD\u09AF\u09C7 \u09AC\u09BF\u09A4\u09B0\u09A3 \u0995\u09B0\u09BE \u09B9\u09DF\u09C7\u099B\u09C7\u0964` });
      return;
    }
    const record = awardWeeklyPrizesForWeek(week, true);
    if (!record) {
      res.status(400).json({ error: "\u098F\u0987 \u09B8\u09AA\u09CD\u09A4\u09BE\u09B9\u09C7 \u09AA\u09C1\u09B0\u09B8\u09CD\u0995\u09BE\u09B0 \u09A6\u09C7\u0993\u09DF\u09BE\u09B0 \u09AE\u09A4\u09CB \u0995\u09CB\u09A8\u09CB \u09B8\u0995\u09CD\u09B0\u09BF\u09DF \u0986\u09DF\u0995\u09BE\u09B0\u09C0 \u09AA\u09BE\u0993\u09DF\u09BE \u09AF\u09BE\u09DF\u09A8\u09BF\u0964" });
      return;
    }
    res.json({ record });
  });
  app.post("/api/admin/happy-hour", requireAdmin, (req, res) => {
    const { hours, multiplier } = req.body;
    const cleanHours = Number(hours) || 0;
    const cleanMult = Math.max(1.5, Math.min(5, Number(multiplier) || 2));
    if (cleanHours <= 0) {
      store.settings.happy_hour_ends_at = "0";
      saveDatabase();
      res.json({ settings: store.settings, active: false });
      return;
    }
    const cappedHours = Math.min(72, cleanHours);
    const endsAt = Date.now() + Math.round(cappedHours * 60 * 60 * 1e3);
    store.settings.happy_hour_multiplier = String(cleanMult);
    store.settings.happy_hour_ends_at = String(endsAt);
    for (const u of store.users) {
      if (u.status === "active") {
        pushNotification(
          u.id,
          `\u09B9\u09CD\u09AF\u09BE\u09AA\u09BF \u0986\u0993\u09DF\u09BE\u09B0 ${cleanMult}x \u099A\u09BE\u09B2\u09C1!`,
          `\u0986\u0997\u09BE\u09AE\u09C0 ${cappedHours} \u0998\u09A8\u09CD\u099F\u09BE \u09B8\u09AC \u098F\u09A1 \u09A6\u09C7\u0996\u09B2\u09C7\u0987 \u09AA\u09BE\u09AC\u09C7\u09A8 ${cleanMult}x \u0995\u09DF\u09C7\u09A8 \u09AC\u09CB\u09A8\u09BE\u09B8!`,
          "reward"
        );
      }
    }
    saveDatabase();
    res.json({ settings: store.settings, active: true, endsAt, multiplier: cleanMult });
  });
  app.post("/api/admin/raffle/draw", requireAdmin, (_req, res) => {
    const round = getOrCreateOpenRaffleRound();
    if (round.total_tickets < 1 || round.tickets.length === 0) {
      res.status(400).json({ error: "\u098F\u0996\u09A8\u09CB \u0995\u09C7\u0989 \u098F\u0987 \u09B0\u09BE\u0989\u09A8\u09CD\u09A1\u09C7\u09B0 \u09B2\u099F\u09BE\u09B0\u09BF \u099F\u09BF\u0995\u09BF\u099F \u0995\u09C7\u09A8\u09C7\u09A8\u09BF\u0964" });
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
    round.status = "drawn";
    round.drawn_at = Date.now();
    round.winner_uid = winningTicket.uid;
    round.winner_name = winningTicket.name;
    round.winner_prize = prizeCoins;
    for (const u of store.users) {
      if (u.status === "active") {
        pushNotification(
          u.id,
          winner && u.id === winner.id ? "\u0985\u09AD\u09BF\u09A8\u09A8\u09CD\u09A6\u09A8! \u0986\u09AA\u09A8\u09BF \u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8!" : "\u09B0\u200D\u09CD\u09AF\u09BE\u09AB\u09C7\u09B2 \u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F \u09B0\u09C7\u099C\u09BE\u09B2\u09CD\u099F!",
          winner && u.id === winner.id ? `"${round.title}" \u09B2\u099F\u09BE\u09B0\u09BF \u09A1\u09CD\u09B0-\u09A4\u09C7 \u0986\u09AA\u09A8\u09BF +${prizeCoins} \u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F \u0995\u09DF\u09C7\u09A8 \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8!` : `"${round.title}" \u099C\u09CD\u09AF\u09BE\u0995\u09AA\u099F (${prizeCoins} \u0995\u09DF\u09C7\u09A8) \u099C\u09BF\u09A4\u09C7\u099B\u09C7\u09A8 ${winningTicket.name} (${winningTicket.uid})!`,
          "reward"
        );
      }
    }
    const nextRound = getOrCreateOpenRaffleRound();
    saveDatabase();
    res.json({
      drawnRound: sanitizeRaffleRound(round),
      activeRaffle: sanitizeRaffleRound(nextRound)
    });
  });
  app.post("/api/admin/change-password", requireAdmin, sensitiveActionLimiter, (req, res) => {
    const admin = req.authUser;
    const { currentPassword, newPassword, newEmail } = req.body;
    if (typeof currentPassword !== "string" || !verifyPassword(currentPassword, admin.password_hash)) {
      res.status(401).json({ error: "\u09AC\u09B0\u09CD\u09A4\u09AE\u09BE\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u09B8\u09A0\u09BF\u0995 \u09A8\u09DF\u0964" });
      return;
    }
    if (typeof newPassword !== "string" || newPassword.length < 6 || newPassword.length > 100) {
      res.status(400).json({ error: "\u09A8\u09A4\u09C1\u09A8 \u09AA\u09BE\u09B8\u0993\u09DF\u09BE\u09B0\u09CD\u09A1 \u0995\u09AE\u09AA\u0995\u09CD\u09B7\u09C7 \u09EC \u0985\u0995\u09CD\u09B7\u09B0\u09C7\u09B0 \u09B9\u09A4\u09C7 \u09B9\u09AC\u09C7\u0964" });
      return;
    }
    if (typeof newEmail === "string" && newEmail.trim().length > 0) {
      const cleanEmail = newEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
        res.status(400).json({ error: "\u09B8\u09A0\u09BF\u0995 \u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09CD\u09AF\u09BE\u09A1\u09CD\u09B0\u09C7\u09B8 \u09A6\u09BF\u09A8\u0964" });
        return;
      }
      const conflict = store.users.find((u) => u.email === cleanEmail && u.id !== admin.id);
      if (conflict) {
        res.status(409).json({ error: "\u098F\u0987 \u0987\u09AE\u09C7\u0987\u09B2 \u0985\u09A8\u09CD\u09AF \u098F\u0995\u09BE\u0989\u09A8\u09CD\u099F\u09C7 \u09AC\u09CD\u09AF\u09AC\u09B9\u09C3\u09A4 \u09B9\u099A\u09CD\u099B\u09C7\u0964" });
        return;
      }
      admin.email = cleanEmail;
    }
    admin.password_hash = hashPassword(newPassword);
    saveDatabase();
    res.json({ user: sanitizeUser(admin) });
  });
  app.put("/api/admin/settings", requireAdmin, (req, res) => {
    const incoming = req.body;
    const allowedKeys = [
      "bkash_number",
      "nagad_number",
      "coins_per_10_bdt",
      "min_withdraw_coins",
      "owner_view_cost_coins",
      "welcome_bonus_coins",
      "require_min_5_links",
      "auto_play_enabled",
      "plan_1_days",
      "plan_2_days",
      "plan_3_days",
      "plan_7d_bdt",
      "plan_15d_bdt",
      "plan_30d_bdt",
      "plan_1_coins",
      "plan_2_coins",
      "plan_3_coins",
      "allow_coin_subscription",
      "referral_signup_bonus_coins",
      "referral_commission_percent",
      "daily_checkin_coins",
      "daily_mission_target_ads",
      "daily_mission_reward_coins",
      "hourly_max_clicks",
      "ad_cooldown_minutes",
      "require_ad_click",
      "reward_10s_coins",
      "reward_15s_coins",
      "reward_20s_coins",
      "reward_30s_coins",
      "reward_45s_coins",
      "reward_60s_coins",
      "cost_10s_coins",
      "cost_15s_coins",
      "cost_20s_coins",
      "cost_30s_coins",
      "cost_45s_coins",
      "cost_60s_coins",
      "boost_cost_coins",
      "boost_duration_hours",
      "vip_bronze_fee_pct",
      "vip_silver_ads",
      "vip_silver_refs",
      "vip_silver_bonus_pct",
      "vip_silver_fee_pct",
      "vip_gold_ads",
      "vip_gold_refs",
      "vip_gold_bonus_pct",
      "vip_gold_fee_pct",
      "prevent_same_ip_device_referral",
      "site_notice_text",
      "spin_enabled",
      "spin_daily_free",
      "spin_ads_per_ticket",
      "mystery_box_enabled",
      "mystery_box_cooldown_minutes",
      "mystery_box_min_coins",
      "mystery_box_max_coins",
      "weekly_prize_enabled",
      "weekly_prize_1_coins",
      "weekly_prize_2_coins",
      "weekly_prize_3_coins",
      "happy_hour_multiplier",
      "happy_hour_ends_at",
      "raffle_enabled",
      "raffle_ticket_cost",
      "raffle_base_pool",
      "raffle_house_cut_pct",
      "raffle_max_tickets_per_user",
      "quiz_enabled",
      "quiz_daily_limit",
      "quiz_reward_coins",
      "tap_game_enabled",
      "tap_game_cooldown_minutes",
      "tap_game_max_coins",
      "maintenance_mode",
      "maintenance_message",
      "popup_enabled",
      "popup_title",
      "popup_message",
      "popup_cta_text"
    ];
    for (const key of allowedKeys) {
      if (typeof incoming[key] === "string") {
        const limit = key === "site_notice_text" || key === "maintenance_message" || key === "popup_message" ? 320 : 80;
        store.settings[key] = incoming[key].trim().slice(0, limit);
      }
    }
    saveDatabase();
    res.json({ settings: store.settings });
  });
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found" });
  });
  const candidateDistPaths = [
    path2.resolve(appRoot, "dist"),
    path2.resolve(appRoot, "cpanel_dist"),
    path2.resolve(process.cwd(), "dist"),
    path2.resolve(process.cwd(), "cpanel_dist")
  ];
  const distPath = candidateDistPaths.find((p) => fs2.existsSync(path2.join(p, "index.html"))) || candidateDistPaths[0];
  const isProd = process.env.NODE_ENV === "production" || fs2.existsSync(path2.join(distPath, "index.html")) && process.env.VITE_DEV !== "true" && process.argv[1]?.endsWith("server.ts") === false;
  const httpServer = http.createServer(app);
  if (!isProd && process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer }
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(`${path2.sep}index.html`) || filePath.endsWith(`${path2.sep}sw.js`) || filePath.endsWith(`${path2.sep}manifest.webmanifest`)) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
          }
        }
      })
    );
    app.use("/assets", (_req, res) => {
      res.status(404).type("text/plain").send("Asset not found");
    });
    app.get("*", (_req, res) => {
      const indexFile = path2.join(distPath, "index.html");
      if (!fs2.existsSync(indexFile)) {
        res.status(500).type("text/plain").send("Frontend build not found (dist/index.html missing). Run npm run build.");
        return;
      }
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
      res.sendFile(indexFile);
    });
  }
  const onListen = () => {
    console.log(`AdMint server running on http://0.0.0.0:${PORT}`);
  };
  if (typeof PORT === "number") {
    httpServer.listen(PORT, "0.0.0.0", onListen);
  } else {
    httpServer.listen(PORT, onListen);
  }
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
