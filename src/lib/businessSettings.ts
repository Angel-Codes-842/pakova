import { DEFAULT_SETTINGS, getBusinessSettings, type BusinessSettings } from '@/lib/adminStore';
import { getPublicBusinessSettings, isSupabaseConfigured } from '@/lib/supabase';

export async function loadBusinessSettings(): Promise<BusinessSettings> {
  if (isSupabaseConfigured) {
    try {
      return await getPublicBusinessSettings();
    } catch (error) {
      console.error('Error al cargar ajustes del negocio desde Supabase:', error);
      return DEFAULT_SETTINGS;
    }
  }
  return getBusinessSettings();
}
