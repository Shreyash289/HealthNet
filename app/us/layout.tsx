import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = { title: { default: 'HealthNet US', template: '%s | HealthNet US' } };

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
