import type { Metadata } from 'next';
import { siteUrl } from '@/lib/site-url';

interface PageSeo {
  title: string;
  description: string;
  path: string;
  image: string;
  imageAlt: string;
}

export function createPageMetadata({
  title,
  description,
  path,
  image,
  imageAlt,
}: PageSeo): Metadata {
  const pageTitle = `${title} | Pakova`;
  const imageMetadata = {
    url: image,
    alt: imageAlt,
  };

  return {
    title,
    description,
    alternates: siteUrl ? { canonical: path } : undefined,
    openGraph: {
      type: 'website',
      locale: 'es_PY',
      siteName: 'Pakova',
      title: pageTitle,
      description,
      url: siteUrl ? path : undefined,
      images: [imageMetadata],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [image],
    },
  };
}
