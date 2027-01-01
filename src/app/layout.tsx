import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import '../index.css';
import { ClientProviders } from '@/components/ClientProviders';
import { AUTHOR_NAME, AUTHOR_SITE_URL, SITE_NAME, SITE_URL } from '@/data/seoPages';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Janut Simulator — Workflow Simulation Tool & Process Flow Simulator',
    template: '%s',
  },
  description:
    'Visual workflow and process simulation tool. Model branches, loops, and state on a canvas, run step by step, test live invariants, and record runs.',
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR_NAME, url: AUTHOR_SITE_URL }],
  creator: AUTHOR_NAME,
  publisher: SITE_NAME,
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
      { url: '/favicon-192x192.png', type: 'image/png', sizes: '192x192' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
  verification: {
    google: 'oL_X940seqpUmflSfAjNxmf39DH707nkgHr__ALLx7c',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#18181b',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <Script
          id="gtm-script"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-563Z8ZHC"
        />
        <Script id="gtm-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag("js", new Date());`}
        </Script>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-panel text-ink antialiased" suppressHydrationWarning>
        <ClientProviders>{children}</ClientProviders>
        
      </body>
    </html>
  );
}
