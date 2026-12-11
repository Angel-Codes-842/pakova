import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { BarberService, BarberStaff, CarwashService } from '@/types';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey &&
  supabaseAnonKey.length > 20
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// =============================================================================
// INTERFACES Y MODELOS TIPADOS
// =============================================================================

export interface CarwashAppointmentRecord {
  id: string;
  client_name: string;
  client_phone: string;
  vehicle_type_id: string;
  vehicle_model: string;
  vehicle_plate: string;
  service_id: string;
  include_engine: boolean;
  include_scent: boolean;
  appointment_date: string;
  appointment_time: string;
  total_price: number;
  status: 'pendiente' | 'confirmado' | 'en_lavado' | 'listo' | 'completado' | 'cancelado';
  notes?: string;
  created_at?: string;
}

export interface BarberAppointmentRecord {
  id: string;
  client_name: string;
  client_phone: string;
  service_id: string;
  staff_id?: string;
  appointment_date: string;
  appointment_time: string;
  price: number;
  status: 'pendiente' | 'confirmado' | 'en_atencion' | 'completado' | 'cancelado';
  notes?: string;
  created_at?: string;
}

export interface BarberBookingSettingsRecord {
  id: 1;
  allow_client_staff_selection: boolean;
}

export interface ShopOrderItemRecord {
  id?: string;
  order_id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface ShopOrderRecord {
  id: string;
  client_name: string;
  client_phone: string;
  delivery_type: 'local' | 'envio';
  delivery_address?: string;
  delivery_cost: number;
  subtotal: number;
  total: number;
  status: 'pendiente' | 'confirmado' | 'preparando' | 'entregado' | 'cancelado';
  notes?: string;
  created_at?: string;
  items?: ShopOrderItemRecord[];
}

export async function getActiveCarwashServices(): Promise<CarwashService[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('carwash_services')
    .select('id, name, description, base_price, duration_minutes, features')
    .eq('is_active', true)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    basePrice: Number(service.base_price),
    durationMinutes: Number(service.duration_minutes),
    features: Array.isArray(service.features) ? service.features : [],
  }));
}

export async function saveCarwashServiceToSupabase(service: CarwashService): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('carwash_services').upsert({
    id: service.id,
    name: service.name,
    description: service.description,
    base_price: service.basePrice,
    duration_minutes: service.durationMinutes,
    features: service.features,
    is_active: true,
  });
  if (error) throw error;
}

export async function deactivateCarwashServiceInSupabase(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { data, error } = await client
    .from('carwash_services')
    .update({ is_active: false })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('No se encontró el servicio de Car Wash para desactivarlo.');
}

export async function getActiveBarberServices(): Promise<BarberService[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('barber_services')
    .select('id, name, description, price, duration_minutes, category')
    .eq('is_active', true)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((service) => ({
    id: service.id,
    name: service.name,
    description: service.description,
    price: Number(service.price),
    durationMinutes: Number(service.duration_minutes),
    category: service.category as BarberService['category'],
  }));
}

export async function saveBarberServiceToSupabase(service: BarberService): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('barber_services').upsert({
    id: service.id,
    name: service.name,
    description: service.description,
    price: service.price,
    duration_minutes: service.durationMinutes,
    category: service.category,
    is_active: true,
  });
  if (error) throw error;
}

export async function deactivateBarberServiceInSupabase(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { data, error } = await client
    .from('barber_services')
    .update({ is_active: false })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('No se encontró el servicio de barbería para desactivarlo.');
}

export async function getBarberBookingSettings(): Promise<BarberBookingSettingsRecord> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('barber_booking_settings')
    .select('id, allow_client_staff_selection')
    .eq('id', 1)
    .single();
  if (error) throw error;
  if (!data || typeof data.allow_client_staff_selection !== 'boolean') {
    throw new Error('Los ajustes de barbería de Supabase tienen un formato inválido.');
  }
  return {
    id: 1,
    allow_client_staff_selection: data.allow_client_staff_selection,
  };
}

export async function updateBarberStaffSelection(enabled: boolean): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client
    .from('barber_booking_settings')
    .update({
      allow_client_staff_selection: enabled,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);
  if (error) throw error;
}

