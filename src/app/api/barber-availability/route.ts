import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import type { BarberOccupiedSlot } from '@/utils/booking';

export const runtime = 'nodejs';

function isDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isStaffId(value: string | null): value is string {
  return Boolean(value && value.length >= 1 && value.length <= 80 && /^[a-zA-Z0-9_-]+$/.test(value));
}

function getDurationFromDetails(details: unknown): number {
  if (!Array.isArray(details)) return 45;
  const total = details.reduce((sum, entry) => {
    if (typeof entry === 'object' && entry !== null && 'durationMinutes' in entry) {
      const dur = Number((entry as { durationMinutes?: unknown }).durationMinutes);
      if (Number.isFinite(dur) && dur > 0) return sum + dur;
    }
    return sum;
  }, 0);
  return total > 0 ? total : 45;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');
  const staffId = searchParams.get('staffId');

  if (!isDate(date) || !isStaffId(staffId)) {
    return NextResponse.json(
      { error: 'Fecha o barbero no válido.' },
      { status: 400, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { occupiedSlots: [] as BarberOccupiedSlot[] },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await adminClient
    .from('barber_appointments')
    .select('appointment_time, service_details')
    .eq('appointment_date', date)
    .eq('staff_id', staffId)
    .in('status', ['pendiente', 'confirmado', 'en_atencion']);

  if (error) {
    console.error('Could not load barber availability:', error);
    return NextResponse.json(
      { error: 'No se pudo consultar la disponibilidad de horarios.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const occupiedSlots: BarberOccupiedSlot[] = (data || []).map((row) => ({
    time: row.appointment_time,
    durationMinutes: getDurationFromDetails(row.service_details),
  }));

  return NextResponse.json(
    { occupiedSlots },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
