import { matchDoctorName, nameTokens, numberQuery, sameNumber, degreeLevel } from './match';
import type { Degree, Doctor, RegisterResult } from './types';

/** The public search behind nmc.org.in/information-desk/indian-medical-register. */
const ENDPOINT = 'https://nmc.org.in/indian-medical-register/search';
const TTL_MS = 6 * 60 * 60 * 1000;
const PAGE = 100;

export class RegisterUnavailableError extends Error {}

interface RawDoctor {
  name?: string; registration_no?: string; state_medical_council?: string; registration_date?: string; year_of_info?: number;
  qualification?: string; qualification_year?: string; university?: string; removed_status?: unknown;
  additional_qualifications?: { qualification?: string; year?: string; university?: string }[];
}
interface RawPage { success?: boolean; data?: RawDoctor[]; pagination?: { total?: number } }

const tidy = (v: string | undefined) => (v ?? '').replace(/\s+/g, ' ').replace(/^[\s.,-]+|[\s,-]+$/g, '');

export function parseDoctor(raw: RawDoctor): Doctor {
  const degrees: Degree[] = [
    { qualification: raw.qualification, year: raw.qualification_year, university: raw.university },
    ...(raw.additional_qualifications ?? []),
  ].flatMap((q) => {
    const name = tidy(q.qualification);
    const year = q.year?.match(/\b(19|20)\d\d\b/)?.[0];
    return name ? [{ name, year, from: tidy(q.university) || undefined, level: degreeLevel(name) }] : [];
  });
  const mark = String(raw.removed_status ?? '0').trim().toLowerCase();
  return {
    // Some councils add "S/O ..." after the name, which is a parent's name.
    name: tidy(raw.name?.replace(/\s+/g, ' ').replace(/\b[SDWC]\s*\/\s*O\b.*$/i, '').replace(/^\(?(MISS|MRS?|DR)\.?\)?\s+/i, '')),
    number: tidy(raw.registration_no),
    council: tidy(raw.state_medical_council),
    year: raw.registration_date?.match(/(19|20)\d\d/)?.[0] ?? (raw.year_of_info ? String(raw.year_of_info) : undefined),
    degrees,
    removed: !['', '0', 'null', 'false', 'no', 'n'].includes(mark),
  };
}

export interface RegisterPage { doctors: Doctor[]; total: number }
export type SearchRegister = (q: { name?: string; number?: string; council?: string }) => Promise<RegisterPage>;

const cache = new Map<string, { at: number; value: RegisterPage }>();

