import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type {
  BarberAppointmentRecord,
  CarwashAppointmentRecord,
  ShopOrderItemRecord,
  ShopOrderRecord,
} from '@/lib/supabase';
import type {
  BarberService,
  BarberStaff,
  CarwashExtra,
  CarwashService,
  Product,
  ProductSpec,
  ProductVariant,
} from '@/types';
import type { BusinessSettings } from '@/lib/adminStore';

export const runtime = 'nodejs';

type JsonRecord = Record<string, unknown>;

const carwashStatuses: CarwashAppointmentRecord['status'][] = [
  'pendiente',
  'confirmado',
  'en_lavado',
  'listo',
  'completado',
  'cancelado',
];
const barberStatuses: BarberAppointmentRecord['status'][] = [
  'pendiente',
  'confirmado',
  'en_atencion',
  'completado',
  'cancelado',
];
const shopStatuses: ShopOrderRecord['status'][] = [
  'pendiente',
  'confirmado',
  'preparando',
  'entregado',
  'cancelado',
];
const barberCategories: BarberService['category'][] = ['corte', 'barba', 'combo', 'especial'];
const productCategories: Product['category'][] = ['perfumes', 'decants', 'ropa', 'accesorios', 'cuidado'];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown, minLength: number, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length >= minLength && value.length <= maxLength;
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100_000_000;
}

function isPositiveInteger(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= max;
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isId(value: unknown): value is string {
  return isText(value, 1, 100) && /^[a-zA-Z0-9_-]+$/.test(value);
}

function validCarwashAppointment(value: unknown): value is Omit<CarwashAppointmentRecord, 'created_at'> {
  if (!isRecord(value)) return false;
  return (
    isText(value.id, 8, 24) &&
    /^PAK-CW-\d{4,8}$/.test(value.id) &&
    isText(value.client_name, 1, 120) &&
    isText(value.client_phone, 6, 32) &&
    /^[+0-9().\-\s]+$/.test(value.client_phone) &&
    isText(value.vehicle_type_id, 1, 40) &&
    isText(value.vehicle_model, 1, 120) &&
    isText(value.vehicle_plate, 1, 24) &&
    isId(value.service_id) &&
    typeof value.include_engine === 'boolean' &&
    typeof value.include_scent === 'boolean' &&
    isDate(value.appointment_date) &&
    (value.appointment_time === 'A coordinar' || isTime(value.appointment_time)) &&
    isAmount(value.total_price) &&
    typeof value.status === 'string' &&
    carwashStatuses.includes(value.status as CarwashAppointmentRecord['status']) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 1000))
  );
}

function validBarberAppointment(value: unknown): value is Omit<BarberAppointmentRecord, 'created_at'> {
  if (!isRecord(value)) return false;
  return (
    isText(value.id, 7, 24) &&
    /^PAK-B-\d{4,8}$/.test(value.id) &&
    isText(value.client_name, 1, 120) &&
    isText(value.client_phone, 6, 32) &&
    /^[+0-9().\-\s]+$/.test(value.client_phone) &&
    isId(value.service_id) &&
    (value.staff_id === undefined || isId(value.staff_id)) &&
    isDate(value.appointment_date) &&
    isTime(value.appointment_time) &&
    isAmount(value.price) &&
    typeof value.status === 'string' &&
    barberStatuses.includes(value.status as BarberAppointmentRecord['status']) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 1000))
  );
}

function validCarwashService(value: unknown): value is CarwashService {
  return (
    isRecord(value) &&
    isId(value.id) &&
    isText(value.name, 1, 120) &&
    isText(value.description, 1, 1000) &&
    isAmount(value.basePrice) &&
    isPositiveInteger(value.durationMinutes, 1440) &&
    Array.isArray(value.features) &&
    value.features.length <= 20 &&
    value.features.every((feature) => isText(feature, 1, 160))
  );
}

function validCarwashExtra(value: unknown): value is CarwashExtra {
  return (
    isRecord(value) &&
    (value.id === 'engine' || value.id === 'scent') &&
    isText(value.name, 1, 120) &&
    isText(value.description, 0, 500) &&
    isAmount(value.price) &&
    Number.isInteger(value.price) &&
    typeof value.isActive === 'boolean'
  );
}

