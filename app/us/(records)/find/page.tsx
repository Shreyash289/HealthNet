import type { Metadata } from 'next';
import { FindView } from '@/components/us/find-view';

export const metadata: Metadata = { title: 'Find a provider' };

export default function Page() {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold">Find providers to call</h1>
        <p className="text-lg text-muted">Search active US providers near you. Each one is screened against the federal exclusion list, and old records are marked so you call the likeliest numbers first.</p>
      </div>
      <FindView />
    </div>
  );
}
