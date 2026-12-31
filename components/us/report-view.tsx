'use client';
import { useCallList } from '@/lib/calls';
import type { Report } from '@/lib/types';
import { CheckTag, VerdictTag } from '../status';

const Cell = ({ label, children }: { label: string; children?: React.ReactNode }) => (
  <div className={`min-w-0 ${children ? '' : 'hidden sm:block'}`}>
    <span className="block text-xs font-semibold text-muted sm:hidden">{label}</span>
    <span className="break-words">{children}</span>
  </div>
);

export function ReportView({ report }: { report: Report }) {
  const calls = useCallList();
  const { record, checks } = report;
  return (
    <section aria-labelledby="result" className="panel overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4 p-5 sm:p-6">
        <div className="max-w-xl space-y-2">
          <VerdictTag verdict={report.verdict} />
          <h2 id="result" className="text-2xl font-bold">{report.headline}</h2>
          <p>{report.nextStep}</p>
        </div>
        {report.score !== null && (
          <div>
            <div className="text-4xl font-bold">{report.score}<span className="text-lg font-normal text-muted"> / 100</span></div>
            <div className="text-sm text-muted">match score</div>
          </div>
        )}
      </div>

      <div className="border-t border-line">
        <div className="hidden grid-cols-[9rem_1fr_1fr_1.4fr] gap-4 bg-sunken px-6 py-2 text-sm font-semibold text-muted sm:grid" aria-hidden>
          <span>Detail</span><span>What you have</span><span>What the record says</span><span>Result</span>
        </div>
        <ul>
          {checks.map((c) => (
            <li key={c.id} className="grid gap-x-4 gap-y-2 border-t border-line px-5 py-3.5 first:border-t-0 sm:grid-cols-[9rem_1fr_1fr_1.4fr] sm:px-6">
              <h3 className="font-semibold">{c.label}</h3>
              <Cell label="What you have">{c.given}</Cell>
              <Cell label="What the record says">{c.found}</Cell>
              <div className="space-y-1"><CheckTag status={c.status} label={c.status !== 'pass' ? undefined : c.id === 'exclusion' ? 'Clear' : c.id === 'freshness' ? 'Recent' : c.id === 'npi' ? 'Active' : undefined} /><p className="text-sm text-muted">{c.summary}</p></div>
            </li>
          ))}
        </ul>
      </div>

      {record && record.locations.length > 1 && (
        <details className="border-t border-line px-5 py-3 sm:px-6">
          <summary className="cursor-pointer font-semibold">All {record.locations.length} practice locations in the registry</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {record.locations.map((l) => <li key={`${l.line1}${l.zip}`}>{l.line1}, {l.city}, {l.state} {l.zip.slice(0, 5)}{l.phone && `, ${l.phone}`}</li>)}
          </ul>
        </details>
      )}

      <div className="space-y-4 border-t border-line px-5 py-4 sm:px-6">
        <div className="no-print flex flex-wrap gap-2">
          {record && (calls.has(record.npi)
            ? <span className="inline-flex min-h-11 items-center px-1 font-semibold text-good">On your call list</span>
            : <button className="btn btn-quiet" onClick={() => calls.add(record)}>Add to call list</button>)}
          <button className="btn btn-quiet" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
        <p className="text-sm text-muted">
          Checked {new Date(report.checkedAt).toLocaleString()} against the{' '}
          <a href={record ? `https://npiregistry.cms.hhs.gov/provider-view/${record.npi}` : 'https://npiregistry.cms.hhs.gov/'}>NPI registry</a>
          {report.exclusionListDate && <> and the <a href="https://exclusions.oig.hhs.gov/">OIG exclusion list</a> downloaded {report.exclusionListDate}</>}.
        </p>
      </div>
    </section>
  );
}
