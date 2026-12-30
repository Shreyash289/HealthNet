import type { CheckId, Report, Verdict } from './types';

export interface Snapshot { at: string; rows: Record<string, { name: string; verdict: Verdict; phone: string; address: string }> }
export interface Change { name: string; what: string }

const keyOf = (r: Report) => r.input.npi || r.input.name || '';
const isDown = (r: Report) => r.checks.some((c) => (c.id === 'npi' || c.id === 'exclusion') && c.status === 'unknown');

/** A row whose sources were down says nothing new, so it keeps its earlier entry. */
export function takeSnapshot(reports: Report[], at: string, previous?: Snapshot | null): Snapshot {
  const rows: Snapshot['rows'] = {};
  for (const r of reports) {
    const key = keyOf(r);
    if (isDown(r)) {
      if (previous?.rows[key]) rows[key] = previous.rows[key];
      continue;
    }
    rows[key] = { name: r.input.name || r.record?.name || key, verdict: r.verdict, phone: r.record?.locations[0]?.phone ?? '', address: r.record?.locations[0]?.line1 ?? '' };
  }
  return { at, rows };
}

export function compareSnapshots(before: Snapshot, after: Snapshot, label: (v: Verdict) => string): Change[] {
  return Object.entries(after.rows).flatMap(([key, now]) => {
    const was = before.rows[key];
    if (!was) return [];
    const what: string[] = [];
    if (was.verdict !== now.verdict) what.push(`result went from “${label(was.verdict)}” to “${label(now.verdict)}”`);
    if (was.phone !== now.phone) what.push('registry phone changed');
    if (was.address !== now.address) what.push('registry address changed');
    return what.length ? [{ name: now.name, what: what.join('; ') }] : [];
  });
}

const ISSUES: [CheckId, string][] = [
  ['exclusion', 'On or possibly on the exclusion list'], ['name', 'Name does not match the NPI'], ['npi', 'NPI invalid or inactive'],
  ['phone', 'Phone differs or cannot be dialled'], ['address', 'Address differs'], ['freshness', 'Registry record over 3 years old'], ['website', 'Website down or does not mention the provider'],
];

export function summarize(reports: Report[]) {
  const count = (v: Verdict) => reports.filter((r) => r.verdict === v).length;
  const judged = reports.length - count('incomplete');
  const seen = new Map<string, Set<string>>();
  for (const r of reports) if (r.input.npi) seen.set(r.input.npi, (seen.get(r.input.npi) ?? new Set()).add((r.input.name ?? '').toLowerCase()));
  return {
    total: reports.length, judged,
    consistent: count('consistent'), review: count('review'), incomplete: count('incomplete'),
    unusable: count('mismatch') + count('invalid') + count('excluded'),
    issues: ISSUES.map(([id, label]) => ({ id, label, count: reports.filter((r) => r.checks.some((c) => c.id === id && (c.status === 'fail' || c.status === 'warn'))).length }))
      .filter((i) => i.count > 0).sort((a, b) => b.count - a.count),
    sharedNpis: [...seen].filter(([, names]) => names.size > 1).map(([npi]) => npi),
  };
}
