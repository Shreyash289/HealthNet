import '@fontsource-variable/public-sans';
import '@fontsource/ibm-plex-mono/400.css';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Nav } from '@/components/nav';

export const metadata: Metadata = {
  title: { default: 'HealthNet: check a healthcare provider', template: '%s | HealthNet' },
  description: 'Compare a US healthcare provider’s details with the national NPI registry and the federal exclusion list, and find out-of-date directory listings.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">{children}</main>
        <footer className="no-print border-t border-line">
          <div className="mx-auto max-w-5xl space-y-1 px-4 py-6 text-sm text-muted">
            <p>Uses public US federal records. HealthNet is a student project, not a government service, and does not give medical or legal advice.</p>
            <p>In a mental health crisis in the US, call or text <a href="tel:988">988</a>. <a href="https://github.com/Shreyash289/HealthNet">Source code</a></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
