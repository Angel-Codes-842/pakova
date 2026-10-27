export const PAKOVA_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '5491112345678';

export function createWhatsAppUrl(message: string, phone: string = PAKOVA_WHATSAPP_NUMBER): string {
  const cleanPhone = phone.replace(/[^\d]/g, '');
  const encodedText = encodeURIComponent(message.trim());
  return `https://wa.me/${cleanPhone}?text=${encodedText}`;
}

export function formatPrice(price: number): string {
  return `$${price.toLocaleString('es-AR')}`;
}
