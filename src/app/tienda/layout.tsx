import { createPageMetadata } from '@/lib/seo';

export const metadata = createPageMetadata({
  title: 'Tienda de perfumes, decants y accesorios en Pilar',
  description: 'Explorá Telephone Shop: perfumes, decants, ropa y accesorios en Pilar, Ñeembucú. Consultá productos y opciones de entrega.',
  path: '/tienda',
  image: '/images/photo-shop.jpg',
  imageAlt: 'Telephone Shop de Pakova en Pilar, Paraguay',
});

export default function TiendaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
