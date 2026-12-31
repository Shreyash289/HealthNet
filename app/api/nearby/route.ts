import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { within } from '@/lib/country';
import { askOverpass, MapUnavailableError } from '@/lib/places/collect';
import { APP_HEADERS, findNearby, PlaceNotFoundError } from '@/lib/places/osm';
import { isPlaceType, type PlaceType } from '@/lib/places/types';
import { allow, clientKey } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 45;

/** Posted, not put in the address, so a location never ends up in a server log or browser history. */
const Body = z.object({
  type: z.custom<PlaceType>(isPlaceType, 'Choose what to look for.'),
  country: z.enum(['in', 'us']).default('in'),
  place: z.string().trim().min(2).max(120).optional(),
  point: z.object({ lat: z.number(), lng: z.number() }).optional(),
}).refine((b) => b.place || b.point, 'Share your location or type an area.');

/** Clinics rarely move, so an area is kept for three days and shared between visitors. Failures are not kept. */
const cached = unstable_cache((...args: Parameters<typeof askOverpass>) => askOverpass(...args), ['osm-care-1'], { revalidate: 3 * 24 * 60 * 60 });

export async function POST(req: Request) {
  if (!allow(clientKey(req, 'nearby'), 30)) {
    return Response.json({ error: 'busy' }, { status: 429, headers: { 'retry-after': '60' } });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'invalid', message: parsed.error.issues[0]?.message }, { status: 400 });
  const { type, place, point, country } = parsed.data;
  if (point && !within(country, point)) {
    const other = country === 'in' ? 'us' : 'in';
    return Response.json({ error: within(other, point) ? 'other_country' : 'outside' }, { status: 422 });
  }
  try {
    const result = await findNearby(type, point ? { point } : { text: place! }, (g, lat, lng, km) => cached(g, lat, lng, km, APP_HEADERS), country);
    return Response.json(result, { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    if (err instanceof PlaceNotFoundError) return Response.json({ error: 'not_found' }, { status: 404 });
    if (err instanceof MapUnavailableError) return Response.json({ error: 'map_down', area: err.area, others: err.others }, { status: 503 });
    throw err;
  }
}
