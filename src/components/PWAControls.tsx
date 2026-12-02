import React, { useState } from 'react';
import { Download, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'compact',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [guidePlatform, setGuidePlatform] = useState<'android' | 'ios' | null>(null);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'full'
            ? 'w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14213D] dark:bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0'
            : 'min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#14213D] dark:text-[#F8FAFC] flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isAndroid || isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setGuidePlatform(isAndroid ? 'android' : 'ios')}
          className={
            variant === 'full'
              ? 'w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#14213D] dark:bg-[#2563EB] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0'
              : 'min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#14213D] dark:text-[#F8FAFC] flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install App</span>
        </button>

        {guidePlatform && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#192234] p-6 border border-slate-200 dark:border-white/10 shadow-xl space-y-3">
              <h3 className="font-display text-lg font-bold text-[#14213D] dark:text-[#F8FAFC]">
                Install SpendWise on {guidePlatform === 'android' ? 'Android' : 'iPhone'}
              </h3>
              {guidePlatform === 'android' ? (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. Open this page in <strong>Chrome for Android</strong> (not an in-app preview).
                  <br />
                  2. Tap the <strong>⋮ menu</strong> at the top-right corner.
                  <br />
                  3. Tap <strong>Add to home screen</strong> or <strong>Install app</strong>.
                </p>
              ) : (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  1. Tap the <strong>Share</strong> button in your browser toolbar.
                  <br />
                  2. Choose <strong>Add to Home Screen</strong>.
                </p>
              )}
              <button
                type="button"
                onClick={() => setGuidePlatform(null)}
                className="w-full min-h-[44px] rounded-xl bg-[#2563EB] text-white text-sm font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Local data active</span>
    </div>
  );
};
