import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  Coins,
  Home,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  User as UserIcon,
  Wallet,
  Wrench,
  X,
} from 'lucide-react';
import { api, getAuthToken, setAuthToken } from './api';
import { AdminPanel } from './components/AdminPanel';
import { AuthModal } from './components/AuthModal';
import { HomeFeed } from './components/HomeFeed';
import { LeaderboardView } from './components/LeaderboardView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { PWAInstallBanner, PWAInstallButton } from './components/PWAInstallButton';
import { WalletView } from './components/WalletView';
import { LanguageProvider, useLanguage, type Lang } from './i18n';
import type {
  AppSettings,
  LinkAnalyticsSummary,
  UserLink,
  UserNotification,
  UserProfile,
} from './types';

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
  plan_1_coins: '0',
  plan_2_coins: '0',
  plan_3_coins: '0',
  allow_coin_subscription: 'false',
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
  site_notice_text: '',
  spin_enabled: 'true',
  spin_daily_free: '1',
  spin_ads_per_ticket: '10',
  mystery_box_enabled: 'true',
  mystery_box_cooldown_minutes: '120',
  mystery_box_min_coins: '5',
  mystery_box_max_coins: '30',
  weekly_prize_enabled: 'true',
  weekly_prize_1_coins: '200',
  weekly_prize_2_coins: '100',
  weekly_prize_3_coins: '50',
  happy_hour_multiplier: '2',
  happy_hour_ends_at: '0',
  raffle_enabled: 'true',
  raffle_ticket_cost: '20',
  raffle_base_pool: '100',
  raffle_house_cut_pct: '15',
  raffle_max_tickets_per_user: '20',
  quiz_enabled: 'true',
  quiz_daily_limit: '3',
  quiz_reward_coins: '10',
  tap_game_enabled: 'true',
  tap_game_cooldown_minutes: '120',
  tap_game_max_coins: '20',
  maintenance_mode: 'false',
  maintenance_message: 'সিস্টেম আপডেটের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
  popup_enabled: 'false',
  popup_interval_minutes: '30',
  popup_title: 'স্বাগতম 19-20 Ad mining-এ!',
  popup_message: 'প্রতিদিন এড দেখুন, লাকি স্পিন ঘোরান এবং কুইজ ও র‍্যাফেল জ্যাকপটে অংশ নিন!',
  popup_cta_text: 'ঠিক আছে, শুরু করি',
  apk_download_url: '',
};

type AppTab = 'home' | 'leaderboard' | 'profile' | 'wallet' | 'admin';

function FlagIcon({ code }: { code: Lang }) {
  if (code === 'bn') {
    return (
      <svg
        viewBox="0 0 24 16"
        className="w-4 h-3 rounded-[2px] shrink-0 border border-white/15"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#006A4E" />
        <circle cx="10.8" cy="8" r="4.5" fill="#F42A41" />
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg
        viewBox="0 0 24 16"
        className="w-4 h-3 rounded-[2px] shrink-0 border border-white/15"
        aria-hidden="true"
      >
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="2.8" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="4.4" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="2.4" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 16"
      className="w-4 h-3 rounded-[2px] shrink-0 border border-white/15"
      aria-hidden="true"
    >
      <rect width="24" height="5.33" y="0" fill="#FF9933" />
      <rect width="24" height="5.34" y="5.33" fill="#FFFFFF" />
      <rect width="24" height="5.33" y="10.67" fill="#138808" />
      <circle cx="12" cy="8" r="2" fill="none" stroke="#000080" strokeWidth="0.8" />
      <circle cx="12" cy="8" r="0.5" fill="#000080" />
    </svg>
  );
}

const LANGUAGE_OPTIONS: Array<{ code: Lang; label: string }> = [
  { code: 'bn', label: 'বাংলা' },
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
];

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}

