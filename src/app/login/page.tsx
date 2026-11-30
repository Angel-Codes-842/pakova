'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Mail, Lock } from 'lucide-react';

/**
 * Simple mock login page implementing a fast PIN overlay.
 * After entering the correct 4‑digit PIN, the full email/password
 * form is revealed. No real authentication is performed – this is
 * a UI/UX scaffold for the requested flow.
 */
export default function LoginPage() {
  const [stage, setStage] = useState<'pin' | 'credentials'>('pin');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const correctPin = '1234'; // placeholder – replace with secure logic later

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === correctPin) {
      setStage('credentials');
      setError('');
    } else {
      setError('PIN incorrecto');
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Placeholder – normally you would call your auth API here.
    alert('Login submitted (mock)');
  };

  return (
    <section className="flex min-h-screen items-center justify-center bg-[#08090B] text-[#F5F5F5]">
      <div className="w-full max-w-sm space-y-6 rounded-xl bg-[#0d1219] p-6 shadow-lg">
        {stage === 'pin' ? (
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <h2 className="text-center text-xl font-semibold">Ingrese PIN rápido</h2>
            <input
              type="password"
              maxLength={4}
              inputMode="numeric"
              pattern="[0-9]*"
              className="w-full rounded-md bg-[#111318] px-3 py-2 text-center text-2xl tracking-wider text-[#F5F5F5] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#20BFFF]"
              placeholder="••••"
              value={pin}
              onChange={e => setPin(e.target.value.replace(/\D/g, ''))}
              required
            />
            {error && <p className="text-center text-sm text-red-400">{error}</p>}
            <button
              type="submit"
              className="w-full rounded-md bg-[#20BFFF] py-2 font-medium text-[#08090B] hover:bg-[#1a9fdc]"
            >
              Continuar
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <h2 className="text-center text-xl font-semibold">Acceder con correo</h2>
            <div className="flex items-center gap-2 rounded-md bg-[#111318] px-3 py-2">
              <Mail className="h-5 w-5 text-[#20BFFF]" />
              <input
                type="email"
                className="w-full bg-transparent focus:outline-none"
                placeholder="correo@example.com"
                required
              />
            </div>
            <div className="flex items-center gap-2 rounded-md bg-[#111318] px-3 py-2">
              <Lock className="h-5 w-5 text-[#20BFFF]" />
              <input
                type="password"
                className="w-full bg-transparent focus:outline-none"
                placeholder="Contraseña"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-[#20BFFF] py-2 font-medium text-[#08090B] hover:bg-[#1a9fdc] flex items-center justify-center gap-2"
            >
              <ArrowRight className="h-4 w-4" />
              Iniciar sesión
            </button>
            <p className="text-center text-sm text-gray-400">
              <Link href="/" className="underline hover:text-white">Volver al inicio</Link>
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
