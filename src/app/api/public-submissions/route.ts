import { createHash } from 'node:crypto';
import { isIP } from 'node:net';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type {
  BarberAppointmentRecord,
  CarwashAppointmentRecord,
  ShopOrderItemRecord,
  ShopOrderRecord,
} from '@/lib/supabase';
import type { BookedServiceDetail, CarwashExtra, ProductVariant } from '@/types';
import {
  getAsuncionIsoDate,
  getBarberTimeSlots,
  isBarberSlotOccupied,
  type BarberOccupiedSlot,
} from '@/utils/booking';

export const runtime = 'nodejs';

type JsonRecord = Record<string, unknown>;
type SubmissionKind = 'carwash' | 'barberia' | 'tienda';

interface SubmissionBody {
  kind: SubmissionKind;
  data: unknown;
  turnstileToken: string;
}

interface TurnstileResponse {
  success: boolean;
  hostname?: string;
  action?: string;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown, minLength: number, maxLength: number): value is string {
  return typeof value === 'string' && value.trim().length >= minLength && value.length <= maxLength;
}

function isOptionalText(value: unknown, maxLength: number): value is string | undefined {
  return value === undefined || (typeof value === 'string' && value.length <= maxLength);
}

function isAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100_000_000;
}

function isQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 99;
}

function getServiceIds(value: unknown, primaryServiceId: unknown): string[] | null {
  const ids = value === undefined ? [primaryServiceId] : value;
  if (
    !Array.isArray(ids) ||
    ids.length < 1 ||
    ids.length > 10 ||
    !ids.every((id) => isText(id, 1, 80)) ||
    new Set(ids).size !== ids.length ||
    ids[0] !== primaryServiceId
  ) {
    return null;
  }
  return ids;
}

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validateCarwash(data: unknown): CarwashAppointmentRecord | null {
  const serviceIds = isRecord(data) ? getServiceIds(data.service_ids, data.service_id) : null;
  const vehicleTypeId =
    isRecord(data) && isText(data.vehicle_type_id, 1, 40) ? data.vehicle_type_id : 'auto';
  if (
    !isRecord(data) ||
    !isText(data.id, 8, 24) ||
    !/^PAK-CW-\d{4,8}$/.test(data.id) ||
    !isText(data.client_name, 1, 120) ||
    !isText(data.client_phone, 6, 32) ||
    !/^[+0-9().\-\s]+$/.test(data.client_phone) ||
    !isText(data.vehicle_model, 1, 120) ||
    !isText(data.vehicle_plate, 1, 24) ||
    !isText(data.service_id, 1, 80) ||
    !serviceIds ||
    typeof data.include_engine !== 'boolean' ||
    typeof data.include_scent !== 'boolean' ||
    !isDate(data.appointment_date) ||
    (data.appointment_time !== 'A coordinar' && !isTime(data.appointment_time)) ||
    !isOptionalText(data.notes, 1000)
  ) {
    return null;
  }

  return {
    id: data.id,
    client_name: data.client_name.trim(),
    client_phone: data.client_phone.trim(),
    vehicle_type_id: vehicleTypeId,
    vehicle_model: data.vehicle_model.trim(),
    vehicle_plate: data.vehicle_plate.trim(),
    service_id: data.service_id,
    service_ids: serviceIds,
    include_engine: data.include_engine,
    include_scent: data.include_scent,
    appointment_date: data.appointment_date,
    appointment_time: data.appointment_time,
    total_price: 0,
    status: 'pendiente',
    notes: data.notes?.trim(),
  };
}

function validateBarberia(data: unknown): BarberAppointmentRecord | null {
  const serviceIds = isRecord(data) ? getServiceIds(data.service_ids, data.service_id) : null;
  if (
    !isRecord(data) ||
    !isText(data.id, 7, 24) ||
    !/^PAK-B-\d{4,8}$/.test(data.id) ||
    !isText(data.client_name, 1, 120) ||
    !isText(data.client_phone, 6, 32) ||
    !/^[+0-9().\-\s]+$/.test(data.client_phone) ||
    !isText(data.service_id, 1, 80) ||
    !serviceIds ||
    !isText(data.staff_id, 1, 80) ||
    !isDate(data.appointment_date) ||
    data.appointment_date < getAsuncionIsoDate() ||
    !isTime(data.appointment_time) ||
    !getBarberTimeSlots().includes(data.appointment_time) ||
    !isOptionalText(data.notes, 1000)
  ) {
    return null;
  }

  return {
    id: data.id,
    client_name: data.client_name.trim(),
    client_phone: data.client_phone.trim(),
    service_id: data.service_id,
    service_ids: serviceIds,
    staff_id: data.staff_id,
    appointment_date: data.appointment_date,
    appointment_time: data.appointment_time,
    price: 0,
    status: 'pendiente',
    notes: data.notes?.trim(),
  };
}

