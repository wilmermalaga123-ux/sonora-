import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 font-medium hover:opacity-90 transition whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[42px] px-4 text-sm w-full'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>{compact ? 'Instalar' : 'Instalar app'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-200/80 dark:bg-zinc-800 text-[#111318] dark:text-[#F4F5F7] font-medium hover:opacity-85 transition whitespace-nowrap shrink-0 cursor-pointer ${
            compact ? 'min-h-[38px] px-3 text-xs' : 'min-h-[42px] px-4 text-sm w-full'
          }`}
        >
          <Download className="w-4 h-4" />
          <span>{compact ? 'Instalar' : 'Instalar en iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#14161A] border border-zinc-200 dark:border-[#23262E] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#111318] dark:text-[#F4F5F7]">
                  Instalar Sonora en iOS
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#5E6472] dark:text-[#8D94A2] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#5E6472] dark:text-[#8D94A2] leading-relaxed">
                1. Pulsa el botón <strong>Compartir</strong> en la barra de Safari.<br />
                2. Desliza y elige <strong>Agregar a pantalla de inicio</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[42px] rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
