'use client';
import { useEffect, useRef, useState } from 'react';
import type { SearchResult } from '@/app/api/search/route';
import { search, verify } from '@/lib/client';
import type { ProviderInput, Report } from '@/lib/types';
import { ReportView } from './report-view';

const EXAMPLES: { label: string; input: ProviderInput }[] = [
  { label: 'A listing that checks out', input: { name: 'Mayo Clinic', npi: '1881018208', phone: '507-284-2511', address: '200 First St SW, Rochester, MN 55905' } },
  { label: 'A real NPI under another name', input: { name: 'Lakeside Family Clinic', npi: '1881018208', phone: '507-284-2511' } },
  { label: 'A pharmacy on the exclusion list', input: { name: '101 First Care Pharmacy', npi: '1972902351' } },
];
const BLANK = { name: '', npi: '', phone: '', address: '', website: '' };

export function CheckForm({ initial }: { initial: ProviderInput }) {
  const [form, setForm] = useState({ ...BLANK, ...initial });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState<Report | null>(null);
  const [choices, setChoices] = useState<SearchResult[] | null>(null);
  const results = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  async function run(input: ProviderInput) {
    setBusy(true);
    setError('');
    setReport(null);
    setChoices(null);
    try {
      if (!input.npi?.trim() && input.name?.trim()) {
        const state = input.address?.toUpperCase().match(/\b([A-Z]{2})\b(?=[\s,]*(?:\d{5}(?:-\d{4})?)?\s*$)/)?.[1] ?? '';
        setChoices(await search({ name: input.name.trim(), state }));
      } else {
        setReport(await verify(input));
      }
      requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initial.npi && !started.current) {
      started.current = true;
      void run(initial);
    }
  }, [initial]);

  const fill = (input: ProviderInput) => {
    setForm({ ...BLANK, ...input });
    void run(input);
  };
  const bind = (key: keyof typeof BLANK) => ({
    id: key, name: key, value: form[key], className: 'field', autoComplete: 'off',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <div className="space-y-8">
      <form className="panel p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); void run(form); }}>
        <div className="grid gap-4 sm:grid-cols-6">
          <div className="sm:col-span-4"><label className="label" htmlFor="name">Provider or clinic name</label><input {...bind('name')} /></div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="npi">NPI number</label>
            <input {...bind('npi')} inputMode="numeric" className="field font-mono" aria-describedby="npi-help" />
            <p id="npi-help" className="mt-1 text-sm text-muted">Leave blank to look it up by name.</p>
          </div>
          <div className="sm:col-span-2"><label className="label" htmlFor="phone">Phone</label><input {...bind('phone')} type="tel" /></div>
          <div className="sm:col-span-4"><label className="label" htmlFor="address">Address</label><input {...bind('address')} placeholder="Street, city, state ZIP" /></div>
          <div className="sm:col-span-6"><label className="label" htmlFor="website">Website <span className="font-normal text-muted">(optional)</span></label><input {...bind('website')} inputMode="url" /></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button className="btn" disabled={busy || !(form.name.trim() || form.npi.trim())}>{busy ? 'Checking…' : 'Check provider'}</button>
          {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
        </div>
        <div className="mt-5 border-t border-line pt-4 text-sm">
          <span className="text-muted">Try an example: </span>
          {EXAMPLES.map((x, i) => (
            <span key={x.label}>{i > 0 && <span className="text-muted">, </span>}
              <button type="button" disabled={busy} className="py-1 font-semibold text-accent underline underline-offset-3" onClick={() => fill(x.input)}>{x.label}</button>
            </span>
          ))}
        </div>
      </form>

      <div ref={results} aria-live="polite" className="scroll-mt-4">
        {report && <ReportView report={report} />}
        {choices && (
          <section className="panel p-5 sm:p-6">
            <h2 className="text-xl font-bold">{choices.length ? 'Which provider is it?' : 'No provider found with that name'}</h2>
            {choices.length === 0 && <p className="mt-2">Check the spelling, or remove the address to search every state.</p>}
            <ul className="mt-3 divide-y divide-line">
              {choices.slice(0, 20).map(({ record: r }) => (
                <li key={r.npi} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-semibold">{r.name}{r.credential && `, ${r.credential}`}</p>
                    <p className="text-sm text-muted">{[r.specialties[0], r.locations[0] && `${r.locations[0].city}, ${r.locations[0].state}`].filter(Boolean).join(' in ')}. NPI <span className="font-mono">{r.npi}</span></p>
                  </div>
                  <button className="btn btn-quiet" onClick={() => fill({ ...form, npi: r.npi })}>Compare with this one</button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
