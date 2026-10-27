'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, KeyRound, Mail, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';
import { loginAdmin } from '@/lib/auth';

interface AdminLoginViewProps {
  onLoginSuccess?: () => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const [loginMode, setLoginMode] = useState<'pin' | 'password'>('pin');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('admin@pakova.com');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const res = loginAdmin('admin@pakova.com', pin, rememberMe);
    if (res.success) {
      if (onLoginSuccess) onLoginSuccess();
    } else {
      setErrorMessage(res.error || 'PIN incorrecto.');
    }
    setIsSubmitting(false);
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const res = loginAdmin(email, password, rememberMe);
    if (res.success) {
      if (onLoginSuccess) onLoginSuccess();
    } else {
      setErrorMessage(res.error || 'Credenciales incorrectas.');
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden selection:bg-[#20BFFF] selection:text-black">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#20BFFF]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top back button */}
      <div className="absolute top-6 left-6 z-10">
        <Link
          href="/"
          className="flex items-center gap-2 text-xs font-semibold text-[#A6A8AD] hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Volver al sitio Pakova</span>
        </Link>
      </div>

      <div className="w-full max-w-md z-10 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <span className="text-3xl font-black tracking-tight text-white uppercase">
            Pakova
          </span>
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#20BFFF]" />
            <span className="text-xs uppercase tracking-widest text-gray-400 font-bold">
              Centro de Administración
            </span>
          </div>
          <p className="text-xs text-gray-500 max-w-xs mx-auto">
            Acceso privado para la gestión de Car Wash, Telephone Shop y Pakova Barber.
          </p>
        </div>

        {/* Login Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#111318] border border-white/[0.1] shadow-2xl space-y-6">
          
          {/* Method Selector Tabs */}
          <div className="flex rounded-xl bg-black p-1 border border-white/10">
            <button
              type="button"
              onClick={() => {
                setLoginMode('pin');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 ${
                loginMode === 'pin'
                  ? 'bg-[#20BFFF] text-[#08090B] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>PIN Rápido</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLoginMode('password');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all flex items-center justify-center gap-1.5 ${
                loginMode === 'password'
                  ? 'bg-[#20BFFF] text-[#08090B] shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Usuario / Clave</span>
            </button>
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* MODE 1: PIN RÁPIDO (Ideal para móviles) */}
          {loginMode === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block mb-2 text-center">
                  Ingresa tu Código PIN de Acceso
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  required
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  className="w-full py-3.5 px-4 rounded-xl bg-black border border-white/15 text-center font-mono text-xl tracking-[0.5em] text-white focus:outline-none focus:border-[#20BFFF] transition-all"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-gray-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded bg-black border-white/20 text-[#20BFFF]"
                  />
                  <span>Recordar sesión en este dispositivo</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Ingresar al Panel de Control</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* MODE 2: EMAIL / USUARIO Y CONTRASEÑA */}
          {loginMode === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1.5">
                  Correo o Usuario
                </label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@pakova.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-white focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1.5">
                  Contraseña
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-gray-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded bg-black border-white/20 text-[#20BFFF]"
                  />
                  <span>Mantener sesión iniciada</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Iniciar Sesión</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Dev Hint Box */}
          <div className="pt-3 border-t border-white/[0.06] text-[11px] text-gray-500 text-center leading-relaxed">
            Credenciales de acceso rápido: PIN <code className="text-[#20BFFF] font-mono">2026</code> o contraseña{' '}
            <code className="text-[#20BFFF] font-mono">pakova2026</code>.
          </div>
        </div>

        {/* Security badge */}
        <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Sesión encriptada y protegida localmente</span>
        </div>
      </div>
    </div>
  );
};
