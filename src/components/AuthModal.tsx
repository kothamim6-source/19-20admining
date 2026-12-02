import React, { useEffect, useState } from 'react';
import { Gift, Lock, Mail, User, X } from 'lucide-react';
import { api, setAuthToken } from '../api';
import { useLanguage } from '../i18n';
import type { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialReferralCode?: string;
  onClose: () => void;
  onSuccess: (user: UserProfile) => void;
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
        onSuccess(res.user);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6E2D6] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFECE2] bg-[#FAF8F2]">
          <h2 id="auth-modal-title" className="text-lg font-bold text-[#1E2420]">
            {mode === 'login' ? t('auth_login_title') : t('auth_register_title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('btn_close')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#646B66] hover:bg-[#EFECE2] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="flex items-center gap-1 p-1 bg-[#F2EFE4] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1D5B47] shadow-xs'
                  : 'text-[#646B66] hover:text-[#1E2420]'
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
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-[#1D5B47] shadow-xs'
                  : 'text-[#646B66] hover:text-[#1E2420]'
              }`}
            >
              {t('auth_tab_register')}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
                {t('auth_name_label')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#646B66] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth_name_placeholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
              {t('auth_email_label')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#646B66] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
              {t('auth_password_label')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#646B66] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm text-[#1E2420] focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#3C443E] mb-1.5">
                {t('auth_ref_label')}
              </label>
              <div className="relative">
                <Gift className="w-4 h-4 text-[#646B66] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={12}
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder={t('auth_ref_placeholder')}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#DFDBD0] bg-[#FAF8F2] text-sm text-[#1E2420] font-mono-num uppercase focus:outline-none focus:ring-2 focus:ring-[#1D5B47]/25 focus:border-[#1D5B47]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#1D5B47] hover:bg-[#164737] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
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