interface ValidatedOrder {
  order: Omit<ShopOrderRecord, 'created_at' | 'items'>;
  items: Omit<ShopOrderItemRecord, 'id'>[];
}

type ValidatedSubmission =
  | { kind: 'carwash'; record: CarwashAppointmentRecord }
  | { kind: 'barberia'; record: BarberAppointmentRecord }
  | { kind: 'tienda'; record: ValidatedOrder };

function validateOrder(data: unknown): ValidatedOrder | null {
  if (
    !isRecord(data) ||
    !isText(data.id, 11, 24) ||
    !/^PAK-ORD-\d{4,8}$/.test(data.id) ||
    !isText(data.client_name, 1, 120) ||
    !isText(data.client_phone, 6, 32) ||
    !/^[+0-9().\-\s]+$/.test(data.client_phone) ||
    (data.delivery_type !== 'local' && data.delivery_type !== 'envio') ||
    !isOptionalText(data.delivery_address, 300) ||
    (data.delivery_type === 'envio' && !isText(data.delivery_address, 1, 300)) ||
    !isOptionalText(data.notes, 1000) ||
    !Array.isArray(data.items) ||
    data.items.length < 1 ||
    data.items.length > 30
  ) {
    return null;
  }

  const items: Omit<ShopOrderItemRecord, 'id'>[] = [];
  for (const item of data.items) {
    if (
      !isRecord(item) ||
      !isText(item.product_id, 1, 80) ||
      (item.variant_id !== undefined && !isText(item.variant_id, 1, 80)) ||
      !isQuantity(item.quantity)
    ) {
      return null;
    }

    items.push({
      order_id: data.id,
      product_id: item.product_id,
      variant_id: typeof item.variant_id === 'string' ? item.variant_id.trim() : undefined,
      product_name: '',
      quantity: item.quantity,
      unit_price: 0,
      subtotal: 0,
    });
  }

  const deliveryAddress =
    typeof data.delivery_address === 'string' ? data.delivery_address.trim() : undefined;
  if (data.delivery_type === 'envio' && !deliveryAddress) return null;

  return {
    order: {
      id: data.id,
      client_name: data.client_name.trim(),
      client_phone: data.client_phone.trim(),
      delivery_type: data.delivery_type,
      delivery_address: deliveryAddress,
      delivery_cost: 0,
      subtotal: 0,
      total: 0,
      status: 'pendiente',
      notes: data.notes?.trim(),
    },
    items,
  };
}

function validateSubmission(submission: SubmissionBody): ValidatedSubmission | null {
  if (submission.kind === 'carwash') {
    const record = validateCarwash(submission.data);
    return record ? { kind: submission.kind, record } : null;
  }
  if (submission.kind === 'barberia') {
    const record = validateBarberia(submission.data);
    return record ? { kind: submission.kind, record } : null;
  }
  const record = validateOrder(submission.data);
  return record ? { kind: submission.kind, record } : null;
}

interface PricingResult {
  valid: boolean;
  conflict?: string;
  carwashExtras: CarwashExtra[];
  bookedServices: BookedServiceDetail[];
}

