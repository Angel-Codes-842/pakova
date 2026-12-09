import { createClient } from '@supabase/supabase-js';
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
    !isAmount(data.total_price) ||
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
    total_price: data.total_price,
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
    !isAmount(data.price) ||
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
    price: data.price,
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
    !isAmount(data.delivery_cost) ||
    !isAmount(data.subtotal) ||
    !isAmount(data.total) ||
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
      !isText(item.product_name, 1, 160) ||
      !isQuantity(item.quantity) ||
      !isAmount(item.unit_price) ||
      !isAmount(item.subtotal)
    ) {
      return null;
    }

    items.push({
      order_id: data.id,
      product_id: item.product_id,
      product_name: item.product_name.trim(),
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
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
      delivery_cost: data.delivery_cost,
      subtotal: data.subtotal,
      total: data.total,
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

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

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

  return NextResponse.json({ success: true }, { status: 201 });
}
