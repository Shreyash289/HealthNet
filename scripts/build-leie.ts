/**
 * Downloads the OIG List of Excluded Individuals/Entities and writes a compact index.
 * Dates of birth and street addresses are dropped: matching does not need them.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import Papa from 'papaparse';
import type { LeieFile, LeieRow } from '../lib/sources/leie';

const SOURCE = 'https://oig.hhs.gov/exclusions/downloadables/UPDATED.csv';
const COLUMNS = ['LASTNAME', 'FIRSTNAME', 'MIDNAME', 'BUSNAME', 'NPI', 'STATE', 'EXCLTYPE', 'EXCLDATE'];

const localFile = process.argv[2];
let csv: string;
if (localFile) {
  csv = await readFile(localFile, 'latin1');
} else {
  const res = await fetch(SOURCE, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`OIG download failed: HTTP ${res.status}`);
  csv = Buffer.from(await res.arrayBuffer()).toString('latin1');
}

const { data, meta } = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
const missing = COLUMNS.filter((c) => !meta.fields?.includes(c));
if (missing.length) throw new Error(`OIG file layout changed, missing: ${missing.join(', ')}`);
// A truncated download must not silently shrink the list and clear people who are still excluded.
if (data.length < 70_000) throw new Error(`Only ${data.length} rows; expected more than 70,000. Refusing to write.`);

const rows = data
  .filter((r) => r.REINDATE === '00000000' || !r.REINDATE)
  .map((r) => COLUMNS.map((c) => (r[c] ?? '').trim()).map((v, i) => (i === 4 && v === '0000000000' ? '' : v)) as LeieRow);
const file: LeieFile = {
  source: SOURCE,
  fetchedAt: new Date().toISOString(),
  latestExclusion: rows.reduce((max, r) => (r[7] > max ? r[7] : max), ''),
  rows,
};
const out = gzipSync(JSON.stringify(file), { level: 9 });
await writeFile(new URL('../data/leie.json.gz', import.meta.url), out);
console.log(`${rows.length} exclusions, latest ${file.latestExclusion}, ${(out.length / 1e6).toFixed(2)} MB`);
