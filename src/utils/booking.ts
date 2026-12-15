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
