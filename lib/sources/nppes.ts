import { fetch } from 'undici';
import { trustedAgent } from '../net';
import type { RegistryLocation, RegistryRecord } from '../types';

const ENDPOINT = 'https://npiregistry.cms.hhs.gov/api/';
const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; value: RegistryRecord[] }>();

export class SourceUnavailableError extends Error {}

interface RawAddress {
  address_1?: string; address_2?: string; address_purpose?: string; city?: string; state?: string;
  postal_code?: string; telephone_number?: string; country_code?: string;
}
export interface RawRecord {
  number: string | number;
  enumeration_type: string;
  basic: Record<string, string | undefined>;
  addresses?: RawAddress[];
  practiceLocations?: RawAddress[];
  taxonomies?: { desc?: string; state?: string | null; primary?: boolean }[];
  other_names?: Record<string, string | undefined>[];
}

const personName = (n: Record<string, string | undefined>) =>
  [n.first_name, n.middle_name, n.last_name].filter((p) => p && p !== '--').join(' ');

export function parseRecord(raw: RawRecord): RegistryRecord {
  const b = raw.basic;
  const kind = raw.enumeration_type === 'NPI-2' ? 'organization' : 'person';
  const seen = new Set<string>();
  const locations: RegistryLocation[] = [];
  for (const a of [...(raw.addresses ?? []), ...(raw.practiceLocations ?? [])]) {
    // Mailing addresses are often billing offices, so they are not somewhere a patient can go.
    if (a.address_purpose === 'MAILING' || (a.country_code && a.country_code !== 'US')) continue;
    const key = `${a.address_1}|${a.postal_code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    locations.push({
      line1: a.address_1 ?? '', line2: a.address_2 || undefined, city: a.city ?? '', state: a.state ?? '',
      zip: a.postal_code ?? '', phone: a.telephone_number ?? '',
    });
  }
  const taxonomies = [...(raw.taxonomies ?? [])].sort((x, y) => Number(y.primary) - Number(x.primary));
  return {
    npi: String(raw.number),
    kind,
    name: kind === 'organization' ? (b.organization_name ?? '') : personName(b),
    first: b.first_name, middle: b.middle_name, last: b.last_name, credential: b.credential,
    otherNames: (raw.other_names ?? []).map((n) => n.organization_name || personName(n)).filter(Boolean),
    active: b.status === 'A',
    specialties: [...new Set(taxonomies.map((t) => t.desc).filter((d): d is string => Boolean(d)))],
    licenseStates: [...new Set(taxonomies.map((t) => t.state).filter((s): s is string => Boolean(s)))],
    locations,
    lastUpdated: b.certification_date && b.certification_date > (b.last_updated ?? '') ? b.certification_date : (b.last_updated ?? ''),
  };
}

async function query(params: Record<string, string>): Promise<RegistryRecord[]> {
  const qs = new URLSearchParams({ version: '2.1', ...params }).toString();
  const hit = cache.get(qs);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${ENDPOINT}?${qs}`, { dispatcher: trustedAgent, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as { results?: RawRecord[]; Errors?: { description?: string }[] };
      // The registry reports errors with a 200 status, so an error must not be read as "no such provider".
      if (!Array.isArray(body.results)) throw new Error(body.Errors?.[0]?.description ?? 'Unexpected response');
      const value = body.results.map(parseRecord);
      if (cache.size > 2000) cache.clear();
      cache.set(qs, { at: Date.now(), value });
      return value;
    } catch (err) {
      lastError = err;
    }
  }
  throw new SourceUnavailableError('The NPI registry did not respond', { cause: lastError });
}

export async function lookupNpi(npi: string): Promise<RegistryRecord | null> {
  return (await query({ number: npi })).find((r) => r.npi === npi) ?? null;
}

export interface SearchParams {
  name?: string; first?: string; last?: string; organization?: string;
  specialty?: string; city?: string; state?: string; zip?: string; limit?: number;
}

export async function searchRegistry(p: SearchParams): Promise<RegistryRecord[]> {
  const params: Record<string, string> = { limit: String(p.limit ?? 50) };
  const wild = (v: string) => (v.length >= 2 ? `${v}*` : v);
  if (p.organization) params.organization_name = wild(p.organization);
  if (p.last) params.last_name = p.last;
  if (p.first) Object.assign(params, { first_name: wild(p.first), use_first_name_alias: 'true' });
  if (p.specialty) params.taxonomy_description = p.specialty;
  if (p.city) params.city = p.city;
  if (p.state) params.state = p.state;
  if (p.zip) params.postal_code = wild(p.zip);
  if (p.zip || p.city) params.address_purpose = 'LOCATION';
  return query(params);
}

export function clearRegistryCache() {
  cache.clear();
}
