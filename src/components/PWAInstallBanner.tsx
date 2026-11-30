'use client';

import React, { useEffect, useState } from 'react';
import { Download, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!dismissed) {
        setShowBanner(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, [dismissed]);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setShowBanner(false);
    }
    setDeferredPrompt(null);
  };

  if (!showBanner || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40">
      <div className="p-3.5 rounded-xl bg-[#0e1218] border border-white/10 shadow-2xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="icon-lg rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-300 shrink-0">
            <Smartphone className="icon-sm" />
          </div>
          <div>
            <h5 className="font-bold text-xs text-white">Instalar Pakova App</h5>
            <p className="text-[11px] text-gray-400">Acceso rÃ¡pido a turnos y servicios</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleInstallClick}
            className="px-3 py-1.5 rounded-lg bg-white text-black font-semibold text-xs flex items-center gap-1.5 transition-all hover:bg-gray-200"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Instalar</span>
          </button>
          <button
            onClick={() => {
              setShowBanner(false);
              setDismissed(true);
            }}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5"
          >
            <X className="icon-sm" />
          </button>
        </div>
      </div>
    </div>
  );
};

