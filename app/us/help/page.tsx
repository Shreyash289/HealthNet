import type { Metadata } from 'next';
import { HelpView } from '@/components/help-view';

export const metadata: Metadata = {
  title: 'Health helplines and low-cost care in the US',
  description: 'Crisis and health helplines, low-cost clinics, insurance and hospital comparison, with official links.',
};

export default function Page() {
  return <HelpView />;
}
