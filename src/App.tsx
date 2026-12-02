import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Globe,
  Home,
  LogIn,
  LogOut,
  ShieldCheck,
  Trophy,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { api, getAuthToken, setAuthToken } from './api';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { HomeFeed } from './components/HomeFeed';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { WalletView } from './components/WalletView';
import { LanguageProvider, useLanguage, type Lang } from './i18n';
import type { AppSettings, UserLink, UserProfile } from './types';

const DEFAULT_SETTINGS: AppSettings = {
  bkash_number: '01700000000',
  nagad_number: '01800000000',
  coins_per_10_bdt: '100',
  min_withdraw_coins: '500',
  owner_view_cost_coins: '5',
  welcome_bonus_coins: '50',
  require_min_5_links: 'false',
  auto_play_enabled: 'true',
  plan_1_days: '7',
  plan_2_days: '15',
  plan_3_days: '30',
  plan_7d_bdt: '150',
  plan_15d_bdt: '280',
  plan_30d_bdt: '500',
  allow_coin_subscription: 'true',
  referral_signup_bonus_coins: '25',
  referral_commission_percent: '10',
  daily_checkin_coins: '20',
  daily_mission_target_ads: '20',
  daily_mission_reward_coins: '100',
  hourly_max_clicks: '15',
  ad_cooldown_minutes: '60',
  require_ad_click: 'true',
  reward_10s_coins: '10',
  reward_15s_coins: '15',
  reward_20s_coins: '20',
  reward_30s_coins: '30',
  reward_45s_coins: '45',
  reward_60s_coins: '60',
  cost_10s_coins: '5',
  cost_15s_coins: '8',
  cost_20s_coins: '12',
  cost_30s_coins: '18',
  cost_45s_coins: '25',
  cost_60s_coins: '35',
  boost_cost_coins: '50',
  boost_duration_hours: '6',
  vip_bronze_fee_pct: '5',
  vip_silver_ads: '50',
  vip_silver_refs: '3',
  vip_silver_bonus_pct: '10',
  vip_silver_fee_pct: '2',
  vip_gold_ads: '200',
  vip_gold_refs: '10',
  vip_gold_bonus_pct: '20',
  vip_gold_fee_pct: '0',
  prevent_same_ip_device_referral: 'true',
};

type AppTab = 'home' | 'leaderboard' | 'profile' | 'wallet' | 'admin';

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

