import { bestAddressMatch, formatAddress } from './address';
import { matchOrganization, matchPerson, orgTokens, parsePerson, stronger, type NameMatch } from './names';
import { cleanNpi, isValidNpi } from './npi';
import { formatPhone, isDialable, normalizePhone } from './phone';
import { screenExclusions } from './sources/leie';
import { lookupNpi } from './sources/nppes';
import { readSite, type SiteResult } from './sources/website';
import type { Check, CheckId, ExclusionHit, ProviderInput, RegistryRecord, Report, Verdict } from './types';

/** How much each check counts toward the match score. Exclusion is a gate, so it has no weight. */
export const WEIGHTS: Record<CheckId, number> = { name: 35, npi: 20, phone: 15, address: 15, freshness: 10, website: 5, exclusion: 0 };
const STALE_AFTER_YEARS = 3;

export type Fetched<T> = { ok: true; value: T } | { ok: false };

/** Everything learned from outside sources, so that judging it stays a pure function. */
export interface Evidence {
  record: Fetched<RegistryRecord | null>;
  exclusions: Fetched<{ hits: ExclusionHit[]; listDate: string }>;
  site?: SiteResult;
  now: Date;
}

export function matchName(given: string, record: RegistryRecord): NameMatch {
  if (record.kind === 'organization') {
    return [record.name, ...record.otherNames].map((n) => matchOrganization(given, n)).reduce(stronger);
  }
  const names = [{ first: record.first ?? '', middle: record.middle, last: record.last ?? '' }, ...record.otherNames.map(parsePerson)];
  return names.map((n) => matchPerson(given, n)).reduce(stronger);
}

