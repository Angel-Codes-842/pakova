export const PAKOVA_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '595983000000';

export function createWhatsAppUrl(message: string, phone: string = PAKOVA_WHATSAPP_NUMBER): string {
  const cleanPhone = phone.replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(message.trim());
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

export function formatPrice(price: number): string {
  return `Gs. ${Math.round(price).toLocaleString('es-PY')}`;
}
