export interface BarberDateOption {
  isoDate: string;
  label: string;
}

export interface BarberOccupiedSlot {
  time: string;
  durationMinutes: number;
}

const PARAGUAY_TIMEZONE = 'America/Asuncion';

export function getAsuncionIsoDate(offsetDays = 0): string {
  const now = new Date();
  const baseParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: PARAGUAY_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const year = Number(baseParts.find((p) => p.type === 'year')?.value);
  const month = Number(baseParts.find((p) => p.type === 'month')?.value);
  const day = Number(baseParts.find((p) => p.type === 'day')?.value);
  const utcDate = new Date(Date.UTC(year, month - 1, day + offsetDays));
  return utcDate.toISOString().slice(0, 10);
}

export function getAsuncionCurrentMinutes(): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: PARAGUAY_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return hour * 60 + minute;
}

export function getUpcomingBarberDates(count = 5): BarberDateOption[] {
  const options: BarberDateOption[] = [];
  for (let offset = 0; offset < count; offset++) {
    const isoDate = getAsuncionIsoDate(offset);
    const [year, month, day] = isoDate.split('-').map(Number);
    const displayDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const formatted = new Intl.DateTimeFormat('es-PY', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(displayDate);

    let label = formatted.charAt(0).toUpperCase() + formatted.slice(1);
    if (offset === 0) {
      const shortDate = new Intl.DateTimeFormat('es-PY', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
      }).format(displayDate);
      label = `Hoy, ${shortDate}`;
    } else if (offset === 1) {
      const shortDate = new Intl.DateTimeFormat('es-PY', {
        timeZone: 'UTC',
        day: 'numeric',
        month: 'short',
      }).format(displayDate);
      label = `Mañana, ${shortDate}`;
    }
    options.push({ isoDate, label });
  }
  return options;
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return -1;
  return hours * 60 + minutes;
}

export function isBarberSlotOccupied(
  candidateTime: string,
  candidateDurationMinutes: number,
  occupiedSlots: BarberOccupiedSlot[],
): boolean {
  const candStart = timeToMinutes(candidateTime);
  if (candStart < 0) return false;
  const candDuration = Math.max(15, candidateDurationMinutes || 45);
  const candEnd = candStart + candDuration;

  return occupiedSlots.some((slot) => {
    const slotStart = timeToMinutes(slot.time);
    if (slotStart < 0) return false;
    const slotDuration = Math.max(15, slot.durationMinutes || 45);
    const slotEnd = slotStart + slotDuration;
    return candStart < slotEnd && slotStart < candEnd;
  });
}

export function isBarberSlotInPast(isoDate: string, slotTime: string): boolean {
  if (isoDate !== getAsuncionIsoDate()) return false;
  const slotMinutes = timeToMinutes(slotTime);
  if (slotMinutes < 0) return false;
  return slotMinutes <= getAsuncionCurrentMinutes();
}

export function getBarberTimeSlots(): string[] {
  const firstSlot = 10 * 60;
  const lastSlot = 19 * 60 + 45;
  const intervalMinutes = 45;
  const slots: string[] = [];

  for (let minutes = firstSlot; minutes <= lastSlot; minutes += intervalMinutes) {
    const hours = Math.floor(minutes / 60).toString().padStart(2, '0');
    const remainingMinutes = (minutes % 60).toString().padStart(2, '0');
    slots.push(`${hours}:${remainingMinutes}`);
  }

  return slots;
}
