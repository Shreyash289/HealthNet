import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compareSnapshots, summarize, takeSnapshot } from '@/lib/audit';
import { guessMapping, parseCsv, reportsToCsv, toInputs } from '@/lib/csv';
import type { CallEntry } from '@/lib/calls';
import { buildLetter } from '@/lib/letters';
import type { Report, Verdict } from '@/lib/types';

const report = (npi: string, verdict: Verdict, over: Partial<Report> = {}): Report => ({
  input: { name: `Clinic ${npi}`, npi }, verdict, headline: '', nextStep: '', score: 50, record: null, exclusions: [], exclusionListDate: '2026-12-10', checkedAt: '2026-12-31T00:00:00Z',
  checks: [{ id: 'phone', label: 'Phone', status: verdict === 'consistent' ? 'pass' : 'warn', summary: 'Differs', given: '1', found: '2' }], ...over,
});

describe('CSV import', () => {
  it('maps the sample file and joins address parts', () => {
    const { headers, rows } = parseCsv(readFileSync('public/sample-directory.csv', 'utf8'));
    const mapping = guessMapping(headers);
    expect(mapping).toEqual({ name: 'Provider Name', npi: 'NPI', phone: 'Office Phone', address: 'Street Address', city: 'City', state: 'State', zip: 'Zip Code' });
    expect(toInputs(rows, mapping).at(-1)).toMatchObject({ name: 'Mayo Clinic', npi: '1881018208', address: '200 First St SW, Rochester, MN 55905' });
  });
  it('understands other common headers', () => {
    expect(guessMapping(['provider_name', 'NPI_ID', 'Telephone', 'Address Line 1', 'Address Line 2', 'URL'])).toMatchObject({ name: 'provider_name', npi: 'NPI_ID', phone: 'Telephone', address: 'Address Line 1', website: 'URL' });
  });
  it('drops rows with neither a name nor an NPI', () => {
    expect(toInputs([{ n: '', p: '301-656-2000' }], { name: 'n', phone: 'p' })).toEqual([]);
  });
});

it('defuses spreadsheet formulas on export', () => {
  const csv = reportsToCsv([report('1', 'review', { input: { name: '=HYPERLINK("http://evil.example")', npi: '1' } })]);
  expect(csv).toContain(`'=HYPERLINK`);
});

describe('repeat checks', () => {
  const label = (v: Verdict) => v;
  it('reports what changed', () => {
    const before = takeSnapshot([report('1', 'consistent'), report('2', 'review')], '2026-11-30');
    const after = takeSnapshot([report('1', 'excluded'), report('2', 'review')], '2026-12-31', before);
    expect(compareSnapshots(before, after, label)).toEqual([{ name: 'Clinic 1', what: 'result went from “consistent” to “excluded”' }]);
  });
  it('does not report an outage as a change', () => {
    const before = takeSnapshot([report('1', 'consistent')], '2026-11-30');
    const down = report('1', 'incomplete', { checks: [{ id: 'npi', label: 'NPI', status: 'unknown', summary: '' }] });
    expect(compareSnapshots(before, takeSnapshot([down], '2026-12-31', before), label)).toEqual([]);
  });
});

it('summarizes results and spots one NPI under two names', () => {
  const s = summarize([report('1', 'consistent'), report('2', 'mismatch'), report('2', 'review', { input: { name: 'Other', npi: '2' } }), report('3', 'incomplete')]);
  expect(s).toMatchObject({ total: 4, judged: 3, consistent: 1, unusable: 1, sharedNpis: ['2'] });
});

describe('letters', () => {
  const entry: CallEntry = { npi: '1003000126', name: 'Jane Roe, MD', specialty: '', phone: '301-656-2000', address: '', calls: [
    { id: 'a', date: '2026-12-28', outcome: 'silent', note: '' }, { id: 'b', date: '2026-12-30', outcome: 'full', note: 'Spoke to Sam' }] };
  it('lists the calls made', () => {
    const text = buildLetter('access', [entry, { ...entry, npi: '2', calls: [] }]);
    expect(text).toContain('I contacted 1 listed provider between 2026-12-28 and 2026-12-30. None offered me an appointment.');
    expect(text).toContain('2026-12-30: Not accepting new patients. Spoke to Sam');
  });
  it('cites the directory rule in a billing dispute', () => expect(buildLetter('bill', [])).toContain('42 U.S.C. 300gg-115(b)'));
});