function validBarberService(value: unknown): value is BarberService {
  return (
    isRecord(value) &&
    isId(value.id) &&
    isText(value.name, 1, 120) &&
    isText(value.description, 1, 1000) &&
    isAmount(value.price) &&
    isPositiveInteger(value.durationMinutes, 1440) &&
    typeof value.category === 'string' &&
    barberCategories.includes(value.category as BarberService['category'])
  );
}

function validBarberStaff(value: unknown): value is BarberStaff {
  return (
    isRecord(value) &&
    isId(value.id) &&
    isText(value.name, 1, 120) &&
    isText(value.role, 1, 160) &&
    isAmount(value.rating)
  );
}

function validProductVariants(value: unknown): value is ProductVariant[] {
  if (!Array.isArray(value) || value.length > 20) return false;
  const ids = new Set<string>();
  const labels = new Set<string>();
  for (const item of value) {
    if (
      !isRecord(item) ||
      !isId(item.id) ||
      !isText(item.label, 1, 40) ||
      !isAmount(item.price) ||
      typeof item.inStock !== 'boolean'
    ) {
      return false;
    }
    const normalizedLabel = item.label.trim().toLowerCase();
    if (ids.has(item.id) || labels.has(normalizedLabel)) return false;
    ids.add(item.id);
    labels.add(normalizedLabel);
  }
  return true;
}

function validProductSpecs(value: unknown): value is ProductSpec[] {
  return (
    Array.isArray(value) &&
    value.length <= 20 &&
    value.every(
      (item) =>
        isRecord(item) &&
        isText(item.label, 1, 60) &&
        isText(item.value, 1, 240),
    )
  );
}

function validShopProduct(value: unknown): value is Product {
  return (
    isRecord(value) &&
    isId(value.id) &&
    isText(value.name, 1, 160) &&
    typeof value.category === 'string' &&
    productCategories.includes(value.category as Product['category']) &&
    isText(value.brand, 1, 120) &&
    isAmount(value.price) &&
    isText(value.description, 1, 2000) &&
    isText(value.image, 1, 2048) &&
    typeof value.inStock === 'boolean' &&
    (value.featured === undefined || typeof value.featured === 'boolean') &&
    (value.volumeMl === undefined || isText(value.volumeMl, 1, 40)) &&
    (value.variants === undefined || validProductVariants(value.variants)) &&
    (value.specs === undefined || validProductSpecs(value.specs))
  );
}

function validShopOrder(value: unknown): value is Omit<ShopOrderRecord, 'created_at' | 'items'> {
  if (!isRecord(value)) return false;
  return (
    isText(value.id, 11, 24) &&
    /^PAK-ORD-\d{4,8}$/.test(value.id) &&
    isText(value.client_name, 1, 120) &&
    isText(value.client_phone, 6, 32) &&
    /^[+0-9().\-\s]+$/.test(value.client_phone) &&
    (value.delivery_type === 'local' || value.delivery_type === 'envio') &&
    (value.delivery_address === undefined || isText(value.delivery_address, 1, 300)) &&
    isAmount(value.delivery_cost) &&
    isAmount(value.subtotal) &&
    isAmount(value.total) &&
    typeof value.status === 'string' &&
    shopStatuses.includes(value.status as ShopOrderRecord['status']) &&
    (value.notes === undefined || (typeof value.notes === 'string' && value.notes.length <= 1000))
  );
}

function validShopOrderItems(value: unknown): value is Omit<ShopOrderItemRecord, 'id'>[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= 30 &&
    value.every(
      (item) =>
        isRecord(item) &&
        isId(item.product_id) &&
        (item.variant_id === undefined || isText(item.variant_id, 1, 80)) &&
        (item.variant_label === undefined || isText(item.variant_label, 1, 40)) &&
        isText(item.product_name, 1, 160) &&
        isPositiveInteger(item.quantity, 99) &&
        isAmount(item.unit_price) &&
        isAmount(item.subtotal),
    )
  );
}

