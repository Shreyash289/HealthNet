import Papa from 'papaparse';
import { VERDICT_LABELS } from './labels';
import { cleanNpi } from './npi';
import type { ProviderInput, Report } from './types';

export const FIELDS = ['name', 'npi', 'phone', 'address', 'city', 'state', 'zip', 'website'] as const;
export type Field = (typeof FIELDS)[number];
export type Mapping = Partial<Record<Field, string>>;

const ALIASES: Record<Field, RegExp[]> = {
  name: [/^(provider|practice|clinic|facility|organi[sz]ation|full|display)?name$/, /providername|facilityname|practicename/],
  npi: [/^npi(number|id|no)?$/, /npi/],
  phone: [/^(office|practice|work)?(phone|telephone|tel)(number|no)?$/, /phone|telephone/],
  address: [/^(street|practice|office)?address(line)?1?$/, /^street$/, /address/],
  city: [/^city$|city$/],
  state: [/^state(code)?$/, /state$/],
  zip: [/^(zip|zipcode|postalcode|postcode)$/, /zip|postal/],
  website: [/^(website|url|web|site|homepage)$/, /website|url/],
};

/** Guess which column holds which field. Exact names win over loose ones, and no column is used twice. */
export function guessMapping(headers: string[]): Mapping {
  const mapping: Mapping = {};
  const used = new Set<string>();
  for (const field of FIELDS) {
    for (const pattern of ALIASES[field]) {
      const hit = headers.find((h) => !used.has(h) && pattern.test(h.toLowerCase().replace(/[^a-z0-9]/g, '')));
      if (hit) {
        mapping[field] = hit;
        used.add(hit);
        break;
      }
    }
  }
  return mapping;
}

export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const { data, meta } = Papa.parse<Record<string, string>>(text.replace(/^\ufeff/, ''), { header: true, skipEmptyLines: 'greedy' });
  return { headers: (meta.fields ?? []).filter(Boolean), rows: data };
}

export function toInputs(rows: Record<string, string>[], m: Mapping): ProviderInput[] {
  const get = (r: Record<string, string>, f: Field) => (m[f] ? (r[m[f]!] ?? '').trim() : '');
  return rows
    .map((r) => ({
      name: get(r, 'name').slice(0, 160), npi: cleanNpi(get(r, 'npi')).slice(0, 20), phone: get(r, 'phone').slice(0, 40), website: get(r, 'website').slice(0, 300),
      address: [get(r, 'address'), get(r, 'city'), [get(r, 'state'), get(r, 'zip')].filter(Boolean).join(' ')].filter(Boolean).join(', ').slice(0, 240),
    }))
    .filter((i) => i.name || i.npi);
}

/** Spreadsheets run cells that start with these characters as formulas. */
const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

export function reportsToCsv(reports: Report[]): string {
  const found = (r: Report, id: string) => {
    const c = r.checks.find((x) => x.id === id);
    return c && c.status !== 'pass' ? (c.found ?? '') : '';
  };
  return Papa.unparse(reports.map((r) => Object.fromEntries(Object.entries({
    name: r.input.name ?? '', npi: r.input.npi ?? '', phone: r.input.phone ?? '', address: r.input.address ?? '',
    result: VERDICT_LABELS[r.verdict], match_score: r.score === null ? '' : String(r.score),
    issues: r.checks.filter((c) => c.status === 'fail' || c.status === 'warn').map((c) => `${c.label}: ${c.summary}`).join(' | '),
    registry_name: r.record?.name ?? '', registry_phone_if_different: found(r, 'phone'), registry_address_if_different: found(r, 'address'),
    registry_last_updated: r.record?.lastUpdated ?? '', exclusion_list_date: r.exclusionListDate ?? '', checked_at: r.checkedAt,
  }).map(([k, v]) => [k, safe(v)]))));
}