export async function getActiveBarberStaff(): Promise<BarberStaff[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('barber_staff')
    .select('id, name, role, rating')
    .eq('is_active', true)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((staff) => ({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    rating: Number(staff.rating || 5),
  }));
}

export async function saveBarberStaffToSupabase(staff: BarberStaff): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('barber_staff').upsert({
    id: staff.id,
    name: staff.name,
    role: staff.role,
    rating: staff.rating,
    is_active: true,
  });
  if (error) throw error;
}

export async function deleteBarberStaffFromSupabase(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('barber_staff').delete().eq('id', id);
  if (error) throw error;
}

async function getAdminSupabaseClient(): Promise<SupabaseClient> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) {
    throw new Error('Iniciá sesión con una cuenta administradora de Supabase.');
  }
  const { data, error } = await supabase.auth.getUser(sessionData.session.access_token);
  if (error) throw error;
  if (data.user.app_metadata.role !== 'admin') {
    throw new Error('Iniciá sesión con una cuenta administradora de Supabase.');
  }
  return supabase;
}

const DEMO_CARWASH_APPOINTMENT_IDS = new Set(['PAK-CW-2041', 'PAK-CW-2042', 'PAK-CW-2043']);
const DEMO_BARBER_APPOINTMENT_IDS = new Set(['PAK-B-1089', 'PAK-B-1090', 'PAK-B-1091']);
const DEMO_SHOP_ORDER_IDS = new Set(['PAK-ORD-5012', 'PAK-ORD-5013', 'PAK-ORD-5014']);

// Helper para leer/guardar localmente cuando Supabase aún no está conectado
function getLocal<T>(key: string, initial: T): T {
  if (typeof window === 'undefined') return initial;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : initial;
  } catch {
    return initial;
  }
}

function getLocalRecords<T extends { id: string }>(key: string, demoIds: Set<string>): T[] {
  const records = getLocal<T[]>(key, []);
  const cleaned = records.filter((record) => !demoIds.has(record.id));
  if (cleaned.length !== records.length) setLocal(key, cleaned);
  return cleaned;
}

function setLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Error guardando en localStorage:', err);
  }
}

// =============================================================================
// OPERACIONES DE CAR WASH
// =============================================================================

export async function createCarwashAppointment(
  data: Omit<CarwashAppointmentRecord, 'created_at'>
): Promise<{ success: boolean; data?: CarwashAppointmentRecord; error?: string }> {
  if (supabase) {
    try {
      const { error } = await supabase.from('carwash_appointments').insert([data]);
      if (error) throw error;
      return { success: true, data: { ...data, created_at: new Date().toISOString() } };
    } catch (error) {
      console.error('Error al guardar la reserva de Car Wash en Supabase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'No se pudo guardar la reserva.',
      };
    }
  }

  const current = getLocalRecords<CarwashAppointmentRecord>(
    'pakova_carwash_appointments',
    DEMO_CARWASH_APPOINTMENT_IDS,
  );
  const record: CarwashAppointmentRecord = {
    ...data,
    created_at: new Date().toISOString(),
  };
  setLocal('pakova_carwash_appointments', [record, ...current]);
  return { success: true, data: record };
}

export async function getCarwashAppointments(): Promise<CarwashAppointmentRecord[]> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { data, error } = await client
      .from('carwash_appointments')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as CarwashAppointmentRecord[];
  }

  return getLocalRecords<CarwashAppointmentRecord>(
    'pakova_carwash_appointments',
    DEMO_CARWASH_APPOINTMENT_IDS,
  );
}

export async function updateCarwashStatus(
  id: string,
  status: CarwashAppointmentRecord['status']
): Promise<boolean> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { error } = await client
      .from('carwash_appointments')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
    return true;
  }

  const current = getLocalRecords<CarwashAppointmentRecord>(
    'pakova_carwash_appointments',
    DEMO_CARWASH_APPOINTMENT_IDS,
  );
  const updated = current.map((item) => (item.id === id ? { ...item, status } : item));
  setLocal('pakova_carwash_appointments', updated);
  return true;
}

export async function deleteCarwashAppointment(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('carwash_appointments').delete().eq('id', id);
  if (error) throw error;
}

// =============================================================================
// OPERACIONES DE BARBERÍA
// =============================================================================

