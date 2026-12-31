import type { Metadata } from 'next';
import { Nearby } from '@/components/care/nearby';
import { isPlaceType } from '@/lib/places/types';

export const metadata: Metadata = {
  title: 'Doctors, urgent care and hospitals near you',
  description: 'Find doctors, urgent care, emergency rooms, pharmacies and labs near you in the US, with directions.',
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { type } = await searchParams;
  const initial = isPlaceType(type) && type !== 'janaushadhi' && type !== 'government' ? type : 'gp';
  return <Nearby key={initial} initial={initial} />;
}
