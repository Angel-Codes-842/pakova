import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Lavado de autos en Pilar',
  description: 'Reservá lavado, detailing y cuidado de tu vehículo con Pakova Car Wash en Pilar, Ñeembucú. Consultá servicios y horarios por WhatsApp.',
  path: '/carwash',
  image: '/images/photo-carwash.jpg',
  imageAlt: 'Pakova Car Wash en Pilar, Paraguay',
});

export default function CarwashLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
