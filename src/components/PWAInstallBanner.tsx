'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showBanner, setShowBanner] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const isAppleMobile = /iPhone|iPad|iPod/i.test(userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsIOS(isAppleMobile);
    if ((isAppleMobile || isAndroid) && !isStandalone) {
      setShowBanner(true);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!dismissedRef.current && !isStandalone) {
        setShowBanner(true);
      }
    };

    const handleAppInstalled = () => {
      setShowBanner(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) {
      setShowInstructions((visible) => !visible);
      return;
    }

    const installPrompt = deferredPrompt;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === 'accepted') {
      setShowBanner(false);
    } else {
      setShowInstructions(true);
    }
  };

  if (!showBanner || dismissed) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40">
      <div className="p-3.5 rounded-xl bg-[#0e1218] border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="icon-lg rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-gray-300 shrink-0">
            <Smartphone className="icon-sm" />
          </div>
          <div>
            <h5 className="font-bold text-xs text-white">Instalar Pakova App</h5>
            <p className="text-[11px] text-gray-400">Acceso rápido a turnos y servicios</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => void handleInstallClick()}
            aria-expanded={showInstructions}
            className="px-3 py-1.5 rounded-lg bg-white text-black font-semibold text-xs flex items-center gap-1.5 transition-all hover:bg-gray-200"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{deferredPrompt ? 'Instalar' : 'Ver cómo'}</span>
          </button>
          <button
            onClick={() => {
              setShowBanner(false);
              dismissedRef.current = true;
              setDismissed(true);
            }}
            aria-label="Cerrar aviso de instalación"
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/5"
          >
            <X className="icon-sm" />
          </button>
        </div>

        {showInstructions && (
          <p className="basis-full text-xs leading-relaxed text-gray-300" aria-live="polite">
            {isIOS
              ? "En Safari, toca Compartir y elige «Añadir a pantalla de inicio»."
              : "Abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio»."}
          </p>
        )}
      </div>
    </div>
  );
};