function validBusinessSettings(value: unknown): value is BusinessSettings {
  return (
    isRecord(value) &&
    isText(value.businessName, 1, 120) &&
    isText(value.whatsappNumber, 6, 32) &&
    /^[+0-9().\-\s]+$/.test(value.whatsappNumber) &&
    isText(value.carwashWhatsappNumber, 6, 32) &&
    /^[+0-9().\-\s]+$/.test(value.carwashWhatsappNumber) &&
    isText(value.address, 1, 300) &&
    isText(value.openingHours, 1, 200) &&
    isText(value.aboutHeaderTitle, 1, 160) &&
    isText(value.aboutHeaderSubtitle, 1, 240) &&
    isText(value.aboutIntroTitle, 1, 200) &&
    isText(value.aboutIntroBody, 1, 2000) &&
    isText(value.aboutCarwashTitle, 1, 120) &&
    isText(value.aboutCarwashDescription, 1, 500) &&
    isText(value.aboutShopTitle, 1, 120) &&
    isText(value.aboutShopDescription, 1, 500) &&
    isText(value.aboutBarberTitle, 1, 120) &&
    isText(value.aboutBarberDescription, 1, 500) &&
    Array.isArray(value.aboutHighlights) &&
    value.aboutHighlights.length <= 10 &&
    value.aboutHighlights.every((item) => isText(item, 1, 300)) &&
    typeof value.carwashEnabled === 'boolean' &&
    typeof value.shopEnabled === 'boolean' &&
    typeof value.barberEnabled === 'boolean' &&
    isText(value.carwashDisabledMessage, 1, 500) &&
    isText(value.shopDisabledMessage, 1, 500) &&
    isText(value.barberDisabledMessage, 1, 500)
  );
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;

  const requestHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!requestHost) return false;

  try {
    return new URL(origin).host.toLowerCase() === requestHost.split(',')[0].trim().toLowerCase();
  } catch {
    return false;
  }
}

