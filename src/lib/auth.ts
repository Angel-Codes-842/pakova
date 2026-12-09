import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

const LEGACY_AUTH_KEYS = ['pakova_admin_session_v1', 'pakova_admin_credentials_v1'];

export interface AdminSession {
  user: {
    id: string;
    name: string;
    email: string;
    role: 'admin';
  };
}

function toAdminSession(user: User | null): AdminSession | null {
  if (!user || user.app_metadata.role !== 'admin') return null;

  const email = user.email || '';
  return {
    user: {
      id: user.id,
      name: user.user_metadata.full_name || email,
      email,
      role: 'admin',
    },
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (typeof window !== 'undefined') {
    LEGACY_AUTH_KEYS.forEach((key) => window.localStorage.removeItem(key));
  }
  if (!supabase) return null;

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return null;

  const { data, error } = await supabase.auth.getUser(sessionData.session.access_token);
  if (error) throw error;

  return toAdminSession(data.user);
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ success: boolean; error?: string; session?: AdminSession }> {
  if (!supabase) {
    return { success: false, error: 'Supabase no está configurado para el acceso de administración.' };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { success: false, error: 'No se pudo iniciar sesión. Verificá el correo y la contraseña.' };
  }

  const session = toAdminSession(data.user);
  if (!session) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
    return { success: false, error: 'Esta cuenta no tiene permisos de administración.' };
  }

  return { success: true, session };
}

export async function logoutAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