export const searchRegister: SearchRegister = async ({ name = '', number = '', council = '' }) => {
  const qs = new URLSearchParams({ search_type: 'advance', name, reg_no: number, year: '', state: council, page: '1', per_page: String(PAGE) }).toString();
  const hit = cache.get(qs);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  let cause: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${ENDPOINT}?${qs}`, {
        headers: { 'user-agent': process.env.APP_USER_AGENT ?? 'HealthNet/3.0', accept: 'application/json', 'x-requested-with': 'XMLHttpRequest' },
        signal: AbortSignal.timeout(9000), cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const body = (await res.json()) as RawPage;
      // An error page must never read as "no such doctor".
      if (!body.success || !Array.isArray(body.data)) throw new Error('Unexpected response');
      const value = { doctors: body.data.map(parseDoctor), total: body.pagination?.total ?? body.data.length };
      if (cache.size > 1000) cache.clear();
      cache.set(qs, { at: Date.now(), value });
      return value;
    } catch (err) { cause = err; }
  }
  throw new RegisterUnavailableError('The Indian Medical Register did not respond', { cause });
};

function unique(doctors: Doctor[]): Doctor[] {
  const seen = new Set<string>();
  return doctors.filter((d) => {
    const key = `${d.council}|${d.number}|${nameTokens(d.name).join(' ')}`;
    return !seen.has(key) && seen.add(key);
  });
}

/** The register only finds words in the order it stores them, so try the ways a name gets written. */
async function byName(name: string, council: string, search: SearchRegister): Promise<RegisterPage> {
  const tokens = nameTokens(name);
  const words = tokens.filter((t) => t.length > 1);
  if (!words.length) return { doctors: [], total: 0 };
  // Full matches first, then partial ones.
  const fits = (p: RegisterPage) => p.doctors.filter((d) => matchDoctorName(name, d.name) !== 'different');
  const best = (ds: Doctor[]) => [...ds].sort((a, b) => Number(matchDoctorName(name, b.name) === 'same') - Number(matchDoctorName(name, a.name) === 'same'));
  const orders = [tokens.join(' ')];
  if (tokens.length > 1) orders.push([tokens.at(-1)!, ...tokens.slice(0, -1)].join(' '));
  if (tokens.length > 2) orders.push([...tokens.slice(1), tokens[0]!].join(' '));
  const pages = await Promise.all(orders.map((o) => search({ name: o, council })));
  const direct = best(unique(pages.flatMap(fits)));
  const total = Math.max(...pages.map((p) => p.total));
  if (direct.length || total > PAGE) return { doctors: direct, total: Math.max(direct.length, total > PAGE ? total : 0) };
  if (words.length < 2) return { doctors: [], total: 0 };
  // A middle name may sit in between. Look up the rarest-looking word and compare the rest here.
  const rare = [...words].sort((a, b) => b.length - a.length).slice(0, 2);
  const wide = await Promise.all(rare.map((w) => search({ name: w, council })));
  const found = best(unique(wide.flatMap(fits)));
  return { doctors: found, total: found.length || !wide.some((p) => p.total > PAGE) ? found.length : -1 };
}

export async function checkDoctor(input: { name?: string; number?: string; council?: string }, search: SearchRegister = searchRegister): Promise<RegisterResult> {
  const name = input.name?.trim() ?? '';
  const council = input.council ?? '';
  const number = input.number?.trim() ?? '';
  const done = (verdict: RegisterResult['verdict'], doctors: Doctor[], total = doctors.length): RegisterResult => ({
    verdict: doctors.length === 1 && doctors[0]!.removed && verdict !== 'mismatch' ? 'removed' : verdict, doctors: doctors.slice(0, 25), total,
  });

  if (!number) {
    const page = await byName(name, council, search);
    if (!page.doctors.length) return page.total === 0 ? done('not_found', []) : done('narrow', [], Math.max(0, page.total));
    return done(page.total > PAGE ? 'narrow' : 'choose', page.doctors, Math.max(page.doctors.length, page.total));
  }

  const page = await search({ number: numberQuery(number), council });
  const holders = unique(page.doctors.filter((d) => sameNumber(number, d.number)));
  // Short numbers sit inside thousands of longer ones, so the page may not have reached the right one.
  const cutShort = page.total > PAGE;
  if (!name) {
    if (!holders.length) return cutShort ? done('narrow', [], page.total) : done('not_found', []);
    return done('choose', holders);
  }
  const fits = holders.map((d) => ({ d, fit: matchDoctorName(name, d.name) }));
  const same = fits.filter((f) => f.fit === 'same').map((f) => f.d);
  if (same.length) return done('registered', same);
  const similar = fits.filter((f) => f.fit === 'similar').map((f) => f.d);
  if (similar.length) return done('similar', similar);
  if (cutShort) {
    // The doctor's own name reaches the entry that the number search could not.
    const named = (await byName(name, council, search)).doctors;
    const exact = named.filter((d) => sameNumber(number, d.number));
    if (exact.length) return done(exact.some((d) => matchDoctorName(name, d.name) === 'same') ? 'registered' : 'similar', exact);
    return done('narrow', named.slice(0, 10), page.total);
  }
  const elsewhere = (await byName(name, council, search)).doctors.filter((d) => matchDoctorName(name, d.name) === 'same');
  if (elsewhere.length) return done('other_number', elsewhere);
  return holders.length ? done('mismatch', holders) : done('not_found', []);
}
