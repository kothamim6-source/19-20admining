import React from 'react';
import { AlertTriangle, LogOut, RefreshCw, Trash2 } from 'lucide-react';
import { setAuthToken } from '../api';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
    };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const msg = error instanceof Error ? error.message : String(error || 'Unknown render error');
    return {
      hasError: true,
      errorMessage: msg,
    };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearCacheAndReload = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => false)));
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k).catch(() => false)));
      }
    } catch {
      // ignore cleanup failures
    }
    window.location.reload();
  };

  private handleResetSession = () => {
    setAuthToken(null);
    void this.handleClearCacheAndReload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-screen bg-[#0E1628] text-[#F8FAFC] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl border-2 border-[#EF4444]/60 bg-[#162138] p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EF4444]/20 border border-[#EF4444]/50 flex items-center justify-center text-[#F87171] shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-white">
                পেজ লোড হতে সমস্যা হয়েছে
              </h1>
              <p className="text-xs text-[#94A3B8]">
                অ্যাপ রেন্ডার করার সময় একটি অপ্রত্যাশিত ত্রুটি ঘটেছে
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <div className="rounded-xl bg-[#0D1526] border border-[#2B3E66] p-3 text-xs font-mono text-[#FCA5A5] break-words">
              {this.state.errorMessage}
            </div>
          )}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full h-11 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#0E1628] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              আবার রিলোড করুন
            </button>

            <button
              type="button"
              onClick={() => void this.handleClearCacheAndReload()}
              className="w-full h-11 rounded-xl bg-[#1E293B] hover:bg-[#334155] border border-[#3B5284] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4 text-[#38BDF8]" />
              ক্যাশ ও সার্ভিস ওয়ার্কার পরিষ্কার করে রিলোড করুন
            </button>

            <button
              type="button"
              onClick={this.handleResetSession}
              className="w-full h-10 rounded-xl bg-transparent hover:bg-[#1E293B] border border-[#2B3E66] text-[#CBD5E1] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              সেশন রিসেট (লগআউট) করে রিলোড করুন
            </button>
          </div>
        </div>
      </div>
    );
  }
}
