import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  Coins,
  Copy,
  CreditCard,
  Play,
  Ticket,
  Wallet,
} from 'lucide-react';
import { api, copyToClipboard } from '../api';
import { useLanguage } from '../i18n';
import type { AppSettings, PaymentItem, UserProfile, WithdrawalItem } from '../types';

interface WalletViewProps {
  user: UserProfile;
  settings: AppSettings;
  onUserUpdated: (user: UserProfile) => void;
  initialSection?: 'withdraw' | 'recharge' | 'subscribe';
  onNotify?: (type: 'success' | 'warning' | 'error', text: string) => void;
}

export function WalletView({
  user,
  settings,
  onUserUpdated,
  initialSection = 'withdraw',
  onNotify,
}: WalletViewProps) {
  const { t } = useLanguage();
  const [section, setSection] = useState<'withdraw' | 'recharge' | 'subscribe'>(initialSection);
  const [withdrawals, setWithdrawals] = useState<WithdrawalItem[]>([]);
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedNum, setCopiedNum] = useState<string | null>(null);
  const [redeemCodeInput, setRedeemCodeInput] = useState('');
  const [redeemingCode, setRedeemingCode] = useState(false);

  // Withdraw form
  const [wGateway, setWGateway] = useState<'bkash' | 'nagad'>('bkash');
  const [wAccount, setWAccount] = useState('');
  const [wCoins, setWCoins] = useState('');
  const [wSubmitting, setWSubmitting] = useState(false);

  // Recharge form
  const [rGateway, setRGateway] = useState<'bkash' | 'nagad'>('bkash');
  const [rBdt, setRBdt] = useState('100');
  const [rSender, setRSender] = useState('');
  const [rTrx, setRTrx] = useState('');
  const [rSubmitting, setRSubmitting] = useState(false);

  // Subscription form
  const plansList = [
    {
      days: Math.max(1, Number.parseInt(settings.plan_1_days, 10) || 7),
      bdt: Math.max(1, Number.parseFloat(settings.plan_7d_bdt) || 150),
    },
    {
      days: Math.max(1, Number.parseInt(settings.plan_2_days, 10) || 15),
      bdt: Math.max(1, Number.parseFloat(settings.plan_15d_bdt) || 280),
    },
    {
      days: Math.max(1, Number.parseInt(settings.plan_3_days, 10) || 30),
      bdt: Math.max(1, Number.parseFloat(settings.plan_30d_bdt) || 500),
    },
  ];
  const [sPlanDays, setSPlanDays] = useState<number>(plansList[2].days);
  const [sGateway, setSGateway] = useState<'bkash' | 'nagad'>('bkash');
  const [sSender, setSSender] = useState('');
  const [sTrx, setSTrx] = useState('');
  const [sSubmitting, setSSubmitting] = useState(false);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  useEffect(() => {
    if (!plansList.some((p) => p.days === sPlanDays)) {
      setSPlanDays(plansList[0].days);
    }
  }, [settings.plan_1_days, settings.plan_2_days, settings.plan_3_days, sPlanDays]);

  const loadWallet = useCallback(async () => {
    try {
      const res = await api.getWallet();
      setWithdrawals(res.withdrawals);
      setPayments(res.payments);
    } catch {
      // handled cleanly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWallet();
  }, [loadWallet]);

  const coinsPer10Bdt = Number.parseInt(settings.coins_per_10_bdt, 10) || 100;
  const minWithdrawCoins = Number.parseInt(settings.min_withdraw_coins, 10) || 500;
  const selectedPlan = plansList.find((p) => p.days === sPlanDays) || plansList[0];

  const wCoinsNum = Math.max(0, Number.parseInt(wCoins || '0', 10) || 0);
  const wGrossBdt = (wCoinsNum / coinsPer10Bdt) * 10;
  const wVipLabel = user.vip?.label ?? 'Bronze';
  const wFeePercent =
    user.vip?.withdrawFeePercent ?? (Number.parseFloat(settings.vip_bronze_fee_pct) || 5);
  const wFeeBdt = (wGrossBdt * wFeePercent) / 100;
  const wNetBdt = Math.max(0, wGrossBdt - wFeeBdt);
  const userBdtBalance = ((user.coins / coinsPer10Bdt) * 10).toFixed(2);
  const rBdtNum = Math.max(0, Number.parseFloat(rBdt || '0') || 0);
  const rCoinsPreview = Math.round((rBdtNum / 10) * coinsPer10Bdt);

  const handleCopy = async (num: string) => {
    const ok = await copyToClipboard(num);
    if (ok) {
      setCopiedNum(num);
      onNotify?.('success', `${num} নম্বর কপি হয়েছে!`);
      window.setTimeout(() => setCopiedNum(null), 1800);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setWSubmitting(true);
    try {
      const res = await api.requestWithdraw({
        gateway: wGateway,
        accountNumber: wAccount,
        coinsAmount: wCoinsNum,
      });
      onUserUpdated(res.user);
      setWithdrawals((prev) => [res.withdrawal, ...prev]);
      setWCoins('');
      setWAccount('');
      const msg = 'উইথড্র রিকুয়েস্ট সফলভাবে জমা হয়েছে! অ্যাডমিন যাচাই করে পেমেন্ট পাঠাবেন।';
      setMessage({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'উইথড্র রিকুয়েস্ট ব্যর্থ হয়েছে।';
      setMessage({ type: 'error', text: msg });
      onNotify?.('error', msg);
    } finally {
      setWSubmitting(false);
    }
  };

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setRSubmitting(true);
    try {
      const res = await api.submitPayment({
        type: 'recharge',
        bdtAmount: rBdtNum,
        gateway: rGateway,
        senderNumber: rSender,
        trxId: rTrx,
      });
      setPayments((prev) => [res.payment, ...prev]);
      setRSender('');
      setRTrx('');
      const msg = 'রিচার্জ রিকুয়েস্ট জমা হয়েছে! অ্যাডমিন অনুমোদন করলে কয়েন যোগ হবে।';
      setMessage({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'রিচার্জ জমা দেওয়া যায়নি।';
      setMessage({ type: 'error', text: msg });
      onNotify?.('error', msg);
    } finally {
      setRSubmitting(false);
    }
  };

  const handleSubscribeBdt = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setSSubmitting(true);
    try {
      const res = await api.submitPayment({
        type: 'subscription',
        planDays: selectedPlan.days,
        bdtAmount: selectedPlan.bdt,
        gateway: sGateway,
        senderNumber: sSender,
        trxId: sTrx,
      });
      setPayments((prev) => [res.payment, ...prev]);
      setSSender('');
      setSTrx('');
      const msg = `${selectedPlan.days} দিনের অটো-প্লে সাবস্ক্রিপশন রিকুয়েস্ট জমা হয়েছে! অ্যাডমিন অনুমোদন করলেই চালু হবে।`;
      setMessage({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'সাবস্ক্রিপশন রিকুয়েস্ট ব্যর্থ হয়েছে।';
      setMessage({ type: 'error', text: msg });
      onNotify?.('error', msg);
    } finally {
      setSSubmitting(false);
    }
  };

  const handleSubscribeCoins = async (days: number) => {
    setMessage(null);
    setSSubmitting(true);
    try {
      const res = await api.subscribeWithCoins(days);
      onUserUpdated(res.user);
      const msg = `কয়েন দিয়ে ${days} দিনের অটো-প্লে সাবস্ক্রিপশন সাথে সাথে চালু হয়েছে!`;
      setMessage({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'সাবস্ক্রিপশন নেওয়া যায়নি।';
      setMessage({ type: 'error', text: msg });
      onNotify?.('error', msg);
    } finally {
      setSSubmitting(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = redeemCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setMessage(null);
    setRedeemingCode(true);
    try {
      const res = await api.redeemCode(cleaned);
      onUserUpdated(res.user);
      setRedeemCodeInput('');
      const msg = t('redeem_success', { code: res.code, coins: res.coinsAwarded });
      setMessage({ type: 'success', text: msg });
      onNotify?.('success', msg);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Redeem failed.';
      setMessage({ type: 'error', text: msg });
      onNotify?.('error', msg);
    } finally {
      setRedeemingCode(false);
    }
  };

  return (
    <div className="space-y-5 pb-24 lg:pb-8">
      {/* Wallet Summary Banner */}
      <div className="rounded-2xl bg-[#1D5B47] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Wallet className="w-6 h-6 text-[#F5B74F]" />
          </div>
          <div>
            <p className="text-xs sm:text-sm text-white/95 font-medium">{t('wal_balance_label')}</p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-2xl sm:text-3xl font-bold font-mono-num text-[#F5B74F]">
                {user.coins} {t('coins_unit')}
              </span>
              <span className="text-sm text-[#B7F2D9] font-mono-num font-semibold">
                = ৳{userBdtBalance} {t('bdt_word')}
              </span>
            </div>
          </div>
        </div>
        <div className="text-xs text-white/95 font-mono-num font-medium">
          {t('wal_rate_line', { rate: coinsPer10Bdt, min: minWithdrawCoins })}
        </div>
      </div>

      {/* Section Switcher */}
      <div className="flex items-center gap-1.5 p-1 bg-[#EAE6D8] rounded-xl w-full sm:w-fit overflow-x-auto">
        <button
          type="button"
          onClick={() => {
            setSection('withdraw');
            setMessage(null);
          }}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'withdraw'
              ? 'bg-white text-[#1D5B47] shadow-xs'
              : 'text-[#5C645E] hover:text-[#1E2420]'
          }`}
        >
          <ArrowDownToLine className="w-4 h-4" />
          {t('wal_tab_withdraw')}
        </button>
        <button
          type="button"
          onClick={() => {
            setSection('recharge');
            setMessage(null);
          }}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'recharge'
              ? 'bg-white text-[#1D5B47] shadow-xs'
              : 'text-[#5C645E] hover:text-[#1E2420]'
          }`}
        >
          <Coins className="w-4 h-4" />
          {t('wal_tab_recharge')}
        </button>
        <button
          type="button"
          onClick={() => {
            setSection('subscribe');
            setMessage(null);
          }}
          className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'subscribe'
              ? 'bg-white text-[#1D5B47] shadow-xs'
              : 'text-[#5C645E] hover:text-[#1E2420]'
          }`}
        >
          <Play className="w-4 h-4" />
          {t('wal_tab_subscribe')}
        </button>
      </div>

      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            message.type === 'success'
              ? 'bg-[#EDF5F1] border-[#B6D9CA] text-[#154636]'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Form */}
        <div className="lg:col-span-6">
          {section === 'withdraw' && (
            <form
              onSubmit={handleWithdraw}
              className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-bold text-[#1E2420]">{t('wal_withdraw_title')}</h2>
                <p className="text-xs text-[#4B554E] mt-0.5">{t('wal_withdraw_desc')}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C443E] mb-2">
                  {t('wal_select_gateway')}
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWGateway('bkash')}
                    className={`h-12 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      wGateway === 'bkash'
                        ? 'border-[#E2136E] bg-[#E2136E]/8 text-[#E2136E]'
                        : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    bKash
                  </button>
                  <button
                    type="button"
                    onClick={() => setWGateway('nagad')}
                    className={`h-12 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      wGateway === 'nagad'
                        ? 'border-[#F7941D] bg-[#F7941D]/10 text-[#C86D00]'
                        : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    Nagad
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
                  {t('wal_personal_num', { gw: wGateway === 'bkash' ? 'bKash' : 'Nagad' })}
                </label>
                <input
                  type="tel"
                  required
                  value={wAccount}
                  onChange={(e) => setWAccount(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20 focus:border-[#1D5B47]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-[#3C443E]">
                    {t('wal_coins_amt', { min: minWithdrawCoins })}
                  </label>
                  <button
                    type="button"
                    onClick={() => setWCoins(String(user.coins))}
                    className="text-xs font-semibold text-[#1D5B47] hover:underline cursor-pointer"
                  >
                    {t('wal_all_coins', { coins: user.coins })}
                  </button>
                </div>
                <input
                  type="number"
                  required
                  min={minWithdrawCoins}
                  max={Math.max(minWithdrawCoins, user.coins)}
                  value={wCoins}
                  onChange={(e) => setWCoins(e.target.value)}
                  placeholder={String(minWithdrawCoins)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20 focus:border-[#1D5B47]"
                />
                <div className="mt-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE6D8] p-3 space-y-1 text-xs font-mono-num">
                  <div className="flex items-center justify-between text-[#59615C]">
                    <span>{t('wal_gross')}</span>
                    <span>৳{wGrossBdt.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#59615C]">
                    <span>{t('wal_fee', { tier: wVipLabel, pct: wFeePercent })}</span>
                    <span>-৳{wFeeBdt.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[#E6E2D6] font-bold text-[#1D5B47]">
                    <span>{t('wal_net')}</span>
                    <span>
                      ৳{wNetBdt.toFixed(2)} {t('bdt_word')}
                    </span>
                  </div>
                  {wFeePercent > 0 && (
                    <p className="text-[11px] text-[#8A5106] pt-0.5 font-sans">
                      {t('wal_vip_tip')}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={wSubmitting || user.coins < minWithdrawCoins}
                className="w-full h-11 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {wSubmitting ? t('wal_submitting') : t('wal_withdraw_submit')}
              </button>
            </form>
          )}

          {section === 'recharge' && (
            <form
              onSubmit={handleRecharge}
              className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-bold text-[#1E2420]">{t('wal_recharge_title')}</h2>
                <p className="text-xs text-[#4B554E] mt-0.5">{t('wal_recharge_desc')}</p>
              </div>

              {/* Admin bKash/Nagad Receiver Numbers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  { id: 'bkash' as const, label: 'bKash (Personal)', num: settings.bkash_number },
                  { id: 'nagad' as const, label: 'Nagad (Personal)', num: settings.nagad_number },
                ].map((gw) => (
                  <div
                    key={gw.id}
                    className="rounded-xl bg-[#FAF8F2] border border-[#E6E2D6] p-3 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#4B554E]">{gw.label}</p>
                      <p className="text-sm font-bold text-[#1E2420] font-mono-num">{gw.num}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(gw.num)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                        copiedNum === gw.num
                          ? 'bg-[#1D5B47] border-[#1D5B47] text-white'
                          : 'bg-white border-[#DFDBD0] text-[#1D5B47]'
                      }`}
                    >
                      {copiedNum === gw.num ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          {t('btn_copied')}
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          {t('btn_copy')}
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRGateway('bkash')}
                  className={`h-11 rounded-xl border-2 font-bold text-xs cursor-pointer ${
                    rGateway === 'bkash'
                      ? 'border-[#E2136E] bg-[#E2136E]/8 text-[#E2136E]'
                      : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                  }`}
                >
                  bKash দিয়ে পাঠিয়েছি
                </button>
                <button
                  type="button"
                  onClick={() => setRGateway('nagad')}
                  className={`h-11 rounded-xl border-2 font-bold text-xs cursor-pointer ${
                    rGateway === 'nagad'
                      ? 'border-[#F7941D] bg-[#F7941D]/10 text-[#C86D00]'
                      : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                  }`}
                >
                  Nagad দিয়ে পাঠিয়েছি
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
                  {t('wal_bdt_amt')}
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2">
                  {['50', '100', '250', '500'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setRBdt(amt)}
                      className={`py-2 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                        rBdt === amt
                          ? 'bg-[#1D5B47] text-white border-[#1D5B47]'
                          : 'bg-[#FAF8F2] text-[#1E2420] border-[#DFDBD0]'
                      }`}
                    >
                      ৳{amt}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  required
                  min={10}
                  value={rBdt}
                  onChange={(e) => setRBdt(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num text-[#1E2420]"
                />
                <p className="mt-1 text-xs font-semibold text-[#1D5B47] font-mono-num">
                  {t('wal_will_get', { coins: rCoinsPreview })}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    {t('wal_sender_num')}
                  </label>
                  <input
                    type="tel"
                    required
                    value={rSender}
                    onChange={(e) => setRSender(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                    {t('wal_trx_id')}
                  </label>
                  <input
                    type="text"
                    required
                    value={rTrx}
                    onChange={(e) => setRTrx(e.target.value)}
                    placeholder="BKA8X92KL"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num uppercase"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={rSubmitting}
                className="w-full h-11 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-sm font-semibold cursor-pointer"
              >
                {rSubmitting ? t('wal_submitting') : t('wal_recharge_submit')}
              </button>
            </form>
          )}

          {section === 'subscribe' && (
            <div className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#1E2420]">{t('wal_sub_title')}</h2>
                <p className="text-xs text-[#4B554E] mt-0.5">{t('wal_sub_desc')}</p>
              </div>

              {settings.auto_play_enabled !== 'true' ? (
                <div className="rounded-xl bg-[#FAF2DE] border border-[#E5D2A4] p-4 text-xs font-medium text-[#5D4312]">
                  {t('wal_sub_disabled')}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2.5">
                    {plansList.map((plan) => {
                      const coinCost = Math.round((plan.bdt / 10) * coinsPer10Bdt);
                      return (
                        <button
                          key={plan.days}
                          type="button"
                          onClick={() => setSPlanDays(plan.days)}
                          className={`rounded-xl p-3 border-2 text-left transition-colors cursor-pointer ${
                            selectedPlan.days === plan.days
                              ? 'border-[#1D5B47] bg-[#EDF5F1]'
                              : 'border-[#E6E2D6] bg-[#FAF8F2]'
                          }`}
                        >
                          <p className="text-sm font-bold text-[#1E2420]">
                            {plan.days} {t('days_unit')}
                          </p>
                          <p className="text-lg font-bold text-[#1D5B47] font-mono-num mt-0.5">
                            ৳{plan.bdt}
                          </p>
                          <p className="text-xs text-[#4B554E] font-mono-num">
                            {t('wal_sub_or_coins', { coins: coinCost })}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {settings.allow_coin_subscription === 'true' && (
                    <button
                      type="button"
                      disabled={sSubmitting}
                      onClick={() => void handleSubscribeCoins(selectedPlan.days)}
                      className="w-full h-11 rounded-xl bg-[#D7EAE3] hover:bg-[#C3E0D6] text-[#154636] text-xs font-bold cursor-pointer"
                    >
                      {t('wal_sub_instant_coins', {
                        coins: Math.round((selectedPlan.bdt / 10) * coinsPer10Bdt),
                        days: selectedPlan.days,
                      })}
                    </button>
                  )}

                  <div className="border-t border-[#EFECE2] pt-4">
                    <p className="text-xs font-bold text-[#1E2420] mb-2">
                      {t('wal_sub_or_bdt', { bdt: selectedPlan.bdt })}
                    </p>
                <div className="grid grid-cols-2 gap-2 mb-3 text-xs">
                  <div className="rounded-lg bg-[#FAF8F2] border border-[#E6E2D6] p-2.5 flex items-center justify-between">
                    <span className="font-mono-num">bKash: {settings.bkash_number}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(settings.bkash_number)}
                      className="text-[#1D5B47] font-semibold cursor-pointer"
                    >
                      {copiedNum === settings.bkash_number ? t('btn_copied') : t('btn_copy')}
                    </button>
                  </div>
                  <div className="rounded-lg bg-[#FAF8F2] border border-[#E6E2D6] p-2.5 flex items-center justify-between">
                    <span className="font-mono-num">Nagad: {settings.nagad_number}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(settings.nagad_number)}
                      className="text-[#1D5B47] font-semibold cursor-pointer"
                    >
                      {copiedNum === settings.nagad_number ? t('btn_copied') : t('btn_copy')}
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSubscribeBdt} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSGateway('bkash')}
                      className={`h-10 rounded-xl border-2 font-bold text-xs cursor-pointer ${
                        sGateway === 'bkash'
                          ? 'border-[#E2136E] bg-[#E2136E]/8 text-[#E2136E]'
                          : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                      }`}
                    >
                      bKash
                    </button>
                    <button
                      type="button"
                      onClick={() => setSGateway('nagad')}
                      className={`h-10 rounded-xl border-2 font-bold text-xs cursor-pointer ${
                        sGateway === 'nagad'
                          ? 'border-[#F7941D] bg-[#F7941D]/10 text-[#C86D00]'
                          : 'border-[#E6E2D6] bg-[#FAF8F2] text-[#4C544F]'
                      }`}
                    >
                      Nagad
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="tel"
                        required
                        value={sSender}
                        onChange={(e) => setSSender(e.target.value)}
                        placeholder="01XXXXXXXXX"
                        className="h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num"
                      />
                      <input
                        type="text"
                        required
                        value={sTrx}
                        onChange={(e) => setSTrx(e.target.value)}
                        placeholder={t('wal_trx_id')}
                        className="h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm font-mono-num uppercase"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={sSubmitting}
                      className="w-full h-11 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-sm font-semibold cursor-pointer"
                    >
                      {sSubmitting ? t('wal_submitting') : t('wal_sub_submit')}
                    </button>
                </form>
              </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right: Redeem Code + History Tables */}
        <div className="lg:col-span-6 space-y-4">
          <form
            onSubmit={handleRedeemCode}
            className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-2.5"
          >
            <div className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[#1D5B47]" />
              <h3 className="text-sm font-bold text-[#1E2420]">{t('redeem_title')}</h3>
            </div>
            <p className="text-xs text-[#4B554E]">{t('redeem_desc')}</p>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                required
                value={redeemCodeInput}
                onChange={(e) => setRedeemCodeInput(e.target.value.toUpperCase())}
                placeholder={t('redeem_placeholder')}
                className="flex-1 h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-xs font-mono-num uppercase"
              />
              <button
                type="submit"
                disabled={redeemingCode || !redeemCodeInput.trim()}
                className="h-10 px-4 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-bold disabled:opacity-50 cursor-pointer shrink-0"
              >
                {redeemingCode ? t('btn_wait') : t('redeem_btn')}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1E2420]">{t('wal_hist_withdraw')}</h3>
            {loading ? (
              <div className="h-24 rounded-xl bg-[#FAF8F2] animate-pulse" />
            ) : withdrawals.length === 0 ? (
              <p className="text-xs text-[#4B554E]">{t('wal_hist_withdraw_empty')}</p>
            ) : (
              <div className="divide-y divide-[#EFECE2]">
                {withdrawals.map((w) => (
                  <div key={w.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#1E2420] font-mono-num">
                        {w.gateway.toUpperCase()} · {w.account_number}
                      </p>
                      <p className="text-[#4B554E] font-mono-num">
                        {w.coins_amount} {t('coins_unit')} = ৳{w.bdt_amount}
                        {w.fee_percent !== undefined ? ` (${w.fee_percent}%)` : ''}
                        {w.admin_note ? ` · ${w.admin_note}` : ''}
                      </p>
                    </div>
                    <span
                      className={`font-bold capitalize ${
                        w.status === 'approved'
                          ? 'text-[#1D5B47]'
                          : w.status === 'rejected'
                          ? 'text-red-600'
                          : 'text-[#B4690E]'
                      }`}
                    >
                      {w.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1E2420]">{t('wal_hist_payment')}</h3>
            {loading ? (
              <div className="h-24 rounded-xl bg-[#FAF8F2] animate-pulse" />
            ) : payments.length === 0 ? (
              <p className="text-xs text-[#4B554E]">{t('wal_hist_payment_empty')}</p>
            ) : (
              <div className="divide-y divide-[#EFECE2]">
                {payments.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <p className="font-bold text-[#1E2420] font-mono-num">
                        {p.type === 'subscription'
                          ? `${p.plan_days} ${t('days_unit')} Auto-Play`
                          : `+${p.coins_amount} ${t('coins_unit')}`}{' '}
                        · ৳{p.bdt_amount}
                      </p>
                      <p className="text-[#4B554E] font-mono-num">
                        {p.gateway.toUpperCase()} · TrxID: {p.trx_id}
                      </p>
                    </div>
                    <span
                      className={`font-bold capitalize ${
                        p.status === 'approved'
                          ? 'text-[#1D5B47]'
                          : p.status === 'rejected'
                          ? 'text-red-600'
                          : 'text-[#B4690E]'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
