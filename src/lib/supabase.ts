import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  BarberService,
  BarberStaff,
  BookedServiceDetail,
  CarwashExtra,
  CarwashService,
  Product,
  ProductSpec,
  ProductVariant,
} from '@/types';
import { DEFAULT_SETTINGS, type BusinessSettings } from '@/lib/adminStore';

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

async function callAdminApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error('Iniciá sesión con una cuenta administradora de Supabase.');

  const response = await fetch('/api/admin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${data.session.access_token}`,
    },
    body: JSON.stringify({ action, ...payload }),
  });
  let result: { data?: T; error?: string };
  try {
    result = (await response.json()) as { data?: T; error?: string };
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }
  if (!response.ok) throw new Error(result.error || 'No se pudo completar la operación administrativa.');
  return result.data as T;
}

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
  service_ids?: string[];
  service_details?: BookedServiceDetail[];
  include_engine: boolean;
  include_scent: boolean;
  appointment_date: string;
  appointment_time: string;
  total_price: number;
  status: 'pendiente' | 'confirmado' | 'en_lavado' | 'listo' | 'completado' | 'cancelado';
  notes?: string;
  created_at?: string;
}

function mapCarwashExtra(row: {
  id: string;
  name: string;
  description: string;
  price: number;
  is_active: boolean;
}): CarwashExtra {
  if (row.id !== 'engine' && row.id !== 'scent') {
    throw new Error('El catálogo de adicionales de Car Wash contiene un identificador inválido.');
  }
  const price = Number(row.price);
  if (!Number.isFinite(price) || price < 0) {
    throw new Error(`El precio del adicional "${row.id}" no es válido.`);
  }
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    price,
    isActive: row.is_active,
  };
}

export interface BarberAppointmentRecord {
  id: string;
  client_name: string;
  client_phone: string;
  service_id: string;
  service_ids?: string[];
  service_details?: BookedServiceDetail[];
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
  variant_id?: string;
  variant_label?: string;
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

export async function getActiveCarwashExtras(): Promise<CarwashExtra[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('carwash_extras')
    .select('id, name, description, price, is_active')
    .eq('is_active', true)
    .order('id');
  if (error) throw error;
  return (data || []).map(mapCarwashExtra);
}

export async function getCarwashExtras(): Promise<CarwashExtra[]> {
  return callAdminApi<CarwashExtra[]>('getCarwashExtras');
}

export async function saveCarwashExtraToSupabase(extra: CarwashExtra): Promise<void> {
  await callAdminApi('saveCarwashExtra', { extra });
}

export async function saveCarwashServiceToSupabase(service: CarwashService): Promise<void> {
  await callAdminApi('saveCarwashService', { service });
}

export async function deactivateCarwashServiceInSupabase(id: string): Promise<void> {
  await callAdminApi('deactivateCarwashService', { id });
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
  await callAdminApi('saveBarberService', { service });
}

export async function deactivateBarberServiceInSupabase(id: string): Promise<void> {
  await callAdminApi('deactivateBarberService', { id });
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
  await callAdminApi('updateBarberStaffSelection', { enabled });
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
  await callAdminApi('saveBarberStaff', { staff });
}

export async function deleteBarberStaffFromSupabase(id: string): Promise<void> {
  await callAdminApi('deleteBarberStaff', { id });
}

function isMissingSchemaObject(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === '42P01' ||
    error.code === 'PGRST204' ||
    error.code === 'PGRST205' ||
    Boolean(error.message && /does not exist|schema cache/i.test(error.message))
  );
}

export async function getActiveShopProducts(): Promise<Product[]> {
  if (!supabase) throw new Error('Supabase no está configurado.');
  const { data, error } = await supabase
    .from('shop_products')
    .select('id, name, category, volume_ml, brand, price, description, image_url, in_stock, is_featured, variants, specs')
    .order('created_at', { ascending: true });
  if (error && isMissingSchemaObject(error)) {
    const fallback = await supabase
      .from('shop_products')
      .select('id, name, category, volume_ml, brand, price, description, image_url, in_stock, is_featured')
      .order('created_at', { ascending: true });
    if (fallback.error) throw fallback.error;
    return (fallback.data || []).map(mapShopProduct);
  }
  if (error) throw error;
  return (data || []).map(mapShopProduct);
}

interface ShopProductRecord {
  id: string;
  name: string;
  category: string;
  volume_ml: string | null;
  brand: string;
  price: number;
  description: string;
  image_url: string;
  in_stock: boolean;
  is_featured: boolean;
  variants?: unknown;
  specs?: unknown;
}

