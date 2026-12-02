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
      <div className="rounded-2xl bg-[#1D5B47] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-[#F5B74F]" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">{t('lb_title')}</h1>
            <p className="text-xs sm:text-sm text-white/80 mt-0.5">{t('lb_subtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadLeaderboard()}
          className="h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t('btn_refresh')}
        </button>
      </div>

      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EAE6D8] rounded-xl">
          <button
            type="button"
            onClick={() => setPeriod('daily')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              period === 'daily'
                ? 'bg-white text-[#1D5B47] shadow-xs'
                : 'text-[#5C645E] hover:text-[#1E2420]'
            }`}
          >
            {t('lb_daily_top')} {todayLabel ? `(${todayLabel})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setPeriod('monthly')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              period === 'monthly'
                ? 'bg-white text-[#1D5B47] shadow-xs'
                : 'text-[#5C645E] hover:text-[#1E2420]'
            }`}
          >
            {t('lb_monthly_top')} {monthLabel ? `(${monthLabel})` : ''}
          </button>
        </div>

        {currentUser && (
          <div className="text-xs font-semibold text-[#3C443E] bg-white border border-[#E6E2D6] rounded-xl px-3.5 py-2 font-mono-num">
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
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Ranked Table */}
      <div className="rounded-2xl bg-white border border-[#E6E2D6] overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-[#FAF8F2] animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="w-8 h-8 text-[#C67D1A] mx-auto mb-2" />
            <p className="text-sm font-semibold text-[#1E2420]">{t('lb_empty_title')}</p>
            <p className="text-xs text-[#646B66] mt-1">{t('lb_empty_desc')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#FAF8F2] text-[#646B66] border-b border-[#EFECE2]">
                <tr>
                  <th className="py-3 px-4 font-semibold w-16">{t('lb_col_rank')}</th>
                  <th className="py-3 px-4 font-semibold">{t('lb_col_user')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t('lb_col_ads')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t('lb_col_coins')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE2]">
                {rows.map((entry) => {
                  const isMe = currentUser?.uid === entry.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-[#EDF5F1]/80' : 'hover:bg-[#FAF8F2]'}
                    >
                      <td className="py-3.5 px-4 font-bold font-mono-num">
                        <span
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs ${
                            entry.rank === 1
                              ? 'bg-[#F5B74F] text-[#1E2420]'
                              : entry.rank === 2
                              ? 'bg-[#DCE2DF] text-[#1E2420]'
                              : entry.rank === 3
                              ? 'bg-[#E5C19B] text-[#1E2420]'
                              : 'bg-[#FAF8F2] text-[#59615C] border border-[#E6E2D6]'
                          }`}
                        >
                          #{entry.rank}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#1E2420]">
                          {entry.name} {isMe ? t('lb_you_tag') : ''}
                        </p>
                        <p className="text-[11px] text-[#646B66] font-mono-num">
                          UID: {entry.uid}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#3C443E]">
                        {entry.ads_viewed}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-[#1D5B47]">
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