export function judge(input: ProviderInput, ev: Evidence): Report {
  const npi = cleanNpi(input.npi);
  const record = ev.record.ok ? ev.record.value : null;
  const checks: Check[] = [];
  const add = (id: CheckId, label: string, rest: Omit<Check, 'id' | 'label'>) => checks.push({ id, label, ...rest });

  // NPI
  const npiBase = { given: input.npi };
  if (!npi) add('npi', 'NPI number', { status: 'skipped', summary: 'No NPI was given.' });
  else if (!isValidNpi(npi)) add('npi', 'NPI number', { ...npiBase, status: 'fail', summary: 'This number fails the NPI check digit, so it was never issued. Look for a typo.' });
  else if (!ev.record.ok) add('npi', 'NPI number', { ...npiBase, status: 'unknown', summary: 'The NPI registry did not respond. Try again shortly.' });
  else if (!record) add('npi', 'NPI number', { ...npiBase, status: 'fail', summary: 'The registry has no provider with this number. It may be mistyped or deactivated.' });
  else if (!record.active) add('npi', 'NPI number', { ...npiBase, status: 'fail', summary: 'This NPI is no longer active.', found: record.npi });
  else add('npi', 'NPI number', { ...npiBase, status: 'pass', summary: 'Active in the national registry.', found: record.npi });

  // Name
  let nameMatch: NameMatch | null = null;
  if (!input.name) add('name', 'Name', { status: 'skipped', summary: 'No name was given to compare.', found: record?.name });
  else if (!record) add('name', 'Name', { given: input.name, status: 'unknown', summary: 'There is no registry record to compare with.' });
  else {
    nameMatch = matchName(input.name, record);
    const base = { given: input.name, found: [record.name, record.credential].filter(Boolean).join(', ') };
    if (nameMatch === 'different') add('name', 'Name', { ...base, status: 'fail', summary: 'This NPI belongs to someone else.' });
    else if (nameMatch === 'partial') add('name', 'Name', { ...base, status: 'warn', summary: 'Only part of the name agrees with the registry.' });
    else add('name', 'Name', { ...base, status: 'pass', summary: nameMatch === 'exact' ? 'Same as the registry.' : 'Agrees with the registry, allowing for a short form, former name or spelling.' });
  }

  // Exclusion list
  const hits = ev.exclusions.ok ? ev.exclusions.value.hits : [];
  const certain = hits.find((h) => h.basis === 'npi');
  if (!ev.exclusions.ok) add('exclusion', 'Federal exclusion list', { status: 'unknown', summary: 'The exclusion list could not be read.' });
  else if (certain) add('exclusion', 'Federal exclusion list', { status: 'fail', summary: `Excluded since ${certain.date}. ${certain.reason}.`, found: certain.name });
  else if (hits.length) add('exclusion', 'Federal exclusion list', { status: 'warn', summary: `${hits.length === 1 ? 'Someone' : `${hits.length} people or businesses`} with this name in the same state ${hits.length === 1 ? 'is' : 'are'} on the list, without an NPI. This may not be the same provider. Confirm on the OIG site.`, found: hits[0]!.name });
  else add('exclusion', 'Federal exclusion list', { status: 'pass', summary: 'Not found on the list.' });

  // Phone
  if (!input.phone) add('phone', 'Phone', { status: 'skipped', summary: 'No phone was given.', found: formatPhone(record?.locations[0]?.phone) || undefined });
  else if (!isDialable(input.phone)) add('phone', 'Phone', { given: input.phone, status: 'fail', summary: 'This is not a working US phone number format.', found: formatPhone(record?.locations[0]?.phone) || undefined });
  else if (!record || !record.locations.some((l) => l.phone)) add('phone', 'Phone', { given: input.phone, status: 'unknown', summary: 'The registry has no number to compare with.' });
  else {
    const at = record.locations.find((l) => normalizePhone(l.phone) === normalizePhone(input.phone));
    add('phone', 'Phone', at
      ? { given: input.phone, status: 'pass', summary: 'Listed in the registry for this provider.', found: formatPhone(at.phone) }
      : { given: input.phone, status: 'warn', summary: 'The registry lists a different number.', found: formatPhone(record.locations.find((l) => l.phone)?.phone) });
  }

  // Address
  if (!input.address) add('address', 'Address', { status: 'skipped', summary: 'No address was given.', found: record?.locations[0] && formatAddress(record.locations[0]) });
  else if (/^\W*[A-Za-z]{2}\W*$/.test(input.address)) add('address', 'Address', { given: input.address, status: 'skipped', summary: 'Only a state was given.', found: record?.locations[0] && formatAddress(record.locations[0]) });
  else if (!record?.locations.length) add('address', 'Address', { given: input.address, status: 'unknown', summary: 'There is no registry address to compare with.' });
  else {
    const { match, address } = bestAddressMatch(input.address, record.locations);
    const base = { given: input.address, found: address && formatAddress(address) };
    if (match === 'street') add('address', 'Address', { ...base, status: 'pass', summary: 'Matches a practice location in the registry.' });
    else if (match === 'zip' || match === 'city') add('address', 'Address', { ...base, status: 'warn', summary: 'Same area, but a different street address.' });
    else add('address', 'Address', { ...base, status: 'warn', summary: 'The registry does not list a practice here.' });
  }

  // Freshness
  if (!record?.lastUpdated) add('freshness', 'Record age', { status: 'unknown', summary: 'No update date is available.' });
  else {
    const years = (ev.now.getTime() - Date.parse(record.lastUpdated)) / (365.25 * 864e5);
    add('freshness', 'Record age', years <= STALE_AFTER_YEARS
      ? { status: 'pass', summary: `The provider last updated this record on ${record.lastUpdated}.`, found: record.lastUpdated }
      : { status: 'warn', summary: `Not updated for ${Math.floor(years)} years, so the details may be out of date.`, found: record.lastUpdated });
  }

  // Website
  if (!input.website) add('website', 'Website', { status: 'skipped', summary: 'No website was given.' });
  else if (!ev.site) add('website', 'Website', { given: input.website, status: 'unknown', summary: 'The website was not checked.' });
  else if (ev.site.state !== 'ok') {
    add('website', 'Website', { given: input.website, status: ev.site.state === 'blocked' ? 'unknown' : ev.site.state === 'refused' ? 'fail' : 'warn', summary: `${ev.site.detail}.` });
  } else {
    const text = ev.site.text.toUpperCase();
    const digits = text.replace(/[^0-9]/g, '');
    const phones = [input.phone, ...(record?.locations.map((l) => l.phone) ?? [])].map(normalizePhone).filter((p) => p.length === 10);
    const last = record?.kind === 'person' ? record.last : input.name && !record ? parsePerson(input.name).last : undefined;
    const org = orgTokens(record?.kind === 'organization' ? record.name : '');
    const mentionsName = last ? new RegExp(`\\b${last.toUpperCase().replace(/[^A-Z' -]/g, '')}\\b`).test(text) : org.length > 0 && org.every((t) => text.includes(t));
    add('website', 'Website', mentionsName || phones.some((p) => digits.includes(p))
      ? { given: input.website, status: 'pass', summary: 'The site is up and mentions this provider.', found: ev.site.host }
      : { given: input.website, status: 'warn', summary: 'The site is up, but its front page does not mention this provider.', found: ev.site.host });
  }

  const get = (id: CheckId) => checks.find((c) => c.id === id)!;
  let earned = 0;
  let possible = 0;
  for (const c of checks) {
    if (c.status === 'unknown' || c.status === 'skipped' || WEIGHTS[c.id] === 0) continue;
    possible += WEIGHTS[c.id];
    if (c.status === 'pass') earned += WEIGHTS[c.id];
    else if (c.status === 'warn') earned += WEIGHTS[c.id] * 0.4;
  }
  let score = possible ? Math.round((earned / possible) * 100) : null;

  let verdict: Verdict;
  let headline: string;
  let nextStep: string;
  if (certain) {
    [verdict, headline, nextStep] = ['excluded', 'On the federal exclusion list', 'Medicare, Medicaid and other federal programs will not pay for care from this provider. Confirm the entry on the OIG site before acting on it.'];
    score = 0;
  } else if (get('npi').status === 'fail') {
    [verdict, headline, nextStep] = ['invalid', 'This NPI is not valid', 'Ask the provider or plan for the correct 10-digit NPI, or search by name to find it.'];
    score = Math.min(score ?? 0, 20);
  } else if (nameMatch === 'different') {
    [verdict, headline, nextStep] = ['mismatch', 'The NPI belongs to a different provider', `The registry says this NPI belongs to ${record!.name}. Do not rely on this listing until the number is corrected.`];
    score = Math.min(score ?? 0, 20);
  } else if (!npi || get('npi').status === 'unknown' || !input.name || get('exclusion').status === 'unknown') {
    verdict = 'incomplete';
    headline = 'Not enough to go on yet';
    nextStep = !npi ? 'Add an NPI. You can find it by searching for the provider by name.'
      : !input.name ? 'Add the provider’s name, so it can be compared with the registry.'
        : 'One of the sources did not respond. This is not a sign of a problem with the provider. Try again shortly.';
  } else if (['name', 'exclusion', 'phone', 'address', 'website'].some((id) => ['warn', 'fail'].includes(get(id as CheckId).status))) {
    [verdict, headline, nextStep] = ['review', 'Real provider, but some details disagree', 'Call the office before you rely on this listing. Ask whether they practise at this address and accept your plan.'];
  } else {
    [verdict, headline, nextStep] = ['consistent', 'The details agree with federal records', 'Still call to ask whether they accept your plan and new patients. No public record shows that.'];
  }

  return {
    input, verdict, headline, nextStep, score, checks, record, exclusions: hits,
    exclusionListDate: ev.exclusions.ok ? ev.exclusions.value.listDate : null,
    checkedAt: ev.now.toISOString(),
  };
}

const settle = <T>(p: Promise<T>): Promise<Fetched<T>> => p.then((value) => ({ ok: true as const, value }), () => ({ ok: false as const }));

export async function verifyProvider(input: ProviderInput): Promise<Report> {
  const npi = cleanNpi(input.npi);
  const [record, site] = await Promise.all([
    isValidNpi(npi) ? settle(lookupNpi(npi)) : Promise.resolve({ ok: true as const, value: null }),
    input.website ? readSite(input.website) : undefined,
  ]);
  const state = input.address?.toUpperCase().match(/\b([A-Z]{2})\b(?=[\s,]*(?:\d{5}(?:-\d{4})?)?\s*$)/)?.[1];
  const exclusions = await settle(screenExclusions({ npi, name: input.name, record: record.ok ? record.value : null, state }));
  return judge(input, { record, exclusions, site, now: new Date() });
}
