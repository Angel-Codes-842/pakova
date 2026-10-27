import type { Metadata, Viewport } from 'next';
import './globals.css';
import { SecretAdminTrigger } from '@/components/SecretAdminTrigger';

export const metadata: Metadata = {
  title: 'Pakova | Car Wash, Tienda & Barbería',
  description: 'Tu estilo, tu comodidad, en un solo lugar. Pakova Car Wash, Telephone Shop y Pakova Barber.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Pakova',
  },
  icons: {
    icon: '/favicon.svg',
    apple: '/icons/icon-512.svg',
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
    <html lang="es" className="dark">
      <head>
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon-512.svg" />
      </head>
      <body className="min-h-screen bg-[#08090B] text-[#F5F5F5] antialiased selection:bg-[#20BFFF] selection:text-black">
        <SecretAdminTrigger />
        {children}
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
