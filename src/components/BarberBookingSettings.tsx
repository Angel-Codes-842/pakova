'use client';

import React, { useEffect, useState } from 'react';
import { getBarberBookingSettings, isSupabaseConfigured, supabase, updateBarberStaffSelection } from '@/lib/supabase';

interface BarberBookingSettingsProps {
  activeStaffCount: number;
}

export const BarberBookingSettings: React.FC<BarberBookingSettingsProps> = ({ activeStaffCount }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [selectionEnabled, setSelectionEnabled] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [settingsReady, setSettingsReady] = useState(false);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const loadSettings = async () => {
      try {
        const { data: sessionData, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        setIsAdmin(sessionData.session?.user.app_metadata.role === 'admin');
        const settings = await getBarberBookingSettings();
        setSelectionEnabled(settings.allow_client_staff_selection);
        setSettingsReady(true);
      } catch (error) {
        console.error('Error al cargar ajustes de barbería:', error);
        setErrorMessage(error instanceof Error ? error.message : 'No se pudieron cargar los ajustes.');
      }
    };

    void loadSettings();
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, session) => {
      setIsAdmin(session?.user.app_metadata.role === 'admin');
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setErrorMessage('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    if (data.user.app_metadata.role !== 'admin') {
      await supabase.auth.signOut();
      setErrorMessage('Esta cuenta no tiene permisos de administración en Supabase.');
      return;
    }
    setPassword('');
    setIsAdmin(true);
  };

  const handleToggle = async (enabled: boolean) => {
    setIsSaving(true);
    setErrorMessage('');
    try {
      await updateBarberStaffSelection(enabled);
      setSelectionEnabled(enabled);
    } catch (error) {
      console.error('Error al actualizar la selección de barberos:', error);
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo guardar el ajuste.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="sm:col-span-2 md:col-span-3 p-5 rounded-2xl bg-[#111318] border border-white/[0.08] space-y-3">
      <div>
        <h3 className="text-sm font-bold text-white">Selección de barbero para clientes</h3>
        <p className="text-xs text-gray-400 mt-1">
          Desactivada inicialmente. Agregá otro barbero activo para poder habilitar que los clientes elijan.
        </p>
      </div>

      {!isSupabaseConfigured ? (
        <p className="text-xs text-amber-300">
          Configurá Supabase y aplicá el esquema actualizado para administrar esta opción.
        </p>
      ) : !isAdmin ? (
        <form onSubmit={handleSignIn} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2">
          <input
            type="email"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Correo de Supabase Auth"
            aria-label="Correo de Supabase Auth"
            className="px-3 py-2 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
          />
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña de Supabase Auth"
            aria-label="Contraseña de Supabase Auth"
            className="px-3 py-2 rounded-xl bg-black border border-white/10 text-white text-xs focus:outline-none focus:border-[#F5C542]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#F5C542] text-[#08090B] text-xs font-bold"
          >
            Conectar admin
          </button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-3 text-xs text-gray-200">
            <input
              type="checkbox"
              checked={selectionEnabled}
              disabled={isSaving || !settingsReady || activeStaffCount < 2}
              onChange={(event) => void handleToggle(event.target.checked)}
              className="h-4 w-4 accent-[#F5C542]"
            />
            Permitir que clientes elijan barbero
          </label>
          {activeStaffCount < 2 && (
            <span className="text-[11px] text-gray-500">Se habilita al tener al menos dos barberos activos.</span>
          )}
          <button
            type="button"
            onClick={() => void supabase?.auth.signOut()}
            className="text-[11px] text-gray-400 hover:text-white"
          >
            Desconectar Supabase
          </button>
        </div>
      )}

      {errorMessage && (
        <p role="alert" className="text-xs text-red-400">{errorMessage}</p>
      )}
    </section>
  );
};
