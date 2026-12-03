import {Download, PlusSquare, Share, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useLanguage} from '../i18n';

export function PWAInstallButton({
  compact = false,
  onNotify,
}: {
  compact?: boolean;
  onNotify?: (type: 'success' | 'warning' | 'error', text: string) => void;
}) {
  const {L, t} = useLanguage();
  const {isInstalled, isIOS, inIframe, promptInstall} = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    setInstalling(true);
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onNotify?.(
          'success',
          L(
            'অ্যাপটি সরাসরি আপনার ডিভাইসে ইনস্টল হচ্ছে!',
            'App is installing directly on your device!',
            'ऐप सीधे आपके डिवाइस पर इंस्टॉल हो रहा है!'
          )
        );
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
      if (isIOS) {
        setShowIOSModal(true);
        return;
      }
      if (inIframe) {
        onNotify?.(
          'warning',
          L(
            'প্রিভিউ ফ্রেমের ভেতরে ব্রাউজার সরাসরি ইনস্টল ব্লক করে। আপনার আসল Chrome ব্রাউজারে সাইটটি খুলে ইনস্টল বাটনে ক্লিক করলে সরাসরি ইনস্টল হবে।',
            'Browsers block direct app installation inside an embedded preview frame. Open the app directly in Chrome to install in 1 tap.',
            'ब्राउज़र एम्बेडेड प्रीव्यू फ़्रेम के अंदर सीधे इंस्टॉल को ब्लॉक करता है। 1-टैप इंस्टॉल के लिए ऐप को सीधे Chrome में खोलें।'
          )
        );
        return;
      }
      onNotify?.(
        'warning',
        L(
          'এই ব্রাউজারে সরাসরি ইনস্টল প্রম্পট এখনো সাপোর্ট করছে না। Chrome ব্রাউজারের মেনু (⋮) থেকে "Install app" চাপুন।',
          'Direct install prompt is unavailable in this browser. Use Chrome menu (⋮) -> "Install app".',
          'इस ब्राउज़र में सीधा इंस्टॉल प्रॉम्प्ट उपलब्ध नहीं है। Chrome मेनू (⋮) से "Install app" चुनें।'
        )
      );
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        disabled={installing}
        onClick={() => void handleClick()}
        title={L('সরাসরি অ্যাপ ইনস্টল করুন', 'Install App Directly', 'सीधे ऐप इंस्टॉल करें')}
        className={`game-btn game-btn-blue pwa-app-btn inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-bold text-white whitespace-nowrap ${
          compact ? 'h-9 px-2.5 text-xs' : 'h-10 px-3 text-xs sm:text-sm'
        }`}
      >
        <Download className="h-3.5 w-3.5 shrink-0 pwa-app-icon" />
        <span>
          {installing
            ? L('ইনস্টল হচ্ছে...', 'Installing...', 'इंस्टॉल हो रहा है...')
            : L('ইনস্টল', 'Install', 'इंस्टॉल')}
        </span>
      </button>

      {showIOSModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowIOSModal(false)}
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
                    {L('অ্যাপ হিসেবে ইনস্টল করুন', 'Install as App', 'ऐप के रूप में इंस्टॉल करें')}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label={t('btn_close')}
                onClick={() => setShowIOSModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="game-subpanel space-y-2.5 p-3.5 text-xs text-[#CBD5E1]">
              <p className="font-semibold text-[#FCD34D]">
                {L(
                  'iPhone / iPad (Safari)-তে ইনস্টল করতে:',
                  'To install on iPhone / iPad (Safari):',
                  'iPhone / iPad (Safari) पर इंस्टॉल करने के लिए:'
                )}
              </p>
              <div className="flex items-center gap-2.5">
                <Share className="h-4 w-4 shrink-0 text-[#38BDF8]" />
                <span>
                  {L('১. ব্রাউজারের নিচের ', '1. Tap the ', '1. ब्राउज़र के नीचे ')}{' '}
                  <strong className="text-white">Share</strong>{' '}
                  {L('বাটনে ট্যাপ করুন', 'button at the bottom', 'बटन पर टैप करें')}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <PlusSquare className="h-4 w-4 shrink-0 text-[#34D399]" />
                <span>
                  {L('২. ', '2. Select ', '2. ')}{' '}
                  <strong className="text-white">Add to Home Screen</strong>{' '}
                  {L('নির্বাচন করুন', '', 'चुनें')}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="game-btn game-btn-gold mt-4 w-full py-2.5 text-sm font-bold text-[#0F172A]"
            >
              {L('বুঝেছি', 'Got it', 'समझ गया')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function PWAInstallBanner({
  onNotify,
}: {
  onNotify?: (type: 'success' | 'warning' | 'error', text: string) => void;
}) {
  const { L, t } = useLanguage();
  const { canNativeInstall, isInstalled, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState(false);
  const [installing, setInstalling] = useState(false);

  if (isInstalled || !canNativeInstall || dismissed) return null;

  const handleInstall = async () => {
    setInstalling(true);
    try {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        onNotify?.(
          'success',
          L(
            'অ্যাপটি সরাসরি আপনার ডিভাইসে ইনস্টল হচ্ছে!',
            'App is installing directly on your device!',
            'ऐप सीधे आपके डिवाइस पर इंस्टॉल हो रहा है!'
          )
        );
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#13294B] via-[#183563] to-[#13294B] border-2 border-[#38BDF8]/65 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-lg">
      <div className="flex items-center gap-3 min-w-0">
        <img
          src="/pwa-192x192.png"
          alt="19-20 Ad mining"
          className="w-10 h-10 rounded-xl border border-[#38BDF8]/50 shrink-0"
        />
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-extrabold text-white truncate">
            {L('19-20 Ad mining ইনবিল্ট অ্যাপ', '19-20 Ad mining App', '19-20 Ad mining ऐप')}
          </p>
          <p className="text-[11px] text-[#CBD5E1] truncate">
            {L(
              '১ ক্লিকে সরাসরি আপনার ফোনে অ্যাপ হিসেবে ইনস্টল করুন',
              'Install directly on your device in 1 tap',
              '1 टैप में सीधे अपने डिवाइस पर इंस्टॉल करें'
            )}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={installing}
          onClick={() => void handleInstall()}
          className="game-btn game-btn-blue pwa-app-btn h-9 px-3 text-xs font-extrabold whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 pwa-app-icon" />
          <span>
            {installing
              ? L('ইনস্টল হচ্ছে...', 'Installing...', 'इंस्टॉल हो रहा है...')
              : L('সরাসরি ইনস্টল', 'Install App', 'सीधे इंस्टॉल')}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label={t('btn_close')}
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
