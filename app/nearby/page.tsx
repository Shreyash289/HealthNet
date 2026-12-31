import type { Metadata } from 'next';
import { Nearby } from '@/components/care/nearby';
import { isPlaceType } from '@/lib/places/types';

export const metadata: Metadata = {
  title: 'Doctors, hospitals and low-cost medicine near you',
  description: 'Find doctors, government hospitals, Jan Aushadhi stores, blood banks and labs near you in India, with directions.',
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { type } = await searchParams;
  const initial = isPlaceType(type) && type !== 'urgent' ? type : 'gp';
  return <Nearby key={initial} initial={initial} />;
}
