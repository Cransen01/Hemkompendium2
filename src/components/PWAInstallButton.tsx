import {useState} from 'react';
import {Download, Share, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'card';
}

export function PWAInstallButton({variant = 'card'}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#0ea5e9] px-4 py-2.5 text-sm font-semibold text-[#04121f] transition-colors hover:bg-[#38bdf8] ${
          variant === 'sidebar' || variant === 'card' ? 'w-full' : ''
        }`}
      >
        <Download className="h-4 w-4" />
        Installera app
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#2a3b5c] bg-[#17233b] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-[#1e2d4a] ${
            variant === 'sidebar' || variant === 'card' ? 'w-full' : ''
          }`}
        >
          <Share className="h-4 w-4" />
          Installera på iOS
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl border border-[#273654] bg-[#111a2e] p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-base font-semibold text-slate-100">
                  Installera på iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Stäng"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm leading-relaxed text-slate-300">
                <li>
                  1. Tryck på <strong className="text-slate-100">Dela</strong>-knappen i Safari.
                </li>
                <li>
                  2. Skrolla ner och välj <strong className="text-slate-100">Lägg till på hemskärmen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-[#0ea5e9] py-2.5 text-sm font-semibold text-[#04121f] hover:bg-[#38bdf8]"
              >
                Stäng
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
