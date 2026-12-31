import { isSpecialty, specialty, type SpecialtyId } from '@/lib/care/specialties';
import type { Country } from '@/lib/country';

/** Places people look for that are not a type of doctor. */
export const SERVICES = {
  hospital: { en: 'Hospital for an emergency', hi: 'आपातकालीन अस्पताल', search: 'hospital emergency 24 hours' },
  government: { en: 'Government hospital or clinic', hi: 'सरकारी अस्पताल या क्लिनिक', search: 'government hospital' },
  janaushadhi: { en: 'Jan Aushadhi (low-cost medicine)', hi: 'जन औषधि (सस्ती दवा)', search: 'Jan Aushadhi Kendra' },
  pharmacy: { en: 'Medical store', hi: 'दवा की दुकान', search: 'medical store pharmacy' },
  blood: { en: 'Blood bank', hi: 'ब्लड बैंक', search: 'blood bank' },
  lab: { en: 'Test lab', hi: 'जाँच लैब', search: 'pathology lab diagnostic centre' },
  urgent: { en: 'Urgent care', hi: 'अर्जेंट केयर', search: 'urgent care' },
} as const;
const SERVICES_US: Partial<Record<ServiceId, { en: string; search: string }>> = {
  hospital: { en: 'Hospital with emergency room', search: 'emergency room' }, pharmacy: { en: 'Pharmacy', search: 'pharmacy' },
  blood: { en: 'Blood donation center', search: 'blood donation center' }, lab: { en: 'Medical lab', search: 'medical lab' },
};
export const SERVICES_IN: Record<Country, ServiceId[]> = {
  in: ['hospital', 'government', 'janaushadhi', 'pharmacy', 'blood', 'lab'],
  us: ['hospital', 'urgent', 'pharmacy', 'lab', 'blood'],
};
export type ServiceId = keyof typeof SERVICES;
export type PlaceType = SpecialtyId | ServiceId;

export const isService = (v: unknown): v is ServiceId => typeof v === 'string' && Object.hasOwn(SERVICES, v);
export const isPlaceType = (v: unknown): v is PlaceType => isSpecialty(v) || isService(v);
export const describe = (t: PlaceType, country: Country = 'in'): { en: string; hi: string; search: string } =>
  isService(t) ? { ...SERVICES[t], ...(country === 'us' && SERVICES_US[t]) } : specialty(t, country);

export interface Point { lat: number; lng: number }

export interface Place extends Point {
  id: string;
  name: string;
  /** `match`: listed or named for this. `hospital`: a general hospital that may have the department. */
  fit: 'match' | 'hospital';
  kind: 'hospital' | 'clinic' | 'shop' | 'lab' | 'blood';
  government: boolean;
  open24: boolean;
  metres: number;
  address?: string;
  phone?: string;
  hours?: string;
}

export interface Area extends Point { label: string }
export interface NearbyResult {
  area: Area;
  /** Other places with the same name, for when the first one is wrong. */
  others: Area[];
  radiusKm: number;
  places: Place[];
}
