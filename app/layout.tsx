import '@fontsource-variable/anek-latin';
import '@fontsource-variable/anek-devanagari';
import '@fontsource/ibm-plex-mono/400.css';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/footer';
import { Nav } from '@/components/nav';

const description = 'Describe a health problem in English, Hindi or Hinglish. HealthNet suggests which type of doctor to see, finds one near you in India or the US, and opens directions.';

export const metadata: Metadata = {
  metadataBase: new URL('https://health-net-pink.vercel.app'),
  title: { default: 'HealthNet: which doctor should I see?', template: '%s | HealthNet' },
  description,
  openGraph: { title: 'HealthNet: which doctor should I see?', description, locale: 'en_IN', type: 'website' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="flex min-h-screen flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 sm:py-10">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
