import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AdminRouteShortcut } from '@/components/AdminRouteShortcut';
import { PWAInstallBanner } from '@/components/PWAInstallBanner';
import { siteUrl } from '@/lib/site-url';

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: 'Pakova | Car Wash, Barbería y Tienda en Pilar',
    template: '%s | Pakova',
  },
  description: 'Reservá tu lavado de autos o turno de barbería y descubrí Telephone Shop. Atención en Pilar, Ñeembucú, Paraguay.',
  applicationName: 'Pakova',
  category: 'business',
  alternates: siteUrl ? { canonical: '/' } : undefined,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'es_PY',
    siteName: 'Pakova',
    title: 'Pakova | Car Wash, Barbería y Tienda en Pilar',
    description: 'Reservá tu lavado de autos o turno de barbería y descubrí Telephone Shop. Atención en Pilar, Ñeembucú, Paraguay.',
    url: siteUrl ? '/' : undefined,
    images: [
      {
        url: '/images/photo-carwash.jpg',
        alt: 'Pakova Car Wash en Pilar, Paraguay',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Pakova | Car Wash, Barbería y Tienda en Pilar',
    description: 'Servicios y tienda Pakova en Pilar, Ñeembucú, Paraguay.',
    images: ['/images/photo-carwash.jpg'],
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Pakova',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/icons/icon-512.png',
  },
  other: {
    'mobile-web-app-capable': 'yes',
  },
};

export const viewport: Viewport = {
  themeColor: '#08090B',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es-PY" className="dark">
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon-512.png" />
      </head>
      <body className="min-h-screen bg-[#08090B] text-[#F5F5F5] antialiased selection:bg-[#20BFFF] selection:text-black">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              '@id': siteUrl ? new URL('/#website', siteUrl).toString() : undefined,
              url: siteUrl?.toString(),
              name: 'Pakova',
              alternateName: 'Pakova Service',
              inLanguage: 'es-PY',
            }).replace(/</g, '\\u003c'),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'LocalBusiness',
              '@id': siteUrl ? new URL('/#business', siteUrl).toString() : undefined,
              name: 'Pakova',
              description: 'Car Wash, barbería y tienda en Pilar, Ñeembucú, Paraguay.',
              url: siteUrl?.toString(),
              telephone: '+595972995266',
              image: siteUrl
                ? [
                    new URL('/images/photo-carwash.jpg', siteUrl).toString(),
                    new URL('/images/photo-barber.jpg', siteUrl).toString(),
                  ]
                : undefined,
              address: {
                '@type': 'PostalAddress',
                addressLocality: 'Pilar',
                addressRegion: 'Ñeembucú',
                addressCountry: 'PY',
              },
              areaServed: {
                '@type': 'City',
                name: 'Pilar',
              },
              sameAs: [
                'https://www.tiktok.com/@pakova.car.wash',
                'https://www.instagram.com/pakova_barber/',
                'https://www.instagram.com/telephone_.shop/',
              ],
            }).replace(/</g, '\\u003c'),
          }}
        />
        <AdminRouteShortcut />
        {children}
        <PWAInstallBanner />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(reg) {
                      reg.update();
                    },
                    function(err) {
                      console.warn('SW registration skipped:', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
