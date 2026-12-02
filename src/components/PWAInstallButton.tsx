import {Download, PlusSquare, Share, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton({
  compact = false,
}: {
  compact?: boolean;
}) {
  const {canNativeInstall, isInstalled, isIOS, promptInstall} = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canNativeInstall) {
      await promptInstall();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="মোবাইল অ্যাপ হিসেবে ইনস্টল করুন"
        className={`game-btn game-btn-blue inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-bold text-white whitespace-nowrap ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-xs sm:text-sm'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>অ্যাপ</span>
      </button>

      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="game-panel w-full max-w-sm p-5 text-[#F8FAFC]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#38BDF8]/40 bg-[#0EA5E9]/20 text-[#38BDF8]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-extrabold text-white">
                    অ্যাপ হিসেবে ইনস্টল করুন
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    হোম স্ক্রিনে অ্যাপ আইকন যোগ করুন
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="game-subpanel space-y-2.5 p-3.5 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-[#FCD34D]">
                  iPhone / iPad (Safari)-তে ইনস্টল করতে:
                </p>
                <div className="flex items-center gap-2.5">
                  <Share className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <span>
                    ১. ব্রাউজারের নিচের <strong className="text-white">Share</strong> বাটনে ট্যাপ করুন
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <PlusSquare className="h-4 w-4 shrink-0 text-[#34D399]" />
                  <span>
                    ২. <strong className="text-white">Add to Home Screen</strong> নির্বাচন করুন
                  </span>
                </div>
                <p className="text-[11px] text-[#94A3B8]">
                  ৩. এরপর উপরের <strong className="text-white">Add</strong> বাটনে চাপলেই অ্যাপ তৈরি হয়ে যাবে।
                </p>
              </div>
            ) : (
              <div className="game-subpanel space-y-2 p-3.5 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-[#FCD34D]">
                  Android / Chrome-এ ইনস্টল করতে:
                </p>
                <p>
                  ১. ব্রাউজারের ডান দিকের উপরের <strong className="text-white">⋮ (Three-dots)</strong> মেনুতে ট্যাপ করুন।
                </p>
                <p>
                  ২. <strong className="text-white">Install app</strong> অথবা{' '}
                  <strong className="text-white">Add to Home screen</strong> এ ট্যাপ করুন।
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  ইনস্টল করলে মোবাইল অ্যাপের মতো ফুল-স্ক্রিন ও দ্রুত লোড হবে।
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="game-btn game-btn-gold mt-4 w-full py-2.5 text-sm font-bold text-[#0F172A]"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}
