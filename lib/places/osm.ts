import { within, type Country } from '@/lib/country';
import { collectNearby, MapUnavailableError, type FetchElements } from './collect';
import type { Area, NearbyResult, PlaceType, Point } from './types';

export class PlaceNotFoundError extends Error {}

/** The map services ask every app to say who it is. */
export const APP_HEADERS = { 'user-agent': process.env.APP_USER_AGENT ?? 'HealthNet/3.0' };
const DAY = 24 * 60 * 60 * 1000;

class Cache<T> {
  private items = new Map<string, { at: number; value: T }>();
  constructor(private max: number) {}
  get(key: string): T | undefined {
    const hit = this.items.get(key);
    return hit && Date.now() - hit.at < DAY ? hit.value : undefined;
  }
  set(key: string, value: T) {
    if (this.items.size >= this.max) this.items.delete(this.items.keys().next().value!);
    this.items.set(key, { at: Date.now(), value });
  }
}
const areaCache = new Cache<Area[]>(2000);

let lastGeocode = 0;
/** Nominatim allows one request a second. */
async function waitTurn() {
  const at = Math.max(Date.now(), lastGeocode + 1100);
  lastGeocode = at;
  await new Promise((r) => setTimeout(r, at - Date.now()));
}

interface NominatimHit { lat: string; lon: string; display_name: string; address?: Record<string, string> }
interface PhotonHit { geometry: { coordinates: [number, number] }; properties: Record<string, string> }

const label = (parts: (string | undefined)[]) => [...new Set(parts.filter((p): p is string => Boolean(p)))].slice(0, 3).join(', ');

/** PIN codes have six digits and ZIP codes five. */
const POSTCODE = { in: /^[1-9]\d{5}$/, us: /^\d{5}$/ };
const PHOTON_BOX = { in: '68,6,97.6,37.5', us: '-179.2,17.6,-64.5,71.6' };

export async function findArea(text: string, country: Country = 'in'): Promise<Area[]> {
  const q = text.replace(/\s+/g, ' ').trim();
  const key = `${country}|${q.toLowerCase()}`;
  const hit = areaCache.get(key);
  if (hit) return hit;
  const pin = q.replace(/\s/g, '').replace(/^(\d{5})-\d{4}$/, '$1').match(POSTCODE[country])?.[0];
  let areas: Area[] | null = null;
  try {
    await waitTurn();
    const params = new URLSearchParams({ format: 'jsonv2', limit: '5', countrycodes: country, addressdetails: '1', 'accept-language': 'en', ...(pin ? { postalcode: pin } : { q }) });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, { headers: APP_HEADERS, signal: AbortSignal.timeout(6000), cache: 'no-store' });
    if (res.ok) {
      areas = ((await res.json()) as NominatimHit[]).map((r) => {
        const a = r.address ?? {};
        return { lat: Number(r.lat), lng: Number(r.lon), label: label([pin, r.display_name.split(',')[0], a.city ?? a.town ?? a.village ?? a.county ?? a.state_district, a.state]) };
      });
    }
  } catch { /* fall through to the second service */ }
  if (!areas?.length) {
    try {
      const params = new URLSearchParams({ q: pin ? `${pin} ${country === 'us' ? 'USA' : 'India'}` : q, limit: '5', lang: 'en', bbox: PHOTON_BOX[country] });
      const res = await fetch(`https://photon.komoot.io/api/?${params}`, { headers: APP_HEADERS, signal: AbortSignal.timeout(6000), cache: 'no-store' });
      if (res.ok) {
        areas = ((await res.json()) as { features: PhotonHit[] }).features
          .filter((f) => f.properties.countrycode === country.toUpperCase() && (!pin || f.properties.name === pin || f.properties.postcode === pin))
          .map((f) => ({ lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], label: label([f.properties.name, f.properties.city ?? f.properties.county, f.properties.state]) }));
      }
    } catch { /* handled below */ }
  }
  if (!areas) throw new MapUnavailableError('No place search answered');
  const seen = new Set<string>();
  const unique = areas.filter((a) => within(country, a) && !seen.has(a.label) && seen.add(a.label));
  areaCache.set(key, unique);
  return unique;
}

export async function findNearby(type: PlaceType, where: { point: Point } | { text: string }, fetchElements: FetchElements, country: Country = 'in'): Promise<NearbyResult> {
  if ('point' in where) return collectNearby(type, { ...where.point, label: '' }, [], fetchElements, country);
  const [area, ...others] = await findArea(where.text, country);
  if (!area) throw new PlaceNotFoundError(where.text);
  try {
    return await collectNearby(type, area, others, fetchElements, country);
  } catch (err) {
    // The place was found, so the browser can carry on from here by itself.
    throw err instanceof MapUnavailableError ? new MapUnavailableError(err.message, area, others) : err;
  }
}
