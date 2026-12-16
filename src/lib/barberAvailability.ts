import { getStoredBarberAppointments } from '@/lib/adminStore';
import { isSupabaseConfigured } from '@/lib/supabase';
import type { BarberOccupiedSlot } from '@/utils/booking';

const ACTIVE_BARBER_STATUSES = new Set(['pendiente', 'confirmado', 'en_atencion']);

export async function getBarberOccupiedSlots(
  dateIso: string,
  staffId: string,
): Promise<BarberOccupiedSlot[]> {
  if (isSupabaseConfigured) {
    const params = new URLSearchParams({ date: dateIso, staffId });
    const response = await fetch(`/api/barber-availability?${params.toString()}`, {
      cache: 'no-store',
    });
    const payload = (await response.json()) as {
      occupiedSlots?: BarberOccupiedSlot[];
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error || 'No se pudo verificar la disponibilidad de horarios.');
    }
    return Array.isArray(payload.occupiedSlots) ? payload.occupiedSlots : [];
  }

  return getStoredBarberAppointments()
    .filter(
      (appointment) =>
        appointment.appointment_date === dateIso &&
        appointment.staff_id === staffId &&
        ACTIVE_BARBER_STATUSES.has(appointment.status),
    )
    .map((appointment) => {
      const durationMinutes = Array.isArray(appointment.service_details)
        ? appointment.service_details.reduce((sum, item) => sum + (item.durationMinutes || 0), 0) || 45
        : 45;
      return {
        time: appointment.appointment_time,
        durationMinutes,
      };
    });
}