async function applyServerPricing(
  client: SupabaseClient,
  submission: ValidatedSubmission,
): Promise<PricingResult> {
  if (submission.kind === 'carwash') {
    const serviceIds = submission.record.service_ids ?? [submission.record.service_id];
    const serviceResult = await client
      .from('carwash_services')
      .select('id, name, base_price, duration_minutes')
      .in('id', serviceIds)
      .eq('is_active', true);
    if (serviceResult.error) throw serviceResult.error;
    if (!serviceResult.data || serviceResult.data.length !== serviceIds.length) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }

    const servicesById = new Map(serviceResult.data.map((service) => [service.id, service]));
    const bookedServices = serviceIds.map((serviceId) => {
      const service = servicesById.get(serviceId);
      if (!service) return null;
      return {
        serviceId,
        name: service.name,
        price: Math.round(Number(service.base_price)),
        durationMinutes: Number(service.duration_minutes),
      };
    });
    if (!bookedServices.every((service): service is BookedServiceDetail =>
      service !== null &&
      isText(service.name, 1, 120) &&
      isAmount(service.price) &&
      Number.isInteger(service.durationMinutes) &&
      service.durationMinutes >= 1
    )) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }
    const pricedServices = bookedServices;
    const selectedIds: CarwashExtra['id'][] = [
      ...(submission.record.include_engine ? ['engine' as const] : []),
      ...(submission.record.include_scent ? ['scent' as const] : []),
    ];
    let carwashExtras: CarwashExtra[] = [];
    if (selectedIds.length > 0) {
      const { data, error } = await client
        .from('carwash_extras')
        .select('id, name, description, price, is_active')
        .in('id', selectedIds);
      if (error) throw error;
      if (!data || data.length !== selectedIds.length) {
        return { valid: false, carwashExtras: [], bookedServices: [] };
      }
      carwashExtras = data.map((extra) => {
        if (extra.id !== 'engine' && extra.id !== 'scent') {
          throw new Error('The Car Wash extras catalog contains an invalid identifier.');
        }
        return {
          id: extra.id,
          name: extra.name,
          description: extra.description,
          price: Number(extra.price),
          isActive: extra.is_active,
        };
      });
      if (carwashExtras.some((extra) => !extra.isActive || !isAmount(extra.price))) {
        return { valid: false, carwashExtras: [], bookedServices: [] };
      }
    }

    const total = pricedServices.reduce((sum, service) => sum + service.price, 0)
      + carwashExtras.reduce((sum, extra) => sum + extra.price, 0);
    if (!isAmount(total)) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }
    submission.record.total_price = total;
    submission.record.service_details = pricedServices;
    return { valid: true, carwashExtras, bookedServices: pricedServices };
  }

  if (submission.kind === 'barberia') {
    const serviceIds = submission.record.service_ids ?? [submission.record.service_id];
    const [serviceResult, staffResult] = await Promise.all([
      client
        .from('barber_services')
        .select('id, name, price, duration_minutes')
        .in('id', serviceIds)
        .eq('is_active', true),
      client
        .from('barber_staff')
        .select('id')
        .eq('id', submission.record.staff_id)
        .eq('is_active', true)
        .maybeSingle(),
    ]);
    if (serviceResult.error) throw serviceResult.error;
    if (staffResult.error) throw staffResult.error;
    if (
      !serviceResult.data ||
      serviceResult.data.length !== serviceIds.length ||
      !staffResult.data
    ) return { valid: false, carwashExtras: [], bookedServices: [] };

    const servicesById = new Map(serviceResult.data.map((service) => [service.id, service]));
    const bookedServices = serviceIds.map((serviceId) => {
      const service = servicesById.get(serviceId);
      if (!service) return null;
      return {
        serviceId,
        name: service.name,
        price: Number(service.price),
        durationMinutes: Number(service.duration_minutes),
      };
    });
    if (!bookedServices.every((service): service is BookedServiceDetail =>
      service !== null &&
      isText(service.name, 1, 120) &&
      isAmount(service.price) &&
      Number.isInteger(service.durationMinutes) &&
      service.durationMinutes >= 1
    )) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }
    const pricedServices = bookedServices;
    const price = pricedServices.reduce((sum, service) => sum + service.price, 0);
    if (!isAmount(price)) return { valid: false, carwashExtras: [], bookedServices: [] };

    const requestedDuration = pricedServices.reduce((sum, service) => sum + service.durationMinutes, 0);
    const { data: activeAppointments, error: availabilityError } = await client
      .from('barber_appointments')
      .select('appointment_time, service_details')
      .eq('appointment_date', submission.record.appointment_date)
      .eq('staff_id', submission.record.staff_id)
      .in('status', ['pendiente', 'confirmado', 'en_atencion']);
    if (availabilityError) throw availabilityError;

    const occupiedSlots: BarberOccupiedSlot[] = (activeAppointments || []).map((row) => {
      const details = Array.isArray(row.service_details) ? row.service_details : [];
      const durationMinutes = details.reduce((sum, entry) => {
        if (isRecord(entry) && typeof entry.durationMinutes === 'number' && entry.durationMinutes > 0) {
          return sum + entry.durationMinutes;
        }
        return sum;
      }, 0) || 45;
      return {
        time: String(row.appointment_time),
        durationMinutes,
      };
    });

    if (isBarberSlotOccupied(submission.record.appointment_time, requestedDuration, occupiedSlots)) {
      return {
        valid: false,
        conflict: 'Ese horario ya fue reservado para ese barbero. Elegí otro horario disponible.',
        carwashExtras: [],
        bookedServices: [],
      };
    }

    submission.record.price = price;
    submission.record.service_details = pricedServices;
    return { valid: true, carwashExtras: [], bookedServices: pricedServices };
  }

  const items = submission.record.items;
  if (!items) return { valid: false, carwashExtras: [], bookedServices: [] };

  const seenItemKeys = new Set<string>();
  const productIds: string[] = [];
  for (const item of items) {
    if (!item.product_id) return { valid: false, carwashExtras: [], bookedServices: [] };
    const itemKey = `${item.product_id}::${item.variant_id || ''}`;
    if (seenItemKeys.has(itemKey)) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }
    seenItemKeys.add(itemKey);
    if (!productIds.includes(item.product_id)) {
      productIds.push(item.product_id);
    }
  }

