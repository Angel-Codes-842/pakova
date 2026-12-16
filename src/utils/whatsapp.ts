export const PAKOVA_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '595972995266';

export const PAKOVA_CARWASH_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_CARWASH_WHATSAPP_NUMBER || '595973342111';

export function formatWhatsAppDisplay(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('595') && digits.length === 12) {
    return `+595 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
  }
  return phone;
}

export function createWhatsAppUrl(message: string, phone: string = PAKOVA_WHATSAPP_NUMBER): string {
  const cleanPhone = phone.replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(message.trim());
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

export function formatPrice(price: number): string {
  return `Gs. ${Math.round(price).toLocaleString('es-PY')}`;
}
