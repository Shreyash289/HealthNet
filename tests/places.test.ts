import { afterEach, describe, expect, it, vi } from 'vitest';
import { sameJobIn, within } from '@/lib/country';
import { collectNearby, MapUnavailableError } from '@/lib/places/collect';
import { directionsUrl, metresBetween, showDistance, showHours } from '@/lib/places/maps';
import { phoneOf, rankPlaces, type OsmElement } from '@/lib/places/rank';

const here = { lat: 12.9352, lng: 77.6245 };
let id = 0;
/** `km` north of here. */
const place = (name: string, km: number, tags: Record<string, string> = { amenity: 'hospital' }): OsmElement => ({ type: 'node', id: ++id, lat: here.lat + km / 111.195, lon: here.lng, tags: { name, ...tags } });
const names = (els: OsmElement[], type: Parameters<typeof rankPlaces>[1]) => rankPlaces(els, type, here).map((p) => p.name);
const clinic = { amenity: 'clinic' };

describe('ranking', () => {
  it('puts matching clinics first by distance, then general hospitals', () => {
    const r = rankPlaces([place('City Hospital', 0.5), place('Far Ortho Clinic', 3, clinic), place('Near Bone and Joint Clinic', 1, clinic)], 'ortho', here);
    expect(r.map((p) => [p.name, p.fit])).toEqual([['Near Bone and Joint Clinic', 'match'], ['Far Ortho Clinic', 'match'], ['City Hospital', 'hospital']]);
  });
  it('leaves out vets, AYUSH, chemists and hospitals for something else', () => {
    expect(names([place('Happy Pets Hospital', 1), place('Sri Ayurveda Hospital', 1), place('Apollo Pharmacy', 1, { amenity: 'pharmacy' }), place('Nethralaya Eye Hospital', 1)], 'ortho')).toEqual([]);
  });
  it('uses the speciality tag when the name says nothing', () => expect(names([place('Dr Rao', 1, { amenity: 'doctors', 'healthcare:speciality': 'orthopaedics' })], 'ortho')).toEqual(['Dr Rao']));
  it('merges a hospital mapped twice, but keeps two branches', () => {
    expect(names([place('City Hospital', 1), place('CITY HOSPITAL', 1.1), place('City Hospital', 4)], 'hospital')).toEqual(['City Hospital', 'City Hospital']);
  });
  it('finds Jan Aushadhi stores under their many spellings', () => {
    expect(names([place('Pradhan Mantri Jan Aushadhi Kendra', 1, { amenity: 'pharmacy' }), place('Janaushadhi', 2, { amenity: 'pharmacy' }), place('MedPlus', 1, { amenity: 'pharmacy' })], 'janaushadhi')).toEqual(['Pradhan Mantri Jan Aushadhi Kendra', 'Janaushadhi']);
  });
  it('does not call a private doctor government because of where they trained', () => {
    const r = rankPlaces([place('Dr Singh, AIIMS Patna', 1, { amenity: 'doctors' }), place('Dr. Ram Manohar Lohia (Civil) Hospital', 2)], 'gp', here);
    expect(r.map((p) => p.government)).toEqual([false, true]);
  });
});

describe('phones and links', () => {
  it.each([['+91 98450 15771', '+919845015771'], ['080-41301828', '+918041301828'], ['09845015771; 080 1', '+919845015771'], ['ask inside', undefined]])('%s', (raw, want) => expect(phoneOf({ phone: raw })).toBe(want));
  it('opens directions from wherever the person is', () => {
    const u = new URL(directionsUrl(here));
    expect(u.pathname).toBe('/maps/dir/');
    expect(u.searchParams.get('destination')).toBe('12.935200,77.624500');
    expect(u.searchParams.has('origin')).toBe(false);
  });
  it('reads opening hours aloud', () => expect(showHours('Mo-Sa 09:00-13:30,16:30-20:00; Su off', 'en')).toBe('Mon – Sat 09:00 – 13:30, 16:30 – 20:00; Sun closed'));
  it('measures distance', () => {
    expect(metresBetween({ lat: 28.6139, lng: 77.209 }, { lat: 19.076, lng: 72.8777 }) / 1000).toBeCloseTo(1148, -1);
    expect([showDistance(420), showDistance(3209), showDistance(12_400)]).toEqual(['400 m', '3.2 km', '12 km']);
  });
  it.each([[28.6, 77.2, true], [8.08, 77.55, true], [51.5, -0.1, false], [40.7, -74, false]])('%s,%s in India: %s', (lat, lng, want) => expect(within('in', { lat, lng })).toBe(want));
});

