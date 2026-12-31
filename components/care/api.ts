import type { Country } from '@/lib/country';
import { askOverpass, collectNearby } from '@/lib/places/collect';
import type { Area, NearbyResult, PlaceType, Point } from '@/lib/places/types';
import type { RegisterResult } from '@/lib/register/types';

export type Problem = 'offline' | 'busy' | 'not_found' | 'outside' | 'other_country' | 'map_down' | 'register_down' | 'invalid';
export class ApiProblem extends Error {
  constructor(readonly kind: Problem) { super(kind); }
}

async function post(url: string, body: unknown): Promise<{ ok: boolean; body: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new ApiProblem('offline'); }
  return { ok: res.ok, body: ((await res.json().catch(() => null)) as Record<string, unknown> | null) ?? { error: 'map_down' } };
}

/** A point with a label is an alternative the person picked from a search. */
export type Where = { point: Point; label?: string } | { place: string };

export async function fetchNearby(type: PlaceType, where: Where, country: Country): Promise<NearbyResult> {
  const label = 'point' in where ? where.label ?? '' : '';
  const { ok, body } = await post('/api/nearby', 'point' in where ? { type, country, point: where.point } : { type, country, place: where.place });
  if (ok) {
    const result = body as unknown as NearbyResult;
    return label ? { ...result, area: { ...result.area, label } } : result;
  }
  if (body.error !== 'map_down') throw new ApiProblem(body.error as Problem);
  // The map servers sometimes turn cloud servers away but still answer a normal browser.
  const area = (body.area as Area | undefined) ?? ('point' in where ? { ...where.point, label } : null);
  if (!area) throw new ApiProblem('map_down');
  try {
    return await collectNearby(type, area, (body.others as Area[] | undefined) ?? [], (g, lat, lng, km) => askOverpass(g, lat, lng, km), country);
  } catch { throw new ApiProblem('map_down'); }
}

export async function fetchRegister(input: { name: string; number: string; council: string }): Promise<RegisterResult> {
  const { ok, body } = await post('/api/register', input);
  if (ok) return body as unknown as RegisterResult;
  throw new ApiProblem(body.error === 'map_down' ? 'register_down' : (body.error as Problem));
}
