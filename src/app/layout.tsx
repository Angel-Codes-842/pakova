import type { Metadata, Viewport } from 'next';
import './globals.css';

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
};

export const viewport: Viewport = {
  themeColor: '#080b0f',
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
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icons/icon-512.svg" />
      </head>
      <body className="min-h-screen bg-[#080b0f] text-gray-100 antialiased selection:bg-[#00b4d8] selection:text-white">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(registration) {
                      console.log('Pakova SW registrado con éxito:', registration.scope);
                    },
                    function(err) {
                      console.log('Error al registrar Pakova SW:', err);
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
