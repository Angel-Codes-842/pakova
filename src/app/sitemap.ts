import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site-url';

const publicRoutes = ['/', '/carwash', '/barberia', '/tienda'];

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];

  return publicRoutes.map((route) => ({
    url: new URL(route, siteUrl).toString(),
  }));
}
