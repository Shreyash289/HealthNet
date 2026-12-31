export interface Degree { name: string; year?: string; from?: string; level: 'basic' | 'specialist' | 'super' | 'diploma' | 'other' }

/** Only what a patient needs. The register also holds birth dates, parents' names and home addresses; those are dropped on arrival. */
export interface Doctor {
  name: string;
  number: string;
  council: string;
  year?: string;
  degrees: Degree[];
  /** The register carries a removal mark for this entry. */
  removed: boolean;
}

export type RegisterVerdict =
  | 'registered'   // the number and the name belong together
  | 'similar'      // the number is right and part of the name agrees
  | 'mismatch'     // the number belongs to somebody else
  | 'other_number' // the number is not listed, but the name is, under another number
  | 'choose'       // only a name was given
  | 'narrow'       // too many entries to be useful
  | 'not_found'
  | 'removed';

export interface RegisterResult { verdict: RegisterVerdict; doctors: Doctor[]; total: number }

/** Codes used by the National Medical Commission. */
export const COUNCILS: [string, string][] = [
  ['AND', 'Andhra Pradesh'], ['ARU', 'Arunachal Pradesh'], ['ASS', 'Assam'], ['BIH', 'Bihar'], ['CHA', 'Chhattisgarh'], ['DEL', 'Delhi'],
  ['GOA', 'Goa'], ['GUJ', 'Gujarat'], ['HAR', 'Haryana'], ['HIM', 'Himachal Pradesh'], ['JAM', 'Jammu & Kashmir'], ['JHA', 'Jharkhand'],
  ['KAR', 'Karnataka'], ['TC', 'Kerala (Travancore-Cochin)'], ['MAD', 'Madhya Pradesh'], ['MAH', 'Maharashtra'], ['MAN', 'Manipur'],
  ['MEG', 'Meghalaya'], ['MIZ', 'Mizoram'], ['NAG', 'Nagaland'], ['ORI', 'Odisha'], ['PUN', 'Punjab'], ['RAJ', 'Rajasthan'], ['SIK', 'Sikkim'],
  ['TAM', 'Tamil Nadu'], ['TEL', 'Telangana'], ['TRI', 'Tripura'], ['UP', 'Uttar Pradesh'], ['UTT', 'Uttarakhand'], ['WES', 'West Bengal'],
  ['MCI', 'Medical Council of India'],
];
