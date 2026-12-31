import type { Country } from '@/lib/country';
import { rankPlaces, type OsmElement } from './rank';
import { isService, type Area, type NearbyResult, type PlaceType, type Point } from './types';

/** Runs on the server and, when the server is turned away by the map service, in the browser. */
export class MapUnavailableError extends Error {
  constructor(message: string, readonly area?: Area, readonly others: Area[] = []) { super(message); }
}

export type Group = 'care' | 'shops';
export type FetchElements = (group: Group, lat: string, lng: string, radiusKm: number) => Promise<OsmElement[]>;

const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const KEEP = ['name', 'name:en', 'amenity', 'healthcare', 'healthcare:speciality', 'healthcare:specialty', 'operator', 'operator:type', 'emergency', 'opening_hours', 'phone', 'contact:phone', 'contact:mobile', 'mobile', 'disused', 'disused:amenity', 'addr:full', 'addr:housename', 'addr:housenumber', 'addr:street', 'addr:suburb', 'addr:neighbourhood', 'addr:city', 'addr:postcode'];

function query(group: Group, at: string): string {
  const parts = group === 'care'
    ? [`nwr(${at})[amenity~"^(hospital|clinic|doctors|dentist)$"][name];`, `nwr(${at})[healthcare~"^(hospital|clinic|doctor|centre|dentist|physiotherapist|psychotherapist|rehabilitation|dialysis)$"][name];`]
    : [`nwr(${at})[amenity~"^(pharmacy|blood_bank)$"][name];`, `nwr(${at})[healthcare~"^(pharmacy|blood_bank|blood_donation|laboratory)$"][name];`, `nwr(${at})[amenity=clinic][name~"diagnostic|patholog",i];`];
  return `[out:json][timeout:20];(${parts.join('')});out center tags;`;
}

export async function askOverpass(group: Group, lat: string, lng: string, radiusKm: number, headers: Record<string, string> = {}): Promise<OsmElement[]> {
  const at = `around:${Math.round((radiusKm + 0.8) * 1000)},${lat},${lng}`;
  for (const url of SERVERS) {
    try {
      const res = await fetch(url, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query(group, at) }), signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) continue;
      const body = (await res.json()) as { elements?: OsmElement[]; remark?: string };
      // A query that ran out of time still answers 200, with a remark and a partial list.
      if (!Array.isArray(body.elements) || /error|timed out/i.test(body.remark ?? '')) continue;
      return body.elements.map(({ type, id, lat: y, lon, center, tags = {} }) => ({
        type, id, lat: y ?? center?.lat, lon: lon ?? center?.lon,
        tags: Object.fromEntries(KEEP.filter((k) => tags[k]).map((k) => [k, tags[k]!])),
      }));
    } catch { /* try the next server */ }
  }
  throw new MapUnavailableError('No map server answered');
}

/** About one kilometre. The map service only ever sees this rounded spot, and neighbours share a cached answer. */
const snap = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

/** Widen the circle until there is a real choice. */
const RADII_KM = [5, 15, 40];
const ENOUGH = 5;

export async function collectNearby(type: PlaceType, area: Area, others: Area[], fetchElements: FetchElements, country: Country = 'in'): Promise<NearbyResult> {
  const group: Group = isService(type) && !['hospital', 'government', 'urgent'].includes(type) ? 'shops' : 'care';
  const from: Point = { lat: area.lat, lng: area.lng };
  let best: NearbyResult | null = null;
  for (const radiusKm of RADII_KM) {
    try {
      const places = rankPlaces(await fetchElements(group, snap(from.lat), snap(from.lng), radiusKm), type, from, radiusKm, country);
      best = { area, others, radiusKm, places };
    } catch (err) {
      // A wider search that fails should not lose what the smaller one found.
      if (best?.places.length) break;
      throw err;
    }
    if (best.places.filter((p) => p.fit === 'match').length >= ENOUGH) break;
  }
  return best!;
}
