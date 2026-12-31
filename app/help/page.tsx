import type { Metadata } from 'next';
import { HelpView } from '@/components/help-view';

export const metadata: Metadata = {
  title: 'Health helplines and government schemes in India',
  description: 'Emergency and health helplines, Ayushman Bharat, Jan Aushadhi, eSanjeevani, OPD booking and blood stock, with official links.',
};

export default function Page() {
  return <HelpView />;
}
