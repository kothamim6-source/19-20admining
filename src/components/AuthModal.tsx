import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Gift, Lock, Mail, User, X } from 'lucide-react';
import { api, setAuthToken } from '../api';
import { useLanguage } from '../i18n';
import type { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialReferralCode?: string;
  onClose: () => void;
  onSuccess: (user: UserProfile, notice?: { type: 'success' | 'warning'; text: string }) => void;
}

export function AuthModal({
  isOpen,
  initialReferralCode = '',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const { t } = useLanguage();
  const [mode, setMode] = useState<'login' | 'register'>(
    initialReferralCode ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [referralCode, setReferralCode] = useState(initialReferralCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (initialReferralCode) {
        setReferralCode(initialReferralCode);
        setMode('register');
      }
    }
  }, [isOpen, initialReferralCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await api.login({ email, password });
        setAuthToken(res.token);
        onSuccess(res.user);
      } else {
        const res = await api.register({
          name,
          email,
          password,
          referralCode: referralCode.trim() || undefined,
        });
        setAuthToken(res.token);
        const notice =
          res.referralStatus === 'blocked' && res.referralMessage
            ? { type: 'warning' as const, text: res.referralMessage }
            : res.referralStatus === 'credited' && res.referralMessage
            ? { type: 'success' as const, text: res.referralMessage }
            : undefined;
        onSuccess(res.user, notice);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'একটি সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#DFDBD0] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE2] bg-[#FAF8F2]">
          <h2 id="auth-modal-title" className="text-lg font-bold text-[#161C18]">
            {mode === 'login' ? t('auth_login_title') : t('auth_register_title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4B554E] hover:bg-[#EFECE2] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="flex items-center gap-1 p-1 bg-[#EAE6D8] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1D5B47] shadow-xs'
                  : 'text-[#4B554E] hover:text-[#161C18]'
              }`}
            >
              {t('auth_tab_login')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1D5B47] shadow-xs'
                  : 'text-[#4B554E] hover:text-[#161C18]'
              }`}
            >
              {t('auth_tab_register')}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {mode === 'register' && referralCode.trim().length > 0 && (
            <div className="rounded-xl bg-[#EDF5F1] border border-[#B6D9CA] px-3.5 py-2.5 text-xs font-semibold text-[#154636] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1D5B47] shrink-0" />
              <span>{t('auth_ref_applied', { code: referralCode.trim().toUpperCase() })}</span>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-[#2D3530] mb-1.5">
                {t('auth_name_label')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#4B554E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth_name_placeholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#D4CFC2] bg-[#FAF8F2] text-sm text-[#161C18] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[#2D3530] mb-1.5">
              {t('auth_email_label')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#4B554E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#D4CFC2] bg-[#FAF8F2] text-sm text-[#161C18] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#2D3530] mb-1.5">
              {t('auth_password_label')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#4B554E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#D4CFC2] bg-[#FAF8F2] text-sm text-[#161C18] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#4B554E] hover:text-[#161C18] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-bold text-[#2D3530] mb-1.5">
                {t('auth_ref_label')}
              </label>
              <div className="relative">
                <Gift className="w-4 h-4 text-[#4B554E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={12}
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder={t('auth_ref_placeholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#D4CFC2] bg-[#FAF8F2] text-sm text-[#161C18] font-mono-num uppercase focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-sm font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading
              ? t('btn_wait')
              : mode === 'login'
              ? t('auth_submit_login')
              : t('auth_submit_register')}
          </button>
        </form>
      </div>
    </div>
  );
}
