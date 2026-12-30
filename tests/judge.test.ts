import { describe, expect, it } from 'vitest';
import { buildIndex, findExclusions, type LeieFile } from '@/lib/sources/leie';
import type { RegistryRecord } from '@/lib/types';
import { judge, type Evidence } from '@/lib/verify';

const record: RegistryRecord = {
  npi: '1003000126', kind: 'person', name: 'JANE ROE', first: 'JANE', last: 'ROE', otherNames: [], active: true,
  specialties: ['Psychiatry'], licenseStates: ['MD'], lastUpdated: '2026-01-01',
  locations: [{ line1: '10 MAIN ST', city: 'BETHESDA', state: 'MD', zip: '20817', phone: '301-656-2000' }],
};
const evidence = (over: Partial<Evidence> = {}): Evidence => ({
  record: { ok: true, value: record }, exclusions: { ok: true, value: { hits: [], listDate: '2026-12-10' } }, now: new Date('2026-12-31'), ...over,
});
const listing = { name: 'Jane Roe', npi: '1003000126', phone: '301-656-2000', address: '10 Main Street, Bethesda, MD 20817' };
const status = (r: ReturnType<typeof judge>, id: string) => r.checks.find((c) => c.id === id)!.status;

describe('judge', () => {
  it('accepts a listing that agrees with the registry', () => {
    expect(judge(listing, evidence())).toMatchObject({ verdict: 'consistent', score: 100 });
  });
  it('rejects a real NPI attached to another name (version 1 called this verified)', () => {
    const r = judge({ ...listing, name: 'Mickey Mouse' }, evidence());
    expect(r.verdict).toBe('mismatch');
    expect(r.score).toBeLessThanOrEqual(20);
  });
  it('rejects a mistyped NPI', () => {
    expect(judge({ ...listing, npi: '1003000127' }, evidence({ record: { ok: true, value: null } })).verdict).toBe('invalid');
  });
  it('never blames the provider when a source is down', () => {
    const noRegistry = judge(listing, evidence({ record: { ok: false } }));
    expect(noRegistry.verdict).toBe('incomplete');
    expect(status(noRegistry, 'npi')).toBe('unknown');
    expect(noRegistry.score).toBeNull();
    expect(judge(listing, evidence({ exclusions: { ok: false } })).verdict).toBe('incomplete');
  });
  it('sends wrong contact details to review', () => {
    expect(judge({ ...listing, phone: '301-656-9999' }, evidence()).verdict).toBe('review');
    expect(judge({ ...listing, address: '99 Elm Ave, Bethesda, MD 20817' }, evidence()).verdict).toBe('review');
  });
  it('does not compare an address that is only a state', () => {
    expect(status(judge({ ...listing, address: 'NY' }, evidence()), 'address')).toBe('skipped');
  });
  it('says so when there is no name to compare', () => {
    expect(judge({ npi: listing.npi }, evidence()).verdict).toBe('incomplete');
  });
  it('flags stale records without changing the verdict', () => {
    const r = judge(listing, evidence({ record: { ok: true, value: { ...record, lastUpdated: '2012-05-01' } } }));
    expect(status(r, 'freshness')).toBe('warn');
    expect(r.verdict).toBe('consistent');
  });
});

describe('exclusion screening', () => {
  const file: LeieFile = {
    source: '', fetchedAt: '2026-12-10', latestExclusion: '20261201',
    rows: [
      ['ROE', 'JANE', '', '', '', 'MD', '1128b4', '20200102'],
      ['ROE', 'JANE', '', '', '', 'TX', '1128a1', '20200102'],
      ['DOE', 'JOHN', 'A', '', '1003000126', 'MD', '1128a1', '20190304'],
      ['', '', '', 'EXAMPLE PHARMACY, INC', '', 'NY', '1128a1', '20210506'],
    ],
  };
  const idx = buildIndex(file);
  it('treats an NPI match as certain', () => {
    const hits = findExclusions(idx, { record });
    expect(hits).toMatchObject([{ basis: 'npi', date: '2019-03-04', reason: 'Conviction for a program-related crime' }]);
    expect(judge(listing, evidence({ exclusions: { ok: true, value: { hits, listDate: '2026-12-10' } } }))).toMatchObject({ verdict: 'excluded', score: 0 });
  });
  it('treats a name match as possible, in the same state only', () => {
    const hits = findExclusions(idx, { record: { ...record, npi: '1881018208' } });
    expect(hits).toMatchObject([{ basis: 'name', state: 'MD' }]);
    const r = judge({ ...listing, npi: '1881018208' }, evidence({ exclusions: { ok: true, value: { hits, listDate: '2026-12-10' } } }));
    expect(r.verdict).toBe('review');
    expect(r.checks.find((c) => c.id === 'exclusion')!.summary).toContain('may not be the same provider');
  });
  it('drops a name match when the middle initials disagree', () => {
    const withMiddle = buildIndex({ ...file, rows: [['ROE', 'JANE', 'Q', '', '', 'MD', '1128b4', '20200102']] });
    expect(findExclusions(withMiddle, { record: { ...record, npi: '1881018208', middle: 'ANN' } })).toEqual([]);
  });
  it('finds businesses by name', () => {
    expect(findExclusions(idx, { name: 'Example Pharmacy' })).toHaveLength(1);
  });
});