function isMissingSchemaColumn(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    Boolean(error.message && /does not exist|schema cache/i.test(error.message))
  );
}

  const { data: productsResult, error } = await client
    .from('shop_products')
    .select('id, name, price, in_stock, variants')
    .in('id', productIds);
  let products: Array<{ id: string; name: string; price: number; in_stock: boolean; variants?: unknown }> | null =
    productsResult;
  if (error && isMissingSchemaColumn(error)) {
    const fallback = await client
      .from('shop_products')
      .select('id, name, price, in_stock')
      .in('id', productIds);
    if (fallback.error) throw fallback.error;
    products = fallback.data;
  } else if (error) {
    throw error;
  }
  if (!products || products.length !== productIds.length) {
    return { valid: false, carwashExtras: [], bookedServices: [] };
  }

  const productsById = new Map(products.map((product) => [product.id, product]));
  const pricedItems: Omit<ShopOrderItemRecord, 'id'>[] = [];
  for (const item of items) {
    const product = item.product_id ? productsById.get(item.product_id) : undefined;
    if (!product || !product.in_stock || !isText(product.name, 1, 160)) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }

    const rawVariants = Array.isArray(product.variants) ? product.variants : [];
    const parsedVariants: ProductVariant[] = rawVariants
      .filter((entry): entry is Record<string, unknown> => isRecord(entry))
      .map((entry) => ({
        id: typeof entry.id === 'string' ? entry.id.trim() : '',
        label: typeof entry.label === 'string' ? entry.label.trim() : '',
        price: Number(entry.price),
        inStock: Boolean(entry.inStock),
      }))
      .filter((entry) => entry.id.length > 0 && entry.label.length > 0 && isAmount(entry.price));

    let unitPrice = Number(product.price);
    let productName = product.name.trim();
    let variantId: string | undefined;
    let variantLabel: string | undefined;

    if (parsedVariants.length > 0) {
      const matchedVariant = item.variant_id
        ? parsedVariants.find((variant) => variant.id === item.variant_id)
        : undefined;
      if (!matchedVariant || !matchedVariant.inStock) {
        return { valid: false, carwashExtras: [], bookedServices: [] };
      }
      unitPrice = matchedVariant.price;
      variantId = matchedVariant.id;
      variantLabel = matchedVariant.label;
      productName = `${productName} (${variantLabel})`;
    } else if (item.variant_id) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }

    const subtotal = unitPrice * item.quantity;
    if (!isAmount(unitPrice) || !isAmount(subtotal)) {
      return { valid: false, carwashExtras: [], bookedServices: [] };
    }
    const itemPayload: Omit<ShopOrderItemRecord, 'id'> = {
      order_id: item.order_id,
      product_id: item.product_id,
      product_name: productName,
      quantity: item.quantity,
      unit_price: unitPrice,
      subtotal,
      ...(variantId ? { variant_id: variantId, variant_label: variantLabel } : {}),
    };
    pricedItems.push(itemPayload);
  }

  const subtotal = pricedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const deliveryCost = submission.record.order.delivery_type === 'envio' ? 15000 : 0;
  if (!isAmount(subtotal) || !isAmount(subtotal + deliveryCost)) {
    return { valid: false, carwashExtras: [], bookedServices: [] };
  }
  submission.record.items = pricedItems;
  submission.record.order.subtotal = subtotal;
  submission.record.order.delivery_cost = deliveryCost;
  submission.record.order.total = subtotal + deliveryCost;
  return { valid: true, carwashExtras: [], bookedServices: [] };
}

