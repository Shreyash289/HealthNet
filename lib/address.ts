import { normalize } from './names';

export type AddressMatch = 'street' | 'zip' | 'city' | 'state' | 'none' | 'unknown';

export interface PostalAddress {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  zip: string;
}

const STREET_WORDS: Record<string, string> = {
  STREET: 'ST', AVENUE: 'AVE', AV: 'AVE', BOULEVARD: 'BLVD', DRIVE: 'DR', ROAD: 'RD', LANE: 'LN', COURT: 'CT', PLACE: 'PL',
  PARKWAY: 'PKWY', HIGHWAY: 'HWY', CIRCLE: 'CIR', SQUARE: 'SQ', TERRACE: 'TER', TRAIL: 'TRL', EXPRESSWAY: 'EXPY', FREEWAY: 'FWY',
  NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W', NORTHEAST: 'NE', NORTHWEST: 'NW', SOUTHEAST: 'SE', SOUTHWEST: 'SW',
  FIRST: '1ST', SECOND: '2ND', THIRD: '3RD', FOURTH: '4TH', FIFTH: '5TH', SIXTH: '6TH', SEVENTH: '7TH', EIGHTH: '8TH', NINTH: '9TH', TENTH: '10TH',
};
const STATES = new Set(
  'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY PR VI GU AS MP'.split(' '),
);

const STREET_ABBREVIATIONS = new Set(Object.values(STREET_WORDS).filter((w) => !/^\d/.test(w)));

const words = (s: string) => normalize(s).replace(/[,\-]/g, ' ').split(' ').filter(Boolean).map((w) => STREET_WORDS[w] ?? w);

/** Compare a free-text address with one structured address from the registry. */
export function matchAddress(given: string, registry: PostalAddress): AddressMatch {
  const g = words(given);
  if (g.length === 0) return 'unknown';
  const joined = ` ${g.join(' ')} `;
  const zip = registry.zip.slice(0, 5);
  // The last 5-digit group is the ZIP; an earlier one may be a house number.
  const givenZip = given.match(/\b\d{5}(?=(?:-\d{4})?\s*$)/)?.[0];
  // Two-letter words such as "NE" or "CT" also occur in street names, so read the state from the end.
  const tail = g.filter((w) => !/^\d{4,5}$/.test(w)).at(-1);
  const givenState = tail && STATES.has(tail) ? tail : undefined;
  if (givenState && givenState !== registry.state) return 'none';

  const city = words(registry.city).join(' ');
  const sameCity = Boolean(city) && joined.includes(` ${city} `);
  const sameZip = Boolean(givenZip) && givenZip === zip;
  const line = words(registry.line1);
  const [number = '', ...street] = line;
  const distinctive = street.find((w) => w.length > 1 && !STREET_ABBREVIATIONS.has(w));
  // "EAST AVE" and "E ST" have no distinctive word, so the whole line has to appear in order.
  const sameStreet = /^\d/.test(number) && distinctive
    ? joined.includes(` ${number} `) && joined.includes(` ${distinctive} `)
    : line.length > 0 && joined.includes(` ${line.slice(0, 4).join(' ')} `);

  if (sameStreet && (sameCity || sameZip || (!givenZip && !givenState))) return 'street';
  if (sameZip) return 'zip';
  if (sameCity) return 'city';
  return givenState ? 'state' : 'none';
}

const ORDER: AddressMatch[] = ['unknown', 'none', 'state', 'city', 'zip', 'street'];

export function bestAddressMatch(given: string, options: PostalAddress[]): { match: AddressMatch; address?: PostalAddress } {
  let best: { match: AddressMatch; address?: PostalAddress } = { match: 'none' };
  for (const address of options) {
    const match = matchAddress(given, address);
    if (!best.address || ORDER.indexOf(match) > ORDER.indexOf(best.match)) best = { match, address };
  }
  return best;
}

export function formatAddress(a: PostalAddress): string {
  return `${[a.line1, a.line2].filter(Boolean).join(', ')}, ${a.city}, ${a.state} ${a.zip.slice(0, 5)}`;
}
