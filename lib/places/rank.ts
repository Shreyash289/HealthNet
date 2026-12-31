import { SPECIALTIES, SPECIALTY_IDS, type SpecialtyId } from '@/lib/care/specialties';
import type { Country } from '@/lib/country';
import { metresBetween } from './maps';
import { isService, type Place, type PlaceType, type Point } from './types';

export interface OsmElement {
  type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const NOT_FOR_PEOPLE = /\b(pet|pets|veterinar\w*|animal|cattle|dog|hostel|canteen|parking|gate|quarters|mortuary|opticals?|optician)\b/i;
const NOT_MEDICAL = /\b(spa|yoga|salon|beauty|hydrotherapy|wellness|slimming|gym|speech|hearing|chiropract\w*|massage|tattoo|med ?spa|missionar\w*|convent)\b/i;
const OTHER_MEDICINE = /batra|ayurved|homoeo|homeo|unani|siddha|naturopath|acupunct|panchakarma|patanjali/i;
const GOVERNMENT = /\b(govt|government|sarkari|district hospital|civil hospital|sadar hospital|taluk\w*|aiims|esic?|p\.?h\.?c|u?phc|c\.?h\.?c|primary health|community health|urban health|railway hospital|municipal|corporation hospital|mohalla|namma clinic|basti dawakhana|sub ?divisional|cantonment|cghs|all india institute)\b|सरकारी|राजकीय|शासकीय|जिला/i;
const BROAD = /multi|general hospital|medical college|\baiims\b|institute of medical/i;
const URGENT = /urgent care|immediate care|walk-?in (clinic|care)|minute ?clinic|\bcitymd\b|carenow|concentra/i;
const COSMETIC = /cosmet|plastic|aesthetic|hair transplant/i;

const specialityTags = (t: Record<string, string>) =>
  (t['healthcare:speciality'] ?? t['healthcare:specialty'] ?? '').split(/[;,/]/).map((s) => s.trim().toLowerCase().replace(/[\s-]+/g, '_')).filter(Boolean);

function matches(id: SpecialtyId, name: string, tags: string[], dentist: boolean): boolean {
  if (id === 'dental' && dentist) return true;
  const s = SPECIALTIES[id];
  if (id === 'surgery' && COSMETIC.test(name)) return false;
  return tags.some((v) => s.tag.test(v)) || s.name.test(name);
}

function address(t: Record<string, string>): string | undefined {
  if (t['addr:full']) return t['addr:full'];
  const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
  const parts = [t['addr:housename'], street, t['addr:suburb'] ?? t['addr:neighbourhood'], t['addr:city'], t['addr:postcode']].filter(Boolean);
  return parts.length > 1 || street ? parts.join(', ') : undefined;
}

export function phoneOf(t: Record<string, string>, country: Country = 'in'): string | undefined {
  const raw = (t.phone ?? t['contact:phone'] ?? t['contact:mobile'] ?? t.mobile ?? '').split(/[;,/]/)[0]!.replace(/[^\d+]/g, '');
  if (country === 'us') {
    const local = raw.replace(/^\+?1(?=\d{10}$)/, '');
    return /^[2-9]\d{9}$/.test(local) ? `+1${local}` : undefined;
  }
  const digits = raw.replace(/^(\+91|0091|91(?=\d{10}$)|0)/, '');
  return /^\d{8,11}$/.test(digits) ? `+91${digits}` : /^1800\d{6,7}$/.test(raw) ? raw : undefined;
}

const MAX_MATCHES = 15;
const MAX_HOSPITALS = 8;

/** Best fit first, then nearest. There are no star ratings in this data, so none are implied. */
export function rankPlaces(elements: OsmElement[], type: PlaceType, from: Point, radiusKm = Infinity, country: Country = 'in'): Place[] {
  const found: Place[] = [];
  for (const el of elements) {
    const t = el.tags ?? {};
    const name = (t['name:en'] ?? t.name ?? '').trim();
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (!name || lat == null || lng == null || NOT_FOR_PEOPLE.test(name) || NOT_MEDICAL.test(name) || t.disused === 'yes' || t['disused:amenity']) continue;
    const both = `${name} ${t.name ?? ''}`;
    const tags = specialityTags(t);
    const hospital = t.amenity === 'hospital' || t.healthcare === 'hospital';
    const pharmacy = t.amenity === 'pharmacy' || t.healthcare === 'pharmacy';
    const lab = t.healthcare === 'laboratory' || /\b(diagnostics?|patholog\w*|path ?labs?|imaging|x-?ray)\b/i.test(name);
    const blood = /blood/.test(`${t.healthcare ?? ''}${t.amenity ?? ''}`) || /\bblood (bank|cent)/i.test(name);
    const jan = /jan\s?a?u?shadh?i|जन ?औषधि|\bpmbjk?\b/i.test(both);
    const government = /^(government|public)$/.test(t['operator:type'] ?? '') || GOVERNMENT.test(t.operator ?? '')
      // "Dr Singh, AIIMS" is a private doctor saying where they trained.
      || (GOVERNMENT.test(both.replace(/[()]/g, '')) && !(/^dr\b/i.test(name) && !/hospital/i.test(name)));
    const alternative = OTHER_MEDICINE.test(both) || tags.some((s) => OTHER_MEDICINE.test(s));
    const dentist = t.amenity === 'dentist' || t.healthcare === 'dentist';
    const special = pharmacy || lab || blood ? [] : SPECIALTY_IDS.filter((id) => id !== 'gp' && matches(id, both, tags, dentist));
    // An eye hospital tagged "general" is still an eye hospital, so the name decides first.
    const named = SPECIALTY_IDS.some((id) => id !== 'gp' && SPECIALTIES[id].name.test(both)) && !BROAD.test(both);
    const broad = hospital && !alternative && !named && (special.length === 0 || special.length > 2 || BROAD.test(both) || tags.some((s) => /multi|general|emergency/.test(s)));

    let fit: Place['fit'] | null = null;
    if (isService(type)) {
      const yes = { hospital: broad, government: government && !pharmacy && !alternative && !lab && !blood, janaushadhi: jan, pharmacy: pharmacy && !alternative, blood, lab: lab && !hospital, urgent: !hospital && (URGENT.test(both) || tags.includes('urgent') || t.healthcare === 'urgent_care') }[type];
      if (yes) fit = 'match';
    } else if (!pharmacy && !lab && !blood && !alternative) {
      if (type === 'gp') {
        if (matches('gp', both, tags, false) || (special.length === 0 && !URGENT.test(both) && (t.amenity === 'clinic' || t.amenity === 'doctors' || t.healthcare === 'clinic' || t.healthcare === 'doctor'))) fit = 'match';
        else if (broad) fit = 'hospital';
      } else if (special.includes(type)) fit = 'match';
      else if (broad) fit = 'hospital';
    }
    if (!fit) continue;
    const metres = metresBetween(from, { lat, lng });
    if (metres > radiusKm * 1000) continue;
    found.push({
      id: `${el.type[0]}${el.id}`, name, lat, lng, fit, metres, government,
      kind: blood ? 'blood' : lab && !hospital ? 'lab' : pharmacy ? 'shop' : hospital ? 'hospital' : 'clinic',
      open24: /24\s*\/\s*7/.test(t.opening_hours ?? '') || (type === 'hospital' && t.emergency === 'yes'),
      address: address(t), phone: phoneOf(t, country),
      hours: t.opening_hours && t.opening_hours !== '24/7' && t.opening_hours.length < 60 ? t.opening_hours : undefined,
    });
  }
  found.sort((a, b) => a.metres - b.metres);
  // Mappers often add the same hospital as a point and as a building.
  const unique: Place[] = [];
  const key = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  for (const p of found) if (!unique.some((q) => key(q.name) === key(p.name) && metresBetween(p, q) < 300)) unique.push(p);
  return [...unique.filter((p) => p.fit === 'match').slice(0, MAX_MATCHES), ...unique.filter((p) => p.fit === 'hospital').slice(0, MAX_HOSPITALS)];
}