function getClientIp(request: Request): string | null {
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp && isIP(realIp)) return realIp;

  const forwardedIps = request.headers.get('x-forwarded-for')?.split(',').map((value) => value.trim());
  const forwardedIp = forwardedIps?.[forwardedIps.length - 1];
  if (forwardedIp && isIP(forwardedIp)) return forwardedIp;

  return process.env.NODE_ENV === 'production' ? null : '127.0.0.1';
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

async function verifyTurnstile(
  token: string,
  expectedAction: SubmissionKind,
  expectedHostname: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) throw new Error('Turnstile secret key is not configured.');

  const body = new URLSearchParams({ secret, response: token });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  let response: Response;
  try {
    response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: controller.signal,
      cache: 'no-store',
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) throw new Error(`Turnstile verification failed with status ${response.status}.`);
  const result = (await response.json()) as TurnstileResponse;
  const configuredHosts = (process.env.TURNSTILE_ALLOWED_HOSTNAMES || '')
    .split(',')
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);

  return (
    result.success === true &&
    result.action === expectedAction &&
    result.hostname?.toLowerCase() === expectedHostname.toLowerCase() &&
    (configuredHosts.length === 0 || configuredHosts.includes(result.hostname.toLowerCase()))
  );
}

function getSubmission(body: unknown): SubmissionBody | null {
  if (
    !isRecord(body) ||
    (body.kind !== 'carwash' && body.kind !== 'barberia' && body.kind !== 'tienda') ||
    !isText(body.turnstileToken, 1, 2048)
  ) {
    return null;
  }

  return {
    kind: body.kind,
    data: body.data,
    turnstileToken: body.turnstileToken,
  };
}

