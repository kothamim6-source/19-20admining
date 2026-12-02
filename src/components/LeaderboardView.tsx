import React, { useCallback, useEffect, useState } from 'react';
import { Award, RefreshCw, Trophy } from 'lucide-react';
import { api } from '../api';
import { useLanguage } from '../i18n';
import type { LeaderboardEntry, UserProfile } from '../types';

interface LeaderboardViewProps {
  currentUser: UserProfile | null;
}

export function LeaderboardView({ currentUser }: LeaderboardViewProps) {
  const { t } = useLanguage();
  const [period, setPeriod] = useState<'daily' | 'monthly'>('daily');
  const [todayLabel, setTodayLabel] = useState('');
  const [monthLabel, setMonthLabel] = useState('');
  const [daily, setDaily] = useState<LeaderboardEntry[]>([]);
  const [monthly, setMonthly] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getLeaderboard();
      setTodayLabel(res.today);
      setMonthLabel(res.month);
      setDaily(res.daily);
      setMonthly(res.monthly);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লিডারবোর্ড লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const rows = period === 'daily' ? daily : monthly;

  return (
    <div className="space-y-4 pb-24 lg:pb-8 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="game-panel bg-gradient-to-r from-[#18243E] via-[#1C2C4E] to-[#163434] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#F59E0B]/20 border-2 border-[#F59E0B]/50 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-[#FBBF24]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-white">{t('lb_title')}</h1>
            <p className="text-xs sm:text-sm text-[#CBD5E1] mt-0.5">{t('lb_subtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadLeaderboard()}
          className="game-btn game-btn-slate h-10 px-4 text-xs whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t('btn_refresh')}
        </button>
      </div>

      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 p-1.5 game-subpanel">
          <button
            type="button"
            onClick={() => setPeriod('daily')}
            className={`game-btn h-10 px-4 text-xs whitespace-nowrap ${
              period === 'daily' ? 'game-btn-gold' : 'game-btn-slate'
            }`}
          >
            {t('lb_daily_top')} {todayLabel ? `(${todayLabel})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            className={`game-btn h-10 px-4 text-xs whitespace-nowrap ${
              period === 'monthly' ? 'game-btn-gold' : 'game-btn-slate'
            }`}
          >
            {t('lb_monthly_top')} {monthLabel ? `(${monthLabel})` : ''}
          </button>
        </div>

        {currentUser && (
          <div className="text-xs font-bold text-[#FCD34D] game-subpanel px-3.5 py-2.5 font-mono-num">
            {period === 'daily'
              ? t('lb_my_daily', {
                  coins: currentUser.daily_coins_earned,
                  ads: currentUser.daily_ads_count,
                })
              : t('lb_my_monthly', {
                  coins: currentUser.monthly_coins_earned,
                  ads: currentUser.monthly_ads_count,
                })}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl bg-[#4C1118] border-2 border-[#EF4444] px-4 py-3 text-xs font-semibold text-red-100">
          {error}
        </div>
      )}

      {/* Ranked Table */}
      <div className="game-panel overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-[#111A2E] animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="w-9 h-9 text-[#FBBF24] mx-auto mb-2" />
            <p className="text-sm font-bold text-white">{t('lb_empty_title')}</p>
            <p className="text-xs text-[#CBD5E1] mt-1">{t('lb_empty_desc')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#111A2E] text-[#CBD5E1] border-b-2 border-[#293B60]">
                <tr>
                  <th className="py-3 px-4 font-bold w-16">{t('lb_col_rank')}</th>
                  <th className="py-3 px-4 font-bold">{t('lb_col_user')}</th>
                  <th className="py-3 px-4 font-bold text-right">{t('lb_col_ads')}</th>
                  <th className="py-3 px-4 font-bold text-right">{t('lb_col_coins')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#253659]">
                {rows.map((entry) => {
                  const isMe = currentUser?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-[#113B2A]/70' : 'hover:bg-[#1E2D4D]'}
                    >
                      <td className="py-3.5 px-4 font-bold font-mono-num">
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded-xl text-xs font-extrabold border-b-2 ${
                            entry.rank === 1
                              ? 'bg-[#F59E0B] border-[#B45309] text-[#0F172A]'
                              : entry.rank === 2
                              ? 'bg-[#E2E8F0] border-[#94A3B8] text-[#0F172A]'
                              : entry.rank === 3
                              ? 'bg-[#D97706] border-[#78350F] text-white'
                              : 'bg-[#111A2E] border-[#293B60] text-[#CBD5E1]'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-white">
                          {entry.name} {isMe ? t('lb_you_tag') : ''}
                        </p>
                        <p className="text-xs text-[#94A3B8] font-mono-num">
                          UID: {entry.uid}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#E2E8F0]">
                        {entry.ads_viewed}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-extrabold text-[#FBBF24]">
                        +{entry.coins_earned}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
