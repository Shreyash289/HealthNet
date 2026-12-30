/**
 * How many excluded providers still look fine in the NPI registry?
 * Takes a fixed random sample of exclusion-list rows that carry an NPI and looks each one up.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { LeieFile } from '../lib/sources/leie';
import { lookupNpi } from '../lib/sources/nppes';

const SAMPLE = 300;
const { rows } = JSON.parse(gunzipSync(readFileSync(new URL('../data/leie.json.gz', import.meta.url))).toString('utf8')) as LeieFile;
let seed = 42;
const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const sample = rows.filter((r) => r[4]).map((r) => [random(), r[4]] as const).sort((a, b) => a[0] - b[0]).slice(0, SAMPLE).map(([, npi]) => npi);

let next = 0;
let active = 0;
let checked = 0;
await Promise.all(Array.from({ length: 5 }, async () => {
  while (next < sample.length) {
    const record = await lookupNpi(sample[next++]!).catch(() => undefined);
    if (record === undefined) continue; // the registry did not answer, so this one is left out
    checked++;
    if (record?.active) active++;
  }
}));
const p = active / checked;
const margin = 1.96 * Math.sqrt((p * (1 - p)) / checked);
console.log(`${active} of ${checked} excluded providers are active in the NPI registry: ${(100 * p).toFixed(1)}% (95% CI ${(100 * (p - margin)).toFixed(0)}-${(100 * (p + margin)).toFixed(0)}%)`);
