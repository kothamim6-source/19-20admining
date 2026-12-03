import {Download, PlusSquare, Share, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {useLanguage} from '../i18n';

export function PWAInstallButton({
  compact = false,
}: {
  compact?: boolean;
}) {
  const {L, t} = useLanguage();
  const {canNativeInstall, isInstalled, isIOS, promptInstall} = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  const [installing, setInstalling] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (canNativeInstall) {
      setInstalling(true);
      try {
        await promptInstall();
      } finally {
        setInstalling(false);
      }
      return;
    }
    setShowGuideModal(true);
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
            : canNativeInstall
            ? L('ইনস্টল', 'Install', 'इंस्टॉल')
            : L('অ্যাপ', 'App', 'ऐप')}
        </span>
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
                    {L('অ্যাপ হিসেবে ইনস্টল করুন', 'Install as App', 'ऐप के रूप में इंस्टॉल करें')}
                  </h3>
                  <p className="text-[11px] text-[#94A3B8]">
                    {L(
                      'হোম স্ক্রিনে অ্যাপ আইকন যোগ করুন',
                      'Add the app icon to your home screen',
                      'होम स्क्रीन पर ऐप आइकन जोड़ें'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={t('btn_close')}
                onClick={() => setShowGuideModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#334155] bg-[#1E293B] text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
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
                <p className="text-[11px] text-[#94A3B8]">
                  {L('৩. এরপর উপরের ', '3. Then tap ', '3. फिर ऊपर ')}{' '}
                  <strong className="text-white">Add</strong>{' '}
                  {L(
                    'বাটনে চাপলেই অ্যাপ তৈরি হয়ে যাবে।',
                    'at the top right to finish.',
                    'पर टैप करके ऐप जोड़ें।'
                  )}
                </p>
              </div>
            ) : (
              <div className="game-subpanel space-y-2 p-3.5 text-xs text-[#CBD5E1]">
                <p className="font-semibold text-[#FCD34D]">
                  {L(
                    'Android / Chrome-এ ইনস্টল করতে:',
                    'To install on Android / Chrome:',
                    'Android / Chrome पर इंस्टॉल करने के लिए:'
                  )}
                </p>
                <p>
                  {L(
                    '১. ব্রাউজারের ডান দিকের উপরের ',
                    '1. Tap the top-right ',
                    '1. ब्राउज़र के ऊपर दाईं ओर '
                  )}
                  <strong className="text-white">⋮ (Three-dots)</strong>{' '}
                  {L('মেনুতে ট্যাপ করুন।', 'menu in your browser.', 'मेनू पर टैप करें।')}
                </p>
                <p>
                  {L('২. ', '2. Tap ', '2. ')}
                  <strong className="text-white">Install app</strong>{' '}
                  {L('অথবা', 'or', 'या')}{' '}
                  <strong className="text-white">Add to Home screen</strong>{' '}
                  {L('এ ট্যাপ করুন।', '.', 'पर टैप करें।')}
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  {L(
                    'ইনস্টল করলে মোবাইল অ্যাপের মতো ফুল-স্ক্রিন ও দ্রুত লোড হবে।',
                    'Installing launches in full-screen like a native app and loads faster.',
                    'इंस्टॉल करने पर यह मोबाइल ऐप की तरह फुल-स्क्रीन और तेज़ चलेगा।'
                  )}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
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
