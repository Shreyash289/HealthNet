import { z } from 'zod';
import { parsePerson } from '@/lib/names';
import { allow, clientKey } from '@/lib/rate-limit';
import { screenExclusions } from '@/lib/sources/leie';
import { searchRegistry, SourceUnavailableError } from '@/lib/sources/nppes';
import type { RegistryRecord } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 30;

const Query = z
  .object({
    name: z.string().trim().max(120).default(''),
    specialty: z.string().trim().max(80).default(''),
    city: z.string().trim().max(60).default(''),
    state: z.string().trim().toUpperCase().regex(/^([A-Z]{2})?$/, 'Use a two-letter state code.').default(''),
    zip: z.string().trim().regex(/^(\d{3,5})?$/, 'Enter a ZIP code of 3 to 5 digits.').default(''),
  })
  .refine((q) => q.name || (q.specialty && (q.zip || (q.city && q.state))), {
    message: 'Enter a name, or a specialty with a ZIP code or a city and state.',
  });

export interface SearchResult {
  record: RegistryRecord;
  exclusion: 'none' | 'possible' | 'excluded' | 'unknown';
}

export async function GET(req: Request) {
  if (!allow(clientKey(req, 'search'), 60)) {
    return Response.json({ error: 'Too many searches in a minute. Wait a moment and try again.' }, { status: 429, headers: { 'retry-after': '60' } });
  }
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Invalid search' }, { status: 400 });
  const { name, ...place } = parsed.data;
  try {
    let records: RegistryRecord[];
    if (name) {
      const person = parsePerson(name);
      const batches = await Promise.all([
        person.last.length > 1 ? searchRegistry({ ...place, first: person.first || undefined, last: person.last, limit: 25 }) : [],
        searchRegistry({ ...place, organization: name, limit: 25 }),
      ]);
      records = batches.flat();
    } else {
      records = await searchRegistry({ ...place, limit: 100 });
    }
    // The registry also returns providers whose other offices match, so put the nearby office first.
    const near = (l: RegistryRecord['locations'][number]) =>
      place.zip ? l.zip.startsWith(place.zip) : place.city ? l.city.toUpperCase() === place.city.toUpperCase() && l.state === place.state : !place.state || l.state === place.state;
    const results: SearchResult[] = await Promise.all(
      records
        .filter((r) => r.active && r.locations.some(near))
        .map((r) => ({ ...r, locations: [...r.locations].sort((a, b) => Number(near(b)) - Number(near(a))) }))
        .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
        .map(async (record) => {
          const screened = await screenExclusions({ record }).catch(() => null);
          const exclusion = !screened ? 'unknown' : screened.hits.some((h) => h.basis === 'npi') ? 'excluded' : screened.hits.length ? 'possible' : 'none';
          return { record, exclusion } as const;
        }),
    );
    return Response.json({ results });
  } catch (err) {
    if (err instanceof SourceUnavailableError) return Response.json({ error: 'The NPI registry did not respond. Try again shortly.' }, { status: 503 });
    throw err;
  }
}