export async function POST(request: Request) {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return NextResponse.json({ error: 'El tipo de solicitud no es válido.' }, { status: 415 });
  }

  if (!sameOrigin(request)) {
    return NextResponse.json({ error: 'Solicitud no permitida.' }, { status: 403 });
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > 32_768) {
    return NextResponse.json({ error: 'La solicitud es demasiado grande.' }, { status: 413 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'El formato de la solicitud no es válido.' }, { status: 400 });
  }

  const submission = getSubmission(rawBody);
  if (!submission) {
    return NextResponse.json({ error: 'Completa la verificación de seguridad e inténtalo de nuevo.' }, { status: 400 });
  }

  const validated = validateSubmission(submission);
  if (!validated) {
    return NextResponse.json({ error: 'Revisa los datos del formulario e inténtalo de nuevo.' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!supabaseUrl || !serviceRoleKey || !secret) {
    console.error('Public submissions are unavailable: server-side Supabase or Turnstile configuration is missing.');
    return NextResponse.json({ error: 'El envío no está disponible en este momento.' }, { status: 503 });
  }

  const origin = request.headers.get('origin');
  const forwardedHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const expectedHostname = origin
    ? new URL(origin).hostname
    : forwardedHost?.split(',')[0].trim().split(':')[0];
  if (!expectedHostname) {
    return NextResponse.json({ error: 'No se pudo verificar el dominio de la solicitud.' }, { status: 400 });
  }

  try {
    if (!(await verifyTurnstile(submission.turnstileToken, validated.kind, expectedHostname))) {
      return NextResponse.json({ error: 'La verificación expiró o no fue válida. Inténtalo de nuevo.' }, { status: 403 });
    }
  } catch (error) {
    console.error('Turnstile verification is unavailable:', error);
    return NextResponse.json({ error: 'No se pudo completar la verificación. Inténtalo de nuevo.' }, { status: 503 });
  }

  const clientIp = getClientIp(request);
  if (!clientIp) {
    console.error('Public submission rate limiting is unavailable: trusted client IP is missing.');
    return NextResponse.json({ error: 'El envío no está disponible en este momento.' }, { status: 503 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: sectionSettings, error: sectionError } = await adminClient
    .from('business_settings')
    .select(
      'carwash_enabled, shop_enabled, barber_enabled, carwash_disabled_message, shop_disabled_message, barber_disabled_message',
    )
    .eq('id', 1)
    .maybeSingle();

  if (!sectionError && sectionSettings) {
    const disabledMap: Record<SubmissionKind, { enabled: boolean; message: string }> = {
      carwash: {
        enabled: sectionSettings.carwash_enabled !== false,
        message:
          sectionSettings.carwash_disabled_message ||
          'La sección de Car Wash se encuentra en preparación en este momento.',
      },
      tienda: {
        enabled: sectionSettings.shop_enabled !== false,
        message:
          sectionSettings.shop_disabled_message ||
          'La tienda se encuentra en preparación en este momento.',
      },
      barberia: {
        enabled: sectionSettings.barber_enabled !== false,
        message:
          sectionSettings.barber_disabled_message ||
          'La sección de Barbería se encuentra en preparación en este momento.',
      },
    };
    const currentSection = disabledMap[validated.kind];
    if (!currentSection.enabled) {
      return NextResponse.json(
        { error: currentSection.message },
        { status: 403, headers: { 'Cache-Control': 'no-store' } },
      );
    }
  }

  const ipHash = createHash('sha256').update(`${serviceRoleKey}:${clientIp}`).digest('hex');
  const { data: withinRateLimit, error: rateLimitError } = await adminClient.rpc(
    'consume_public_submission_rate_limit',
    { p_ip_hash: ipHash, p_limit: 10, p_window_seconds: 900 },
  );
  if (rateLimitError) {
    console.error('Could not apply public submission rate limit:', rateLimitError);
    return NextResponse.json({ error: 'El envío no está disponible en este momento.' }, { status: 503 });
  }
  if (withinRateLimit !== true) {
    return NextResponse.json(
      { error: 'Se alcanzó el límite de envíos. Espera 15 minutos e inténtalo de nuevo.' },
      { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } },
    );
  }

  let pricing: PricingResult;
  try {
    pricing = await applyServerPricing(adminClient, validated);
    if (!pricing.valid) {
      return NextResponse.json(
        {
          error:
            pricing.conflict ||
            'Un producto o servicio ya no está disponible. Actualiza la página e inténtalo de nuevo.',
        },
        { status: pricing.conflict ? 409 : 400 },
      );
    }
  } catch (error) {
    console.error('Could not calculate trusted public submission prices:', error);
    return NextResponse.json({ error: 'No se pudo validar el catálogo. Inténtalo de nuevo.' }, { status: 503 });
  }

  if (validated.kind === 'carwash') {
    const { error } = await adminClient.from('carwash_appointments').insert(validated.record);
    if (error) {
      console.error('Could not save public Car Wash submission:', error);
      return NextResponse.json({ error: 'No se pudo guardar la reserva.' }, { status: 500 });
    }
  } else if (validated.kind === 'barberia') {
    const { error } = await adminClient.from('barber_appointments').insert(validated.record);
    if (error) {
      console.error('Could not save public Barbería submission:', error);
      return NextResponse.json({ error: 'No se pudo guardar el turno.' }, { status: 500 });
    }
  } else {
    const { order, items } = validated.record;
    const { error: orderError } = await adminClient.from('shop_orders').insert(order);
    if (orderError) {
      console.error('Could not save public shop order:', orderError);
      return NextResponse.json({ error: 'No se pudo guardar el pedido.' }, { status: 500 });
    }

    const { error: itemsError } = await adminClient.from('shop_order_items').insert(items);
    if (itemsError) {
      console.error('Could not save public shop order items:', itemsError);
      const { error: rollbackError } = await adminClient.from('shop_orders').delete().eq('id', order.id);
      if (rollbackError) console.error('Could not roll back incomplete public shop order:', rollbackError);
      return NextResponse.json({ error: 'No se pudo guardar el pedido completo.' }, { status: 500 });
    }
  }

  return NextResponse.json(
    {
      success: true,
      data: validated.kind === 'tienda'
        ? { order: validated.record.order, items: validated.record.items }
        : validated.kind === 'carwash'
          ? {
            ...validated.record,
            included_extras: pricing.carwashExtras,
            included_services: pricing.bookedServices,
          }
          : {
            ...validated.record,
            included_services: pricing.bookedServices,
          },
    },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
