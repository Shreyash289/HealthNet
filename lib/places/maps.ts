import type { Country } from '@/lib/country';
import type { Point } from './types';

const coords = ({ lat, lng }: Point) => `${lat.toFixed(6)},${lng.toFixed(6)}`;

/** No origin is sent, so Google Maps starts from wherever the person is standing. */
export const directionsUrl = (to: Point) => `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: coords(to) })}`;

export const mapsSearchUrl = (what: string, near: string) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `${what} near ${near}` })}`;

/** WhatsApp in India, a text message in the US. */
export const shareUrl = (text: string, country: Country) =>
  country === 'us' ? `sms:?&body=${encodeURIComponent(text)}` : `https://wa.me/?${new URLSearchParams({ text })}`;

export function metresBetween(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(h)));
}

const MILE = 1609.344;
export function showDistance(m: number, country: Country = 'in'): string {
  if (country === 'us') return `${m < 161 ? '0.1' : (m / MILE).toFixed(m < 10 * MILE ? 1 : 0)} mi`;
  return m < 950 ? `${Math.max(50, Math.round(m / 50) * 50)} m` : `${(m / 1000).toFixed(m < 9950 ? 1 : 0)} km`;
}
export const showRadius = (km: number, country: Country) => (country === 'us' ? `${Math.round((km * 1000) / MILE)} miles` : `${km} km`);


const DAYS: Record<string, [string, string]> = { Mo: ['Mon', 'सोम'], Tu: ['Tue', 'मंगल'], We: ['Wed', 'बुध'], Th: ['Thu', 'गुरु'], Fr: ['Fri', 'शुक्र'], Sa: ['Sat', 'शनि'], Su: ['Sun', 'रवि'] };
/** "Mo-Sa 09:00-13:30,16:30-20:00" as people would read it. */
export const showHours = (hours: string, lang: 'en' | 'hi') =>
  hours.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (d) => DAYS[d]![lang === 'hi' ? 1 : 0]).replace(/\bPH\b/g, lang === 'hi' ? 'छुट्टी के दिन' : 'holidays')
    .replace(/\boff\b/g, lang === 'hi' ? 'बंद' : 'closed').replace(/\s*-\s*/g, ' – ').replace(/,\s*/g, ', ').replace(/\s*;\s*/g, '; ');
