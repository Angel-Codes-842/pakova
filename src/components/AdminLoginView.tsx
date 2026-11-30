'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Lock,
  KeyRound,
  Mail,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
} from 'lucide-react';
import { verifyAdminPin, loginWithCredentials } from '@/lib/auth';

interface AdminLoginViewProps {
  onLoginSuccess?: () => void;
  initialStep?: 'pin' | 'credentials';
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onLoginSuccess,
  initialStep = 'pin',
}) => {
  // Step 1: 'pin' (Filtro Secreto Inicial) -> Step 2: 'credentials' (Login Correo & ContraseÃ±a)
  const [step, setStep] = useState<'pin' | 'credentials'>(initialStep);

  // Form states
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('admin@pakova.com');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Status & feedback
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pinSuccess, setPinSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle Step 1: PIN Verification
  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!pin.trim()) {
      setErrorMessage('Por favor ingrese el cÃ³digo PIN.');
      return;
    }

    if (verifyAdminPin(pin)) {
      setPinSuccess(true);
      setTimeout(() => {
        setStep('credentials');
        setPinSuccess(false);
      }, 400);
    } else {
      setErrorMessage('CÃ³digo PIN incorrecto.');
    }
  };

  // Handle Step 2: Email & Password Login
  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const res = loginWithCredentials(email, password, rememberMe);
    if (res.success) {
      if (onLoginSuccess) onLoginSuccess();
    } else {
      setErrorMessage(res.error || 'Credenciales invÃ¡lidas.');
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
          <ArrowLeft className="icon-sm transition-transform group-hover:-translate-x-1" />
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
              Centro de AdministraciÃ³n
            </span>
          </div>
          <p className="text-xs text-gray-500 max-w-xs mx-auto">
            {step === 'pin'
              ? 'Paso 1: Ingrese el cÃ³digo PIN secreto de acceso.'
              : 'Paso 2: Inicie sesiÃ³n con su correo y contraseÃ±a de administrador.'}
          </p>
        </div>

        {/* Card Container */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#111318] border border-white/[0.1] shadow-2xl space-y-6">
          
          {/* Progress Indicator */}
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2">
              <span
                className={`icon-md rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === 'pin'
                    ? 'bg-[#20BFFF] text-[#08090B]'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {step === 'credentials' ? 'âœ“' : '1'}
              </span>
              <span className={`text-xs font-semibold ${step === 'pin' ? 'text-white' : 'text-gray-400'}`}>
                PIN RÃ¡pido
              </span>
            </div>

            <div className="w-8 h-[1px] bg-white/10" />

            <div className="flex items-center gap-2">
              <span
                className={`icon-md rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  step === 'credentials'
                    ? 'bg-[#20BFFF] text-[#08090B]'
                    : 'bg-white/5 text-gray-500 border border-white/10'
                }`}
              >
                2
              </span>
              <span className={`text-xs font-semibold ${step === 'credentials' ? 'text-white' : 'text-gray-500'}`}>
                Usuario & Clave
              </span>
            </div>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5 animate-shake">
              <AlertCircle className="icon-sm shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ================================================================= */}
          {/* PASO 1: CÃ“DIGO PIN RÃPIDO */}
          {/* ================================================================= */}
          {step === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-5 text-xs animate-in fade-in duration-200">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-[#20BFFF]">
                  <KeyRound className="icon-md" />
                </div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block">
                  CÃ³digo PIN de Seguridad
                </label>
              </div>

              <div>
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  required
                  placeholder="â€¢â€¢â€¢â€¢"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setErrorMessage(null);
                  }}
                  className={`w-full py-4 px-4 rounded-xl bg-black border text-center font-mono text-2xl tracking-[0.5em] text-white focus:outline-none transition-all ${
                    pinSuccess
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-300'
                      : 'border-white/15 focus:border-[#20BFFF]'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={pinSuccess}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 cursor-pointer"
              >
                <span>
                  {pinSuccess ? 'PIN Correcto...' : 'Continuar al Login'}
                </span>
                <ArrowRight className="icon-sm" />
              </button>

              <div className="pt-2 text-[11px] text-gray-500 text-center">
                PIN de prueba: <code className="text-[#20BFFF] font-mono">2026</code>
              </div>
            </form>
          )}

          {/* ================================================================= */}
          {/* PASO 2: LOGIN CON CORREO Y CONTRASEÃ‘A */}
          {/* ================================================================= */}
          {step === 'credentials' && (
            <form onSubmit={handleCredentialsSubmit} className="space-y-4 text-xs animate-in fade-in duration-200">
              
              <div className="flex items-center justify-between pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('pin');
                    setErrorMessage(null);
                  }}
                  className="text-[11px] text-gray-400 hover:text-white flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Volver al PIN</span>
                </button>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="icon-sm" /> PIN Validado
                </span>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1.5">
                  Correo ElectrÃ³nico o Usuario
                </label>
                <div className="relative">
                  <Mail className="icon-sm text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@pakova.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-white focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 uppercase font-semibold block mb-1.5">
                  ContraseÃ±a de Administrador
                </label>
                <div className="relative">
                  <Lock className="icon-sm text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-black border border-white/15 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-gray-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded bg-black border-white/20 text-[#20BFFF]"
                  />
                  <span>Recordar sesiÃ³n (30 dÃ­as)</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg active:scale-95 cursor-pointer"
              >
                <Lock className="icon-sm" />
                <span>Iniciar SesiÃ³n en Pakova</span>
                <ArrowRight className="icon-sm" />
              </button>

              <div className="pt-2 text-[11px] text-gray-500 text-center leading-relaxed">
                Clave inicial: <code className="text-[#20BFFF] font-mono">pakova2026</code>
              </div>
            </form>
          )}

        </div>

        {/* Security Footer */}
        <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Acceso de doble paso protegido</span>
        </div>

      </div>
    </div>
  );
};