describe('both countries', () => {
  it.each([['Times Square', 40.758, -73.985, true], ['Anchorage', 61.2, -149.9, true], ['Honolulu', 21.3, -157.86, true], ['Delhi', 28.6, 77.2, false], ['London', 51.5, -0.1, false]])('%s in the US', (_n, lat, lng, want) => expect(within('us', { lat, lng })).toBe(want));
  it('keeps the same job when switching', () => {
    expect(['/', '/nearby', '/check', '/help', '/method'].map((p) => sameJobIn('us', p))).toEqual(['/us', '/us/nearby', '/us/check', '/us/help', '/us/method']);
    expect(['/us', '/us/nearby', '/us/find', '/us/audit'].map((p) => sameJobIn('in', p))).toEqual(['/', '/nearby', '/check', '/check']);
    expect(sameJobIn('in', '/help')).toBe('/help');
  });
  it('reads US phone numbers and shows miles', () => {
    expect(phoneOf({ phone: '+1-212-555-0147' }, 'us')).toBe('+12125550147');
    expect(phoneOf({ phone: '(212) 555-0147' }, 'us')).toBe('+12125550147');
    expect([showDistance(3218, 'us'), showDistance(80, 'us')]).toEqual(['2.0 mi', '0.1 mi']);
  });
  it('finds urgent care and US specialties, and keeps urgent care out of primary care', () => {
    const els = [place('CityMD Urgent Care', 1, clinic), place('Village Family Medicine', 2, clinic), place('Lakeside OB/GYN', 1, clinic), place('Peak Physical Therapy', 1, clinic), place('Joy Chiropractic', 1, clinic)];
    expect(names(els, 'urgent')).toEqual(['CityMD Urgent Care']);
    expect(names(els, 'gp')).toEqual(['Village Family Medicine']);
    expect(names(els, 'gynae')).toEqual(['Lakeside OB/GYN']);
    expect(names(els, 'physio')).toEqual(['Peak Physical Therapy']);
  });
});

describe('searching', () => {
  const area = { ...here, label: 'Here' };
  it('widens only while there are too few matches', async () => {
    const asked: number[] = [];
    const five = Array.from({ length: 5 }, (_, i) => place(`Skin Clinic ${i}`, 6 + i, clinic));
    const r = await collectNearby('derm', area, [], async (_g, _a, _b, km) => { asked.push(km); return km < 15 ? [] : five; });
    expect(asked).toEqual([5, 15]);
    expect(r.places).toHaveLength(5);
  });
  it('sends the map service a rounded location only', async () => {
    const sent: string[] = [];
    await collectNearby('blood', area, [], async (_g, lat, lng) => { sent.push(`${lat},${lng}`); return []; });
    expect(new Set(sent)).toEqual(new Set(['12.94,77.62']));
  });
  it('keeps nearby results when the wider search fails, and fails when there are none', async () => {
    const one = [place('Skin Clinic', 1, clinic)];
    const down = async (_g: unknown, _a: string, _b: string, km: number) => { if (km > 5) throw new MapUnavailableError('down'); return one; };
    expect((await collectNearby('derm', area, [], down)).places).toHaveLength(1);
    await expect(collectNearby('derm', area, [], async () => { throw new MapUnavailableError('down'); })).rejects.toBeInstanceOf(MapUnavailableError);
  });
});

describe('a partial map answer', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('is not shown as "nothing nearby"', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ elements: [], remark: 'runtime error: Query timed out' }));
    const { askOverpass } = await import('@/lib/places/collect');
    await expect(askOverpass('care', '12.94', '77.62', 5)).rejects.toBeInstanceOf(MapUnavailableError);
  });
});
