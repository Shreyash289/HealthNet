/**
 * Compares the version 1 score with the current engine on real registry records.
 * The records are real; the errors are generated here, so read the result as a regression
 * check on known error types, not as field accuracy.
 */
import { readFileSync } from 'node:fs';
import { isValidNpi } from '../lib/npi';
import { parseRecord, type RawRecord } from '../lib/sources/nppes';
import type { ProviderInput, RegistryRecord } from '../lib/types';
import { judge } from '../lib/verify';

/** `sample` was used while writing the matching rules. `holdout` was not, so quote that one. */
export type Dataset = 'sample' | 'holdout';
const load = (set: Dataset) =>
  (JSON.parse(readFileSync(new URL(`../tests/registry-${set}.json`, import.meta.url), 'utf8')) as RawRecord[]).map(parseRecord);
const byNpi = new Map([...load('sample'), ...load('holdout')].map((r) => [r.npi, r]));
const now = new Date('2026-12-31T00:00:00Z');

export interface Case { kind: string; genuine: boolean; input: ProviderInput }

const typo = (s: string) => (s.length > 4 ? s.slice(0, 2) + s[3] + s[2] + s.slice(4) : s);
const address = (r: RegistryRecord) => { const l = r.locations[0]!; return `${l.line1}, ${l.city}, ${l.state} ${l.zip.slice(0, 5)}`; };
const title = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export function buildCases(records: RegistryRecord[]): Case[] {
  const cases: Case[] = [];
  records.forEach((r, i) => {
    if (!r.locations[0]?.phone) return;
    const base = { npi: r.npi, phone: r.locations[0].phone, address: address(r) };
    const good = (kind: string, name: string) => cases.push({ kind, genuine: true, input: { ...base, name } });
    const bad = (kind: string, input: ProviderInput) => cases.push({ kind, genuine: false, input: { ...base, ...input } });
    good('name as registered', r.name);
    if (r.kind === 'person') {
      good('title, no middle name, credential', `Dr. ${title(r.first!)} ${title(r.last!)}, ${r.credential ?? 'MD'}`);
      good('"Last, First" order', `${r.last}, ${r.first}`);
      if (r.last!.length > 4) good('two letters swapped in last name', `${r.first} ${typo(r.last!)}`);
    } else good('punctuation and suffix changed', `${title(r.name.replace(/,? (INC|LLC|PLLC|PC|PA)\.?$/i, ''))}`);
    if (r.otherNames[0]) good('former or trade name', r.otherNames[0]);

    const other = records[(i + 37) % records.length]!;
    if (other.kind === r.kind) bad('NPI of another provider', { name: other.name });
    const family = records.find((o) => o !== r && r.kind === 'person' && o.last === r.last && o.first !== r.first);
    if (family) bad('same last name, different person', { name: family.name });
    if (r.kind === 'person') {
      const swap = r.first!.at(-1) === 'A' ? 'O' : 'A';
      bad('first name differs by its last letter', { name: `${r.first!.slice(0, -1)}${swap} ${r.last}` });
      if (r.middle && r.middle.length > 1) bad('same first and last, different middle name', { name: `${r.first} ${r.middle[0] === 'Q' ? 'Zane' : 'Quentin'} ${r.last}` });
    }
    const d = r.npi.split('');
    d[6] = String((Number(d[6]) + 3) % 10);
    bad('one wrong digit in NPI', { name: r.name, npi: d.join('') });
    bad('impossible phone number', { name: r.name, phone: '000-000-0000' });
  });
  return cases;
}

/** The scoring shipped in version 1: 60 points for any NPI that exists, 15 for ten or more digits. */
export function v1Accepts(input: ProviderInput): boolean {
  const digits = (input.phone ?? '').replace(/\D/g, '').length;
  return (byNpi.has(input.npi!) ? 60 : 0) + (digits >= 10 && digits <= 15 ? 15 : 0) >= 60;
}

export function v2Verdict(input: ProviderInput) {
  const record = isValidNpi(input.npi!) ? (byNpi.get(input.npi!) ?? null) : null;
  return judge(input, { record: { ok: true, value: record }, exclusions: { ok: true, value: { hits: [], listDate: '2026-12-30' } }, now }).verdict;
}

export function run(set: Dataset) {
  const table = new Map<string, { genuine: boolean; n: number; v1: number; v2: number; rejected: number }>();
  for (const c of buildCases(load(set))) {
    const row = table.get(c.kind) ?? { genuine: c.genuine, n: 0, v1: 0, v2: 0, rejected: 0 };
    const verdict = v2Verdict(c.input);
    row.n++;
    if (v1Accepts(c.input)) row.v1++;
    if (verdict === 'consistent') row.v2++;
    if (['mismatch', 'invalid', 'excluded'].includes(verdict)) row.rejected++;
    table.set(c.kind, row);
  }
  return table;
}

if (process.argv[1]?.endsWith('benchmark.ts')) {
  const pct = (a: number, b: number) => `${((100 * a) / b).toFixed(1)}%`;
  for (const set of ['sample', 'holdout'] as const) {
    const table = run(set);
    console.log(`\n=== ${set === 'holdout' ? 'Holdout: records not used while writing the rules' : 'Sample: records used while writing the rules'} ===`);
    for (const genuine of [true, false]) {
      const rows = [...table].filter(([, r]) => r.genuine === genuine);
      console.log(genuine ? '\nGenuine listings' : '\nBad listings (none should be accepted)');
      console.table(Object.fromEntries(rows.map(([k, r]) => [k, { cases: r.n, 'v1 accepted': pct(r.v1, r.n), 'v2 accepted': pct(r.v2, r.n), 'v2 sent to review': pct(r.n - r.v2 - r.rejected, r.n), 'v2 rejected': pct(r.rejected, r.n) }])));
      const sum = (k: 'n' | 'v1' | 'v2' | 'rejected') => rows.reduce((s, [, r]) => s + r[k], 0);
      console.log(`total ${sum('n')}: v1 accepted ${pct(sum('v1'), sum('n'))}, v2 accepted ${pct(sum('v2'), sum('n'))}, v2 rejected ${pct(sum('rejected'), sum('n'))}`);
    }
  }
}
