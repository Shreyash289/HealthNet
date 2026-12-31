import { CheckForm } from '@/components/us/check-form';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v.slice(0, 160) : undefined);
  return (
    <div className="space-y-6">
      <div className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold sm:text-4xl">Is this provider who the listing says?</h1>
        <p className="text-lg text-muted">HealthNet compares the details you have with the national NPI registry and the federal exclusion list, and shows you where they disagree.</p>
      </div>
      <CheckForm initial={{ name: one(q.name), npi: one(q.npi) }} />
    </div>
  );
}