function mapProductVariants(raw: unknown): ProductVariant[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    .map((entry, idx) => ({
      id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : `var-${idx + 1}`,
      label: typeof entry.label === 'string' ? entry.label.trim() : '',
      price: Number(entry.price),
      inStock: Boolean(entry.inStock),
    }))
    .filter((entry) => entry.label.length > 0 && Number.isFinite(entry.price) && entry.price >= 0);
}

function mapProductSpecs(raw: unknown): ProductSpec[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    .map((entry) => ({
      label: typeof entry.label === 'string' ? entry.label.trim() : '',
      value: typeof entry.value === 'string' ? entry.value.trim() : '',
    }))
    .filter((entry) => entry.label.length > 0 && entry.value.length > 0);
}

function mapShopProduct(product: ShopProductRecord): Product {
  const variants = mapProductVariants(product.variants);
  const specs = mapProductSpecs(product.specs);
  return {
    id: product.id,
    name: product.name,
    category: product.category as Product['category'],
    volumeMl: product.volume_ml || undefined,
    brand: product.brand,
    price: Number(product.price),
    description: product.description,
    image: product.image_url,
    inStock: Boolean(product.in_stock),
    featured: Boolean(product.is_featured),
    variants: variants.length > 0 ? variants : undefined,
    specs: specs.length > 0 ? specs : undefined,
  };
}

export async function getShopProducts(): Promise<Product[]> {
  const products = await callAdminApi<ShopProductRecord[]>('getShopProducts');
  return products.map(mapShopProduct);
}

export async function saveShopProductToSupabase(product: Product): Promise<void> {
  await callAdminApi('saveShopProduct', { product });
}

export async function deleteShopProductFromSupabase(id: string): Promise<void> {
  await callAdminApi('deleteShopProduct', { id });
}

interface BusinessSettingsRecord {
  business_name: string;
  whatsapp_number: string;
  carwash_whatsapp_number?: string | null;
  address: string;
  opening_hours: string;
  about_header_title: string;
  about_header_subtitle: string;
  about_intro_title: string;
  about_intro_body: string;
  about_carwash_title: string;
  about_carwash_description: string;
  about_shop_title: string;
  about_shop_description: string;
  about_barber_title: string;
  about_barber_description: string;
  about_highlights: string[] | null;
  carwash_enabled?: boolean | null;
  shop_enabled?: boolean | null;
  barber_enabled?: boolean | null;
  carwash_disabled_message?: string | null;
  shop_disabled_message?: string | null;
  barber_disabled_message?: string | null;
}

function mapBusinessSettings(row: BusinessSettingsRecord): BusinessSettings {
  return {
    ...DEFAULT_SETTINGS,
    businessName: row.business_name || DEFAULT_SETTINGS.businessName,
    whatsappNumber: row.whatsapp_number || DEFAULT_SETTINGS.whatsappNumber,
    carwashWhatsappNumber:
      row.carwash_whatsapp_number || DEFAULT_SETTINGS.carwashWhatsappNumber,
    address: row.address || DEFAULT_SETTINGS.address,
    openingHours: row.opening_hours || DEFAULT_SETTINGS.openingHours,
    aboutHeaderTitle: row.about_header_title || DEFAULT_SETTINGS.aboutHeaderTitle,
    aboutHeaderSubtitle: row.about_header_subtitle || DEFAULT_SETTINGS.aboutHeaderSubtitle,
    aboutIntroTitle: row.about_intro_title || DEFAULT_SETTINGS.aboutIntroTitle,
    aboutIntroBody: row.about_intro_body || DEFAULT_SETTINGS.aboutIntroBody,
    aboutCarwashTitle: row.about_carwash_title || DEFAULT_SETTINGS.aboutCarwashTitle,
    aboutCarwashDescription: row.about_carwash_description || DEFAULT_SETTINGS.aboutCarwashDescription,
    aboutShopTitle: row.about_shop_title || DEFAULT_SETTINGS.aboutShopTitle,
    aboutShopDescription: row.about_shop_description || DEFAULT_SETTINGS.aboutShopDescription,
    aboutBarberTitle: row.about_barber_title || DEFAULT_SETTINGS.aboutBarberTitle,
    aboutBarberDescription: row.about_barber_description || DEFAULT_SETTINGS.aboutBarberDescription,
    aboutHighlights: Array.isArray(row.about_highlights)
      ? row.about_highlights
      : DEFAULT_SETTINGS.aboutHighlights,
    carwashEnabled:
      typeof row.carwash_enabled === 'boolean'
        ? row.carwash_enabled
        : DEFAULT_SETTINGS.carwashEnabled,
    shopEnabled:
      typeof row.shop_enabled === 'boolean'
        ? row.shop_enabled
        : DEFAULT_SETTINGS.shopEnabled,
    barberEnabled:
      typeof row.barber_enabled === 'boolean'
        ? row.barber_enabled
        : DEFAULT_SETTINGS.barberEnabled,
    carwashDisabledMessage:
      row.carwash_disabled_message || DEFAULT_SETTINGS.carwashDisabledMessage,
    shopDisabledMessage:
      row.shop_disabled_message || DEFAULT_SETTINGS.shopDisabledMessage,
    barberDisabledMessage:
      row.barber_disabled_message || DEFAULT_SETTINGS.barberDisabledMessage,
  };
}

