'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, ArrowRight, X, ShieldAlert, Sparkles } from 'lucide-react';
import { getAdminSession, loginAdmin } from '@/lib/auth';

export const SecretAdminTrigger: React.FC = () => {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  // Global keyboard shortcut: Ctrl + Shift + A or Alt + P
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.shiftKey && (e.key === 'A' || e.key === 'a')) ||
          (e.altKey && (e.key === 'P' || e.key === 'p'))) {
        e.preventDefault();
        const session = getAdminSession();
        if (session) {
          router.push('/admin');
        } else {
          setIsOpen((prev) => !prev);
        }
      }
    };

    const handleCustomTrigger = () => {
      const session = getAdminSession();
      if (session) {
        router.push('/admin');
      } else {
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pakova_secret_admin_trigger', handleCustomTrigger);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pakova_secret_admin_trigger', handleCustomTrigger);
    };
  }, [router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginAdmin('admin@pakova.com', pin || '2026', true);
    if (res.success) {
      setIsOpen(false);
      setPin('');
      router.push('/admin');
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-sm bg-[#111318] border border-white/20 rounded-2xl p-6 shadow-2xl space-y-4 relative">
        <button
          onClick={() => {
            setIsOpen(false);
            setPin('');
          }}
          className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white">
            <Lock className="w-5 h-5 text-[#20BFFF]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Acceso Back-Office
            </h3>
            <p className="text-[11px] text-gray-400">
              Panel de Administración Secreto
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2">
          <div>
            <label className="text-[11px] font-semibold text-gray-400 block mb-1">
              Código de Acceso / PIN (o presiona Ingresar)
            </label>
            <input
              type="password"
              autoFocus
              value={pin}
              placeholder="••••"
              onChange={(e) => {
                setPin(e.target.value);
                setError(false);
              }}
              className={`w-full px-3 py-2.5 rounded-xl bg-black border text-center font-mono text-sm tracking-widest text-white focus:outline-none ${
                error ? 'border-red-500 animate-shake' : 'border-white/15 focus:border-[#20BFFF]'
              }`}
            />
            {error && (
              <p className="text-[10px] text-red-400 mt-1 text-center font-medium">
                PIN incorrecto. (Tip: presiona Ingresar directamente o escribe &quot;pakova&quot;)
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setPin('');
              }}
              className="px-4 py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-gray-400 text-xs font-semibold"
            >
              Cerrar
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <span>Ingresar al Panel</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        <p className="text-[10px] text-gray-500 text-center pt-2 border-t border-white/[0.05]">
          En celular: <strong>3 toques rápidos</strong> o <strong>mantener presionado 2 seg</strong> en &quot;Pakova&quot;
        </p>
      </div>
    </div>
  );
};
