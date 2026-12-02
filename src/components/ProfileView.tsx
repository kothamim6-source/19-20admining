import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  ExternalLink,
  Gift,
  Link2,
  PauseCircle,
  PlayCircle,
  Plus,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../api';
import { useLanguage } from '../i18n';
import type { AppSettings, ReferralMember, UserLink, UserProfile } from '../types';

interface ProfileViewProps {
  user: UserProfile;
  links: UserLink[];
  settings: AppSettings;
  onLinksChanged: (links: UserLink[]) => void;
  onUserUpdated: (user: UserProfile) => void;
  onOpenSubscribe: () => void;
  onNavigateWallet: () => void;
}

const DURATION_OPTIONS = [10, 15, 20, 30, 45, 60];

function getCountdownParts(expiresAt: number, now: number) {
  const diff = Math.max(0, expiresAt - now);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  return { days, hours, min, sec, active: diff > 0 };
}

export function ProfileView({
  user,
  links,
  settings,
  onLinksChanged,
  onUserUpdated,
  onOpenSubscribe,
  onNavigateWallet,
}: ProfileViewProps) {
  const { t } = useLanguage();
  const [now, setNow] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [durationSeconds, setDurationSeconds] = useState(15);
  const [submitting, setSubmitting] = useState(false);
  const [boostingId, setBoostingId] = useState<number | null>(null);
  const [boostNotice, setBoostNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [referrals, setReferrals] = useState<ReferralMember[]>([]);
  const [refCount, setRefCount] = useState(user.referral_count ?? 0);
  const [refCoinsEarned, setRefCoinsEarned] = useState(user.referral_coins_earned ?? 0);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    void api
      .getReferrals()
      .then((res) => {
        if (!active) return;
        setReferrals(res.referrals);
        setRefCount(res.referralCount);
        setRefCoinsEarned(res.referralCoinsEarned);
      })
      .catch(() => {
        // Keep user summary numbers
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  const countdown = getCountdownParts(user.auto_play_expires_at, now);
  const getDurationPricing = (sec: number) => {
    const fallbackCost = Number.parseInt(settings.owner_view_cost_coins, 10) || 5;
    const map: Record<number, { reward: string; cost: string }> = {
      10: { reward: settings.reward_10s_coins, cost: settings.cost_10s_coins },
      15: { reward: settings.reward_15s_coins, cost: settings.cost_15s_coins },
      20: { reward: settings.reward_20s_coins, cost: settings.cost_20s_coins },
      30: { reward: settings.reward_30s_coins, cost: settings.cost_30s_coins },
      45: { reward: settings.reward_45s_coins, cost: settings.cost_45s_coins },
      60: { reward: settings.reward_60s_coins, cost: settings.cost_60s_coins },
    };
    const item = map[sec];
    return {
      reward: Number.parseInt(item?.reward || '', 10) || sec,
      cost: Number.parseInt(item?.cost || '', 10) || fallbackCost,
    };
  };
  const minOwnerCost = Math.min(...DURATION_OPTIONS.map((sec) => getDurationPricing(sec).cost));
  const referralSignupBonus = Number.parseInt(settings.referral_signup_bonus_coins, 10) || 25;
  const referralCommissionPct = Number.parseInt(settings.referral_commission_percent, 10) || 10;
  const boostCostCoins = Number.parseInt(settings.boost_cost_coins, 10) || 50;
  const boostDurationHours = Number.parseInt(settings.boost_duration_hours, 10) || 6;
  const bronzeFeePct = Number.parseFloat(settings.vip_bronze_fee_pct) || 5;
  const silverBonusPct = Number.parseFloat(settings.vip_silver_bonus_pct) || 10;
  const silverFeePct = Number.parseFloat(settings.vip_silver_fee_pct) || 2;
  const goldBonusPct = Number.parseFloat(settings.vip_gold_bonus_pct) || 20;
  const goldFeePct = Number.parseFloat(settings.vip_gold_fee_pct) || 0;
  const vip = user.vip ?? {
    tier: 'bronze' as const,
    label: 'Bronze',
    bonusPercent: 0,
    withdrawFeePercent: bronzeFeePct,
    nextTierLabel: 'Silver',
    nextTargetAds: Number.parseInt(settings.vip_silver_ads, 10) || 50,
    nextTargetRefs: Number.parseInt(settings.vip_silver_refs, 10) || 3,
  };
  const referralLink =
    typeof window !== 'undefined' ? `${window.location.origin}/?ref=${user.uid}` : `/?ref=${user.uid}`;

  const handleCopyRefLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopiedRef(true);
      window.setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Clipboard fallback not needed in modern browsers
    }
  };

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback not needed in modern browsers
    }
  };

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.addMyLink({ url, title, durationSeconds });
      onLinksChanged([res.link, ...links]);
      setUrl('');
      setTitle('');
      setDurationSeconds(15);
      setShowAddForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লিংক যোগ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (link: UserLink) => {
    const nextStatus = link.status === 'active' ? 'paused' : 'active';
    try {
      const res = await api.updateMyLink(link.id, { status: nextStatus });
      onLinksChanged(links.map((l) => (l.id === link.id ? res.link : l)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
    }
  };

  const handleDeleteLink = async (id: number) => {
    try {
      await api.deleteMyLink(id);
      onLinksChanged(links.filter((l) => l.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লিংক ডিলিট করা যায়নি।');
    }
  };

  const handleBoostLink = async (link: UserLink) => {
    setError(null);
    setBoostNotice(null);
    setBoostingId(link.id);
    try {
      const res = await api.boostMyLink(link.id);
      onLinksChanged(links.map((l) => (l.id === link.id ? res.link : l)));
      onUserUpdated(res.user);
      setBoostNotice(
        `"${link.title}" এডটি ${boostDurationHours} ঘন্টার জন্য হোম পেইজের টপে Boost করা হয়েছে!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'এড বুস্ট করা যায়নি।');
    } finally {
      setBoostingId(null);
    }
  };

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Top Grid matching Screenshot 1 + Desktop 2-column responsiveness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-4">
          {/* Your UID Card */}
          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#646B66]">{t('prof_your_uid')}</p>
              <p className="mt-1 text-2xl font-bold tracking-wide text-[#1E2420] font-mono-num">
                {user.uid}
              </p>
              <p className="text-xs text-[#646B66] mt-0.5 truncate max-w-[220px]">
                {user.name} · {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyUid()}
              aria-label={t('btn_copy')}
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#EDF5F1] hover:bg-[#D7EAE3] text-[#1D5B47] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? t('btn_copied') : t('btn_copy')}</span>
            </button>
          </div>

          {/* Auto-play time left Card */}
          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1E2420]">{t('prof_autoplay_left')}</p>
              <button
                type="button"
                onClick={onOpenSubscribe}
                className="text-xs font-semibold text-[#1D5B47] hover:underline cursor-pointer"
              >
                {countdown.active ? t('prof_extend_time') : t('prof_get_sub')}
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: t('prof_days'), value: countdown.days },
                { label: t('prof_hours'), value: countdown.hours },
                { label: t('prof_min'), value: countdown.min },
                { label: t('prof_sec'), value: countdown.sec },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="rounded-xl bg-[#FAF8F2] border border-[#E6E2D6] py-3 px-2 text-center"
                >
                  <p className="text-xl font-bold text-[#1D5B47] font-mono-num">
                    {String(unit.value).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-[#646B66] mt-0.5">{unit.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-white border border-[#E6E2D6] p-3.5">
              <p className="text-[11px] font-medium text-[#646B66]">{t('prof_total_viewed')}</p>
              <p className="mt-1.5 text-2xl font-bold text-[#C67D1A] font-mono-num">
                {user.total_ads_viewed}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#E6E2D6] p-3.5">
              <p className="text-[11px] font-medium text-[#646B66]">{t('prof_views_received')}</p>
              <p className="mt-1.5 text-2xl font-bold text-[#C67D1A] font-mono-num">
                {user.total_views_received}
              </p>
            </div>
            <div className="rounded-2xl bg-white border border-[#E6E2D6] p-3.5">
              <p className="text-[11px] font-medium text-[#646B66]">{t('prof_avail_coins')}</p>
              <p className="mt-1.5 text-2xl font-bold text-[#1D5B47] font-mono-num">
                {user.coins}
              </p>
            </div>
          </div>

          {/* VIP Level System Card */}
          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    vip.tier === 'gold'
                      ? 'bg-[#FAF0D1] text-[#9C610C]'
                      : vip.tier === 'silver'
                      ? 'bg-[#EEF2F5] text-[#425466]'
                      : 'bg-[#F5EDE4] text-[#8A4F24]'
                  }`}
                >
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-medium text-[#646B66]">{t('prof_vip_label')}</p>
                  <p className="text-sm font-bold text-[#1E2420]">{vip.label} Tier</p>
                </div>
              </div>
              <div className="text-right font-mono-num text-xs">
                <p className="font-bold text-[#1D5B47]">
                  {t('prof_vip_bonus_ad', { pct: vip.bonusPercent })}
                </p>
                <p className="text-[11px] text-[#646B66]">
                  {t('prof_vip_withdraw_fee', { pct: vip.withdrawFeePercent })}
                </p>
              </div>
            </div>

            {vip.nextTierLabel ? (
              <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE6D8] p-3 space-y-2 text-[11px]">
                <p className="font-semibold text-[#1E2420]">
                  {t('prof_vip_unlock_next', { tier: vip.nextTierLabel })}
                </p>
                <div>
                  <div className="flex justify-between text-[#59615C] font-mono-num mb-1">
                    <span>{t('prof_vip_ads_metric')}</span>
                    <span>
                      {Math.min(user.total_ads_viewed, vip.nextTargetAds)} / {vip.nextTargetAds}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E6E2D6] overflow-hidden">
                    <div
                      className="h-full bg-[#1D5B47]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (user.total_ads_viewed / Math.max(1, vip.nextTargetAds)) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[#59615C] font-mono-num mb-1">
                    <span>{t('prof_vip_refs_metric')}</span>
                    <span>
                      {t('prof_vip_refs_person', {
                        done: Math.min(refCount, vip.nextTargetRefs),
                        target: vip.nextTargetRefs,
                      })}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E6E2D6] overflow-hidden">
                    <div
                      className="h-full bg-[#C67D1A]"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((refCount / Math.max(1, vip.nextTargetRefs)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#FAF0D1] border border-[#E5C97B] px-3 py-2 text-xs font-semibold text-[#7A4B08]">
                {t('prof_vip_gold_max')}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-mono-num">
              <div
                className={`rounded-xl p-2 border ${
                  vip.tier === 'bronze'
                    ? 'border-[#C99B72] bg-[#FAF4ED]'
                    : 'border-[#EFECE2] bg-[#FAF8F2]'
                }`}
              >
                <p className="font-bold text-[#8A4F24]">Bronze</p>
                <p className="text-[#59615C]">+0% · {bronzeFeePct}%</p>
              </div>
              <div
                className={`rounded-xl p-2 border ${
                  vip.tier === 'silver'
                    ? 'border-[#8EA0B3] bg-[#EEF2F5]'
                    : 'border-[#EFECE2] bg-[#FAF8F2]'
                }`}
              >
                <p className="font-bold text-[#425466]">Silver</p>
                <p className="text-[#59615C]">
                  +{silverBonusPct}% · {silverFeePct}%
                </p>
              </div>
              <div
                className={`rounded-xl p-2 border ${
                  vip.tier === 'gold'
                    ? 'border-[#DFBD69] bg-[#FAF0D1]'
                    : 'border-[#EFECE2] bg-[#FAF8F2]'
                }`}
              >
                <p className="font-bold text-[#9C610C]">Gold</p>
                <p className="text-[#59615C]">
                  +{goldBonusPct}% · {goldFeePct}%
                </p>
              </div>
            </div>
          </div>

          {/* Referral & Team Bonus Card */}
          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#1E2420] flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-[#1D5B47]" />
                  {t('prof_ref_title')}
                </h3>
                <p className="text-[11px] text-[#646B66] mt-0.5">
                  {t('prof_ref_desc', {
                    bonus: referralSignupBonus,
                    pct: referralCommissionPct,
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={referralLink}
                aria-label={t('prof_ref_copy_link')}
                className="flex-1 h-10 px-3 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-xs font-mono-num text-[#1E2420]"
              />
              <button
                type="button"
                onClick={() => void handleCopyRefLink()}
                className="h-10 px-3.5 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedRef ? t('btn_copied') : t('prof_ref_copy_link')}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#FAF8F2] border border-[#E6E2D6] p-3">
                <p className="text-[#646B66]">{t('prof_ref_total')}</p>
                <p className="mt-0.5 text-lg font-bold text-[#1E2420] font-mono-num">
                  {t('prof_ref_total_count', { count: refCount })}
                </p>
              </div>
              <div className="rounded-xl bg-[#FAF8F2] border border-[#E6E2D6] p-3">
                <p className="text-[#646B66]">{t('prof_ref_earned')}</p>
                <p className="mt-0.5 text-lg font-bold text-[#1D5B47] font-mono-num">
                  +{refCoinsEarned} {t('coins_unit')}
                </p>
              </div>
            </div>

            {referrals.length > 0 && (
              <div className="pt-2 border-t border-[#EFECE2] space-y-1.5">
                <p className="text-[11px] font-semibold text-[#59615C] flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#1D5B47]" />
                  {t('prof_ref_team', { count: referrals.length })}
                </p>
                <div className="max-h-40 overflow-y-auto divide-y divide-[#EFECE2]">
                  {referrals.map((member) => (
                    <div
                      key={member.uid}
                      className="py-2 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#1E2420]">{member.name}</span>{' '}
                        <span className="text-[11px] text-[#646B66] font-mono-num">
                          ({member.uid})
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#1D5B47] font-mono-num">
                        {t('prof_ref_ads_done', { count: member.total_ads_viewed })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Your Links 0/10 Manager */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-white border border-[#E6E2D6] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#1E2420] font-mono-num">
                  {t('prof_links_title', { count: links.length })}
                </h2>
                <p className="text-xs text-[#646B66] mt-1">{t('prof_links_desc')}</p>
              </div>
              <button
                type="button"
                disabled={links.length >= 10}
                onClick={() => {
                  setShowAddForm(true);
                  setError(null);
                }}
                className="h-11 px-4 rounded-full bg-[#D7EAE3] hover:bg-[#C3E0D6] text-[#154636] text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {t('prof_add_link_btn')}
              </button>
            </div>

            {user.coins < minOwnerCost && (
              <div className="rounded-xl bg-[#FAF2DE] border border-[#E5D2A4] p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5D4312]">
                <span>{t('prof_low_coins_warn', { min: minOwnerCost })}</span>
                <button
                  type="button"
                  onClick={onNavigateWallet}
                  className="font-bold text-[#1D5B47] hover:underline cursor-pointer"
                >
                  {t('prof_recharge_arrow')}
                </button>
              </div>
            )}

            {boostNotice && (
              <div className="rounded-xl bg-[#EDF5F1] border border-[#B6D9CA] px-3.5 py-2.5 text-xs font-semibold text-[#154636]">
                {boostNotice}
              </div>
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* Add Adsterra Link Form */}
            {showAddForm && (
              <form
                onSubmit={handleAddLink}
                className="rounded-2xl bg-[#FAF8F2] border border-[#DFDBD0] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#1E2420]">{t('prof_add_form_title')}</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="p-1 text-[#646B66] hover:text-[#1E2420]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      {t('prof_url_label')}
                    </label>
                    <input
                      type="url"
                      required
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://www.profitablecpmrate.com/..."
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-white text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20 focus:border-[#1D5B47]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      {t('prof_link_title_label')}
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Tech Offer Link 1"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-white text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20 focus:border-[#1D5B47]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3C443E] mb-1">
                      {t('prof_duration_label')}
                    </label>
                    <select
                      value={durationSeconds}
                      onChange={(e) => setDurationSeconds(Number(e.target.value))}
                      className="w-full h-11 px-3.5 rounded-xl border border-[#DFDBD0] bg-white text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20 focus:border-[#1D5B47]"
                    >
                      {DURATION_OPTIONS.map((sec) => {
                        const pricing = getDurationPricing(sec);
                        return (
                          <option key={sec} value={sec}>
                            {sec} {t('sec_unit')} ({pricing.cost} / +{pricing.reward} {t('coins_unit')})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="h-10 px-4 rounded-xl border border-[#DFDBD0] bg-white text-xs font-semibold text-[#4C544F]"
                  >
                    {t('btn_cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-10 px-5 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-semibold cursor-pointer"
                  >
                    {submitting ? t('prof_saving') : t('prof_save_link')}
                  </button>
                </div>
              </form>
            )}

            {/* Existing Links List */}
            {links.length === 0 ? (
              <div className="rounded-xl bg-[#FAF8F2] border border-dashed border-[#DFDBD0] p-8 text-center">
                <p className="text-sm font-semibold text-[#1E2420]">{t('prof_no_links')}</p>
                <p className="text-xs text-[#646B66] mt-1">{t('prof_no_links_desc')}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {links.map((link) => {
                  const boostCountdown = getCountdownParts(link.boost_expires_at ?? 0, now);
                  const isBoosted = boostCountdown.active;
                  return (
                    <div
                      key={link.id}
                      className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                        isBoosted
                          ? 'border-[#DFBD69] bg-[#FFFDF6]'
                          : 'border-[#E6E2D6] bg-[#FAF8F2]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isBoosted
                              ? 'bg-[#FAF0D1] text-[#9C610C]'
                              : 'bg-[#EDF5F1] text-[#1D5B47]'
                          }`}
                        >
                          {isBoosted ? (
                            <Zap className="w-4 h-4 fill-[#F5B74F] text-[#C67D1A]" />
                          ) : (
                            <Link2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-[#1E2420] truncate">
                              {link.title}
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                link.status === 'active' ? 'text-[#1D5B47]' : 'text-[#B4690E]'
                              }`}
                            >
                              · {link.status === 'active' ? 'Active' : 'Paused'}
                            </span>
                            {isBoosted && (
                              <span className="text-[11px] font-bold text-[#9C610C] font-mono-num">
                                · Boosted ({boostCountdown.hours}h {boostCountdown.min}m)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#646B66] truncate max-w-[260px] sm:max-w-sm">
                            {link.url}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-[#59615C] mt-0.5 tabular-nums">
                            <span>
                              {link.duration_seconds} {t('sec_unit')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{t('prof_views_got', { count: link.views_count })}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {link.status === 'active' && (
                          <button
                            type="button"
                            disabled={boostingId === link.id}
                            onClick={() => void handleBoostLink(link)}
                            className="min-h-[38px] px-2.5 flex items-center gap-1 rounded-lg border border-[#DFBD69] bg-[#FAF0D1] hover:bg-[#F5E4B2] text-xs font-bold text-[#7A4B08] cursor-pointer disabled:opacity-60 font-mono-num"
                          >
                            <Zap className="w-3.5 h-3.5 fill-[#F5B74F] text-[#C67D1A]" />
                            <span>
                              {boostingId === link.id
                                ? '...'
                                : isBoosted
                                ? `+${boostDurationHours}h (${boostCostCoins})`
                                : t('prof_boost_btn', { cost: boostCostCoins })}
                            </span>
                          </button>
                        )}
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="লিংক খুলুন"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-[#DFDBD0] bg-white text-[#4C544F] hover:text-[#1D5B47]"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(link)}
                          aria-label={link.status === 'active' ? 'পজ করুন' : 'চালু করুন'}
                          className="min-h-[38px] px-2.5 flex items-center gap-1 rounded-lg border border-[#DFDBD0] bg-white text-xs font-semibold text-[#1E2420] hover:bg-[#EDF5F1] cursor-pointer"
                        >
                          {link.status === 'active' ? (
                            <>
                              <PauseCircle className="w-4 h-4 text-[#B4690E]" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-4 h-4 text-[#1D5B47]" />
                              <span>Resume</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLink(link.id)}
                          aria-label="লিংক মুছুন"
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50 cursor-pointer"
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
      </div>
    </div>
  );
}
