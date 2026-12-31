import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RecordTabs } from '@/components/us/record-tabs';

export const metadata: Metadata = {
  title: { default: 'Check a provider', template: '%s | HealthNet US' },
  description: 'Compare a US healthcare provider’s details with the national NPI registry and the federal exclusion list, and find out-of-date directory listings.',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-7">
      <RecordTabs />
      {children}
      <p className="no-print border-t border-line pt-4 text-sm text-muted">These four tools use public US federal records. They do not give medical or legal advice.</p>
    </div>
  );
}