export async function createBarberAppointment(
  data: Omit<BarberAppointmentRecord, 'created_at'>
): Promise<{ success: boolean; data?: BarberAppointmentRecord; error?: string }> {
  if (supabase) {
    try {
      const { error } = await supabase.from('barber_appointments').insert([data]);
      if (error) throw error;
      return { success: true, data: { ...data, created_at: new Date().toISOString() } };
    } catch (error) {
      console.error('Error al guardar el turno de barbería en Supabase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'No se pudo guardar el turno.',
      };
    }
  }

  const current = getLocalRecords<BarberAppointmentRecord>(
    'pakova_barber_appointments',
    DEMO_BARBER_APPOINTMENT_IDS,
  );
  const record: BarberAppointmentRecord = {
    ...data,
    created_at: new Date().toISOString(),
  };
  setLocal('pakova_barber_appointments', [record, ...current]);
  return { success: true, data: record };
}

export async function getBarberAppointments(): Promise<BarberAppointmentRecord[]> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { data, error } = await client
      .from('barber_appointments')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data as BarberAppointmentRecord[];
  }

  return getLocalRecords<BarberAppointmentRecord>(
    'pakova_barber_appointments',
    DEMO_BARBER_APPOINTMENT_IDS,
  );
}

export async function updateBarberStatus(
  id: string,
  status: BarberAppointmentRecord['status']
): Promise<boolean> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { error } = await client
      .from('barber_appointments')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
    return true;
  }

  const current = getLocalRecords<BarberAppointmentRecord>(
    'pakova_barber_appointments',
    DEMO_BARBER_APPOINTMENT_IDS,
  );
  const updated = current.map((item) => (item.id === id ? { ...item, status } : item));
  setLocal('pakova_barber_appointments', updated);
  return true;
}

export async function deleteBarberAppointment(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('barber_appointments').delete().eq('id', id);
  if (error) throw error;
}

// =============================================================================
// OPERACIONES DE TELEPHONE SHOP
// =============================================================================

export async function createShopOrder(
  order: Omit<ShopOrderRecord, 'created_at' | 'items'>,
  items: Omit<ShopOrderItemRecord, 'id'>[]
): Promise<{ success: boolean; data?: ShopOrderRecord; error?: string }> {
  if (supabase) {
    try {
      const { error: orderError } = await supabase.from('shop_orders').insert([order]);
      if (orderError) throw orderError;

      if (items.length > 0) {
        const itemsToInsert = items.map((item) => ({
          ...item,
          order_id: order.id,
        }));
        const { error: itemsError } = await supabase.from('shop_order_items').insert(itemsToInsert);
        if (itemsError) throw itemsError;
      }
      return {
        success: true,
        data: { ...order, created_at: new Date().toISOString(), items },
      };
    } catch (error) {
      console.error('Error al guardar el pedido en Supabase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'No se pudo guardar el pedido.',
      };
    }
  }

  const current = getLocalRecords<ShopOrderRecord>('pakova_shop_orders', DEMO_SHOP_ORDER_IDS);
  const record: ShopOrderRecord = {
    ...order,
    created_at: new Date().toISOString(),
    items: items.map((i) => ({ ...i })),
  };
  setLocal('pakova_shop_orders', [record, ...current]);
  return { success: true, data: record };
}

export async function getShopOrders(): Promise<ShopOrderRecord[]> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { data: orders, error } = await client
      .from('shop_orders')
      .select(`
          *,
          items:shop_order_items(*)
        `)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (orders || []) as ShopOrderRecord[];
  }

  return getLocalRecords<ShopOrderRecord>('pakova_shop_orders', DEMO_SHOP_ORDER_IDS);
}

export async function updateShopOrderStatus(
  id: string,
  status: ShopOrderRecord['status']
): Promise<boolean> {
  if (supabase) {
    const client = await getAdminSupabaseClient();
    const { error } = await client
      .from('shop_orders')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
    return true;
  }

  const current = getLocalRecords<ShopOrderRecord>('pakova_shop_orders', DEMO_SHOP_ORDER_IDS);
  const updated = current.map((item) => (item.id === id ? { ...item, status } : item));
  setLocal('pakova_shop_orders', updated);
  return true;
}

export async function deleteShopOrder(id: string): Promise<void> {
  const client = await getAdminSupabaseClient();
  const { error } = await client.from('shop_orders').delete().eq('id', id);
  if (error) throw error;
}
