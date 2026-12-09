'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action: string;
          theme: 'dark';
          callback: (token: string) => void;
          'expired-callback': () => void;
          'error-callback': () => void;
        }
      ) => string;
      remove: (widgetId: string) => void;
    };
  }
}

interface TurnstileFieldProps {
  action: 'carwash' | 'barberia' | 'tienda';
  onTokenChange: (token: string) => void;
}

export function TurnstileField({ action, onTokenChange }: TurnstileFieldProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  useEffect(() => {
    if (!scriptLoaded || !siteKey || !containerRef.current || !window.turnstile) return;

    const widgetId = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      action,
      theme: 'dark',
      callback: onTokenChange,
      'expired-callback': () => onTokenChange(''),
      'error-callback': () => onTokenChange(''),
    });

    return () => {
      window.turnstile?.remove(widgetId);
    };
  }, [action, onTokenChange, scriptLoaded, siteKey]);

  if (!siteKey) {
    return (
      <p role="alert" className="text-xs text-red-300">
        La verificación de seguridad no está configurada.
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setScriptLoaded(true)}
        onError={() => setScriptFailed(true)}
      />
      <div ref={containerRef} />
      {scriptFailed && (
        <p role="alert" className="text-xs text-red-300">
          No se pudo cargar la verificación. Comprueba tu conexión e inténtalo de nuevo.
        </p>
      )}
    </div>
  );
}
