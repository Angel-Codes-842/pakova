import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Barbería en Pilar',
  description: 'Agendá tu corte, perfilado de barba o combo en Pakova Barber, Pilar, Ñeembucú. Conocé los servicios y reservá tu turno online.',
  path: '/barberia',
  image: '/images/photo-barber.jpg',
  imageAlt: 'Pakova Barber en Pilar, Paraguay',
});

export default function BarberiaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
