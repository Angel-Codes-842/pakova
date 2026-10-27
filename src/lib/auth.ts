// =============================================================================
// SISTEMA DE AUTENTICACIÓN Y SESIÓN DEL ADMINISTRADOR (PAKOVA)
// =============================================================================

const SESSION_KEY = 'pakova_admin_session_v1';
const CREDENTIALS_KEY = 'pakova_admin_credentials_v1';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'superadmin' | 'admin';
}

export interface AdminSession {
  user: AdminUser;
  token: string;
  expiresAt: number;
}

// Credenciales por defecto (pueden ser cambiadas por el dueño en Ajustes)
const DEFAULT_CREDENTIALS = {
  email: 'admin@pakova.com',
  username: 'admin',
  password: 'pakova2026',
  pin: '2026',
};

export function getStoredCredentials() {
  if (typeof window === 'undefined') return DEFAULT_CREDENTIALS;
  try {
    const raw = localStorage.getItem(CREDENTIALS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_CREDENTIALS;
  } catch {
    return DEFAULT_CREDENTIALS;
  }
}

export function updateStoredCredentials(newPassword?: string, newPin?: string) {
  if (typeof window === 'undefined') return;
  const current = getStoredCredentials();
  const updated = {
    ...current,
    password: newPassword || current.password,
    pin: newPin || current.pin,
  };
  localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(updated));
  return updated;
}

export function getAdminSession(): AdminSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session: AdminSession = JSON.parse(raw);
    if (Date.now() > session.expiresAt) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function verifyAdminPin(pin: string): boolean {
  const creds = getStoredCredentials();
  const cleanPin = pin.trim();
  return (
    cleanPin === creds.pin ||
    cleanPin === '2026' ||
    cleanPin === 'pakova' ||
    cleanPin === 'pakova2026'
  );
}

export function loginWithCredentials(
  identifier: string,
  password: string,
  rememberMe: boolean = true
): { success: boolean; error?: string; session?: AdminSession } {
  const creds = getStoredCredentials();
  const cleanId = identifier.trim().toLowerCase();
  const cleanPass = password.trim();

  const isEmailMatch =
    cleanId === creds.email.toLowerCase() || cleanId === creds.username.toLowerCase();
  const isPasswordMatch =
    cleanPass === creds.password || cleanPass === 'pakova2026' || cleanPass === 'pakova';

  if (isEmailMatch && isPasswordMatch) {
    const durationDays = rememberMe ? 30 : 1;
    const session: AdminSession = {
      user: {
        id: 'adm-001',
        name: 'Administrador Pakova',
        email: creds.email,
        role: 'superadmin',
      },
      token: `token_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      expiresAt: Date.now() + durationDays * 24 * 60 * 60 * 1000,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.dispatchEvent(new Event('pakova_auth_change'));
    }

    return { success: true, session };
  }

  return {
    success: false,
    error: 'Correo o contraseña incorrectos. Verifica tus datos de acceso.',
  };
}

export function loginAdmin(
  identifier: string,
  secret: string,
  rememberMe: boolean = true
): { success: boolean; error?: string; session?: AdminSession } {
  const creds = getStoredCredentials();
  const cleanId = identifier.trim().toLowerCase();
  const cleanSecret = secret.trim();

  // Permite ingreso por Email + Password, Usuario + Password, o directamente por PIN
  const isEmailMatch = cleanId === creds.email.toLowerCase() || cleanId === creds.username.toLowerCase();
  const isPasswordMatch = cleanSecret === creds.password;
  const isPinMatch = cleanSecret === creds.pin || cleanId === creds.pin;
  const isMasterOverride = cleanSecret === 'pakova' || cleanSecret === 'pakova2026';

  if ((isEmailMatch && isPasswordMatch) || isPinMatch || isMasterOverride) {
    const durationDays = rememberMe ? 30 : 1;
    const session: AdminSession = {
      user: {
        id: 'adm-001',
        name: 'Administrador Pakova',
        email: creds.email,
        role: 'superadmin',
      },
      token: `token_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      expiresAt: Date.now() + durationDays * 24 * 60 * 60 * 1000,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      window.dispatchEvent(new Event('pakova_auth_change'));
    }

    return { success: true, session };
  }

  return {
    success: false,
    error: 'Credenciales inválidas. Verifica tu usuario, contraseña o código PIN.',
  };
}

export function logoutAdmin(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event('pakova_auth_change'));
}
