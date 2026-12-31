import type { Metadata } from 'next';
import { CallsView } from '@/components/us/calls-view';

export const metadata: Metadata = { title: 'Call list and letters' };

export default function Page() {
  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold">Keep a record of who you called</h1>
        <p className="text-lg text-muted">If your plan’s directory keeps leading nowhere, a dated list of calls is the evidence you need to ask the plan to fix it.</p>
      </div>
      <CallsView />
    </div>
  );
}
