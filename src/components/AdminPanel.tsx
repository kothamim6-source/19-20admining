import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  KeyRound,
  PauseCircle,
  Pin,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { api } from '../api';
import { useLanguage } from '../i18n';
import type {
  AppSettings,
  PaymentItem,
  RedeemCodeItem,
  UserLink,
  UserProfile,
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
    'withdrawals' | 'payments' | 'ads' | 'redeem' | 'users' | 'settings'
  >('withdrawals');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [ads, setAds] = useState<UserLink[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [redeemCodes, setRedeemCodes] = useState<RedeemCodeItem[]>([]);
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

  // User search & per-user coin adjustment
  const [userSearch, setUserSearch] = useState('');
  const [coinInputs, setCoinInputs] = useState<Record<number, string>>({});

  // Admin password change form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState(currentUser.email);
  const [changingPass, setChangingPass] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminOverview();
      setUsers(data.users);
      setAds(data.ads);
      setWithdrawals(data.withdrawals);
      setPayments(data.payments);
      setRedeemCodes(data.redeemCodes ?? []);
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
    try {
      await navigator.clipboard.writeText(item.code);
      setCopiedRedeemId(item.id);
      window.setTimeout(() => setCopiedRedeemId(null), 1500);
    } catch {
      // ignore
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

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4">
          <p className="text-xs text-[#646B66]">{t('adm_total_users')}</p>
          <p className="mt-1 text-2xl font-bold text-[#1E2420] font-mono-num">{users.length}</p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4">
          <p className="text-xs text-[#646B66]">{t('adm_active_ads')}</p>
          <p className="mt-1 text-2xl font-bold text-[#1D5B47] font-mono-num">
            {activeAdsCount} / {ads.length}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4">
          <p className="text-xs text-[#646B66]">{t('adm_pending_wd')}</p>
          <p className="mt-1 text-2xl font-bold text-[#C67D1A] font-mono-num">
            {pendingWithdrawals}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4">
          <p className="text-xs text-[#646B66]">{t('adm_pending_pay')}</p>
          <p className="mt-1 text-2xl font-bold text-[#C67D1A] font-mono-num">
            {pendingPayments}
          </p>
        </div>
      </div>

      {/* Admin Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EAE6D8] rounded-xl overflow-x-auto max-w-full">
          {(
            [
              { id: 'withdrawals', label: t('adm_tab_wd', { count: pendingWithdrawals }) },
              { id: 'payments', label: t('adm_tab_pay', { count: pendingPayments }) },
              { id: 'ads', label: t('adm_tab_ads') },
              { id: 'redeem', label: t('adm_tab_redeem', { count: activeRedeemCount }) },
              { id: 'users', label: t('adm_tab_users') },
              { id: 'settings', label: t('adm_tab_settings') },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-white text-[#1D5B47] shadow-xs'
                  : 'text-[#5C645E] hover:text-[#1E2420]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          className="h-9 px-3 rounded-xl bg-white border border-[#E6E2D6] text-xs font-semibold text-[#1E2420] flex items-center gap-1.5 hover:bg-[#FAF8F2] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t('btn_refresh')}
        </button>
      </div>

      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            notice.type === 'success'
              ? 'bg-[#EDF5F1] border-[#B6D9CA] text-[#154636]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {notice.text}
        </div>
      )}

      {loading ? (
        <div className="h-48 rounded-2xl bg-white border border-[#E6E2D6] animate-pulse" />
      ) : (
        <>
          {/* 1. Withdrawals */}
          {subTab === 'withdrawals' && (
            <div className="rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EFECE2]">
                <h2 className="text-sm font-bold text-[#1E2420]">
                  বিকাশ ও নগদ উইথড্র রিকুয়েস্ট
                </h2>
              </div>
              {withdrawals.length === 0 ? (
                <p className="p-6 text-xs text-[#646B66]">কোনো উইথড্র রিকুয়েস্ট নেই।</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8F2] text-[#646B66] border-b border-[#EFECE2]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">ইউজার</th>
                        <th className="py-3 px-4 font-semibold">গেটওয়ে ও নম্বর</th>
                        <th className="py-3 px-4 font-semibold text-right">কয়েন</th>
                        <th className="py-3 px-4 font-semibold text-right">টাকা (BDT)</th>
                        <th className="py-3 px-4 font-semibold">স্ট্যাটাস</th>
                        <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE2]">
                      {withdrawals.map((w) => (
                        <tr key={w.id} className="hover:bg-[#FAF8F2]">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#1E2420]">{w.user_name}</p>
                            <p className="text-[11px] text-[#646B66] font-mono-num">
                              UID: {w.user_uid}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono-num">
                            <span className="font-bold uppercase">{w.gateway}</span> ·{' '}
                            {w.account_number}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold">
                            {w.coins_amount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold text-[#1D5B47]">
                            ৳{w.bdt_amount}
                          </td>
                          <td className="py-3 px-4 font-semibold capitalize">
                            <span
                              className={
                                w.status === 'approved'
                                  ? 'text-[#1D5B47]'
                                  : w.status === 'rejected'
                                  ? 'text-red-600'
                                  : 'text-[#B4690E]'
                              }
                            >
                              {w.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {w.status === 'pending' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleProcessWithdrawal(w.id, 'approve')}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#1D5B47] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleProcessWithdrawal(w.id, 'reject')}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#646B66]">Processed</span>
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
            <div className="rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EFECE2]">
                <h2 className="text-sm font-bold text-[#1E2420]">
                  কয়েন রিচার্জ ও সাবস্ক্রিপশন রিকুয়েস্ট
                </h2>
              </div>
              {payments.length === 0 ? (
                <p className="p-6 text-xs text-[#646B66]">কোনো পেমেন্ট রিকুয়েস্ট নেই।</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF8F2] text-[#646B66] border-b border-[#EFECE2]">
                      <tr>
                        <th className="py-3 px-4 font-semibold">ইউজার</th>
                        <th className="py-3 px-4 font-semibold">ধরন</th>
                        <th className="py-3 px-4 font-semibold">গেটওয়ে / TrxID</th>
                        <th className="py-3 px-4 font-semibold text-right">টাকা</th>
                        <th className="py-3 px-4 font-semibold">স্ট্যাটাস</th>
                        <th className="py-3 px-4 font-semibold text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE2]">
                      {payments.map((p) => (
                        <tr key={p.id} className="hover:bg-[#FAF8F2]">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#1E2420]">{p.user_name}</p>
                            <p className="text-[11px] text-[#646B66] font-mono-num">
                              UID: {p.user_uid}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            {p.type === 'subscription' ? (
                              <span className="font-semibold text-[#1D5B47]">
                                Auto-Play ({p.plan_days} দিন)
                              </span>
                            ) : (
                              <span className="font-semibold text-[#C67D1A]">
                                Recharge (+{p.coins_amount} কয়েন)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono-num">
                            <p className="font-bold uppercase">
                              {p.gateway} · {p.trx_id}
                            </p>
                            <p className="text-[11px] text-[#646B66]">From: {p.sender_number}</p>
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-bold">
                            ৳{p.bdt_amount}
                          </td>
                          <td className="py-3 px-4 font-semibold capitalize">
                            <span
                              className={
                                p.status === 'approved'
                                  ? 'text-[#1D5B47]'
                                  : p.status === 'rejected'
                                  ? 'text-red-600'
                                  : 'text-[#B4690E]'
                              }
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {p.status === 'pending' ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleProcessPayment(p.id, 'approve')}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#1D5B47] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleProcessPayment(p.id, 'reject')}
                                  className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#646B66]">Processed</span>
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
                className="lg:col-span-5 rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#1D5B47]" />
                  <h2 className="text-sm font-bold text-[#1E2420]">
                    অ্যাডমিন প্যানেল থেকে নতুন এড বসান
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    এডের টাইটেল
                  </label>
                  <input
                    type="text"
                    required
                    value={adTitle}
                    onChange={(e) => setAdTitle(e.target.value)}
                    placeholder="যেমন: Sponsored Offer 1"
                    className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    Adsterra / Target URL
                  </label>
                  <input
                    type="url"
                    required
                    value={adUrl}
                    onChange={(e) => setAdUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      সময় (সেকেন্ড)
                    </label>
                    <input
                      type="number"
                      required
                      min={5}
                      max={300}
                      value={adDuration}
                      onChange={(e) => setAdDuration(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      রিওয়ার্ড (কয়েন)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={5000}
                      value={adReward}
                      onChange={(e) => setAdReward(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      কোড (ঐচ্ছিক)
                    </label>
                    <input
                      type="text"
                      maxLength={8}
                      value={adCode}
                      onChange={(e) => setAdCode(e.target.value)}
                      placeholder="EFEG"
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num uppercase"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#1E2420] cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={adPinned}
                    onChange={(e) => setAdPinned(e.target.checked)}
                    className="w-4 h-4 accent-[#1D5B47] rounded cursor-pointer"
                  />
                  <span>{t('adm_pin_checkbox')}</span>
                </label>

                <button
                  type="submit"
                  disabled={creatingAd}
                  className="w-full h-10 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-bold cursor-pointer"
                >
                  {creatingAd ? 'যোগ হচ্ছে...' : 'হোম পেইজে এড পাবলিশ করুন'}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EFECE2]">
                  <h2 className="text-sm font-bold text-[#1E2420]">
                    সকল এড লিস্ট (Admin + Users)
                  </h2>
                </div>
                <div className="divide-y divide-[#EFECE2]">
                  {ads.map((ad) => {
                    const isBoosted = (ad.boost_expires_at ?? 0) > Date.now();
                    const isPinned = Boolean(ad.is_pinned);
                    const boostHours =
                      Number.parseInt(settingsForm?.boost_duration_hours || '6', 10) || 6;
                    return (
                      <div
                        key={ad.id}
                        className={`px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                          isPinned ? 'bg-[#F5FAF7]' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold font-mono-num text-[#1E2420]">{ad.code}</span>
                            {isPinned && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D5B47]">
                                <Pin className="w-3 h-3 fill-[#1D5B47]" />
                                {t('adm_pinned_tag')}
                              </span>
                            )}
                            {isBoosted && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#9C610C]">
                                · ⚡ Boosted
                              </span>
                            )}
                            <span className="font-semibold text-[#1E2420] truncate">
                              {ad.title}
                            </span>
                            <span className="text-[#646B66]">
                              · {ad.is_admin_ad ? 'Admin Ad' : `User (${ad.owner_uid})`}
                            </span>
                          </div>
                          <p className="text-[#646B66] truncate max-w-md">{ad.url}</p>
                          <p className="text-[11px] text-[#59615C] font-mono-num">
                            {ad.duration_seconds}s · +{ad.reward_coins} coins · {ad.views_count} views ·{' '}
                            <strong
                              className={
                                ad.status === 'active' ? 'text-[#1D5B47]' : 'text-[#B4690E]'
                              }
                            >
                              {ad.status}
                            </strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => void handleToggleAdPin(ad)}
                            className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              isPinned
                                ? 'border-[#1D5B47] bg-[#1D5B47] text-white'
                                : 'border-[#DFDBD0] bg-white text-[#1E2420] hover:border-[#1D5B47] hover:text-[#1D5B47]'
                            }`}
                          >
                            <Pin className="w-3.5 h-3.5" />
                            {isPinned ? t('adm_unpin_btn') : t('adm_pin_btn')}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleAdBoost(ad)}
                            className={`px-2.5 py-1.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              isBoosted
                                ? 'border-[#DFBD69] bg-[#FAF0D1] text-[#7A4B08]'
                                : 'border-[#DFDBD0] bg-white text-[#59615C] hover:text-[#9C610C]'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {isBoosted ? 'Unboost' : `Boost (${boostHours}h)`}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleAdStatus(ad)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            {ad.status === 'active' ? (
                              <>
                                <PauseCircle className="w-3.5 h-3.5 text-[#B4690E]" />
                                Pause
                              </>
                            ) : (
                              <>
                                <PlayCircle className="w-3.5 h-3.5 text-[#1D5B47]" />
                                Activate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteAd(ad.id)}
                            aria-label="এড ডিলিট করুন"
                            className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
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
                className="lg:col-span-5 rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3.5"
              >
                <div className="flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-[#1D5B47]" />
                  <h2 className="text-sm font-bold text-[#1E2420]">
                    {t('adm_redeem_create_title')}
                  </h2>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    {t('adm_redeem_code_label')}
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={rCode}
                    onChange={(e) => setRCode(e.target.value.toUpperCase())}
                    placeholder={t('adm_redeem_code_ph')}
                    className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num uppercase"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      {t('adm_redeem_coins_label')}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      value={rCoins}
                      onChange={(e) => setRCoins(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      {t('adm_redeem_max_label')}
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={1000000}
                      value={rMaxUses}
                      onChange={(e) => setRMaxUses(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    {t('adm_redeem_exp_label')}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={3650}
                    value={rExpireDays}
                    onChange={(e) => setRExpireDays(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingRedeem}
                  className="w-full h-10 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {creatingRedeem ? t('btn_wait') : t('adm_redeem_create_btn')}
                </button>
              </form>

              <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#EFECE2]">
                  <h2 className="text-sm font-bold text-[#1E2420]">{t('adm_redeem_list_title')}</h2>
                </div>
                {redeemCodes.length === 0 ? (
                  <p className="p-6 text-xs text-[#646B66]">{t('adm_redeem_empty')}</p>
                ) : (
                  <div className="divide-y divide-[#EFECE2]">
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
                              <span className="font-bold font-mono-num text-sm text-[#1E2420] tracking-wider">
                                {item.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyRedeemCode(item)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FAF8F2] border border-[#DFDBD0] text-[11px] font-semibold text-[#1D5B47] cursor-pointer"
                              >
                                {copiedRedeemId === item.id ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    {t('btn_copied')}
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    {t('btn_copy')}
                                  </>
                                )}
                              </button>
                              <span className="font-bold font-mono-num text-[#1D5B47]">
                                +{item.coins_reward} {t('coins_unit')}
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-3 flex-wrap text-[11px] text-[#59615C] font-mono-num">
                              <span>
                                {t('adm_redeem_used', {
                                  used: usedCount,
                                  max: item.max_uses,
                                })}
                              </span>
                              <span
                                className={`font-bold ${
                                  isExpired || isFull
                                    ? 'text-red-600'
                                    : item.status === 'active'
                                    ? 'text-[#1D5B47]'
                                    : 'text-[#B4690E]'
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
                            <div className="mt-1.5 w-full max-w-xs h-1.5 rounded-full bg-[#EFECE2] overflow-hidden">
                              <div
                                className="h-full bg-[#1D5B47] rounded-full transition-all"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleRedeemStatus(item)}
                              className="px-2.5 py-1.5 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              {item.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5 text-[#B4690E]" />
                                  Pause
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5 text-[#1D5B47]" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteRedeemCode(item.id)}
                              aria-label="Delete redeem code"
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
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
            <div className="rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#EFECE2] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1D5B47]" />
                  <h2 className="text-sm font-bold text-[#1E2420]">ইউজার ম্যানেজমেন্ট</h2>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#646B66] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="UID, নাম বা ইমেইল খুঁজুন..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] text-xs"
                  />
                </div>
              </div>

              <div className="divide-y divide-[#EFECE2]">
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
                          <span className="font-bold text-sm text-[#1E2420]">{u.name}</span>
                          <span className="font-mono-num text-[#4B554E]">UID: {u.uid}</span>
                          {u.vip && (
                            <span className="font-semibold text-[#9C610C]">
                              · VIP: {u.vip.label}
                            </span>
                          )}
                          {u.role === 'admin' && (
                            <span className="font-bold text-[#1D5B47] inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" /> Admin
                            </span>
                          )}
                          {u.status === 'banned' && (
                            <span className="font-bold text-red-600">· Banned</span>
                          )}
                          {u.referral_blocked_reason && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                              Self-Ref Blocked ({u.referral_blocked_reason})
                            </span>
                          )}
                        </div>
                        <p className="text-[#4B554E]">
                          {u.email}
                          {(u.last_ip || u.register_ip) && (
                            <span className="ml-2 font-mono-num text-xs text-[#4B554E]">
                              · IP: {u.last_ip || u.register_ip}
                            </span>
                          )}
                        </p>
                        <p className="mt-1 font-mono-num text-[#3C443E]">
                          কয়েন: <strong>{u.coins}</strong> · লিংক: {u.links_count ?? 0}/10 · ভিউ:{' '}
                          {u.total_ads_viewed} · রেফার: {u.referral_count ?? 0} · অটো-প্লে:{' '}
                          <strong className={hasAuto ? 'text-[#1D5B47]' : 'text-[#4B554E]'}>
                            {hasAuto ? 'Active' : 'Off'}
                          </strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={coinInputVal}
                            onChange={(e) =>
                              setCoinInputs((prev) => ({ ...prev, [u.id]: e.target.value }))
                            }
                            className="w-20 h-8 px-2 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleUserUpdate(u, {
                                coinsDelta: Math.abs(Number.parseInt(coinInputVal, 10) || 0),
                              })
                            }
                            className="h-8 px-2.5 rounded-lg bg-[#EDF5F1] text-[#1D5B47] font-semibold inline-flex items-center gap-1 cursor-pointer"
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
                            className="h-8 px-2.5 rounded-lg bg-[#FAF2DE] text-[#8A5106] font-semibold cursor-pointer"
                          >
                            - কয়েন
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void handleUserUpdate(u, { addAutoPlayDays: 30 })}
                          className="h-8 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-semibold text-[#1D5B47] cursor-pointer"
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
                            className={`h-8 px-2.5 rounded-lg border font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              u.status === 'active'
                                ? 'border-red-200 text-red-600 bg-red-50'
                                : 'border-[#B6D9CA] text-[#1D5B47] bg-[#EDF5F1]'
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

          {/* 5. Settings & cPanel Guide */}
          {subTab === 'settings' && settingsForm && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={handleSaveSettings}
                className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-[#1D5B47]" />
                  <h2 className="text-sm font-bold text-[#1E2420]">
                    গেটওয়ে, কয়েন রেট ও সাবস্ক্রিপশন সেটিংস
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
                      বিকাশ পার্সোনাল/মার্চেন্ট নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsForm.bkash_number}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, bkash_number: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
                      নগদ পার্সোনাল/মার্চেন্ট নম্বর
                    </label>
                    <input
                      type="text"
                      value={settingsForm.nagad_number}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, nagad_number: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
                      ১০ টাকায় কত কয়েন (Rate)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.coins_per_10_bdt}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, coins_per_10_bdt: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
                      সর্বনিম্ন উইথড্র (Coins)
                    </label>
                    <input
                      type="number"
                      value={settingsForm.min_withdraw_coins}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, min_withdraw_coins: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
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
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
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
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#3C443E] mb-1">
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
                      className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                    >
                      <option value="false">বন্ধ (১টি লিংক দিলেই শো হবে)</option>
                      <option value="true">চালু (কমপক্ষে ৫টি লিংক লাগবে)</option>
                    </select>
                  </div>

                  {/* Auto-Play Subscription Control Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#EFECE2]">
                    <p className="font-bold text-[#1D5B47] mb-2">
                      অটো-প্লে সাবস্ক্রিপশন কন্ট্রোল ও প্রাইস
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                        >
                          <option value="true">চালু (Users কিনতে ও চালাতে পারবে)</option>
                          <option value="false">বন্ধ (Disabled)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                        >
                          <option value="true">চালু (কয়েন + বিকাশ/নগদ)</option>
                          <option value="false">বন্ধ (শুধুমাত্র বিকাশ/নগদ টাকা)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ১ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_1_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_1_days: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ১ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_7d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_7d_bdt: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ২ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_2_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_2_days: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ২ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_15d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_15d_bdt: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ৩ — দিন (Days)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_3_days}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_3_days: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
                          প্ল্যান ৩ — প্রাইস (BDT টাকা)
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={settingsForm.plan_30d_bdt}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, plan_30d_bdt: e.target.value })
                          }
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Referral, Check-in & Mission Rewards Control Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#EFECE2]">
                    <p className="font-bold text-[#1D5B47] mb-2">
                      রেফারেল, ডেইলি চেক-ইন ও মিশন সেটিংস
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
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
                  <div className="sm:col-span-2 pt-3 border-t border-[#EFECE2]">
                    <p className="font-bold text-[#1D5B47] mb-2">
                      ১ ঘন্টার ক্লিক লিমিট, কুলডাউন ও এড-ক্লিক নিয়ম
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                        >
                          <option value="true">হ্যাঁ (এডে ক্লিক করাই লাগবে)</option>
                          <option value="false">না (শুধু টাইমার দেখলেই হবে)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Per-Duration Reward & Owner Cost Table */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#EFECE2]">
                    <p className="font-bold text-[#1D5B47] mb-1">
                      সেকেন্ড অনুযায়ী এড দেখা ও এড দেওয়ার কয়েন সেটিংস
                    </p>
                    <p className="text-[11px] text-[#646B66] mb-3">
                      কোন সেকেন্ডের এড দেখলে ইউজার কত কয়েন পাবে এবং এড দিতে মালিকের কত কয়েন খরচ হবে তা নির্ধারণ করুন।
                    </p>
                    <div className="rounded-xl border border-[#DFDBD0] overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAF8F2] text-[#646B66] border-b border-[#EFECE2]">
                          <tr>
                            <th className="py-2.5 px-3 font-semibold">সময় (সেকেন্ড)</th>
                            <th className="py-2.5 px-3 font-semibold">দেখলে পাবে (Coins)</th>
                            <th className="py-2.5 px-3 font-semibold">এড দিতে খরচ (Coins/ভিউ)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFECE2]">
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
                            <tr key={row.label} className="bg-white">
                              <td className="py-2 px-3 font-bold text-[#1E2420] whitespace-nowrap">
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
                                  className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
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
                                  className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Ad Boost & VIP Level Settings Section */}
                  <div className="sm:col-span-2 pt-3 border-t border-[#EFECE2] space-y-3">
                    <p className="font-bold text-[#1D5B47]">
                      এড বুস্ট ও VIP লেভেল সেটিংস (Bronze / Silver / Gold)
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-[#3C443E] mb-1">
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
                          className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] font-mono-num"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FAF8F2] border border-[#E6E2D6] p-3 space-y-2">
                      <p className="font-bold text-[#425466]">Silver VIP শর্ত ও সুবিধা</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
                            মোট এড দেখা
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_silver_ads}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_silver_ads: e.target.value })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
                            অথবা মোট রেফার
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_silver_refs}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_silver_refs: e.target.value })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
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
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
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
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FFFDF6] border border-[#E5C97B] p-3 space-y-2">
                      <p className="font-bold text-[#9C610C]">Gold VIP শর্ত ও সুবিধা</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
                            মোট এড দেখা
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_gold_ads}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_gold_ads: e.target.value })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
                            অথবা মোট রেফার
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={settingsForm.vip_gold_refs}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, vip_gold_refs: e.target.value })
                            }
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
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
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#59615C] mb-1">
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
                            className="w-full h-9 px-2.5 rounded-lg border border-[#DFDBD0] bg-white font-mono-num"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="h-10 px-6 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-bold cursor-pointer"
                >
                  {t('adm_save_settings')}
                </button>
              </form>

              <div className="lg:col-span-5 space-y-5">
                {/* Admin Password & Email Change Card */}
                <form
                  onSubmit={handleChangeAdminPassword}
                  className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-[#1D5B47]" />
                    <h2 className="text-sm font-bold text-[#1E2420]">
                      অ্যাডমিন পাসওয়ার্ড ও ইমেইল পরিবর্তন
                    </h2>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block font-semibold text-[#3C443E] mb-1">
                        অ্যাডমিন ইমেইল
                      </label>
                      <input
                        type="email"
                        required
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3C443E] mb-1">
                        বর্তমান পাসওয়ার্ড
                      </label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="বর্তমান পাসওয়ার্ড দিন"
                        className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3C443E] mb-1">
                        নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="নতুন পাসওয়ার্ড দিন"
                        className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#3C443E] mb-1">
                        নতুন পাসওয়ার্ড আবার দিন
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="পাসওয়ার্ড নিশ্চিত করুন"
                        className="w-full h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={changingPass}
                    className="w-full h-10 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-bold cursor-pointer"
                  >
                    {changingPass ? 'আপডেট হচ্ছে...' : 'পাসওয়ার্ড পরিবর্তন করুন'}
                  </button>
                </form>

                {/* cPanel Guide Card */}
                <div className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-[#1D5B47]" />
                    <h2 className="text-sm font-bold text-[#1E2420]">
                      cPanel হোস্টিং গাইড (১০০% সেলফ-হোস্টেড)
                    </h2>
                  </div>
                  <p className="text-xs text-[#4C544F] leading-relaxed">
                    এই প্রজেক্টের কোনো এক্সটার্নাল ডাটাবেস বা Firebase প্রয়োজন নেই। সব ইউজার, এড,
                    বিকাশ/নগদ রিকুয়েস্ট ও সেটিংস সরাসরি আপনার cPanel ফোল্ডারের{' '}
                    <code className="px-1.5 py-0.5 rounded bg-[#FAF8F2] border border-[#E6E2D6] font-mono-num">
                      data/admint-db.json
                    </code>{' '}
                    ফাইলে সংরক্ষিত থাকে।
                  </p>
                  <ol className="text-xs text-[#3C443E] space-y-2 list-decimal pl-4">
                    <li>
                      ফাইলগুলো cPanel-এর একটি ফোল্ডারে (যেমন <code className="font-mono-num">admint</code>) আপলোড করুন।
                    </li>
                    <li>
                      cPanel → <strong>Setup Node.js App</strong> এ গিয়ে Node.js 20 বা 22 নির্বাচন করুন।
                    </li>
                    <li>
                      Application Startup File দিন: <code className="font-mono-num font-bold">server.mjs</code> (বা Node 22 হলে <code className="font-mono-num font-bold">server.ts</code>)।
                    </li>
                    <li>
                      Environment Variable যোগ করুন: <code className="font-mono-num">NODE_ENV=production</code> ও <code className="font-mono-num">SESSION_SECRET</code>।
                    </li>
                    <li>
                      টার্মিনালে <code className="font-mono-num">npm install && npm run build:cpanel</code> রান করে অ্যাপটি Start করুন।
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
