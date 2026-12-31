import type { Metadata } from 'next';
import { Ask } from '@/components/care/ask';
import { aiEnabled } from '@/lib/care/ai';

export const metadata: Metadata = {
  title: { absolute: 'HealthNet US: which doctor should I see?' },
  description: 'Describe a health problem. HealthNet suggests which type of doctor to see in the US, finds one near you and opens directions.',
};

export default function Page() {
  return <Ask ai={aiEnabled()} />;
}
