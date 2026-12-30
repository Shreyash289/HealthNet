import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import { normalize, orgTokens, parsePerson } from '../names';
import type { ExclusionHit, RegistryRecord } from '../types';

/** last, first, middle, business, NPI, state, exclusion type, date (YYYYMMDD) */
export type LeieRow = [string, string, string, string, string, string, string, string];
export interface LeieFile {
  source: string;
  fetchedAt: string;
  latestExclusion: string;
  rows: LeieRow[];
}

/** Plain-language summaries of the exclusion authorities in 42 USC 1320a-7. */
const REASONS: Record<string, string> = {
  '1128a1': 'Conviction for a program-related crime',
  '1128a2': 'Conviction for patient abuse or neglect',
  '1128a3': 'Felony conviction for health care fraud',
  '1128a4': 'Felony conviction involving controlled substances',
  '1128b1': 'Misdemeanor conviction for health care fraud',
  '1128b2': 'Conviction for obstructing an investigation or audit',
  '1128b3': 'Misdemeanor conviction involving controlled substances',
  '1128b4': 'License revoked, suspended or surrendered',
  '1128b5': 'Excluded or suspended from a federal or state program',
  '1128b6': 'Excessive charges or unnecessary or substandard services',
  '1128b7': 'Fraud, kickbacks or other prohibited activities',
  '1128b8': 'Entity controlled by an excluded person',
  '1128b14': 'Default on a health education loan',
  '1128b15': 'Controlling interest in an excluded entity',
};

interface Index {
  file: LeieFile;
  byNpi: Map<string, LeieRow[]>;
  byName: Map<string, LeieRow[]>;
}
let index: Promise<Index> | undefined;

const personKey = (last: string, first: string) => `P|${normalize(last)}|${normalize(first)}`;
const orgKey = (name: string) => `O|${orgTokens(name).join('')}`;

export function buildIndex(file: LeieFile): Index {
  const byNpi = new Map<string, LeieRow[]>();
  const byName = new Map<string, LeieRow[]>();
  const push = (map: Map<string, LeieRow[]>, key: string, row: LeieRow) => {
    const list = map.get(key);
    if (list) list.push(row);
    else map.set(key, [row]);
  };
  for (const row of file.rows) {
    if (row[4]) push(byNpi, row[4], row);
    push(byName, row[0] ? personKey(row[0], row[1]) : orgKey(row[3]), row);
  }
  return { file, byNpi, byName };
}

function load(): Promise<Index> {
  index ??= readFile(path.join(process.cwd(), 'data', 'leie.json.gz'))
    .then((buf) => promisify(gunzip)(buf))
    .then((buf) => buildIndex(JSON.parse(buf.toString('utf8')) as LeieFile))
    .catch((err) => {
      index = undefined;
      throw err;
    });
  return index;
}

const toHit = (row: LeieRow, basis: ExclusionHit['basis']): ExclusionHit => ({
  basis,
  name: row[0] ? [row[1], row[2], row[0]].filter(Boolean).join(' ') : row[3],
  npi: row[4],
  state: row[5],
  date: `${row[7].slice(0, 4)}-${row[7].slice(4, 6)}-${row[7].slice(6, 8)}`,
  type: row[6],
  reason: REASONS[row[6]] ?? 'See the exclusion type on the OIG site',
});

/**
 * An NPI match identifies the provider. A name match does not: about nine in ten rows on the
 * list carry no NPI, so those are reported only when the state also agrees, and only as "possible".
 */
export function findExclusions(idx: Index, q: { npi?: string; name?: string; record?: RegistryRecord | null; state?: string }): ExclusionHit[] {
  const npi = q.record?.npi ?? q.npi;
  const byNpi = (npi && idx.byNpi.get(npi)) || [];
  if (byNpi.length) return byNpi.map((r) => toHit(r, 'npi'));

  const keys = new Set<string>();
  let middle = '';
  if (q.record?.kind === 'person') {
    keys.add(personKey(q.record.last ?? '', q.record.first ?? ''));
    middle = normalize(q.record.middle);
  } else if (q.record) {
    keys.add(orgKey(q.record.name));
  } else if (q.name) {
    const p = parsePerson(q.name);
    if (p.first && p.last) keys.add(personKey(p.last, p.first));
    keys.add(orgKey(q.name));
    middle = p.middle ?? '';
  }
  const states = new Set([
    ...(q.record?.locations.map((l) => l.state) ?? []), ...(q.record?.licenseStates ?? []), ...(q.state ? [q.state] : []),
  ]);
  return [...keys]
    .flatMap((k) => idx.byName.get(k) ?? [])
    .filter((row) => {
      if (row[4] && npi) return false; // the listed person has a different NPI
      if (states.size && !states.has(row[5])) return false;
      return !(middle && row[2] && middle[0] !== normalize(row[2])[0]);
    })
    .map((r) => toHit(r, 'name'));
}

export async function screenExclusions(q: Parameters<typeof findExclusions>[1]) {
  const idx = await load();
  return { hits: findExclusions(idx, q), listDate: idx.file.fetchedAt.slice(0, 10) };
}

export async function leieStatus() {
  const { file } = await load();
  return { entries: file.rows.length, fetchedAt: file.fetchedAt, latestExclusion: file.latestExclusion };
}
