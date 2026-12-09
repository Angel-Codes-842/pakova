'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowLeft, ArrowRight, Lock, ShieldCheck } from 'lucide-react';
import { AdminSession, loginAdmin } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase';

interface AdminLoginViewProps {
  onLoginSuccess: (session: AdminSession) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await loginAdmin(email, password);
      if (result.success && result.session) {
        onLoginSuccess(result.session);
      } else {
        setErrorMessage(result.error || 'No se pudo iniciar sesión.');
      }
    } catch (error) {
      console.error('Error al iniciar sesión de administrador:', error);
      setErrorMessage('No se pudo verificar la cuenta. Intentá nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08090B] text-[#F5F5F5] flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden selection:bg-[#20BFFF] selection:text-black">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#20BFFF]/5 rounded-full blur-3xl pointer-events-none" />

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
        <div className="text-center space-y-2">
          <span className="text-3xl font-black tracking-tight text-white uppercase">Pakova</span>
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#20BFFF]" />
            <span className="text-xs uppercase tracking-widest text-gray-400 font-bold">
              Centro de Administración
            </span>
          </div>
          <p className="text-xs text-gray-500 max-w-xs mx-auto">
            Iniciá sesión con una cuenta de Supabase Auth asignada al rol de administrador.
          </p>
        </div>

        <div className="p-6 sm:p-8 rounded-3xl bg-[#111318] border border-white/[0.1] shadow-2xl space-y-6">
          {errorMessage && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5">
              <AlertCircle className="icon-sm shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {!isSupabaseConfigured ? (
            <p className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
              El acceso de administración requiere configurar las variables de Supabase en el entorno.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label htmlFor="admin-email" className="text-gray-400 uppercase font-semibold block mb-1.5">
                  Correo electrónico
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-black border border-white/15 text-white focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <div>
                <label htmlFor="admin-password" className="text-gray-400 uppercase font-semibold block mb-1.5">
                  Contraseña
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-black border border-white/15 text-white font-mono focus:outline-none focus:border-[#20BFFF]"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-xl bg-[#20BFFF] hover:bg-[#1bb0ec] disabled:opacity-50 text-[#08090B] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-lg"
              >
                <Lock className="icon-sm" />
                <span>{isSubmitting ? 'Verificando…' : 'Iniciar sesión'}</span>
                <ArrowRight className="icon-sm" />
              </button>
            </form>
          )}
        </div>

        <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Autenticación y permisos administrados por Supabase</span>
        </div>
      </div>
    </div>
  );
};
