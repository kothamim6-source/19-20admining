import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Bell,
  Brain,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Globe,
  Hammer,
  KeyRound,
  ListChecks,
  Package,
  PauseCircle,
  Pin,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Settings,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  Wrench,
  XCircle,
  Zap,
} from 'lucide-react';
import { api, copyToClipboard } from '../api';
import { useLanguage } from '../i18n';
import type {
  AdminSpecialTaskItem,
  AppSettings,
  PaymentItem,
  RaffleRoundInfo,
  RedeemCodeItem,
  UserLink,
  UserProfile,
  WeeklyPrizeRecord,
  WithdrawalItem,
} from '../types';

interface AdminPanelProps {
  currentUser: UserProfile;
  onSettingsUpdated: (settings: AppSettings) => void;
  onCurrentUserUpdated: (user: UserProfile) => void;
}

export function AdminPanel({
  currentUser,
  onSettingsUpdated,
  onCurrentUserUpdated,
}: AdminPanelProps) {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<
    'withdrawals' | 'payments' | 'ads' | 'redeem' | 'tasks' | 'users' | 'settings'
  >('withdrawals');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [ads, setAds] = useState<UserLink[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [redeemCodes, setRedeemCodes] = useState<RedeemCodeItem[]>([]);
  const [specialTasks, setSpecialTasks] = useState<AdminSpecialTaskItem[]>([]);
  const [weeklyPrizeHistory, setWeeklyPrizeHistory] = useState<WeeklyPrizeRecord[]>([]);
  const [activeRaffle, setActiveRaffle] = useState<RaffleRoundInfo | null>(null);
  const [raffleHistory, setRaffleHistory] = useState<RaffleRoundInfo[]>([]);
  const [happyHoursInput, setHappyHoursInput] = useState('2');
  const [happyMultInput, setHappyMultInput] = useState('2');
  const [togglingHappy, setTogglingHappy] = useState(false);
  const [drawingRaffle, setDrawingRaffle] = useState(false);
  const [awardingWeekly, setAwardingWeekly] = useState(false);
  const [settingsForm, setSettingsForm] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Admin Ad Form
  const [adTitle, setAdTitle] = useState('');
  const [adUrl, setAdUrl] = useState('');
  const [adDuration, setAdDuration] = useState('15');
  const [adReward, setAdReward] = useState('15');
  const [adCode, setAdCode] = useState('');
  const [adPinned, setAdPinned] = useState(false);
  const [creatingAd, setCreatingAd] = useState(false);

  // New Redeem Code Form
  const [rCode, setRCode] = useState('');
  const [rCoins, setRCoins] = useState('50');
  const [rMaxUses, setRMaxUses] = useState('25');
  const [rExpireDays, setRExpireDays] = useState('0');
  const [creatingRedeem, setCreatingRedeem] = useState(false);
  const [copiedRedeemId, setCopiedRedeemId] = useState<number | null>(null);

  // New Special Task Form
  const [tTitle, setTTitle] = useState('');
  const [tDesc, setTDesc] = useState('');
  const [tUrl, setTUrl] = useState('');
  const [tPlatform, setTPlatform] = useState<'telegram' | 'youtube' | 'website' | 'social'>('telegram');
  const [tReward, setTReward] = useState('25');
  const [creatingTask, setCreatingTask] = useState(false);

  // User search & per-user coin adjustment
  const [userSearch, setUserSearch] = useState('');
  const [coinInputs, setCoinInputs] = useState<Record<number, string>>({});

  // Admin password change form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState(currentUser.email);
  const [changingPass, setChangingPass] = useState(false);

  // Admin broadcast notification form
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setUsers(data.users);
      setAds(data.ads);
      setWithdrawals(data.withdrawals);
      setPayments(data.payments);
      setRedeemCodes(data.redeemCodes ?? []);
      setSpecialTasks(data.specialTasks ?? []);
      setWeeklyPrizeHistory(data.weeklyPrizeHistory ?? []);
      setActiveRaffle(data.activeRaffle ?? null);
      setRaffleHistory(data.raffleHistory ?? []);
      setSettingsForm(data.settings);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'অ্যাডমিন ডেটা লোড করা যায়নি।',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;
  const pendingPayments = payments.filter((p) => p.status === 'pending').length;
  const activeAdsCount = ads.filter((a) => a.status === 'active').length;
  const activeRedeemCount = redeemCodes.filter((r) => r.status === 'active').length;
  const activeTasksCount = specialTasks.filter((task) => task.status === 'active').length;

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const handleProcessWithdrawal = async (id: number, action: 'approve' | 'reject') => {
    setNotice(null);
    try {
      const res = await api.processWithdrawal(
        id,
        action,
        action === 'approve' ? 'Paid by Admin' : 'Rejected & Refunded'
      );
      setWithdrawals((prev) => prev.map((w) => (w.id === id ? res.withdrawal : w)));
      if (action === 'reject') {
        void loadOverview();
      }
      setNotice({
        type: 'success',
        text:
          action === 'approve'
            ? 'উইথড্র রিকুয়েস্ট অ্যাপ্রুভ করা হয়েছে।'
            : 'রিকুয়েস্ট বাতিল করে ইউজারের কয়েন ফেরত দেওয়া হয়েছে।',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'প্রসেস করা যায়নি।',
      });
    }
  };

  const handleProcessPayment = async (id: number, action: 'approve' | 'reject') => {
    setNotice(null);
    try {
      const res = await api.processPayment(
        id,
        action,
        action === 'approve' ? 'Verified by Admin' : 'Invalid TrxID'
      );
      setPayments((prev) => prev.map((p) => (p.id === id ? res.payment : p)));
      if (action === 'approve') {
        void loadOverview();
      }
      setNotice({
        type: 'success',
        text:
          action === 'approve'
            ? 'পেমেন্ট অ্যাপ্রুভ করা হয়েছে ও ইউজারের একাউন্ট আপডেট হয়েছে।'
            : 'পেমেন্ট রিকুয়েস্ট বাতিল করা হয়েছে।',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'প্রসেস করা যায়নি।',
      });
    }
  };

  const handleCreateAdminAd = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCreatingAd(true);
    try {
      const res = await api.createAdminAd({
        title: adTitle,
        url: adUrl,
        durationSeconds: Number.parseInt(adDuration, 10) || 15,
        rewardCoins: Number.parseInt(adReward, 10) || 15,
        code: adCode || undefined,
        isPinned: adPinned,
      });
      setAds((prev) =>
        [res.ad, ...prev].sort(
          (a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || b.created_at - a.created_at
        )
      );
      setAdTitle('');
      setAdUrl('');
      setAdCode('');
      setAdPinned(false);
      setNotice({ type: 'success', text: 'নতুন অ্যাডমিন এড সফলভাবে যোগ হয়েছে!' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'এড যোগ করা যায়নি।',
      });
    } finally {
      setCreatingAd(false);
    }
  };

  const handleToggleAdStatus = async (ad: UserLink) => {
    try {
      const res = await api.updateAdminAd(ad.id, {
        status: ad.status === 'active' ? 'paused' : 'active',
      });
      setAds((prev) => prev.map((a) => (a.id === ad.id ? res.ad : a)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'এড আপডেট করা যায়নি।',
      });
    }
  };

  const handleToggleAdPin = async (ad: UserLink) => {
    const nextPinned = !ad.is_pinned;
    setNotice(null);
    try {
      const res = await api.updateAdminAd(ad.id, { isPinned: nextPinned });
      setAds((prev) =>
        prev
          .map((a) => (a.id === ad.id ? res.ad : a))
          .sort(
            (a, b) => (b.is_pinned ? 1 : 0) - (a.is_pinned ? 1 : 0) || b.created_at - a.created_at
          )
      );
      setNotice({
        type: 'success',
        text: nextPinned
          ? `"${ad.code}" সবার উপরে পিন করা হয়েছে।`
          : `"${ad.code}" থেকে পিন সরানো হয়েছে।`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'পিন আপডেট করা যায়নি।',
      });
    }
  };

  const handleToggleAdBoost = async (ad: UserLink) => {
    const isBoosted = (ad.boost_expires_at ?? 0) > Date.now();
    const hours = Number.parseInt(settingsForm?.boost_duration_hours || '6', 10) || 6;
    setNotice(null);
    try {
      const res = await api.updateAdminAd(
        ad.id,
        isBoosted ? { clearBoost: true } : { boostHours: hours }
      );
      setAds((prev) => prev.map((a) => (a.id === ad.id ? res.ad : a)));
      setNotice({
        type: 'success',
        text: isBoosted
          ? `"${ad.code}" এডের Boost বাতিল করা হয়েছে।`
          : `"${ad.code}" এডটি ${hours} ঘন্টার জন্য Boost করা হয়েছে।`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'বুস্ট আপডেট করা যায়নি।',
      });
    }
  };

  const handleDeleteAd = async (id: number) => {
    try {
      await api.deleteAdminAd(id);
      setAds((prev) => prev.filter((a) => a.id !== id));
      setNotice({ type: 'success', text: 'এড ডিলিট করা হয়েছে।' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'এড ডিলিট করা যায়নি।',
      });
    }
  };

  const handleCreateRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCreatingRedeem(true);
    try {
      const res = await api.createAdminRedeemCode({
        code: rCode.trim() ? rCode.trim().toUpperCase() : undefined,
        coinsReward: Number.parseInt(rCoins, 10) || 50,
        maxUses: Number.parseInt(rMaxUses, 10) || 1,
        expireDays: Number.parseInt(rExpireDays, 10) || 0,
      });
      setRedeemCodes((prev) => [res.redeemCode, ...prev]);
      setRCode('');
      setNotice({
        type: 'success',
        text: `${res.redeemCode.code} (+${res.redeemCode.coins_reward} ${t('coins_unit')}, max ${res.redeemCode.max_uses}) created.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Redeem code creation failed.',
      });
    } finally {
      setCreatingRedeem(false);
    }
  };

  const handleToggleRedeemStatus = async (item: RedeemCodeItem) => {
    setNotice(null);
    try {
      const res = await api.updateAdminRedeemCode(item.id, {
        status: item.status === 'active' ? 'paused' : 'active',
      });
      setRedeemCodes((prev) => prev.map((r) => (r.id === item.id ? res.redeemCode : r)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update redeem code.',
      });
    }
  };

  const handleDeleteRedeemCode = async (id: number) => {
    setNotice(null);
    try {
      await api.deleteAdminRedeemCode(id);
      setRedeemCodes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete redeem code.',
      });
    }
  };

  const handleCopyRedeemCode = async (item: RedeemCodeItem) => {
    const ok = await copyToClipboard(item.code);
    if (ok) {
      setCopiedRedeemId(item.id);
      window.setTimeout(() => setCopiedRedeemId(null), 1500);
    }
  };

  const handleUserUpdate = async (
    targetUser: UserProfile,
    payload: Parameters<typeof api.updateAdminUser>[1]
  ) => {
    setNotice(null);
    try {
      const res = await api.updateAdminUser(targetUser.id, payload);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, ...res.user } : u))
      );
      if (targetUser.id === currentUser.id) {
        onCurrentUserUpdated(res.user);
      }
      setNotice({ type: 'success', text: `${targetUser.name} এর তথ্য আপডেট হয়েছে।` });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'ইউজার আপডেট ব্যর্থ হয়েছে।',
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setNotice(null);
    try {
      const res = await api.updateSettings(settingsForm);
      setSettingsForm(res.settings);
      onSettingsUpdated(res.settings);
      setNotice({ type: 'success', text: 'সিস্টেম সেটিংস সফলভাবে সেভ হয়েছে।' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'সেটিংস সেভ করা যায়নি।',
      });
    }
  };

  const handleChangeAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (newPassword !== confirmPassword) {
      setNotice({ type: 'error', text: 'নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি।' });
      return;
    }
    setChangingPass(true);
    try {
      const res = await api.changeAdminPassword({
        currentPassword,
        newPassword,
        newEmail: newAdminEmail.trim() !== currentUser.email ? newAdminEmail.trim() : undefined,
      });
      onCurrentUserUpdated(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setNotice({ type: 'success', text: 'অ্যাডমিন পাসওয়ার্ড ও তথ্য সফলভাবে পরিবর্তন হয়েছে!' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'পাসওয়ার্ড পরিবর্তন করা যায়নি।',
      });
    } finally {
      setChangingPass(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSendingBroadcast(true);
    try {
      const res = await api.adminBroadcast(broadcastTitle, broadcastMessage);
      setBroadcastTitle('');
      setBroadcastMessage('');
      setNotice({
        type: 'success',
        text: `${res.sentCount} জন সক্রিয় ইউজারের কাছে নোটিফিকেশন পাঠানো হয়েছে!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'নোটিফিকেশন পাঠানো যায়নি।',
      });
    } finally {
      setSendingBroadcast(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setCreatingTask(true);
    try {
      const res = await api.createAdminTask({
        title: tTitle.trim(),
        description: tDesc.trim() || undefined,
        url: tUrl.trim(),
        platform: tPlatform,
        rewardCoins: Number.parseInt(tReward, 10) || 25,
      });
      setSpecialTasks((prev) => [res.task, ...prev]);
      setTTitle('');
      setTDesc('');
      setTUrl('');
      setTReward('25');
      setNotice({
        type: 'success',
        text: `"${res.task.title}" স্পেশাল টাস্ক সফলভাবে যোগ করা হয়েছে!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'টাস্ক যোগ করা যায়নি।',
      });
    } finally {
      setCreatingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task: AdminSpecialTaskItem) => {
    setNotice(null);
    try {
      const res = await api.updateAdminTask(task.id, {
        status: task.status === 'active' ? 'paused' : 'active',
      });
      setSpecialTasks((prev) => prev.map((item) => (item.id === task.id ? res.task : item)));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'টাস্ক আপডেট করা যায়নি।',
      });
    }
  };

  const handleDeleteTask = async (id: number) => {
    setNotice(null);
    try {
      await api.deleteAdminTask(id);
      setSpecialTasks((prev) => prev.filter((item) => item.id !== id));
      setNotice({ type: 'success', text: 'স্পেশাল টাস্ক ডিলিট করা হয়েছে।' });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'টাস্ক ডিলিট করা যায়নি।',
      });
    }
  };

  const handleAwardWeeklyNow = async () => {
    setNotice(null);
    setAwardingWeekly(true);
    try {
      const res = await api.awardWeeklyPrizesNow();
      setWeeklyPrizeHistory((prev) => [res.record, ...prev]);
      void loadOverview();
      setNotice({
        type: 'success',
        text: `সাপ্তাহিক পুরস্কার (${res.record.week}) টপ ${res.record.winners.length} বিজয়ীকে বিতরণ করা হয়েছে!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'সাপ্তাহিক পুরস্কার বিতরণ করা যায়নি।',
      });
    } finally {
      setAwardingWeekly(false);
    }
  };

  const handleSetHappyHour = async (hoursOverride?: number) => {
    setNotice(null);
    setTogglingHappy(true);
    try {
      const hours = hoursOverride !== undefined ? hoursOverride : Number.parseFloat(happyHoursInput) || 2;
      const mult = Number.parseFloat(happyMultInput) || 2;
      const res = await api.setAdminHappyHour(hours, mult);
      setSettingsForm(res.settings);
      onSettingsUpdated(res.settings);
      setNotice({
        type: 'success',
        text: res.active
          ? `হ্যাপি আওয়ার ${res.multiplier}x বোনাস ${hours} ঘন্টার জন্য চালু করা হয়েছে!`
          : 'হ্যাপি আওয়ার বোনাস বন্ধ করা হয়েছে।',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'হ্যাপি আওয়ার আপডেট করা যায়নি।',
      });
    } finally {
      setTogglingHappy(false);
    }
  };

  const handleDrawRaffle = async () => {
    setNotice(null);
    setDrawingRaffle(true);
    try {
      const res = await api.drawAdminRaffle();
      setActiveRaffle(res.activeRaffle);
      setRaffleHistory((prev) => [res.drawnRound, ...prev]);
      void loadOverview();
      setNotice({
        type: 'success',
        text: `${res.drawnRound.title} বিজয়ী: ${res.drawnRound.winner_name} (${res.drawnRound.winner_uid}) — +${res.drawnRound.winner_prize} কয়েন পাঠানো হয়েছে!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'র‍্যাফেল ড্র সম্পন্ন করা যায়নি।',
      });
    } finally {
      setDrawingRaffle(false);
    }
  };

  const escapeCsvCell = (val: string | number | null | undefined): string => {
    const raw = String(val ?? '');
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportWithdrawalsCsv = () => {
    const headers = ['ID', 'UID', 'Name', 'Gateway', 'Account', 'Coins', 'BDT', 'Status', 'Created'];
    const rows = withdrawals.map((w) =>
      [
        w.id,
        w.user_uid,
        w.user_name,
        w.gateway,
        w.account_number,
        w.coins_amount,
        w.bdt_amount,
        w.status,
        new Date(w.created_at).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    triggerDownload(
      '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n'),
      `withdrawals-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportPaymentsCsv = () => {
    const headers = [
      'ID',
      'UID',
      'Name',
      'Type',
      'PlanDays',
      'Coins',
      'BDT',
      'Gateway',
      'Sender',
      'TrxID',
      'Status',
      'Created',
    ];
    const rows = payments.map((p) =>
      [
        p.id,
        p.user_uid,
        p.user_name,
        p.type,
        p.plan_days,
        p.coins_amount,
        p.bdt_amount,
        p.gateway,
        p.sender_number,
        p.trx_id,
        p.status,
        new Date(p.created_at).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(',')
    );
    triggerDownload(
      '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n'),
      `payments-${new Date().toISOString().slice(0, 10)}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleDownloadBackup = async () => {
    setNotice(null);
    setDownloadingBackup(true);
    try {
      const snapshot = await api.downloadAdminBackup();
      triggerDownload(
        JSON.stringify(snapshot, null, 2),
        `admint-sqlite-backup-${new Date().toISOString().slice(0, 10)}.json`,
        'application/json;charset=utf-8;'
      );
      setNotice({
        type: 'success',
        text: 'SQLite ডেটাবেস ব্যাকআপ ফাইল সফলভাবে ডাউনলোড হয়েছে।',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'ব্যাকআপ ডাউনলোড করা যায়নি।',
      });
    } finally {
      setDownloadingBackup(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="game-panel p-4">
          <p className="text-xs font-semibold text-[#CBD5E1]">{t('adm_total_users')}</p>
          <p className="mt-1 text-2xl font-extrabold text-white font-mono-num">{users.length}</p>
        </div>
        <div className="game-panel p-4">
          <p className="text-xs font-semibold text-[#CBD5E1]">{t('adm_active_ads')}</p>
          <p className="mt-1 text-2xl font-extrabold text-[#4ADE80] font-mono-num">
            {activeAdsCount} / {ads.length}
          </p>
        </div>
        <div className="game-panel p-4">
          <p className="text-xs font-semibold text-[#CBD5E1]">{t('adm_pending_wd')}</p>
          <p className="mt-1 text-2xl font-extrabold text-[#FBBF24] font-mono-num">
            {pendingWithdrawals}
          </p>
        </div>
        <div className="game-panel p-4">
          <p className="text-xs font-semibold text-[#CBD5E1]">{t('adm_pending_pay')}</p>
          <p className="mt-1 text-2xl font-extrabold text-[#FBBF24] font-mono-num">
            {pendingPayments}
          </p>
        </div>
      </div>

      {/* Admin Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
          {(
            [
              { id: 'withdrawals', label: t('adm_tab_wd', { count: pendingWithdrawals }) },
              { id: 'payments', label: t('adm_tab_pay', { count: pendingPayments }) },
              { id: 'ads', label: t('adm_tab_ads') },
              { id: 'redeem', label: t('adm_tab_redeem', { count: activeRedeemCount }) },
              { id: 'tasks', label: `স্পেশাল টাস্ক (${activeTasksCount})` },
              { id: 'users', label: t('adm_tab_users') },
              { id: 'settings', label: t('adm_tab_settings') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`game-btn px-3.5 py-2 text-xs whitespace-nowrap shrink-0 ${
                subTab === tab.id ? 'game-btn-gold' : 'game-btn-slate'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          className="game-btn game-btn-slate h-10 px-4 text-xs whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t('btn_refresh')}
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-bold border-2 ${
            notice.type === 'success'
              ? 'bg-[#0F3F23] border-[#34D399]/50 text-[#D1FAE5]'
              : 'bg-[#4C1118] border-[#F87171]/50 text-[#FEE2E2]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {loading ? (
        <div className="h-48 game-panel animate-pulse" />
      ) : (
        <>
          {/* 1. Withdrawals */}
          {subTab === 'withdrawals' && (
            <div className="game-panel overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E] flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">
                  বিকাশ ও নগদ উইথড্র রিকুয়েস্ট
                </h2>
                {withdrawals.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportWithdrawalsCsv}
                    className="game-btn game-btn-slate h-9 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV এক্সপোর্ট
                  </button>
                )}
              </div>
              {withdrawals.length === 0 ? (
                <p className="p-6 text-xs text-[#CBD5E1]">কোনো উইথড্র রিকুয়েস্ট নেই।</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#111A2E] text-[#CBD5E1] border-b border-[#2B3E66]">
                      <tr>
                        <th className="py-3 px-4 font-bold">ইউজার</th>
                        <th className="py-3 px-4 font-bold">গেটওয়ে ও নম্বর</th>
                        <th className="py-3 px-4 font-bold text-right">কয়েন</th>
                        <th className="py-3 px-4 font-bold text-right">টাকা (BDT)</th>
                        <th className="py-3 px-4 font-bold">স্ট্যাটাস</th>
                        <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#253659]">
                      {withdrawals.map((w) => (
                        <tr key={w.id} className="hover:bg-[#1E2E4E] transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-bold text-white">{w.user_name}</p>
                            <p className="text-[11px] text-[#94A3B8] font-mono-num">
                              UID: {w.user_uid}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono-num text-[#E2E8F0]">
                            <span className="font-bold uppercase text-[#FBBF24]">{w.gateway}</span> ·{' '}
                            {w.account_number}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-[#E2E8F0]">
                            {w.coins_amount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#4ADE80]">
                            ৳{w.bdt_amount}
                          </td>
                          <td className="py-3 px-4 font-bold capitalize">
                            <span
                              className={
                                w.status === 'approved'
                                  ? 'text-[#4ADE80]'
                                  : w.status === 'rejected'
                                  ? 'text-[#F87171]'
                                  : 'text-[#FBBF24]'
                              }
                            >
                              {w.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {w.status === 'pending' ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleProcessWithdrawal(w.id, 'approve')}
                                  className="game-btn game-btn-green px-3 py-1.5 text-xs"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleProcessWithdrawal(w.id, 'reject')}
                                  className="game-btn game-btn-red px-3 py-1.5 text-xs"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#94A3B8] font-semibold">Processed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 2. Payments (Recharges & Subscriptions) */}
          {subTab === 'payments' && (
            <div className="game-panel overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E] flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-white">
                  কয়েন রিচার্জ ও সাবস্ক্রিপশন রিকুয়েস্ট
                </h2>
                {payments.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportPaymentsCsv}
                    className="game-btn game-btn-slate h-9 px-3 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV এক্সপোর্ট
                  </button>
                )}
              </div>
              {payments.length === 0 ? (
                <p className="p-6 text-xs text-[#CBD5E1]">কোনো পেমেন্ট রিকুয়েস্ট নেই।</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#111A2E] text-[#CBD5E1] border-b border-[#2B3E66]">
                      <tr>
                        <th className="py-3 px-4 font-bold">ইউজার</th>
                        <th className="py-3 px-4 font-bold">ধরন</th>
                        <th className="py-3 px-4 font-bold">গেটওয়ে / TrxID</th>
                        <th className="py-3 px-4 font-bold text-right">টাকা</th>
                        <th className="py-3 px-4 font-bold">স্ট্যাটাস</th>
                        <th className="py-3 px-4 font-bold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#253659]">
                      {payments.map((p) => (
                        <tr key={p.id} className="hover:bg-[#1E2E4E] transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-bold text-white">{p.user_name}</p>
                            <p className="text-[11px] text-[#94A3B8] font-mono-num">
                              UID: {p.user_uid}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            {p.type === 'subscription' ? (
                              <span className="font-bold text-[#4ADE80]">
                                Auto-Play ({p.plan_days} দিন)
                              </span>
                            ) : (
                              <span className="font-bold text-[#FBBF24]">
                                Recharge (+{p.coins_amount} কয়েন)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-num">
                            <p className="font-bold uppercase text-white">
                              {p.gateway} · {p.trx_id}
                            </p>
                            <p className="text-[11px] text-[#CBD5E1]">From: {p.sender_number}</p>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#4ADE80]">
                            ৳{p.bdt_amount}
                          </td>
                          <td className="py-3 px-4 font-bold capitalize">
                            <span
                              className={
                                p.status === 'approved'
                                  ? 'text-[#4ADE80]'
                                  : p.status === 'rejected'
                                  ? 'text-[#F87171]'
                                  : 'text-[#FBBF24]'
                              }
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {p.status === 'pending' ? (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleProcessPayment(p.id, 'approve')}
                                  className="game-btn game-btn-green px-3 py-1.5 text-xs"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleProcessPayment(p.id, 'reject')}
                                  className="game-btn game-btn-red px-3 py-1.5 text-xs"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#94A3B8] font-semibold">Processed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 3. Admin Ads Manager */}
          {subTab === 'ads' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleCreateAdminAd}
                className="lg:col-span-5 game-panel p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#4ADE80]" />
                  <h2 className="text-sm font-bold text-white">
                    অ্যাডমিন প্যানেল থেকে নতুন এড বসান
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    এডের টাইটেল
                  </label>
                  <input
                    type="text"
                    required
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    placeholder="যেমন: Sponsored Offer 1"
                    className="game-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    Adsterra / Target URL
                  </label>
                  <input
                    type="url"
                    required
                    value={adUrl}
                    onChange={(e) => setAdUrl(e.target.value)}
                    placeholder="https://..."
                    className="game-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      সময় (সেকেন্ড)
                    </label>
                    <input
                      type="number"
                      required
                      min={5}
                      max={300}
                      value={adDuration}
                      onChange={(e) => setAdDuration(e.target.value)}
                      className="game-input w-full h-10 px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      রিওয়ার্ড (কয়েন)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={5000}
                      value={adReward}
                      onChange={(e) => setAdReward(e.target.value)}
                      className="game-input w-full h-10 px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      কোড (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={adCode}
                      onChange={(e) => setAdCode(e.target.value)}
                      placeholder="EFEG"
                      className="game-input w-full h-10 px-3 text-sm font-mono-num uppercase"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#E2E8F0] cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={adPinned}
                    onChange={(e) => setAdPinned(e.target.checked)}
                    className="w-4 h-4 accent-[#F59E0B] rounded cursor-pointer"
                  />
                  <span>{t('adm_pin_checkbox')}</span>
                </label>

                <button
                  type="submit"
                  disabled={creatingAd}
                  className="game-btn game-btn-green w-full h-11 text-sm"
                >
                  {creatingAd ? 'যোগ হচ্ছে...' : 'হোম পেইজে এড পাবলিশ করুন'}
                </button>
              </form>

              <div className="lg:col-span-7 game-panel overflow-hidden">
                <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E]">
                  <h2 className="text-sm font-bold text-white">
                    সকল এড লিস্ট (Admin + Users)
                  </h2>
                </div>
                <div className="divide-y divide-[#253659]">
                  {ads.map((ad) => {
                    const isBoosted = (ad.boost_expires_at ?? 0) > Date.now();
                    const isPinned = Boolean(ad.is_pinned);
                    const boostHours =
                      Number.parseInt(settingsForm?.boost_duration_hours || '6', 10) || 6;
                    return (
                      <div
                        key={ad.id}
                        className={`px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
                          isPinned ? 'bg-[#122D25]' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold font-mono-num text-[#FBBF24]">{ad.code}</span>
                            {isPinned && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4ADE80]">
                                <Pin className="w-3 h-3 fill-[#4ADE80]" />
                                {t('adm_pinned_tag')}
                              </span>
                            )}
                            {isBoosted && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#FBBF24]">
                                · ⚡ Boosted
                              </span>
                            )}
                            <span className="font-bold text-white truncate">
                              {ad.title}
                            </span>
                            <span className="text-[#CBD5E1]">
                              · {ad.is_admin_ad ? 'Admin Ad' : `User (${ad.owner_uid})`}
                            </span>
                          </div>
                          <p className="text-[#94A3B8] truncate max-w-md">{ad.url}</p>
                          <p className="text-[11px] text-[#CBD5E1] font-mono-num mt-0.5">
                            {ad.duration_seconds}s · +{ad.reward_coins} coins · {ad.views_count} views ·{' '}
                            <strong
                              className={
                                ad.status === 'active' ? 'text-[#4ADE80]' : 'text-[#FBBF24]'
                              }
                            >
                              {ad.status}
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleAdPin(ad)}
                            className={`game-btn px-2.5 py-1.5 text-xs ${
                              isPinned ? 'game-btn-green' : 'game-btn-slate'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                            {isPinned ? t('adm_unpin_btn') : t('adm_pin_btn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleAdBoost(ad)}
                            className={`game-btn px-2.5 py-1.5 text-xs ${
                              isBoosted ? 'game-btn-gold' : 'game-btn-slate'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {isBoosted ? 'Unboost' : `Boost (${boostHours}h)`}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleAdStatus(ad)}
                            className="game-btn game-btn-slate px-2.5 py-1.5 text-xs"
                          >
                            {ad.status === 'active' ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5 text-[#FBBF24]" />
                                Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                                Activate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteAd(ad.id)}
                            aria-label="এড ডিলিট করুন"
                            className="game-btn game-btn-red px-2.5 py-1.5 text-xs"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 4. Redeem Codes Manager */}
          {subTab === 'redeem' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleCreateRedeemCode}
                className="lg:col-span-5 game-panel p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#FBBF24]" />
                  <h2 className="text-sm font-bold text-white">
                    {t('adm_redeem_create_title')}
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    {t('adm_redeem_code_label')}
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={rCode}
                    onChange={(e) => setRCode(e.target.value.toUpperCase())}
                    placeholder={t('adm_redeem_code_ph')}
                    className="game-input w-full h-10 px-3 text-sm font-mono-num uppercase"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      {t('adm_redeem_coins_label')}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      value={rCoins}
                      onChange={(e) => setRCoins(e.target.value)}
                      className="game-input w-full h-10 px-3 text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      {t('adm_redeem_max_label')}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      value={rMaxUses}
                      onChange={(e) => setRMaxUses(e.target.value)}
                      className="game-input w-full h-10 px-3 text-sm font-mono-num"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    {t('adm_redeem_exp_label')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3650}
                    value={rExpireDays}
                    onChange={(e) => setRExpireDays(e.target.value)}
                    className="game-input w-full h-10 px-3 text-sm font-mono-num"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingRedeem}
                  className="game-btn game-btn-green w-full h-11 text-sm"
                >
                  {creatingRedeem ? t('btn_wait') : t('adm_redeem_create_btn')}
                </button>
              </form>

              <div className="lg:col-span-7 game-panel overflow-hidden">
                <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E]">
                  <h2 className="text-sm font-bold text-white">{t('adm_redeem_list_title')}</h2>
                </div>
                {redeemCodes.length === 0 ? (
                  <p className="p-6 text-xs text-[#CBD5E1]">{t('adm_redeem_empty')}</p>
                ) : (
                  <div className="divide-y divide-[#253659]">
                    {redeemCodes.map((item) => {
                      const usedCount = item.used_user_ids?.length ?? 0;
                      const isExpired = item.expires_at > 0 && Date.now() > item.expires_at;
                      const isFull = usedCount >= item.max_uses;
                      const pct = Math.min(
                        100,
                        Math.round((usedCount / Math.max(1, item.max_uses)) * 100)
                      );
                      return (
                        <div
                          key={item.id}
                          className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold font-mono-num text-sm text-white tracking-wider">
                                {item.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyRedeemCode(item)}
                                className="game-btn game-btn-slate px-2.5 py-1 text-[11px]"
                              >
                                {copiedRedeemId === item.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-[#4ADE80]" />
                                    {t('btn_copied')}
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    {t('btn_copy')}
                                  </>
                                )}
                              </button>
                              <span className="font-bold font-mono-num text-[#4ADE80]">
                                +{item.coins_reward} {t('coins_unit')}
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-3 flex-wrap text-[11px] text-[#CBD5E1] font-mono-num">
                              <span>
                                {t('adm_redeem_used', {
                                  used: usedCount,
                                  max: item.max_uses,
                                })}
                              </span>
                              <span
                                className={`font-bold ${
                                  isExpired || isFull
                                    ? 'text-[#F87171]'
                                    : item.status === 'active'
                                    ? 'text-[#4ADE80]'
                                    : 'text-[#FBBF24]'
                                }`}
                              >
                                {isExpired
                                  ? 'Expired'
                                  : isFull
                                  ? 'Limit Reached'
                                  : item.status === 'active'
                                  ? 'Active'
                                  : 'Paused'}
                              </span>
                            </div>
                            <div className="mt-1.5 w-full max-w-xs h-2 rounded-full bg-[#0D1526] border border-[#293B60] overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-[#22C55E] to-[#FBBF24] rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleRedeemStatus(item)}
                              className="game-btn game-btn-slate px-2.5 py-1.5 text-xs"
                            >
                              {item.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-[#FBBF24]" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteRedeemCode(item.id)}
                              aria-label="Delete redeem code"
                              className="game-btn game-btn-red px-2.5 py-1.5 text-xs"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 4B. Special Tasks Manager */}
          {subTab === 'tasks' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleCreateTask}
                className="lg:col-span-5 game-panel p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <ListChecks className="w-4 h-4 text-[#38BDF8]" />
                  <h2 className="text-sm font-bold text-white">নতুন স্পেশাল টাস্ক / অফার যোগ করুন</h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    টাস্কের নাম
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={tTitle}
                    onChange={(e) => setTTitle(e.target.value)}
                    placeholder="যেমন: আমাদের টেলিগ্রাম চ্যানেলে জয়েন করুন"
                    className="game-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    সংক্ষিপ্ত নির্দেশনা (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    maxLength={140}
                    value={tDesc}
                    onChange={(e) => setTDesc(e.target.value)}
                    placeholder="যেমন: চ্যানেল ওপেন করে জয়েন বাটনে চাপ দিন"
                    className="game-input w-full h-10 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                    টাস্ক লিংক (URL)
                  </label>
                  <input
                    type="url"
                    required
                    value={tUrl}
                    onChange={(e) => setTUrl(e.target.value)}
                    placeholder="https://t.me/... অথবা https://youtube.com/..."
                    className="game-input w-full h-10 px-3 text-sm font-mono-num"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      প্ল্যাটফর্ম
                    </label>
                    <select
                      value={tPlatform}
                      onChange={(e) =>
                        setTPlatform(
                          e.target.value as 'telegram' | 'youtube' | 'website' | 'social'
                        )
                      }
                      className="game-input w-full h-10 px-3 text-xs"
                    >
                      <option value="telegram">Telegram</option>
                      <option value="youtube">YouTube</option>
                      <option value="website">Website / Offer</option>
                      <option value="social">Social / Page</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#E2E8F0] mb-1">
                      পুরস্কার (Coins)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={10000}
                      value={tReward}
                      onChange={(e) => setTReward(e.target.value)}
                      className="game-input w-full h-10 px-3 text-sm font-mono-num"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingTask}
                  className="game-btn game-btn-blue w-full h-11 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  {creatingTask ? 'যোগ হচ্ছে...' : 'স্পেশাল টাস্ক পাবলিশ করুন'}
                </button>
              </form>

              <div className="lg:col-span-7 game-panel overflow-hidden">
                <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E]">
                  <h2 className="text-sm font-bold text-white">
                    সকল স্পেশাল টাস্ক ({specialTasks.length})
                  </h2>
                </div>
                {specialTasks.length === 0 ? (
                  <p className="p-6 text-xs text-[#CBD5E1]">
                    এখনো কোনো স্পেশাল টাস্ক যোগ করা হয়নি।
                  </p>
                ) : (
                  <div className="divide-y divide-[#253659]">
                    {specialTasks.map((task) => {
                      const doneCount = task.completed_user_ids?.length ?? 0;
                      const platformLabel =
                        task.platform === 'telegram'
                          ? 'Telegram'
                          : task.platform === 'youtube'
                          ? 'YouTube'
                          : task.platform === 'social'
                          ? 'Social'
                          : 'Website';
                      return (
                        <div
                          key={task.id}
                          className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1 font-bold text-[#38BDF8]">
                                {task.platform === 'telegram' ? (
                                  <Send className="w-3.5 h-3.5" />
                                ) : task.platform === 'youtube' ? (
                                  <PlayCircle className="w-3.5 h-3.5 text-[#F87171]" />
                                ) : (
                                  <Globe className="w-3.5 h-3.5 text-[#4ADE80]" />
                                )}
                                {platformLabel}
                              </span>
                              <span className="text-[#475569]">·</span>
                              <span className="font-bold text-sm text-white truncate">
                                {task.title}
                              </span>
                              <span className="font-bold font-mono-num text-[#FBBF24]">
                                +{task.reward_coins} {t('coins_unit')}
                              </span>
                            </div>
                            {task.description && (
                              <p className="text-[11px] text-[#CBD5E1] mt-0.5 truncate">
                                {task.description}
                              </p>
                            )}
                            <div className="mt-1 flex items-center gap-3 flex-wrap text-[11px] text-[#94A3B8] font-mono-num">
                              <a
                                href={task.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline truncate max-w-[260px]"
                              >
                                {task.url}
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                              <span>সম্পন্ন: {doneCount} জন</span>
                              <span
                                className={`font-bold ${
                                  task.status === 'active' ? 'text-[#4ADE80]' : 'text-[#FBBF24]'
                                }`}
                              >
                                {task.status === 'active' ? 'Active' : 'Paused'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleTaskStatus(task)}
                              className="game-btn game-btn-slate px-2.5 py-1.5 text-xs"
                            >
                              {task.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-[#FBBF24]" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTask(task.id)}
                              aria-label="Delete task"
                              className="game-btn game-btn-red px-2.5 py-1.5 text-xs"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 5. Users Manager */}
          {subTab === 'users' && (
            <div className="game-panel overflow-hidden">
              <div className="px-5 py-4 border-b border-[#2B3E66] bg-[#111A2E] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#4ADE80]" />
                  <h2 className="text-sm font-bold text-white">ইউজার ম্যানেজমেন্ট</h2>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="UID, নাম বা ইমেইল খুঁজুন..."
                    className="game-input w-full h-10 pl-9 pr-3 text-xs"
                  />
                </div>
              </div>

              <div className="divide-y divide-[#253659]">
                {filteredUsers.map((u) => {
                  const coinInputVal = coinInputs[u.id] ?? '100';
                  const hasAuto = u.auto_play_expires_at > Date.now();
                  return (
                    <div
                      key={u.id}
                      className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-white">{u.name}</span>
                          <span className="font-mono-num text-[#CBD5E1]">UID: {u.uid}</span>
                          {u.vip && (
                            <span className="font-bold text-[#FBBF24]">
                              · VIP: {u.vip.label}
                            </span>
                          )}
                          {u.role === 'admin' && (
                            <span className="font-bold text-[#4ADE80] inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" /> Admin
                            </span>
                          )}
                          {u.status === 'banned' && (
                            <span className="font-bold text-[#F87171]">· Banned</span>
                          )}
                          {u.referral_blocked_reason && (
                            <span className="px-2 py-0.5 rounded-md bg-[#2A1D09] border border-[#F59E0B]/40 text-[11px] font-bold text-[#FDE68A]">
                              Self-Ref Blocked ({u.referral_blocked_reason})
                            </span>
                          )}
                        </div>
                        <p className="text-[#CBD5E1]">
                          {u.email}
                          {(u.last_ip || u.register_ip) && (
                            <span className="ml-2 font-mono-num text-xs text-[#94A3B8]">
                              · IP: {u.last_ip || u.register_ip}
                            </span>
                          )}
                        </p>
                        <p className="mt-1 font-mono-num text-[#E2E8F0]">
                          কয়েন: <strong className="text-[#FBBF24]">{u.coins}</strong> · লিংক:{' '}
                          {u.links_count ?? 0}/10 · ভিউ: {u.total_ads_viewed} · রেফার:{' '}
                          {u.referral_count ?? 0} · অটো-প্লে:{' '}
                          <strong className={hasAuto ? 'text-[#4ADE80]' : 'text-[#94A3B8]'}>
                            {hasAuto ? 'Active' : 'Off'}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            value={coinInputVal}
                            onChange={(e) =>
                              setCoinInputs((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            className="game-input w-20 h-9 px-2 font-mono-num text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleUserUpdate(u, {
                                coinsDelta: Math.abs(Number.parseInt(coinInputVal, 10) || 0),
                              })
                            }
                            className="game-btn game-btn-green h-9 px-2.5 text-xs"
                          >
                            <Coins className="w-3.5 h-3.5" />+ কয়েন
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleUserUpdate(u, {
                                coinsDelta: -Math.abs(Number.parseInt(coinInputVal, 10) || 0),
                              })
                            }
                            className="game-btn game-btn-gold h-9 px-2.5 text-xs"
                          >
                            - কয়েন
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleUserUpdate(u, { addAutoPlayDays: 30 })}
                          className="game-btn game-btn-blue h-9 px-3 text-xs"
                        >
                          +৩০ দিন Auto
                        </button>

                        {u.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleUserUpdate(u, {
                                status: u.status === 'active' ? 'banned' : 'active',
                              })
                            }
                            className={`game-btn h-9 px-3 text-xs ${
                              u.status === 'active' ? 'game-btn-red' : 'game-btn-green'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {u.status === 'active' ? 'Ban' : 'Unban'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. Settings & cPanel Guide */}
          {subTab === 'settings' && settingsForm && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleSaveSettings}
                className="lg:col-span-7 game-panel p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#FBBF24]" />
                  <h2 className="text-sm font-bold text-white">
                    গেটওয়ে, কয়েন রেট ও সাবস্ক্রিপশন সেটিংস
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      বিকাশ পার্সোনাল/মার্চেন্ট নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsForm.bkash_number}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, bkash_number: e.target.value })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      নগদ পার্সোনাল/মার্চেন্ট নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsForm.nagad_number}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, nagad_number: e.target.value })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      ১০ টাকায় কত কয়েন (Rate)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.coins_per_10_bdt}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, coins_per_10_bdt: e.target.value })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      সর্বনিম্ন উইথড্র (Coins)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.min_withdraw_coins}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, min_withdraw_coins: e.target.value })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      প্রতি ভিউয়ে মালিকের কয়েন খরচ
                    </label>
                    <input
                      type="number"
                      value={settingsForm.owner_view_cost_coins}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          owner_view_cost_coins: e.target.value,
                        })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      নতুন ইউজার ওয়েলকাম বোনাস (Coins)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.welcome_bonus_coins}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          welcome_bonus_coins: e.target.value,
                        })
                      }
                      className="game-input w-full h-10 px-3 font-mono-num"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[#E2E8F0] mb-1">
                      শো হওয়ার আগে মিনিমাম ৫টি লিংক শর্ত
                    </label>
                    <select
                      value={settingsForm.require_min_5_links}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          require_min_5_links: e.target.value,
                        })
                      }
                      className="game-input w-full h-10 px-3"
                    >
                      <option value="false">বন্ধ (১টি লিংক দিলেই শো হবে)</option>
                      <option value="true">চালু (কমপক্ষে ৫টি লিংক লাগবে)</option>
                    </select>
                  </div>

                  {/* Auto-Play Subscription Control Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66]">
                    <p className="font-bold text-[#4ADE80] mb-2">
                      অটো-প্লে সাবস্ক্রিপশন কন্ট্রোল ও প্রাইস
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          অটো-প্লে সাবস্ক্রিপশন সিস্টেম
                        </label>
                        <select
                          value={settingsForm.auto_play_enabled}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              auto_play_enabled: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">চালু (Users কিনতে ও চালাতে পারবে)</option>
                          <option value="false">বন্ধ (Disabled)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          কয়েন দিয়ে সাবস্ক্রিপশন কেনা
                        </label>
                        <select
                          value={settingsForm.allow_coin_subscription}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              allow_coin_subscription: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">চালু (কয়েন + বিকাশ/নগদ)</option>
                          <option value="false">বন্ধ (শুধুমাত্র বিকাশ/নগদ টাকা)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ১ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_1_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_1_days: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ১ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_7d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_7d_bdt: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ২ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_2_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_2_days: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ২ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_15d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_15d_bdt: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ৩ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_3_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_3_days: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          প্ল্যান ৩ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_30d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_30d_bdt: e.target.value })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Referral, Check-in & Mission Rewards Control Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66]">
                    <p className="font-bold text-[#4ADE80] mb-2">
                      রেফারেল, ডেইলি চেক-ইন ও মিশন সেটিংস
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          রেফারেল সাইনআপ বোনাস (Coins)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.referral_signup_bonus_coins}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              referral_signup_bonus_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          রেফারেল লাইফটাইম কমিশন (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={settingsForm.referral_commission_percent}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              referral_commission_percent: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ডেইলি চেক-ইন বোনাস (Coins)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.daily_checkin_coins}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              daily_checkin_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ডেইলি মিশন টার্গেট (কতটি এড)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.daily_mission_target_ads}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              daily_mission_target_ads: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ডেইলি মিশন সম্পন্ন করলে বোনাস (Coins)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.daily_mission_reward_coins}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              daily_mission_reward_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          একই ডিভাইস বা একই IP থেকে রেফারেল নিয়ন্ত্রণ
                        </label>
                        <select
                          value={settingsForm.prevent_same_ip_device_referral ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              prevent_same_ip_device_referral: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">
                            চালু (একই ডিভাইস বা IP থেকে রেফারেল বোনাস কাউন্ট হবে না)
                          </option>
                          <option value="false">বন্ধ (সব রেফারেল কাউন্ট হবে)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Hourly Click Limit & Ad-Click Enforcement Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66]">
                    <p className="font-bold text-[#4ADE80] mb-2">
                      ১ ঘন্টার ক্লিক লিমিট, কুলডাউন ও এড-ক্লিক নিয়ম
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ১ ঘন্টায় সর্বোচ্চ ক্লিক (0 = আনলিমিটেড)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.hourly_max_clicks}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              hourly_max_clicks: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          একই এড পুনরায় দেখার বিরতি (মিনিট)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.ad_cooldown_minutes}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              ad_cooldown_minutes: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ম্যানুয়াল এডে ক্লিক বাধ্যতামূলক?
                        </label>
                        <select
                          value={settingsForm.require_ad_click}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              require_ad_click: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">হ্যাঁ (এডে ক্লিক করাই লাগবে)</option>
                          <option value="false">না (শুধু টাইমার দেখলেই হবে)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Per-Duration Reward & Owner Cost Table */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66]">
                    <p className="font-bold text-[#4ADE80] mb-1">
                      সেকেন্ড অনুযায়ী এড দেখা ও এড দেওয়ার কয়েন সেটিংস
                    </p>
                    <p className="text-[11px] text-[#CBD5E1] mb-3">
                      কোন সেকেন্ডের এড দেখলে ইউজার কত কয়েন পাবে এবং এড দিতে মালিকের কত কয়েন খরচ হবে তা নির্ধারণ করুন।
                    </p>
                    <div className="game-subpanel overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0D1526] text-[#CBD5E1] border-b border-[#2B3E66]">
                          <tr>
                            <th className="py-2.5 px-3 font-bold">সময় (সেকেন্ড)</th>
                            <th className="py-2.5 px-3 font-bold">দেখলে পাবে (Coins)</th>
                            <th className="py-2.5 px-3 font-bold">এড দিতে খরচ (Coins/ভিউ)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#253659]">
                          {(
                            [
                              {
                                label: '১০ সেকেন্ড',
                                rewardKey: 'reward_10s_coins',
                                costKey: 'cost_10s_coins',
                              },
                              {
                                label: '১৫ সেকেন্ড',
                                rewardKey: 'reward_15s_coins',
                                costKey: 'cost_15s_coins',
                              },
                              {
                                label: '২০ সেকেন্ড',
                                rewardKey: 'reward_20s_coins',
                                costKey: 'cost_20s_coins',
                              },
                              {
                                label: '৩০ সেকেন্ড',
                                rewardKey: 'reward_30s_coins',
                                costKey: 'cost_30s_coins',
                              },
                              {
                                label: '৪৫ সেকেন্ড',
                                rewardKey: 'reward_45s_coins',
                                costKey: 'cost_45s_coins',
                              },
                              {
                                label: '৬০ সেকেন্ড',
                                rewardKey: 'reward_60s_coins',
                                costKey: 'cost_60s_coins',
                              },
                            ] as const
                          ).map((row) => (
                            <tr key={row.label}>
                              <td className="py-2 px-3 font-bold text-white whitespace-nowrap">
                                {row.label}
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="number"
                                  min={1}
                                  value={settingsForm[row.rewardKey]}
                                  onChange={(e) =>
                                    setSettingsForm({
                                      ...settingsForm,
                                      [row.rewardKey]: e.target.value,
                                    })
                                  }
                                  className="game-input w-full h-9 px-2.5 font-mono-num"
                                />
                              </td>
                              <td className="py-2 px-3">
                                <input
                                  type="number"
                                  min={1}
                                  value={settingsForm[row.costKey]}
                                  onChange={(e) =>
                                    setSettingsForm({
                                      ...settingsForm,
                                      [row.costKey]: e.target.value,
                                    })
                                  }
                                  className="game-input w-full h-9 px-2.5 font-mono-num"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Live Notice & Lucky Spin Wheel Settings */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66] space-y-3">
                    <p className="font-bold text-[#38BDF8] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      হোম পেইজ লাইভ নোটিস ও লাকি স্পিন সেটিংস
                    </p>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        হোম পেইজ লাইভ নোটিস ব্যানার (খালি রাখলে দেখাবে না)
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={settingsForm.site_notice_text ?? ''}
                        onChange={(e) =>
                          setSettingsForm({
                            ...settingsForm,
                            site_notice_text: e.target.value,
                          })
                        }
                        placeholder="যেমন: আজ বিকাশ পেমেন্ট ১০০% চালু আছে — সবাই দ্রুত উইথড্র দিন!"
                        className="game-input w-full h-10 px-3 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          লাকি স্পিন হুইল
                        </label>
                        <select
                          value={settingsForm.spin_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              spin_enabled: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          দৈনিক ফ্রি স্পিন টিকিট
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={10}
                          value={settingsForm.spin_daily_free ?? '1'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              spin_daily_free: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          কত এডে ১টি ফ্রি স্পিন?
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={settingsForm.spin_ads_per_ticket ?? '10'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              spin_ads_per_ticket: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Mystery Box & Weekly Prize Pool Settings */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66] space-y-3">
                    <p className="font-bold text-[#FBBF24] flex items-center gap-1.5">
                      <Package className="w-4 h-4" />
                      ট্রেজার বক্স ও সাপ্তাহিক লিডারবোর্ড পুরস্কার পুল
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ট্রেজার বক্স
                        </label>
                        <select
                          value={settingsForm.mystery_box_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              mystery_box_enabled: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          বিরতি (মিনিট)
                        </label>
                        <input
                          type="number"
                          min={5}
                          max={1440}
                          value={settingsForm.mystery_box_cooldown_minutes ?? '120'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              mystery_box_cooldown_minutes: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          সর্বনিম্ন কয়েন
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.mystery_box_min_coins ?? '5'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              mystery_box_min_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          সর্বোচ্চ কয়েন
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.mystery_box_max_coins ?? '30'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              mystery_box_max_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          সাপ্তাহিক পুরস্কার
                        </label>
                        <select
                          value={settingsForm.weekly_prize_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              weekly_prize_enabled: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ১ম স্থান পুরস্কার
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.weekly_prize_1_coins ?? '200'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              weekly_prize_1_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ২য় স্থান পুরস্কার
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.weekly_prize_2_coins ?? '100'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              weekly_prize_2_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ৩য় স্থান পুরস্কার
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.weekly_prize_3_coins ?? '50'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              weekly_prize_3_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Ad Boost & VIP Level Settings Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66] space-y-3">
                    <p className="font-bold text-[#FBBF24]">
                      এড বুস্ট ও VIP লেভেল সেটিংস (Bronze / Silver / Gold)
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          এড বুস্ট খরচ (Coins)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.boost_cost_coins}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              boost_cost_coins: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          বুস্ট মেয়াদ (ঘন্টা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.boost_duration_hours}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              boost_duration_hours: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          Bronze উইথড্র ফি (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          step="0.5"
                          value={settingsForm.vip_bronze_fee_pct}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              vip_bronze_fee_pct: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3 font-mono-num"
                        />
                      </div>
                    </div>

                    <div className="game-subpanel p-3.5 space-y-2.5">
                      <p className="font-bold text-[#E2E8F0]">Silver VIP শর্ত ও সুবিধা</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#CBD5E1] mb-1">
                            মোট এড দেখা
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_silver_ads}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_silver_ads: e.target.value })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#CBD5E1] mb-1">
                            অথবা মোট রেফার
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_silver_refs}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_silver_refs: e.target.value })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#CBD5E1] mb-1">
                            প্রতি এডে বোনাস (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={settingsForm.vip_silver_bonus_pct}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                vip_silver_bonus_pct: e.target.value,
                              })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#CBD5E1] mb-1">
                            উইথড্র ফি (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            step="0.5"
                            value={settingsForm.vip_silver_fee_pct}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                vip_silver_fee_pct: e.target.value,
                              })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#242017] border-2 border-[#F59E0B]/40 p-3.5 space-y-2.5">
                      <p className="font-bold text-[#FBBF24]">Gold VIP শর্ত ও সুবিধা</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#FEF3C7] mb-1">
                            মোট এড দেখা
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_gold_ads}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_gold_ads: e.target.value })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#FEF3C7] mb-1">
                            অথবা মোট রেফার
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_gold_refs}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_gold_refs: e.target.value })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#FEF3C7] mb-1">
                            প্রতি এডে বোনাস (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={settingsForm.vip_gold_bonus_pct}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                vip_gold_bonus_pct: e.target.value,
                              })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#FEF3C7] mb-1">
                            উইথড্র ফি (%)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={50}
                            step="0.5"
                            value={settingsForm.vip_gold_fee_pct}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                vip_gold_fee_pct: e.target.value,
                              })
                            }
                            className="game-input w-full h-9 px-2.5 font-mono-num"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Raffle, Quiz & Tap Miner Arcade Settings */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66] space-y-3">
                    <p className="font-bold text-[#FBBF24] flex items-center gap-1.5">
                      <Brain className="w-4 h-4" />
                      র‍্যাফেল জ্যাকপট, কুইজ ও ট্যাপ মাইনার সেটিংস
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          র‍্যাফেল ড্র
                        </label>
                        <select
                          value={settingsForm.raffle_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, raffle_enabled: e.target.value })
                          }
                          className="game-input w-full h-9 px-2"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          টিকিট মূল্য
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.raffle_ticket_cost ?? '20'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, raffle_ticket_cost: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          বেস পুল
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={settingsForm.raffle_base_pool ?? '100'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, raffle_base_pool: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          হাউস কাট (%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={50}
                          value={settingsForm.raffle_house_cut_pct ?? '15'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, raffle_house_cut_pct: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          সর্বোচ্চ টিকিট
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.raffle_max_tickets_per_user ?? '20'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              raffle_max_tickets_per_user: e.target.value,
                            })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          ডেইলি কুইজ
                        </label>
                        <select
                          value={settingsForm.quiz_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, quiz_enabled: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          দৈনিক প্রশ্ন লিমিট
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={settingsForm.quiz_daily_limit ?? '3'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, quiz_daily_limit: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          সঠিক উত্তরে কয়েন
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.quiz_reward_coins ?? '10'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, quiz_reward_coins: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          ট্যাপ মাইনিং গেম
                        </label>
                        <select
                          value={settingsForm.tap_game_enabled ?? 'true'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, tap_game_enabled: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5"
                        >
                          <option value="true">চালু</option>
                          <option value="false">বন্ধ</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          বিরতি (মিনিট)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.tap_game_cooldown_minutes ?? '120'}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              tap_game_cooldown_minutes: e.target.value,
                            })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#E2E8F0] mb-1">
                          সর্বোচ্চ কয়েন
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.tap_game_max_coins ?? '20'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, tap_game_max_coins: e.target.value })
                          }
                          className="game-input w-full h-9 px-2.5 font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Maintenance Mode & Promo Popup Settings */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#2B3E66] space-y-3">
                    <p className="font-bold text-[#38BDF8] flex items-center gap-1.5">
                      <Wrench className="w-4 h-4" />
                      মেইনটেন্যান্স মোড ও প্রোমো পপ-আপ ব্যানার
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          মেইনটেন্যান্স মোড
                        </label>
                        <select
                          value={settingsForm.maintenance_mode ?? 'false'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, maintenance_mode: e.target.value })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="false">বন্ধ (সাইট লাইভ)</option>
                          <option value="true">চালু (শুধু অ্যাডমিন ঢুকতে পারবে)</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          মেইনটেন্যান্স বার্তা
                        </label>
                        <input
                          type="text"
                          maxLength={300}
                          value={settingsForm.maintenance_message ?? ''}
                          onChange={(e) =>
                            setSettingsForm({
                              ...settingsForm,
                              maintenance_message: e.target.value,
                            })
                          }
                          className="game-input w-full h-10 px-3"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          ওয়েলকাম / প্রোমো পপ-আপ
                        </label>
                        <select
                          value={settingsForm.popup_enabled ?? 'false'}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, popup_enabled: e.target.value })
                          }
                          className="game-input w-full h-10 px-3"
                        >
                          <option value="false">বন্ধ</option>
                          <option value="true">চালু (১০ সেকেন্ড পর দেখাবে)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          পপ-আপ টাইটেল
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={settingsForm.popup_title ?? ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, popup_title: e.target.value })
                          }
                          className="game-input w-full h-10 px-3"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          বাটনের লেখা (CTA)
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={settingsForm.popup_cta_text ?? ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, popup_cta_text: e.target.value })
                          }
                          className="game-input w-full h-10 px-3"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block font-semibold text-[#E2E8F0] mb-1">
                          পপ-আপ বিস্তারিত মেসেজ
                        </label>
                        <input
                          type="text"
                          maxLength={300}
                          value={settingsForm.popup_message ?? ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, popup_message: e.target.value })
                          }
                          className="game-input w-full h-10 px-3"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="game-btn game-btn-green h-11 px-6 text-sm"
                >
                  {t('adm_save_settings')}
                </button>
              </form>

              <div className="lg:col-span-5 space-y-5">
                {/* Happy Hour 2x Bonus Control Card */}
                <div className="game-panel p-5 space-y-3 border border-[#FBBF24]/50">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#FBBF24] fill-[#FBBF24]" />
                      <h2 className="text-sm font-bold text-white">
                        হ্যাপি আওয়ার (2x বোনাস টাইম)
                      </h2>
                    </div>
                    {(() => {
                      const endsAt = Number.parseInt(settingsForm.happy_hour_ends_at || '0', 10) || 0;
                      const active = endsAt > Date.now();
                      return (
                        <span
                          className={`text-[11px] font-extrabold font-mono-num ${
                            active ? 'text-[#4ADE80]' : 'text-[#94A3B8]'
                          }`}
                        >
                          {active
                            ? `${settingsForm.happy_hour_multiplier || '2'}x চালু`
                            : 'বন্ধ আছে'}
                        </span>
                      );
                    })()}
                  </div>

                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    চালু করলে নির্ধারিত সময়ের জন্য হোম পেইজের সব এড দেখলে ইউজাররা গুণিতক কয়েন বোনাস পাবেন এবং সবার কাছে নোটিফিকেশন যাবে।
                  </p>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        বোনাস গুণিতক
                      </label>
                      <select
                        value={happyMultInput}
                        onChange={(e) => setHappyMultInput(e.target.value)}
                        className="game-input w-full h-10 px-3 font-mono-num"
                      >
                        <option value="1.5">1.5x বোনাস</option>
                        <option value="2">2x (ডাবল)</option>
                        <option value="3">3x (ট্রিপল)</option>
                        <option value="5">5x (মেগা)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        সময়সীমা (ঘন্টা)
                      </label>
                      <select
                        value={happyHoursInput}
                        onChange={(e) => setHappyHoursInput(e.target.value)}
                        className="game-input w-full h-10 px-3 font-mono-num"
                      >
                        <option value="1">১ ঘন্টা</option>
                        <option value="2">২ ঘন্টা</option>
                        <option value="6">৬ ঘন্টা</option>
                        <option value="12">১২ ঘন্টা</option>
                        <option value="24">২৪ ঘন্টা</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={togglingHappy}
                      onClick={() => void handleSetHappyHour()}
                      className="game-btn game-btn-gold h-10 text-xs"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {togglingHappy ? '...' : 'হ্যাপি আওয়ার চালু'}
                    </button>
                    <button
                      type="button"
                      disabled={togglingHappy}
                      onClick={() => void handleSetHappyHour(0)}
                      className="game-btn game-btn-red h-10 text-xs"
                    >
                      বন্ধ করুন
                    </button>
                  </div>
                </div>

                {/* Raffle Jackpot Draw Control Card */}
                {activeRaffle && (
                  <div className="game-panel p-5 space-y-3 border border-[#38BDF8]/40">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Ticket className="w-4 h-4 text-[#FBBF24]" />
                        <h2 className="text-sm font-bold text-white">
                          র‍্যাফেল জ্যাকপট ড্র কন্ট্রোল
                        </h2>
                      </div>
                      <span className="text-[11px] font-mono-num font-bold text-[#38BDF8]">
                        {activeRaffle.title}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="game-subpanel p-2.5">
                        <p className="text-[10px] text-[#94A3B8]">জ্যাকপট পুল</p>
                        <p className="font-extrabold text-[#FBBF24] font-mono-num">
                          {activeRaffle.jackpot_pool}
                        </p>
                      </div>
                      <div className="game-subpanel p-2.5">
                        <p className="text-[10px] text-[#94A3B8]">বিক্রিত টিকিট</p>
                        <p className="font-extrabold text-white font-mono-num">
                          {activeRaffle.total_tickets}
                        </p>
                      </div>
                      <div className="game-subpanel p-2.5">
                        <p className="text-[10px] text-[#94A3B8]">অংশগ্রহণকারী</p>
                        <p className="font-extrabold text-[#4ADE80] font-mono-num">
                          {activeRaffle.participants_count}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={drawingRaffle || activeRaffle.total_tickets < 1}
                      onClick={() => void handleDrawRaffle()}
                      className="game-btn game-btn-gold w-full h-10 text-xs"
                    >
                      <Crown className="w-4 h-4" />
                      {drawingRaffle
                        ? 'ড্র হচ্ছে...'
                        : activeRaffle.total_tickets < 1
                        ? 'এখনো কোনো টিকিট বিক্রি হয়নি'
                        : 'লটারি ড্র করুন ও বিজয়ী ঘোষণা দিন'}
                    </button>

                    {raffleHistory.length > 0 && (
                      <div className="pt-2 border-t border-[#2B3E66] space-y-1.5 text-[11px]">
                        <p className="font-bold text-[#94A3B8]">সর্বশেষ র‍্যাফেল বিজয়ী</p>
                        {raffleHistory.slice(0, 3).map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between text-[#CBD5E1]"
                          >
                            <span className="truncate">
                              {rec.title}: {rec.winner_name} ({rec.winner_uid})
                            </span>
                            <span className="font-mono-num font-bold text-[#4ADE80] shrink-0">
                              +{rec.winner_prize}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Weekly Leaderboard Prize Payout Card */}
                <div className="game-panel p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Crown className="w-4 h-4 text-[#FBBF24]" />
                      <h2 className="text-sm font-bold text-white">
                        সাপ্তাহিক লিডারবোর্ড পুরস্কার বিতরণ
                      </h2>
                    </div>
                    {currentUser.current_week && (
                      <span className="text-[11px] font-mono-num text-[#CBD5E1]">
                        {currentUser.current_week}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    সপ্তাহ শেষ হলে অটোমেটিক পুরস্কার দেওয়া হয়, অথবা চাইলে নিচের বাটনে ক্লিক করে চলতি সপ্তাহের টপ ৩ বিজয়ীকে এখনি পুরস্কার পাঠাতে পারবেন।
                  </p>
                  {(() => {
                    const alreadyAwardedCurrent = Boolean(
                      currentUser.current_week &&
                        weeklyPrizeHistory.some((r) => r.week === currentUser.current_week)
                    );
                    return (
                      <button
                        type="button"
                        disabled={awardingWeekly || alreadyAwardedCurrent}
                        onClick={() => void handleAwardWeeklyNow()}
                        className="game-btn game-btn-gold w-full h-10 text-xs"
                      >
                        <Crown className="w-4 h-4" />
                        {alreadyAwardedCurrent
                          ? 'চলতি সপ্তাহের পুরস্কার দেওয়া হয়েছে'
                          : awardingWeekly
                          ? 'বিতরণ হচ্ছে...'
                          : 'চলতি সপ্তাহের পুরস্কার এখনি দিন'}
                      </button>
                    );
                  })()}

                  {weeklyPrizeHistory.length > 0 && (
                    <div className="pt-2 border-t border-[#2B3E66] space-y-2">
                      <p className="text-[11px] font-bold text-[#94A3B8]">সাম্প্রতিক পুরস্কার ইতিহাস</p>
                      {weeklyPrizeHistory.slice(0, 3).map((rec) => (
                        <div
                          key={rec.week}
                          className="rounded-lg bg-[#0D1526] border border-[#253659] px-3 py-2 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-mono-num text-[#FBBF24] font-bold">
                            <span>{rec.week}</span>
                            <span>{rec.winners.length} বিজয়ী</span>
                          </div>
                          <div className="mt-1 space-y-0.5 text-[#CBD5E1]">
                            {rec.winners.map((w) => (
                              <div key={w.uid} className="flex items-center justify-between">
                                <span className="truncate">
                                  #{w.rank} {w.name}
                                </span>
                                <span className="font-mono-num text-[#4ADE80] shrink-0">
                                  +{w.prize_coins} কয়েন
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Admin Broadcast Notification Card */}
                <form
                  onSubmit={handleSendBroadcast}
                  className="game-panel p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#38BDF8]" />
                    <h2 className="text-sm font-bold text-white">
                      সকল ইউজারকে লাইভ নোটিফিকেশন পাঠান (🔔)
                    </h2>
                  </div>
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        নোটিফিকেশন শিরোনাম
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        placeholder="যেমন: নতুন প্রোমো কোড এসেছে!"
                        className="game-input w-full h-10 px-3"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        বিস্তারিত বার্তা
                      </label>
                      <textarea
                        required
                        rows={3}
                        maxLength={240}
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        placeholder="সকল ইউজারদের বেল আইকনে এই বার্তা পৌঁছে যাবে..."
                        className="game-input w-full p-3 resize-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={sendingBroadcast}
                    className="game-btn game-btn-blue w-full h-11 text-sm"
                  >
                    <Send className="w-4 h-4" />
                    {sendingBroadcast ? 'পাঠানো হচ্ছে...' : 'সকলকে নোটিফিকেশন পাঠান'}
                  </button>
                </form>

                {/* Admin Password & Email Change Card */}
                <form
                  onSubmit={handleChangeAdminPassword}
                  className="game-panel p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#FBBF24]" />
                    <h2 className="text-sm font-bold text-white">
                      অ্যাডমিন পাসওয়ার্ড ও ইমেইল পরিবর্তন
                    </h2>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        অ্যাডমিন ইমেইল
                      </label>
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="game-input w-full h-10 px-3"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        বর্তমান পাসওয়ার্ড
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="বর্তমান পাসওয়ার্ড দিন"
                        className="game-input w-full h-10 px-3"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="নতুন পাসওয়ার্ড দিন"
                        className="game-input w-full h-10 px-3"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#E2E8F0] mb-1">
                        নতুন পাসওয়ার্ড আবার দিন
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="পাসওয়ার্ড নিশ্চিত করুন"
                        className="game-input w-full h-10 px-3"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={changingPass}
                    className="game-btn game-btn-gold w-full h-11 text-sm"
                  >
                    {changingPass ? 'আপডেট হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}
                  </button>
                </form>

                {/* cPanel Guide & Backup Card */}
                <div className="game-panel p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Server className="w-4 h-4 text-[#4ADE80]" />
                      <h2 className="text-sm font-bold text-white">
                        cPanel হোস্টিং গাইড ও SQLite ব্যাকআপ
                      </h2>
                    </div>
                    <button
                      type="button"
                      disabled={downloadingBackup}
                      onClick={() => void handleDownloadBackup()}
                      className="game-btn game-btn-green h-9 px-3 text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {downloadingBackup ? 'তৈরি হচ্ছে...' : 'ব্যাকআপ ডাউনলোড'}
                    </button>
                  </div>
                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    cPanel-এ আলাদা কোনো MySQL বা এক্সটার্নাল ডাটাবেস খুলতে হবে না। সব ইউজার, এড,
                    বিকাশ/নগদ রিকুয়েস্ট ও সেটিংস সরাসরি আপনার অ্যাপ ফোল্ডারের{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                      data/admint.db
                    </code>{' '}
                    SQLite ডাটাবেস ফাইলে (WAL মোডে) নিরাপদভাবে সংরক্ষিত থাকে।
                  </p>
                  <ol className="text-xs text-[#E2E8F0] space-y-2 list-decimal pl-4">
                    <li>
                      ফাইলগুলো cPanel-এর একটি ফোল্ডারে (যেমন{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                        admint
                      </code>
                      ) আপলোড করুন। আপডেটের সময় আগের{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                        data/
                      </code>{' '}
                      ফোল্ডারটি রেখে দেবেন।
                    </li>
                    <li>
                      cPanel → <strong className="text-white">Setup Node.js App</strong> এ গিয়ে Node.js 20 বা 22 নির্বাচন করুন।
                    </li>
                    <li>
                      Application Startup File দিন:{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num font-bold">
                        server.mjs
                      </code>{' '}
                      (বা Node 22 হলে{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num font-bold">
                        server.ts
                      </code>
                      )।
                    </li>
                    <li>
                      Environment Variable যোগ করুন:{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                        NODE_ENV=production
                      </code>{' '}
                      ও{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                        SESSION_SECRET
                      </code>{' '}
                      (কমপক্ষে ১৬ অক্ষরের গোপন কী, যাতে সার্ভার রিস্টার্টে লগইন না যায়)।
                    </li>
                    <li>
                      টার্মিনালে{' '}
                      <code className="px-1.5 py-0.5 rounded bg-[#0D1526] border border-[#2D416B] text-[#FBBF24] font-mono-num">
                        npm install && npm run build:cpanel
                      </code>{' '}
                      রান করে অ্যাপটি Start করুন।
                    </li>
                  </ol>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
