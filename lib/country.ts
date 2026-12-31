export type Country = 'in' | 'us';

interface CountryInfo {
  name: string;
  /** The short form used in running text. */
  the: string;
  emergency: string;
  locale: string;
  /** Children up to this age see a paediatrician first. */
  childUnder: number;
}
export const COUNTRIES: Record<Country, CountryInfo> = {
  in: { name: 'India', the: 'India', emergency: '112', locale: 'en-IN', childUnder: 14 },
  us: { name: 'United States', the: 'the US', emergency: '911', locale: 'en-US', childUnder: 18 },
};
export const isCountry = (v: unknown): v is Country => v === 'in' || v === 'us';

/** The address decides the country, so a shared link always opens the right one. */
export const countryOf = (path: string): Country => (path === '/us' || path.startsWith('/us/') ? 'us' : 'in');

/** The page that does the same job in the other country. */
export function sameJobIn(country: Country, path: string): string {
  if (countryOf(path) === country) return path;
  if (country === 'us') return path === '/' ? '/us' : `/us${path}`;
  const rest = path.slice(3) || '/';
  return ['/find', '/audit', '/calls'].includes(rest) ? '/check' : rest;
}

interface Box { lat: [number, number]; lng: [number, number] }
/** Rough outlines, enough to notice when someone is searching the wrong country. */
const BOXES: Record<Country, Box[]> = {
  in: [{ lat: [6, 37.5], lng: [68, 97.6] }],
  us: [{ lat: [24.4, 49.5], lng: [-125, -66.9] }, { lat: [51, 71.6], lng: [-179.2, -129.9] }, { lat: [18.8, 22.4], lng: [-160.4, -154.7] }, { lat: [17.6, 18.6], lng: [-67.4, -64.5] }],
};
export const within = (country: Country, { lat, lng }: { lat: number; lng: number }) =>
  BOXES[country].some((b) => lat >= b.lat[0] && lat <= b.lat[1] && lng >= b.lng[0] && lng <= b.lng[1]);

/** Warnings are written once, with the Indian emergency number. */
export const localNumbers = (text: string, country: Country) => (country === 'us' ? text.replaceAll('112', '911') : text);
