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

function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTime(value: unknown): value is string {
  return typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function validateCarwash(data: unknown): CarwashAppointmentRecord | null {
  if (
    !isRecord(data) ||
    !isText(data.id, 8, 24) ||
    !/^PAK-CW-\d{4,8}$/.test(data.id) ||
    !isText(data.client_name, 1, 120) ||
    !isText(data.client_phone, 6, 32) ||
    !/^[+0-9().\-\s]+$/.test(data.client_phone) ||
    !isText(data.vehicle_type_id, 1, 40) ||
    !isText(data.vehicle_model, 1, 120) ||
    !isText(data.vehicle_plate, 1, 24) ||
    !isText(data.service_id, 1, 80) ||
    typeof data.include_engine !== 'boolean' ||
    typeof data.include_scent !== 'boolean' ||
    !isDate(data.appointment_date) ||
    !isTime(data.appointment_time) ||
    !isOptionalText(data.notes, 1000)
  ) {
    return null;
  }

  return {
    id: data.id,
    client_name: data.client_name.trim(),
    client_phone: data.client_phone.trim(),
    vehicle_type_id: data.vehicle_type_id,
    vehicle_model: data.vehicle_model.trim(),
    vehicle_plate: data.vehicle_plate.trim(),
    service_id: data.service_id,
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
  if (
    !isRecord(data) ||
    !isText(data.id, 7, 24) ||
    !/^PAK-B-\d{4,8}$/.test(data.id) ||
    !isText(data.client_name, 1, 120) ||
    !isText(data.client_phone, 6, 32) ||
    !/^[+0-9().\-\s]+$/.test(data.client_phone) ||
    !isText(data.service_id, 1, 80) ||
    !isText(data.staff_id, 1, 80) ||
    !isDate(data.appointment_date) ||
    !isTime(data.appointment_time) ||
    !isOptionalText(data.notes, 1000)
  ) {
    return null;
  }

  return {
    id: data.id,
    client_name: data.client_name.trim(),
    client_phone: data.client_phone.trim(),
    service_id: data.service_id,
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
      !isQuantity(item.quantity)
    ) {
      return null;
    }

    items.push({
      order_id: data.id,
      product_id: item.product_id,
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

async function applyServerPricing(
  client: SupabaseClient,
  submission: ValidatedSubmission,
): Promise<boolean> {
  if (submission.kind === 'carwash') {
    const [serviceResult, vehicleResult] = await Promise.all([
      client
        .from('carwash_services')
        .select('base_price')
        .eq('id', submission.record.service_id)
        .eq('is_active', true)
        .maybeSingle(),
      client
        .from('carwash_vehicle_types')
        .select('surcharge_multiplier')
        .eq('id', submission.record.vehicle_type_id)
        .maybeSingle(),
    ]);
    if (serviceResult.error) throw serviceResult.error;
    if (vehicleResult.error) throw vehicleResult.error;
    if (!serviceResult.data || !vehicleResult.data) return false;

    const basePrice = Number(serviceResult.data.base_price);
    const multiplier = Number(vehicleResult.data.surcharge_multiplier);
    const total = Math.round(basePrice * multiplier)
      + (submission.record.include_engine ? 35000 : 0)
      + (submission.record.include_scent ? 15000 : 0);
    if (!isAmount(basePrice) || !isAmount(multiplier) || !isAmount(total)) return false;
    submission.record.total_price = total;
    return true;
  }

  if (submission.kind === 'barberia') {
    const [serviceResult, staffResult] = await Promise.all([
      client
        .from('barber_services')
        .select('price')
        .eq('id', submission.record.service_id)
        .eq('is_active', true)
        .maybeSingle(),
      client
        .from('barber_staff')
        .select('id')
        .eq('id', submission.record.staff_id)
        .eq('is_active', true)
        .maybeSingle(),
    ]);
    if (serviceResult.error) throw serviceResult.error;
    if (staffResult.error) throw staffResult.error;
    if (!serviceResult.data || !staffResult.data) return false;

    const price = Number(serviceResult.data.price);
    if (!isAmount(price)) return false;
    submission.record.price = price;
    return true;
  }

  const items = submission.record.items;
  if (!items) return false;
  const productIds = [...new Set(items.map((item) => item.product_id).filter(
    (id): id is string => typeof id === 'string',
  ))];
  if (productIds.length !== items.length) return false;

  const { data: products, error } = await client
    .from('shop_products')
    .select('id, name, price')
    .in('id', productIds)
    .eq('in_stock', true);
  if (error) throw error;
  if (!products || products.length !== productIds.length) return false;

  const productsById = new Map(products.map((product) => [product.id, product]));
  const pricedItems: Omit<ShopOrderItemRecord, 'id'>[] = [];
  for (const item of items) {
    const product = item.product_id ? productsById.get(item.product_id) : undefined;
    if (!product) return false;
    const unitPrice = Number(product.price);
    const subtotal = unitPrice * item.quantity;
    if (!isText(product.name, 1, 160) || !isAmount(unitPrice) || !isAmount(subtotal)) return false;
    pricedItems.push({
      ...item,
      product_name: product.name.trim(),
      unit_price: unitPrice,
      subtotal,
    });
  }

  const subtotal = pricedItems.reduce((sum, item) => sum + item.subtotal, 0);
  const deliveryCost = submission.record.order.delivery_type === 'envio' ? 15000 : 0;
  if (!isAmount(subtotal) || !isAmount(subtotal + deliveryCost)) return false;
  submission.record.items = pricedItems;
  submission.record.order.subtotal = subtotal;
  submission.record.order.delivery_cost = deliveryCost;
  submission.record.order.total = subtotal + deliveryCost;
  return true;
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

  try {
    if (!(await applyServerPricing(adminClient, validated))) {
      return NextResponse.json(
        { error: 'Un producto o servicio ya no está disponible. Actualiza la página e inténtalo de nuevo.' },
        { status: 400 },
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
    { success: true, data: validated.kind === 'tienda'
      ? { order: validated.record.order, items: validated.record.items }
      : validated.record },
    { status: 201, headers: { 'Cache-Control': 'no-store' } },
  );
}
