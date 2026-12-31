'use client';
import Link from 'next/link';
import { useState } from 'react';
import type { SearchResult } from '@/app/api/search/route';
import { formatAddress } from '@/lib/address';
import { useCallList } from '@/lib/calls';
import { search } from '@/lib/client';
import { formatPhone } from '@/lib/phone';
import { Tag } from '../status';

const SPECIALTIES = ['Psychiatry', 'Psychologist', 'Clinical Social Worker', 'Counselor', 'Family Medicine', 'Internal Medicine', 'Pediatrics', 'Obstetrics & Gynecology', 'Dentist', 'Dermatology', 'Cardiovascular Disease', 'Physical Therapist', 'Nurse Practitioner', 'Pharmacy', 'Optometrist'];
const PAGE = 20;

const yearsOld = (date: string) => (Date.now() - Date.parse(date)) / (365.25 * 864e5);

export function FindView() {
  const calls = useCallList();
  const [form, setForm] = useState({ specialty: 'Psychiatry', zip: '', name: '' });
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setResults(await search(form));
      setShown(PAGE);
    } catch (err) {
      setResults(null);
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="panel grid gap-4 p-5 sm:grid-cols-[1.4fr_0.8fr_1.2fr_auto] sm:items-end sm:p-6">
        <div>
          <label className="label" htmlFor="specialty">Type of care</label>
          <input id="specialty" list="specialties" className="field" value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} />
          <datalist id="specialties">{SPECIALTIES.map((s) => <option key={s} value={s} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor="zip">ZIP code</label>
          <input id="zip" className="field" inputMode="numeric" maxLength={5} placeholder="20814" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="who">Name <span className="font-normal text-muted">(optional)</span></label>
          <input id="who" className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Searching…' : 'Search'}</button>
        <p className="text-sm text-muted sm:col-span-4">Few results? Use the first 3 digits of the ZIP code to search a wider area.</p>
      </form>
      {error && <p role="alert" className="font-semibold text-bad">{error}</p>}

      <div aria-live="polite">
        {results && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">{results.length === 0 ? 'No active providers found' : `${results.length}${results.length >= 100 ? ' or more' : ''} active provider${results.length === 1 ? '' : 's'}`}</h2>
            {results.length > 0 && <p className="text-muted">Most recently updated records first, because those are more likely to be right.</p>}
            <ul className="panel divide-y divide-line">
              {results.slice(0, shown).map(({ record: r, exclusion }) => {
                const old = yearsOld(r.lastUpdated);
                return (
                  <li key={r.npi} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 p-4 sm:px-6">
                    <div className="min-w-0 flex-1 basis-72 space-y-1">
                      <h3 className="font-semibold">{r.name}{r.credential && `, ${r.credential}`}</h3>
                      <p className="text-sm">{r.specialties[0]}</p>
                      {r.locations[0] && <p className="text-sm text-muted">{formatAddress(r.locations[0])}</p>}
                      <div className="flex flex-wrap gap-2 pt-1">
                        {exclusion === 'excluded' && <Tag tone="bad" label="On the exclusion list" />}
                        {exclusion === 'possible' && <Tag tone="warn" label="Name also on the exclusion list" />}
                        {old > 3 ? <Tag tone="warn" label={`Record is ${Math.floor(old)} years old`} /> : <Tag tone="good" label={`Updated ${r.lastUpdated}`} />}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {r.locations[0]?.phone && <a className="btn btn-quiet" href={`tel:${r.locations[0].phone}`}>{formatPhone(r.locations[0].phone)}</a>}
                      <Link className="btn btn-quiet" href={`/us/check?${new URLSearchParams({ npi: r.npi, name: r.name })}`}>Check</Link>
                      {calls.has(r.npi)
                        ? <span className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-good">On call list</span>
                        : <button className="btn btn-quiet" onClick={() => calls.add(r)}>Add to call list</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {results.length > shown && <button className="btn btn-quiet" onClick={() => setShown(shown + PAGE)}>Show more</button>}
          </section>
        )}
      </div>
    </div>
  );
}
