import type { Metadata } from 'next';
import { AuditView } from '@/components/us/audit-view';

export const metadata: Metadata = { title: 'Audit a provider list' };

export default function Page() {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold">Audit a directory or staff list</h1>
        <p className="text-lg text-muted">Upload a CSV to find wrong numbers, mismatched NPIs and excluded providers. Run the same list again next month to see what changed.</p>
      </div>
      <AuditView />
    </div>
  );
}
