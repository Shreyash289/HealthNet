'use client';
import { useMemo, useRef, useState } from 'react';
import { compareSnapshots, summarize, takeSnapshot, type Change, type Snapshot } from '@/lib/audit';
import { RequestError, verify } from '@/lib/client';
import { FIELDS, guessMapping, parseCsv, reportsToCsv, toInputs, type Field, type Mapping } from '@/lib/csv';
import { VERDICT_LABELS } from '@/lib/labels';
import { useLocalStore } from '@/lib/store';
import type { ProviderInput, Report, Verdict } from '@/lib/types';
import { VerdictTag } from '../status';

const MAX_ROWS = 500;
const WORKERS = 4;
const FIELD_LABELS: Record<Field, string> = { name: 'Name', npi: 'NPI', phone: 'Phone', address: 'Address', city: 'City', state: 'State', zip: 'ZIP', website: 'Website' };
const ORDER: Verdict[] = ['excluded', 'mismatch', 'invalid', 'review', 'incomplete', 'consistent'];
const NO_SNAPSHOT: Snapshot | null = null;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function AuditView() {
  const [file, setFile] = useState<{ name: string; headers: string[]; rows: Record<string, string>[] } | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [reports, setReports] = useState<Report[]>([]);
  const [failed, setFailed] = useState(0);
  const [run, setRun] = useState<'idle' | 'running' | 'done' | 'stopped'>('idle');
  const [filter, setFilter] = useState<Verdict | 'all'>('all');
  const [error, setError] = useState('');
  const [changes, setChanges] = useState<{ since: string; list: Change[] } | null>(null);
  const [snapshot, setSnapshot] = useLocalStore<Snapshot | null>('healthnet.audit', NO_SNAPSHOT);
  const stop = useRef<AbortController | null>(null);

  const inputs = useMemo(() => (file ? toInputs(file.rows, mapping) : []), [file, mapping]);
  const summary = useMemo(() => summarize(reports), [reports]);
  const rows = useMemo(
    () => reports.filter((r) => filter === 'all' || r.verdict === filter).sort((a, b) => ORDER.indexOf(a.verdict) - ORDER.indexOf(b.verdict)),
    [reports, filter],
  );
  const total = Math.min(inputs.length, MAX_ROWS);

  function open(name: string, text: string) {
    const parsed = parseCsv(text);
    setReports([]);
    setRun('idle');
    setChanges(null);
    if (!parsed.rows.length) {
      setFile(null);
      setError('That file has no rows. Export your list as a CSV with a header row and try again.');
      return;
    }
    setError('');
    setFile({ name, ...parsed });
    setMapping(guessMapping(parsed.headers));
  }

  async function check(input: ProviderInput, signal: AbortSignal): Promise<Report> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await verify(input, signal);
      } catch (err) {
        const retry = err instanceof RequestError && (err.status === 429 || err.status >= 500 || err.status === 0);
        if (!retry || attempt >= 3 || signal.aborted) throw err;
        await pause(err.status === 429 ? 15_000 : 1000 * 2 ** attempt);
      }
    }
  }

  async function start() {
    const controller = new AbortController();
    stop.current = controller;
    setReports([]);
    setFailed(0);
    setChanges(null);
    setFilter('all');
    setRun('running');
    const queue = inputs.slice(0, MAX_ROWS);
    const done: Report[] = [];
    let next = 0;
    await Promise.all(Array.from({ length: WORKERS }, async () => {
      while (next < queue.length && !controller.signal.aborted) {
        const input = queue[next++]!;
        try {
          done.push(await check(input, controller.signal));
          setReports([...done]);
        } catch {
          if (!controller.signal.aborted) setFailed((n) => n + 1);
        }
      }
    }));
    if (controller.signal.aborted) return setRun('stopped');
    const latest = takeSnapshot(done, new Date().toISOString(), snapshot);
    if (snapshot && Object.keys(latest.rows).some((k) => snapshot.rows[k])) {
      setChanges({ since: snapshot.at, list: compareSnapshots(snapshot, latest, (v) => VERDICT_LABELS[v]) });
    }
    setSnapshot(() => latest);
    setRun('done');
  }

  function download() {
    const url = URL.createObjectURL(new Blob(['\ufeff', reportsToCsv(reports)], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `healthnet-audit-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  const tiles = [
    { label: 'Consistent', value: summary.consistent }, { label: 'Details disagree', value: summary.review },
    { label: 'Do not use as listed', value: summary.unusable }, { label: 'Not enough information', value: summary.incomplete },
  ];
  const most = Math.max(1, ...summary.issues.map((i) => i.count));

  return (
    <div className="space-y-8">
      <section className="panel no-print space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1 basis-64">
            <label className="label" htmlFor="csv">Provider list (CSV)</label>
            <input id="csv" type="file" accept=".csv,text/csv" className="field file:mr-3 file:border-0 file:bg-transparent file:font-semibold file:text-accent"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) open(f.name, await f.text()); }} />
          </div>
          <button className="btn btn-quiet" disabled={run === 'running'} onClick={() => fetch('/sample-directory.csv').then((r) => r.text()).then((t) => open('sample-directory.csv', t)).catch(() => setError('The sample could not be loaded.'))}>Use the sample list</button>
        </div>
        {file?.name === 'sample-directory.csv' && <p className="text-muted">The sample uses real organizations with errors added on purpose, so its mistakes are not theirs.</p>}
        {error && <p role="alert" className="font-semibold text-bad">{error}</p>}
        {file && (
          <>
            <fieldset disabled={run === 'running'}>
              <legend className="mb-2 font-semibold">Columns in {file.name}</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {FIELDS.map((f) => (
                  <div key={f}>
                    <label className="mb-1 block text-sm text-muted" htmlFor={`map-${f}`}>{FIELD_LABELS[f]}</label>
                    <select id={`map-${f}`} className="field" value={mapping[f] ?? ''} onChange={(e) => setMapping({ ...mapping, [f]: e.target.value || undefined })}>
                      <option value="">Not in file</option>
                      {file.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-4">
              {run === 'running'
                ? <button className="btn btn-quiet" onClick={() => stop.current?.abort()}>Stop</button>
                : <button className="btn" disabled={!total} onClick={start}>{run === 'idle' ? `Check ${total} provider${total === 1 ? '' : 's'}` : 'Check again'}</button>}
              {!mapping.npi && <p className="text-warn">Choose the NPI column. Without it, most rows cannot be checked.</p>}
              {inputs.length > MAX_ROWS && <p className="text-warn">Only the first {MAX_ROWS} of {inputs.length} rows will be checked. Split the file to check the rest.</p>}
            </div>
          </>
        )}
        {run === 'running' && (
          <div role="status" className="space-y-2">
            <p>Checked {reports.length + failed} of {total}</p>
            <div className="h-2 overflow-hidden rounded bg-sunken"><div className="h-full rounded bg-accent transition-[width]" style={{ width: `${(100 * (reports.length + failed)) / Math.max(1, total)}%` }} /></div>
          </div>
        )}
      </section>

      {reports.length > 0 && (
        <>
          <section className="space-y-5" aria-labelledby="summary">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="summary" className="text-2xl font-bold">
                {summary.judged === 0 ? 'No rows could be judged yet' : `${summary.consistent} of ${summary.judged} listings agree with federal records`}
              </h2>
              <div className="no-print flex flex-wrap gap-2">
                <button className="btn btn-quiet" onClick={download} disabled={run === 'running'}>Download results</button>
                <button className="btn btn-quiet" onClick={() => window.print()} disabled={run === 'running'}>Print report</button>
              </div>
            </div>
            {failed > 0 && <p className="font-semibold text-warn">{failed} row{failed === 1 ? '' : 's'} could not be checked because of a connection problem. Run the check again to retry.</p>}
            {summary.sharedNpis.length > 0 && <p className="font-semibold text-warn">Used under more than one name: NPI {summary.sharedNpis.join(', ')}.</p>}
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {tiles.map((t) => <div key={t.label} className="panel p-4"><dt className="text-sm text-muted">{t.label}</dt><dd className="text-3xl font-bold">{t.value}</dd></div>)}
            </dl>
            {summary.issues.length > 0 && (
              <div className="panel p-5 sm:p-6">
                <h3 className="mb-3 font-semibold">Issues found</h3>
                <ul className="space-y-2.5">
                  {summary.issues.map((i) => (
                    <li key={i.id} className="grid items-center gap-x-4 sm:grid-cols-[18rem_1fr]" title={`${i.label}: ${i.count} of ${summary.total} listings`}>
                      <span className="text-sm">{i.label}</span>
                      <span className="flex items-center gap-2"><span className="h-3.5 rounded-r bg-accent" style={{ width: `${(88 * i.count) / most}%` }} /><span className="text-sm font-semibold">{i.count}</span></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {changes && (
              <div className="panel p-5 sm:p-6">
                <h3 className="font-semibold">Since your last check on {new Date(changes.since).toLocaleDateString()}</h3>
                {changes.list.length === 0 ? <p className="mt-1 text-muted">Nothing changed.</p>
                  : <ul className="mt-2 list-disc space-y-1 pl-5">{changes.list.map((c) => <li key={c.name}><strong>{c.name}</strong>: {c.what}</li>)}</ul>}
              </div>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="rows">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="rows" className="text-xl font-bold">Listings</h2>
              <select className="field no-print !w-auto" aria-label="Show results" value={filter} onChange={(e) => setFilter(e.target.value as Verdict | 'all')}>
                <option value="all">All results ({reports.length})</option>
                {ORDER.map((v) => [v, reports.filter((r) => r.verdict === v).length] as const).filter(([, n]) => n).map(([v, n]) => <option key={v} value={v}>{VERDICT_LABELS[v]} ({n})</option>)}
              </select>
            </div>
            <ul className="panel divide-y divide-line">
              {rows.map((r, i) => {
                const issues = r.checks.filter((c) => c.status === 'fail' || c.status === 'warn');
                return (
                  <li key={`${r.input.npi}-${r.input.name}-${i}`} className="grid gap-x-6 gap-y-2 p-4 sm:grid-cols-[15rem_1fr] sm:px-6">
                    <div className="space-y-1.5">
                      <h3 className="font-semibold break-words">{r.input.name || r.record?.name || 'No name'}</h3>
                      <p className="font-mono text-sm text-muted">{r.input.npi || 'No NPI'}</p>
                      <VerdictTag verdict={r.verdict} />
                    </div>
                    {issues.length === 0 ? <p className="text-muted">{r.verdict === 'incomplete' ? r.nextStep : 'No differences found.'}</p> : (
                      <ul className="space-y-2">
                        {issues.map((c) => (
                          <li key={c.id} className="text-[0.95rem]"><strong>{c.label}.</strong> {c.summary}
                            {c.id !== 'freshness' && c.id !== 'exclusion' && c.found && <span className="block text-sm text-muted">Listing: {c.given || 'none'}. Registry: {c.found}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