function AppContent() {
  const { lang, setLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [walletInitialSection, setWalletInitialSection] = useState<
    'withdraw' | 'recharge' | 'subscribe'
  >('withdraw');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [myLinks, setMyLinks] = useState<UserLink[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initialReferralCode, setInitialReferralCode] = useState('');
  const [toast, setToast] = useState<{
    id: number;
    type: 'success' | 'warning' | 'error';
    text: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((type: 'success' | 'warning' | 'error', text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref')?.trim().toUpperCase();
    if (ref) {
      setInitialReferralCode(ref);
      if (!getAuthToken()) {
        setAuthModalOpen(true);
      }
    }
  }, []);

  const loadInitialPublic = useCallback(async () => {
    try {
      const pubSettings = await api.getPublicSettings();
      setSettings(pubSettings.settings);
    } catch {
      // keep defaults if offline
    }
  }, []);

  const loadUserLinks = useCallback(async (loggedInUser: UserProfile | null) => {
    if (!loggedInUser) {
      setMyLinks([]);
      return;
    }
    try {
      const res = await api.getMyLinks();
      setMyLinks(res.links);
    } catch {
      setMyLinks([]);
    }
  }, []);

  useEffect(() => {
    void loadInitialPublic();
    if (getAuthToken()) {
      void api
        .getMe()
        .then((res) => {
          setUser(res.user);
          void loadUserLinks(res.user);
        })
        .catch(() => {
          setAuthToken(null);
        });
    }
  }, [loadInitialPublic, loadUserLinks]);

  const handleAuthSuccess = (
    loggedInUser: UserProfile,
    notice?: { type: 'success' | 'warning'; text: string }
  ) => {
    setUser(loggedInUser);
    void loadUserLinks(loggedInUser);
    void loadInitialPublic();
    if (notice?.text) {
      notify(notice.type, notice.text);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setMyLinks([]);
    setActiveTab('home');
  };

  const openProtectedTab = (tab: AppTab) => {
    if (tab !== 'home' && tab !== 'leaderboard' && !user) {
      setAuthModalOpen(true);
      return;
    }
    if (tab === 'admin' && user?.role !== 'admin') {
      return;
    }
    setActiveTab(tab);
  };

  const openSubscribe = () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setWalletInitialSection('subscribe');
    setActiveTab('wallet');
  };

  return (
    <div className="min-h-screen bg-[#F6F4EC] text-[#1E2420] flex flex-col">
      {/* Global Floating Toast Banner */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed top-16 right-4 left-4 sm:left-auto sm:w-[400px] z-50 rounded-2xl border px-4 py-3 shadow-lg flex items-start justify-between gap-3 animate-toast-in ${
            toast.type === 'success'
              ? 'bg-[#154636] border-[#1D5B47] text-white'
              : toast.type === 'warning'
              ? 'bg-[#FFF8E6] border-[#D99B26] text-[#5D3D08]'
              : 'bg-red-700 border-red-800 text-white'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold leading-snug">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#A6E8CE] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  toast.type === 'warning' ? 'text-[#C67D1A]' : 'text-red-200'
                }`}
              />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t('btn_close')}
            className="opacity-80 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Desktop & Mobile Top Navigation (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-[#FAF8F2]/95 backdrop-blur-md border-b border-[#E6E2D6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="text-lg font-bold tracking-tight text-[#1D5B47] whitespace-nowrap shrink-0 cursor-pointer"
          >
            19-20 Ad mining
          </button>

          {/* Zone 2: Clean Desktop Text Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#4B554E]">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'text-[#1D5B47] underline underline-offset-8 decoration-2'
                  : 'hover:text-[#1E2420]'
              }`}
            >
              {t('nav_home')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'text-[#1D5B47] underline underline-offset-8 decoration-2'
                  : 'hover:text-[#1E2420]'
              }`}
            >
              {t('nav_leaderboard')}
            </button>
            <button
              type="button"
              onClick={() => openProtectedTab('profile')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'text-[#1D5B47] underline underline-offset-8 decoration-2'
                  : 'hover:text-[#1E2420]'
              }`}
            >
              {t('nav_profile')}
            </button>
            <button
              type="button"
              onClick={() => {
                setWalletInitialSection('withdraw');
                openProtectedTab('wallet');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'wallet'
                  ? 'text-[#1D5B47] underline underline-offset-8 decoration-2'
                  : 'hover:text-[#1E2420]'
              }`}
            >
              {t('nav_wallet')}
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => openProtectedTab('admin')}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === 'admin'
                    ? 'text-[#1D5B47] underline underline-offset-8 decoration-2'
                    : 'hover:text-[#1E2420]'
                }`}
              >
                {t('nav_admin')}
              </button>
            )}
          </nav>

          {/* Zone 3: Language Switcher + Primary Account / Coin Action */}
          <div className="flex items-center gap-2 shrink-0">
            <label className="relative inline-flex items-center">
              <Globe className="w-3.5 h-3.5 text-[#1D5B47] absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => setLang(e.target.value as Lang)}
                className="h-9 pl-7 pr-2 rounded-xl border border-[#DFDBD0] bg-white hover:bg-[#FAF8F2] text-xs font-semibold text-[#1E2420] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/20"
              >
                <option value="bn">বাংলা</option>
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </label>

            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setWalletInitialSection('withdraw');
                    setActiveTab('wallet');
                  }}
                  className="h-9 px-3 rounded-xl bg-[#EDF5F1] text-[#1D5B47] text-xs font-bold font-mono-num flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-[#C67D1A]" />
                  <span>{user.coins}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={t('btn_logout')}
                  className="h-9 px-3 rounded-xl border border-[#DFDBD0] bg-white hover:bg-[#FAF8F2] text-xs font-semibold text-[#1E2420] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('btn_logout')}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="h-9 px-3.5 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t('btn_login_signup')}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {activeTab === 'home' && (
          <HomeFeed
            user={user}
            myLinksCount={myLinks.length}
            settings={settings}
            onRequireAuth={() => setAuthModalOpen(true)}
            onUserUpdated={setUser}
            onNavigate={(tab) => {
              if (tab === 'wallet') setWalletInitialSection('recharge');
              openProtectedTab(tab);
            }}
            onOpenSubscribe={openSubscribe}
            onNotify={notify}
          />
        )}

        {activeTab === 'leaderboard' && <LeaderboardView currentUser={user} />}

        {activeTab === 'profile' && user && (
          <ProfileView
            user={user}
            links={myLinks}
            settings={settings}
            onLinksChanged={setMyLinks}
            onUserUpdated={setUser}
            onOpenSubscribe={openSubscribe}
            onNavigateWallet={() => {
              setWalletInitialSection('recharge');
              setActiveTab('wallet');
            }}
            onNotify={notify}
          />
        )}

        {activeTab === 'wallet' && user && (
          <WalletView
            user={user}
            settings={settings}
            onUserUpdated={setUser}
            initialSection={walletInitialSection}
            onNotify={notify}
          />
        )}

        {activeTab === 'admin' && user?.role === 'admin' && (
          <AdminPanel
            currentUser={user}
            onSettingsUpdated={setSettings}
            onCurrentUserUpdated={setUser}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E6E2D6] h-16 px-2"
      >
        <div
          className={`grid h-full items-center ${
            user?.role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              activeTab === 'home' ? 'text-[#1D5B47]' : 'text-[#4B554E]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-semibold mt-0.5">{t('mob_home')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              activeTab === 'leaderboard' ? 'text-[#1D5B47]' : 'text-[#4B554E]'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[11px] font-semibold mt-0.5">{t('mob_top10')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalletInitialSection('withdraw');
              openProtectedTab('wallet');
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              activeTab === 'wallet' ? 'text-[#1D5B47]' : 'text-[#4B554E]'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[11px] font-semibold mt-0.5">{t('mob_wallet')}</span>
          </button>

          <button
            type="button"
            onClick={() => openProtectedTab('profile')}
            className={`flex flex-col items-center justify-center min-h-[44px] ${
              activeTab === 'profile' ? 'text-[#1D5B47]' : 'text-[#4B554E]'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[11px] font-semibold mt-0.5">{t('mob_profile')}</span>
          </button>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => openProtectedTab('admin')}
              className={`flex flex-col items-center justify-center min-h-[44px] ${
                activeTab === 'admin' ? 'text-[#1D5B47]' : 'text-[#4B554E]'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[11px] font-semibold mt-0.5">{t('mob_admin')}</span>
            </button>
          )}
        </div>
      </nav>

      <AuthModal
        isOpen={authModalOpen}
        initialReferralCode={initialReferralCode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