function invalidRequest(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

function databaseFailure(message: string, error: unknown) {
  console.error(message, error);
  return invalidRequest('No se pudo completar la operación. Inténtalo de nuevo.', 500);
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return invalidRequest('El tipo de solicitud no es válido.', 415);
  }
  if (!sameOrigin(request)) return invalidRequest('Solicitud no permitida.', 403);

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 65_536) return invalidRequest('La solicitud es demasiado grande.', 413);

  const authorization = request.headers.get('authorization') || '';
  const tokenMatch = authorization.match(/^Bearer\s+([A-Za-z0-9._-]+)$/);
  if (!tokenMatch) return invalidRequest('Debes iniciar sesión como administrador.', 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidRequest('El formato de la solicitud no es válido.');
  }
  if (!isRecord(body) || !isText(body.action, 1, 80)) {
    return invalidRequest('La operación solicitada no es válida.');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.error('Admin API unavailable: Supabase public configuration is missing on the server.');
    return invalidRequest('El servicio administrativo no está configurado.', 503);
  }

  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${tokenMatch[1]}` } },
  });

  let isAdmin = false;
  try {
    const { data, error } = await client.auth.getUser(tokenMatch[1]);
    if (error || !data.user) return invalidRequest('La sesión no es válida.', 401);
    isAdmin = data.user.app_metadata.role === 'admin';
  } catch (error) {
    return databaseFailure('Could not validate admin session:', error);
  }
  if (!isAdmin) {
    return invalidRequest('Esta cuenta no tiene permisos de administración.', 403);
  }

  const input = (key: string) => body[key];

  try {
    switch (body.action) {
      case 'getCarwashAppointments': {
        const { data, error } = await client
          .from('carwash_appointments')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) return databaseFailure('Could not load Car Wash appointments:', error);
        return NextResponse.json({ data: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'createCarwashAppointment': {
        const appointment = input('appointment');
        if (!validCarwashAppointment(appointment)) return invalidRequest('Los datos del turno no son válidos.');
        const { error } = await client.from('carwash_appointments').insert(appointment);
        if (error) return databaseFailure('Could not create Car Wash appointment:', error);
        return NextResponse.json({ data: { success: true } }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
      }
      case 'updateCarwashStatus': {
        const id = input('id');
        const status = input('status');
        if (!isId(id) || typeof status !== 'string' || !carwashStatuses.includes(status as CarwashAppointmentRecord['status'])) {
          return invalidRequest('El turno o su estado no son válidos.');
        }
        const { data, error } = await client
          .from('carwash_appointments')
          .update({ status })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not update Car Wash appointment:', error);
        if (!data) return invalidRequest('No se encontró el turno.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deleteCarwashAppointment': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del turno no es válido.');
        const { data, error } = await client
          .from('carwash_appointments')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not delete Car Wash appointment:', error);
        if (!data) return invalidRequest('No se encontró el turno.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'getBarberAppointments': {
        const { data, error } = await client
          .from('barber_appointments')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) return databaseFailure('Could not load Barbería appointments:', error);
        return NextResponse.json({ data: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'createBarberAppointment': {
        const appointment = input('appointment');
        if (!validBarberAppointment(appointment)) return invalidRequest('Los datos del turno no son válidos.');
        const { error } = await client.from('barber_appointments').insert(appointment);
        if (error) return databaseFailure('Could not create Barbería appointment:', error);
        return NextResponse.json({ data: { success: true } }, { status: 201, headers: { 'Cache-Control': 'no-store' } });
      }
      case 'updateBarberStatus': {
        const id = input('id');
        const status = input('status');
        if (!isId(id) || typeof status !== 'string' || !barberStatuses.includes(status as BarberAppointmentRecord['status'])) {
          return invalidRequest('El turno o su estado no son válidos.');
        }
        const { data, error } = await client
          .from('barber_appointments')
          .update({ status })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not update Barbería appointment:', error);
        if (!data) return invalidRequest('No se encontró el turno.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deleteBarberAppointment': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del turno no es válido.');
        const { data, error } = await client
          .from('barber_appointments')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not delete Barbería appointment:', error);
        if (!data) return invalidRequest('No se encontró el turno.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'getShopOrders': {
        const { data, error } = await client
          .from('shop_orders')
          .select('*, items:shop_order_items(*)')
          .order('created_at', { ascending: false });
        if (error) return databaseFailure('Could not load shop orders:', error);
        return NextResponse.json({ data: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'updateShopOrderStatus': {
        const id = input('id');
        const status = input('status');
        if (!isId(id) || typeof status !== 'string' || !shopStatuses.includes(status as ShopOrderRecord['status'])) {
          return invalidRequest('El pedido o su estado no son válidos.');
        }
        const { data, error } = await client
          .from('shop_orders')
          .update({ status })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not update shop order:', error);
        if (!data) return invalidRequest('No se encontró el pedido.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deleteShopOrder': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del pedido no es válido.');
        const { data, error } = await client
          .from('shop_orders')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not delete shop order:', error);
        if (!data) return invalidRequest('No se encontró el pedido.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'saveCarwashService': {
        const service = input('service');
        if (!validCarwashService(service)) return invalidRequest('Los datos del servicio no son válidos.');
        const { error } = await client.from('carwash_services').upsert({
          id: service.id,
          name: service.name.trim(),
          description: service.description.trim(),
          base_price: service.basePrice,
          duration_minutes: service.durationMinutes,
          features: service.features,
          is_active: true,
        });
        if (error) return databaseFailure('Could not save Car Wash service:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deactivateCarwashService': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del servicio no es válido.');
        const { data, error } = await client
          .from('carwash_services')
          .update({ is_active: false })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not deactivate Car Wash service:', error);
        if (!data) return invalidRequest('No se encontró el servicio de Car Wash.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'getCarwashExtras': {
        const { data, error } = await client
          .from('carwash_extras')
          .select('id, name, description, price, is_active')
          .order('id');
        if (error) return databaseFailure('Could not load Car Wash extras:', error);
        const extras = (data || []).map((extra) => ({
          id: extra.id,
          name: extra.name,
          description: extra.description,
          price: Number(extra.price),
          isActive: extra.is_active,
        }));
        return NextResponse.json({ data: extras }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'saveCarwashExtra': {
        const extra = input('extra');
        if (!validCarwashExtra(extra)) return invalidRequest('Los datos del adicional no son válidos.');
        const { error } = await client.from('carwash_extras').upsert({
          id: extra.id,
          name: extra.name.trim(),
          description: extra.description.trim(),
          price: extra.price,
          is_active: extra.isActive,
        });
        if (error) return databaseFailure('Could not save Car Wash extra:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'saveBarberService': {
        const service = input('service');
        if (!validBarberService(service)) return invalidRequest('Los datos del servicio no son válidos.');
        const { error } = await client.from('barber_services').upsert({
          id: service.id,
          name: service.name.trim(),
          description: service.description.trim(),
          price: service.price,
          duration_minutes: service.durationMinutes,
          category: service.category,
          is_active: true,
        });
        if (error) return databaseFailure('Could not save Barbería service:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deactivateBarberService': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del servicio no es válido.');
        const { data, error } = await client
          .from('barber_services')
          .update({ is_active: false })
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not deactivate Barbería service:', error);
        if (!data) return invalidRequest('No se encontró el servicio de barbería.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'updateBarberStaffSelection': {
        const enabled = input('enabled');
        if (typeof enabled !== 'boolean') return invalidRequest('El ajuste de barbería no es válido.');
        const { data, error } = await client
          .from('barber_booking_settings')
          .update({ allow_client_staff_selection: enabled, updated_at: new Date().toISOString() })
          .eq('id', 1)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not update Barbería settings:', error);
        if (!data) return invalidRequest('No se encontraron los ajustes de barbería.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'saveBarberStaff': {
        const staff = input('staff');
        if (!validBarberStaff(staff)) return invalidRequest('Los datos del barbero no son válidos.');
        const { error } = await client.from('barber_staff').upsert({
          id: staff.id,
          name: staff.name.trim(),
          role: staff.role.trim(),
          rating: staff.rating,
          is_active: true,
        });
        if (error) return databaseFailure('Could not save barber staff:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deleteBarberStaff': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del barbero no es válido.');
        const { data, error } = await client
          .from('barber_staff')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not delete barber staff:', error);
        if (!data) return invalidRequest('No se encontró el barbero.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'saveShopProduct': {
        const product = input('product');
        if (!validShopProduct(product)) return invalidRequest('Los datos del producto no son válidos.');
        const normalizedVariants = (product.variants || []).map((variant) => ({
          id: variant.id.trim(),
          label: variant.label.trim(),
          price: variant.price,
          inStock: variant.inStock,
        }));
        const normalizedSpecs = (product.specs || []).map((spec) => ({
          label: spec.label.trim(),
          value: spec.value.trim(),
        }));
        const hasVariants = normalizedVariants.length > 0;
        const availableVariants = normalizedVariants.filter((variant) => variant.inStock);
        const pricePool = availableVariants.length > 0 ? availableVariants : normalizedVariants;
        const summaryPrice = hasVariants
          ? Math.min(...pricePool.map((variant) => variant.price))
          : product.price;
        const summaryVolume = hasVariants
          ? (product.volumeMl?.trim() || normalizedVariants.map((variant) => variant.label).join(' / ').slice(0, 40))
          : (product.volumeMl?.trim() || null);
        const summaryInStock = hasVariants ? availableVariants.length > 0 : product.inStock;

        const basePayload = {
          id: product.id,
          name: product.name.trim(),
          category: product.category,
          volume_ml: summaryVolume,
          brand: product.brand.trim(),
          price: summaryPrice,
          description: product.description.trim(),
          image_url: product.image.trim(),
          in_stock: summaryInStock,
          is_featured: product.featured === true,
        };

        const { error } = await client.from('shop_products').upsert({
          ...basePayload,
          variants: normalizedVariants,
          specs: normalizedSpecs,
        });
        if (error && (error.code === '42703' || error.code === 'PGRST204' || /does not exist|schema cache/i.test(error.message || ''))) {
          if (normalizedVariants.length > 0 || normalizedSpecs.length > 0) {
            return invalidRequest(
              'Falta aplicar la migración 20261216120000 en Supabase para guardar variantes por ml y especificaciones.',
              400,
            );
          }
          const fallback = await client.from('shop_products').upsert(basePayload);
          if (fallback.error) return databaseFailure('Could not save shop product:', fallback.error);
          return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
        }
        if (error) return databaseFailure('Could not save shop product:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'deleteShopProduct': {
        const id = input('id');
        if (!isId(id)) return invalidRequest('El identificador del producto no es válido.');
        const { data, error } = await client
          .from('shop_products')
          .delete()
          .eq('id', id)
          .select('id')
          .maybeSingle();
        if (error) return databaseFailure('Could not delete shop product:', error);
        if (!data) return invalidRequest('No se encontró el producto.', 404);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'getShopProducts': {
        const { data, error } = await client
          .from('shop_products')
          .select('id, name, category, volume_ml, brand, price, description, image_url, in_stock, is_featured, variants, specs')
          .order('created_at', { ascending: true });
        if (error && (error.code === '42703' || error.code === 'PGRST204' || /does not exist|schema cache/i.test(error.message || ''))) {
          const fallback = await client
            .from('shop_products')
            .select('id, name, category, volume_ml, brand, price, description, image_url, in_stock, is_featured')
            .order('created_at', { ascending: true });
          if (fallback.error) return databaseFailure('Could not load shop products:', fallback.error);
          return NextResponse.json({ data: fallback.data || [] }, { headers: { 'Cache-Control': 'no-store' } });
        }
        if (error) return databaseFailure('Could not load shop products:', error);
        return NextResponse.json({ data: data || [] }, { headers: { 'Cache-Control': 'no-store' } });
      }
      case 'createShopOrder': {
        const order = input('order');
        const items = input('items');
        if (!validShopOrder(order) || !validShopOrderItems(items)) {
          return invalidRequest('Los datos del pedido no son válidos.');
        }
        const { error: orderError } = await client.from('shop_orders').insert(order);
        if (orderError) return databaseFailure('Could not create shop order:', orderError);
        const orderItems = items.map((item) => ({ ...item, order_id: order.id }));
        const { error: itemsError } = await client.from('shop_order_items').insert(orderItems);
        if (itemsError) {
          console.error('Could not save shop order items:', itemsError);
          const { error: rollbackError } = await client.from('shop_orders').delete().eq('id', order.id);
          if (rollbackError) console.error('Could not roll back incomplete shop order:', rollbackError);
          return invalidRequest('No se pudo guardar el pedido completo.', 500);
        }
        return NextResponse.json(
          { data: { success: true, data: { ...order, created_at: new Date().toISOString(), items: orderItems } } },
          { status: 201, headers: { 'Cache-Control': 'no-store' } },
        );
      }
      case 'saveBusinessSettings': {
        const settings = input('settings');
        if (!validBusinessSettings(settings)) {
          return invalidRequest('Los ajustes del negocio no son válidos.');
        }
        const baseSettingsPayload = {
          id: 1,
          business_name: settings.businessName.trim(),
          whatsapp_number: settings.whatsappNumber.trim(),
          carwash_whatsapp_number: settings.carwashWhatsappNumber.trim(),
          address: settings.address.trim(),
          opening_hours: settings.openingHours.trim(),
          about_header_title: settings.aboutHeaderTitle.trim(),
          about_header_subtitle: settings.aboutHeaderSubtitle.trim(),
          about_intro_title: settings.aboutIntroTitle.trim(),
          about_intro_body: settings.aboutIntroBody.trim(),
          about_carwash_title: settings.aboutCarwashTitle.trim(),
          about_carwash_description: settings.aboutCarwashDescription.trim(),
          about_shop_title: settings.aboutShopTitle.trim(),
          about_shop_description: settings.aboutShopDescription.trim(),
          about_barber_title: settings.aboutBarberTitle.trim(),
          about_barber_description: settings.aboutBarberDescription.trim(),
          about_highlights: settings.aboutHighlights.map((item) => item.trim()),
          updated_at: new Date().toISOString(),
        };
        const { error } = await client.from('business_settings').upsert({
          ...baseSettingsPayload,
          carwash_enabled: settings.carwashEnabled,
          shop_enabled: settings.shopEnabled,
          barber_enabled: settings.barberEnabled,
          carwash_disabled_message: settings.carwashDisabledMessage.trim(),
          shop_disabled_message: settings.shopDisabledMessage.trim(),
          barber_disabled_message: settings.barberDisabledMessage.trim(),
        });
        if (error && (error.code === '42703' || error.code === 'PGRST204' || /does not exist|schema cache/i.test(error.message || ''))) {
          if (!settings.carwashEnabled || !settings.shopEnabled || !settings.barberEnabled) {
            return invalidRequest(
              'Falta aplicar la migración 20261217110000_section_availability.sql en Supabase para deshabilitar secciones.',
              400,
            );
          }
          const fallback = await client.from('business_settings').upsert(baseSettingsPayload);
          if (fallback.error) return databaseFailure('Could not save business settings:', fallback.error);
          return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
        }
        if (error) return databaseFailure('Could not save business settings:', error);
        return NextResponse.json({ data: true }, { headers: { 'Cache-Control': 'no-store' } });
      }
      default:
        return invalidRequest('La operación solicitada no existe.', 404);
    }
  } catch (error) {
    return databaseFailure('Unexpected admin API failure:', error);
  }
}