export async function getPublicBusinessSettings(): Promise<BusinessSettings> {
  if (!supabase) return DEFAULT_SETTINGS;
  const { data, error } = await supabase
    .from('business_settings')
    .select(
      'business_name, whatsapp_number, carwash_whatsapp_number, address, opening_hours, about_header_title, about_header_subtitle, about_intro_title, about_intro_body, about_carwash_title, about_carwash_description, about_shop_title, about_shop_description, about_barber_title, about_barber_description, about_highlights, carwash_enabled, shop_enabled, barber_enabled, carwash_disabled_message, shop_disabled_message, barber_disabled_message',
    )
    .eq('id', 1)
    .maybeSingle();
  if (error) {
    if (isMissingSchemaObject(error)) {
      const fallback = await supabase
        .from('business_settings')
        .select(
          'business_name, whatsapp_number, carwash_whatsapp_number, address, opening_hours, about_header_title, about_header_subtitle, about_intro_title, about_intro_body, about_carwash_title, about_carwash_description, about_shop_title, about_shop_description, about_barber_title, about_barber_description, about_highlights',
        )
        .eq('id', 1)
        .maybeSingle();
      if (!fallback.error && fallback.data) {
        return mapBusinessSettings(fallback.data as BusinessSettingsRecord);
      }
      console.warn('Tabla business_settings aún no aplicada en Supabase; usando valores por defecto.');
      return DEFAULT_SETTINGS;
    }
    throw error;
  }
  if (!data) return DEFAULT_SETTINGS;
  return mapBusinessSettings(data as BusinessSettingsRecord);
}

export async function saveBusinessSettingsToSupabase(settings: BusinessSettings): Promise<void> {
  await callAdminApi('saveBusinessSettings', { settings });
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
      return await callAdminApi('createCarwashAppointment', { appointment: data });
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
    return callAdminApi<CarwashAppointmentRecord[]>('getCarwashAppointments');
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
    await callAdminApi('updateCarwashStatus', { id, status });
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
  await callAdminApi('deleteCarwashAppointment', { id });
}

// =============================================================================
// OPERACIONES DE BARBERÍA
// =============================================================================

export async function createBarberAppointment(
  data: Omit<BarberAppointmentRecord, 'created_at'>
): Promise<{ success: boolean; data?: BarberAppointmentRecord; error?: string }> {
  if (supabase) {
    try {
      return await callAdminApi('createBarberAppointment', { appointment: data });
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
    return callAdminApi<BarberAppointmentRecord[]>('getBarberAppointments');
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
    await callAdminApi('updateBarberStatus', { id, status });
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
  await callAdminApi('deleteBarberAppointment', { id });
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
      return await callAdminApi('createShopOrder', { order, items });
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
    return callAdminApi<ShopOrderRecord[]>('getShopOrders');
  }

  return getLocalRecords<ShopOrderRecord>('pakova_shop_orders', DEMO_SHOP_ORDER_IDS);
}

export async function updateShopOrderStatus(
  id: string,
  status: ShopOrderRecord['status']
): Promise<boolean> {
  if (supabase) {
    await callAdminApi('updateShopOrderStatus', { id, status });
    return true;
  }

  const current = getLocalRecords<ShopOrderRecord>('pakova_shop_orders', DEMO_SHOP_ORDER_IDS);
  const updated = current.map((item) => (item.id === id ? { ...item, status } : item));
  setLocal('pakova_shop_orders', updated);
  return true;
}

export async function deleteShopOrder(id: string): Promise<void> {
  await callAdminApi('deleteShopOrder', { id });
}