function AppContent() {
  const { lang, setLang, t, L } = useLanguage();
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [walletInitialSection, setWalletInitialSection] = useState<
    'withdraw' | 'recharge' | 'subscribe'
  >('withdraw');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [myLinks, setMyLinks] = useState<UserLink[]>([]);
  const [linkAnalytics, setLinkAnalytics] = useState<LinkAnalyticsSummary | null>(null);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [initialReferralCode, setInitialReferralCode] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const notifPanelRef = useRef<HTMLDivElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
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
    const REF_STORAGE_KEY = 'admint_pending_ref';
    const params = new URLSearchParams(window.location.search);
    const urlRef = params.get('ref')?.trim().toUpperCase() || '';
    const validUrlRef = /^[A-Z0-9]{2,16}$/.test(urlRef) ? urlRef : '';

    if (validUrlRef) {
      try {
        window.localStorage.setItem(REF_STORAGE_KEY, validUrlRef);
      } catch {
        // ignore storage errors
      }
      if (!getAuthToken()) {
        setInitialReferralCode(validUrlRef);
        setAuthModalOpen(true);
      }
      return;
    }

    if (!getAuthToken()) {
      try {
        const storedRef = (window.localStorage.getItem(REF_STORAGE_KEY) || '').trim().toUpperCase();
        if (/^[A-Z0-9]{2,16}$/.test(storedRef)) {
          setInitialReferralCode(storedRef);
        }
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const loadInitialPublic = useCallback(async () => {
    try {
      const pubSettings = await api.getPublicSettings();
      if (pubSettings?.settings && typeof pubSettings.settings === 'object') {
        setSettings({ ...DEFAULT_SETTINGS, ...pubSettings.settings });
      }
    } catch {
      // keep defaults if offline
    }
  }, []);

  const loadUserLinks = useCallback(async (loggedInUser: UserProfile | null) => {
    if (!loggedInUser) {
      setMyLinks([]);
      setLinkAnalytics(null);
      return;
    }
    try {
      const res = await api.getMyLinks();
      setMyLinks(Array.isArray(res?.links) ? res.links : []);
      setLinkAnalytics(res?.analytics ?? null);
    } catch {
      setMyLinks([]);
      setLinkAnalytics(null);
    }
  }, []);

  useEffect(() => {
    void loadInitialPublic();
    if (getAuthToken()) {
      void api
        .getMe()
        .then((res) => {
          if (res?.user) {
            setUser(res.user);
            void loadUserLinks(res.user);
          } else {
            setAuthToken(null);
          }
        })
        .catch(() => {
          setAuthToken(null);
        });
    }
  }, [loadInitialPublic, loadUserLinks]);

  const prevLatestNotifIdRef = useRef<number | null>(null);

  const loadNotifications = useCallback(async (showSpinner = false) => {
    if (!getAuthToken()) return;
    if (showSpinner) setLoadingNotif(true);
    try {
      const res = await api.getNotifications();
      const list = Array.isArray(res?.notifications) ? res.notifications : [];
      const nextUnread = typeof res?.unreadCount === 'number' ? res.unreadCount : 0;
      const latestUnread = list.find((n) => !n.read);
      if (
        prevLatestNotifIdRef.current !== null &&
        latestUnread &&
        latestUnread.id > prevLatestNotifIdRef.current
      ) {
        notify('success', `${latestUnread.title}: ${latestUnread.message}`);
      }
      if (list.length > 0) {
        prevLatestNotifIdRef.current = list[0].id;
      } else if (prevLatestNotifIdRef.current === null) {
        prevLatestNotifIdRef.current = 0;
      }
      setNotifications(list);
      setUnreadCount(nextUnread);
    } catch {
      // ignore background poll errors
    } finally {
      if (showSpinner) setLoadingNotif(false);
    }
  }, [notify]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      setUnreadCount(0);
      setNotifOpen(false);
      return;
    }
    setUnreadCount(user.unread_notifications ?? 0);
  }, [user?.id, user?.unread_notifications]);

  useEffect(() => {
    if (!user) return;
    void loadNotifications(false);
    const intervalId = window.setInterval(() => {
      void loadNotifications(false);
    }, 45000);
    return () => window.clearInterval(intervalId);
  }, [user?.id, loadNotifications]);

  const notificationsRef = useRef<UserNotification[]>([]);
  notificationsRef.current = notifications;

  const dismissViewedNotifications = useCallback((ids?: number[]) => {
    const targetIds =
      ids && ids.length > 0
        ? ids
        : notificationsRef.current.map((n) => n.id);
    if (targetIds.length === 0) return;
    setNotifications((prev) => prev.filter((n) => !targetIds.includes(n.id)));
    setUnreadCount(0);
    setUser((prev) => (prev ? { ...prev, unread_notifications: 0 } : prev));
    void api.clearNotifications({ ids: targetIds }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!notifOpen && !langMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifOpen && notifPanelRef.current && !notifPanelRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        dismissViewedNotifications();
      }
      if (langMenuOpen && langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [notifOpen, langMenuOpen, dismissViewedNotifications]);

  const handleToggleNotif = () => {
    if (notifOpen) {
      setNotifOpen(false);
      dismissViewedNotifications();
      return;
    }
    setNotifOpen(true);
    setUnreadCount(0);
    setUser((prev) => (prev ? { ...prev, unread_notifications: 0 } : prev));
    void api.markNotificationsRead().catch(() => {});
    void loadNotifications(true).then(() => {
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    });
  };

  const handleMarkAllRead = async () => {
    try {
      await api.clearNotifications();
      setNotifications([]);
      setUnreadCount(0);
      setUser((prev) => (prev ? { ...prev, unread_notifications: 0 } : prev));
    } catch {
      // ignore
    }
  };

  const handleDismissSingleNotif = (id: number) => {
    dismissViewedNotifications([id]);
  };

  const handleAuthSuccess = (
    loggedInUser: UserProfile,
    notice?: { type: 'success' | 'warning'; text: string }
  ) => {
    setUser(loggedInUser);
    setInitialReferralCode('');
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('admint_pending_ref');
      } catch {
        // ignore storage errors
      }
      const url = new URL(window.location.href);
      if (url.searchParams.has('ref')) {
        url.searchParams.delete('ref');
        window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
      }
    }
    void loadUserLinks(loggedInUser);
    void loadInitialPublic();
    void loadNotifications(false);
    if (notice?.text) {
      notify(notice.type, notice.text);
    }
  };

  const isMaintenanceBlocking =
    settings.maintenance_mode === 'true' && user?.role !== 'admin';

  const closePromoModal = useCallback(() => {
    setPromoModalOpen(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('admint_promo_last_shown_at', String(Date.now()));
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  // Configurable Notification / Promo Popup Scheduler (interval in minutes, or 0 = once per session)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isMaintenanceBlocking) return;
    if (promoModalOpen) return;
    if (settings.popup_enabled !== 'true' || !settings.popup_message?.trim()) return;

    const rawInterval = (settings.popup_interval_minutes ?? '').trim();
    const parsedInterval = rawInterval === '' ? 30 : Number.parseInt(rawInterval, 10);
    const intervalMinutes =
      Number.isFinite(parsedInterval) && parsedInterval >= 0 ? parsedInterval : 30;

    if (intervalMinutes === 0) {
      const promoKey = `admint_promo_seen_${settings.popup_title}_${settings.popup_message}`.slice(0, 80);
      try {
        if (window.sessionStorage.getItem(promoKey) === '1') return;
      } catch {
        // ignore storage errors
      }
      const timerId = window.setTimeout(() => {
        setPromoModalOpen(true);
        try {
          window.sessionStorage.setItem(promoKey, '1');
        } catch {
          // ignore
        }
      }, 5000);
      return () => window.clearTimeout(timerId);
    }

    const intervalMs = intervalMinutes * 60 * 1000;
    let lastShownAt = 0;
    try {
      lastShownAt = Number.parseInt(
        window.localStorage.getItem('admint_promo_last_shown_at') || '0',
        10
      ) || 0;
    } catch {
      lastShownAt = 0;
    }

    const elapsed = lastShownAt > 0 ? Date.now() - lastShownAt : intervalMs;
    const delayMs = elapsed >= intervalMs ? 3000 : Math.max(3000, intervalMs - elapsed);

    const timerId = window.setTimeout(() => {
      try {
        window.localStorage.setItem('admint_promo_last_shown_at', String(Date.now()));
      } catch {
        // ignore
      }
      setPromoModalOpen(true);
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    isMaintenanceBlocking,
    promoModalOpen,
    settings.popup_enabled,
    settings.popup_interval_minutes,
    settings.popup_title,
    settings.popup_message,
  ]);

  useEffect(() => {
    if (activeTab === 'profile' && user) {
      void loadUserLinks(user);
    }
  }, [activeTab, user?.id, loadUserLinks]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setMyLinks([]);
    setLinkAnalytics(null);
    setNotifications([]);
    setUnreadCount(0);
    setNotifOpen(false);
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

  if (isMaintenanceBlocking) {
    const maintMsg = settings.maintenance_message?.trim();
    const isDefaultMaint =
      !maintMsg || maintMsg === 'সিস্টেম আপডেটের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।';

    return (
      <div className="min-h-screen bg-[#0E1628] text-[#F8FAFC] flex items-center justify-center p-4">
        <div className="game-panel max-w-md w-full p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-[#3D2B07] border-2 border-[#F59E0B] text-[#FBBF24] flex items-center justify-center mx-auto">
            <Wrench className="w-8 h-8" />
          </div>
          <h1 className="font-display text-xl font-extrabold text-white">
            {L('সাইট মেইনটেন্যান্স চলছে', 'Site Under Maintenance', 'साइट मेंटेनेंस चल रहा है')}
          </h1>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">
            {isDefaultMaint
              ? L(
                  'সিস্টেম আপডেটের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।',
                  'System update in progress. Please try again shortly.',
                  'सिस्टम अपडेट चल रहा है। कृपया कुछ देर बाद फिर प्रयास करें।'
                )
              : maintMsg}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void loadInitialPublic()}
              className="game-btn game-btn-green h-11 text-xs sm:text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              {L('আবার চেষ্টা করুন', 'Try Again', 'पुनः प्रयास करें')}
            </button>
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="game-btn game-btn-slate h-11 text-xs sm:text-sm"
              >
                <LogOut className="w-4 h-4" />
                {t('btn_logout')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="game-btn game-btn-gold h-11 text-xs sm:text-sm"
              >
                <ShieldCheck className="w-4 h-4" />
                {L('অ্যাডমিন লগইন', 'Admin Login', 'एडमिन लॉगिन')}
              </button>
            )}
          </div>
        </div>
        <AuthModal
          isOpen={authModalOpen}
          initialReferralCode={initialReferralCode}
          onClose={() => setAuthModalOpen(false)}
          onSuccess={handleAuthSuccess}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0E1628] text-[#F8FAFC] flex flex-col">
      {/* Global Floating Toast Banner */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed top-16 right-4 left-4 sm:left-auto sm:w-[400px] z-50 rounded-2xl border-2 px-4 py-3 shadow-2xl flex items-start justify-between gap-3 animate-toast-in ${
            toast.type === 'success'
              ? 'bg-[#0F4A28] border-[#22C55E] text-white'
              : toast.type === 'warning'
              ? 'bg-[#422506] border-[#F59E0B] text-[#FEF3C7]'
              : 'bg-[#69131C] border-[#EF4444] text-white'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold leading-snug">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#6EE7B7] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  toast.type === 'warning' ? 'text-[#FBBF24]' : 'text-red-200'
                }`}
              />
            )}
            <span>{toast.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label={t('btn_close')}
            className="opacity-85 hover:opacity-100 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Desktop & Mobile Top Navigation (3-zone contract) */}
      <header className="sticky top-0 z-40 bg-[#111A2E]/95 backdrop-blur-md border-b-2 border-[#26385E]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="font-display text-base sm:text-xl font-extrabold tracking-tight text-[#FBBF24] whitespace-nowrap shrink-0 cursor-pointer"
          >
            19-20 Ad mining
          </button>

          {/* Zone 2: Clean Desktop Text Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-[#CBD5E1]">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'home'
                  ? 'text-[#34D399] underline underline-offset-8 decoration-2'
                  : 'hover:text-white'
              }`}
            >
              {t('nav_home')}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leaderboard')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'leaderboard'
                  ? 'text-[#34D399] underline underline-offset-8 decoration-2'
                  : 'hover:text-white'
              }`}
            >
              {t('nav_leaderboard')}
            </button>
            <button
              type="button"
              onClick={() => openProtectedTab('profile')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'profile'
                  ? 'text-[#34D399] underline underline-offset-8 decoration-2'
                  : 'hover:text-white'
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
                  ? 'text-[#34D399] underline underline-offset-8 decoration-2'
                  : 'hover:text-white'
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
                    ? 'text-[#FBBF24] underline underline-offset-8 decoration-2'
                    : 'hover:text-white'
                }`}
              >
                {t('nav_admin')}
              </button>
            )}
          </nav>

          {/* Zone 3: PWA Install + Language + Bell + Coins + Account */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <PWAInstallButton compact apkUrl={settings.apk_download_url} onNotify={notify} />

            <div className="relative" ref={langMenuRef}>
              <button
                type="button"
                aria-label="Language"
                aria-expanded={langMenuOpen}
                aria-haspopup="listbox"
                onClick={() => setLangMenuOpen((prev) => !prev)}
                className="h-9 px-2 sm:px-2.5 rounded-xl border-2 border-[#2C3F68] bg-[#18243E] hover:border-[#3D578C] text-xs font-bold text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer focus:outline-none focus:border-[#FBBF24]"
              >
                <FlagIcon code={lang} />
                <span>
                  {LANGUAGE_OPTIONS.find((opt) => opt.code === lang)?.label ?? 'বাংলা'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#94A3B8] transition-transform ${
                    langMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Language options"
                  className="game-panel absolute right-0 top-11 w-36 z-50 overflow-hidden p-1 shadow-2xl"
                >
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const selected = opt.code === lang;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setLang(opt.code);
                          setLangMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#26385E] text-[#FBBF24]'
                            : 'text-[#E2E8F0] hover:bg-[#1E2E4E] hover:text-white'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <FlagIcon code={opt.code} />
                          <span>{opt.label}</span>
                        </span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {user ? (
              <>
                {/* Notification Bell & Popover */}
                <div className="relative" ref={notifPanelRef}>
                  <button
                    type="button"
                    onClick={handleToggleNotif}
                    aria-label={L('নোটিফিকেশন', 'Notifications', 'नोटिफिकेशन')}
                    className="game-btn game-btn-slate relative h-9 w-9 p-0 shrink-0"
                  >
                    <Bell className="w-4 h-4 text-[#FBBF24]" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EF4444] border border-[#0E1628] text-[10px] font-extrabold text-white flex items-center justify-center font-mono-num">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="game-panel fixed sm:absolute right-3 sm:right-0 top-16 sm:top-12 w-[calc(100vw-24px)] sm:w-88 z-50 overflow-hidden shadow-2xl">
                      <div className="px-4 py-3 border-b border-[#2B3E66] bg-[#111A2E] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-[#FBBF24]" />
                          <span className="text-xs font-extrabold text-white">
                            {L(
                              `নোটিফিকেশন (${notifications.length})`,
                              `Notifications (${notifications.length})`,
                              `नोटिफिकेशन (${notifications.length})`
                            )}
                          </span>
                        </div>
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={() => void handleMarkAllRead()}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4ADE80] hover:underline cursor-pointer"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            {L('সব মুছুন', 'Clear all', 'सब हटाएं')}
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-[#253659]">
                        {loadingNotif && notifications.length === 0 ? (
                          <p className="p-4 text-center text-xs text-[#94A3B8]">
                            {L('লোড হচ্ছে...', 'Loading...', 'लोड हो रहा है...')}
                          </p>
                        ) : notifications.length === 0 ? (
                          <p className="p-6 text-center text-xs text-[#94A3B8]">
                            {L(
                              'এখনো কোনো নোটিফিকেশন নেই।',
                              'No new notifications.',
                              'कोई नया नोटिफिकेशन नहीं है।'
                            )}
                          </p>
                        ) : (
                          notifications.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handleDismissSingleNotif(item.id)}
                              className="w-full text-left px-4 py-3 text-xs transition-colors bg-[#1D2D4E] hover:bg-[#243760] cursor-pointer group"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-extrabold text-white">{item.title}</p>
                                <span className="text-[10px] font-bold text-[#94A3B8] group-hover:text-white shrink-0">
                                  ✕
                                </span>
                              </div>
                              <p className="text-[#CBD5E1] mt-1 leading-relaxed">{item.message}</p>
                              <p className="text-[10px] text-[#94A3B8] mt-1 font-mono-num">
                                {new Date(item.created_at).toLocaleString()}
                              </p>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setWalletInitialSection('withdraw');
                    setActiveTab('wallet');
                  }}
                  className="game-btn game-btn-gold h-9 px-2.5 sm:px-3 text-xs font-mono-num whitespace-nowrap shrink-0"
                >
                  <Coins className="w-3.5 h-3.5 text-[#78350F]" />
                  <span>{user.coins}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label={t('btn_logout')}
                  className="game-btn game-btn-slate h-9 px-2.5 sm:px-3 text-xs whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('btn_logout')}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="game-btn game-btn-green h-9 px-3 sm:px-4 text-xs whitespace-nowrap shrink-0"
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
        <PWAInstallBanner apkUrl={settings.apk_download_url} onNotify={notify} />

        {settings.maintenance_mode === 'true' && user?.role === 'admin' && (
          <div className="mb-4 rounded-xl bg-[#422506] border-2 border-[#F59E0B] px-4 py-2.5 text-xs font-bold text-[#FEF3C7] flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#FBBF24] shrink-0" />
              {L(
                'মেইনটেন্যান্স মোড চালু আছে — সাধারণ ইউজাররা এখন সাইট ব্যবহার করতে পারছেন না।',
                'Maintenance mode is ON — regular users cannot access the site.',
                'मेंटेनेंस मोड चालू है — सामान्य यूज़र अभी साइट नहीं देख सकते।'
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="game-btn game-btn-gold h-8 px-3 text-xs shrink-0"
            >
              {L('সেটিংসে যান', 'Go to Settings', 'सेटिंग्स में जाएं')}
            </button>
          </div>
        )}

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
            analytics={linkAnalytics}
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
            onNotify={notify}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#111A2E]/95 backdrop-blur-md border-t-2 border-[#26385E] min-h-16 pb-[env(safe-area-inset-bottom)] px-2"
      >
        <div
          className={`grid h-full items-center ${
            user?.role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
              activeTab === 'home' ? 'text-[#FBBF24]' : 'text-[#CBD5E1]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] font-bold mt-0.5">{t('mob_home')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('leaderboard')}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
              activeTab === 'leaderboard' ? 'text-[#FBBF24]' : 'text-[#CBD5E1]'
            }`}
          >
            <Trophy className="w-5 h-5" />
            <span className="text-[11px] font-bold mt-0.5">{t('mob_top10')}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setWalletInitialSection('withdraw');
              openProtectedTab('wallet');
            }}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
              activeTab === 'wallet' ? 'text-[#FBBF24]' : 'text-[#CBD5E1]'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[11px] font-bold mt-0.5">{t('mob_wallet')}</span>
          </button>

          <button
            type="button"
            onClick={() => openProtectedTab('profile')}
            className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
              activeTab === 'profile' ? 'text-[#FBBF24]' : 'text-[#CBD5E1]'
            }`}
          >
            <UserIcon className="w-5 h-5" />
            <span className="text-[11px] font-bold mt-0.5">{t('mob_profile')}</span>
          </button>

          {user?.role === 'admin' && (
            <button
              type="button"
              onClick={() => openProtectedTab('admin')}
              className={`flex flex-col items-center justify-center min-h-[44px] rounded-xl transition-colors ${
                activeTab === 'admin' ? 'text-[#FBBF24]' : 'text-[#CBD5E1]'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
              <span className="text-[11px] font-bold mt-0.5">{t('mob_admin')}</span>
            </button>
          )}
        </div>
      </nav>

      {/* Scheduled Notification / Promo Modal */}
      {promoModalOpen && settings.popup_enabled === 'true' && settings.popup_message?.trim() && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={closePromoModal}
        >
          <div
            className="game-panel max-w-md w-full p-5 space-y-4 border-2 border-[#FBBF24]/70"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#3D2B07] border border-[#F59E0B] text-[#FBBF24] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-white">
                  {settings.popup_title?.trim() || L('বিশেষ ঘোষণা', 'Special Announcement', 'विशेष घोषणा')}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePromoModal}
                aria-label={t('btn_close')}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#E2E8F0] leading-relaxed">
              {settings.popup_message.trim()}
            </p>
            <button
              type="button"
              onClick={closePromoModal}
              className="game-btn game-btn-gold w-full h-11 text-sm font-extrabold"
            >
              {settings.popup_cta_text?.trim() || L('ঠিক আছে', 'Got it', 'ठीक है')}
            </button>
          </div>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        initialReferralCode={initialReferralCode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <OfflineIndicator />
    </div>
  );
}
