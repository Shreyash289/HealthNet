import { normalize, similarity } from '@/lib/names';
import type { Degree } from './types';

export type NameFit = 'same' | 'similar' | 'different';

const NOT_NAME = new Set('DR DOCTOR PROF MR MRS MS MISS SMT SHRI SRI KUM MD MBBS DNB DM MCH FRCS MRCP BDS MDS DGO DCH BAMS BHMS FACS PHD MASTER'.split(' '));

/** Registers write "SHARMA, ANITA D/O R K SHARMA" and "(MISS) NAINA". Keep only the doctor's own name. */
export function nameTokens(value: string): string[] {
  const own = value.replace(/\s+/g, ' ').replace(/\b[SDWC]\s*\/\s*O\b.*$/i, ' ').replace(/\b(son|daughter|wife) of\b.*$/i, ' ');
  return normalize(own.replace(/\./g, ' ')).replace(/[-,]/g, ' ').split(' ').filter((t) => t && !NOT_NAME.has(t));
}

/** MANISH and MANISHA, or ANIL and ANILA, are different people however close the spelling. */
const genderPair = (a: string, b: string) => {
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return l.length === s.length + 1 && l.startsWith(s) && /[AI]$/.test(l);
};
const sound = (t: string) => t.replace(/TH/g, 'T').replace(/SH/g, 'S').replace(/KSH|X/g, 'KS').replace(/W/g, 'V').replace(/Z/g, 'J').replace(/PH/g, 'F').replace(/OU|AU|OW/g, 'O').replace(/EE/g, 'I').replace(/OO/g, 'U').replace(/(.)\1+/g, '$1');
const nearly = (a: string, b: string) => a.length >= 4 && b.length >= 4 && !genderPair(a, b) && (sound(a) === sound(b) || similarity(a, b) >= 0.94);

/** "DEVIPRASAD" against "DEVI PRASAD". */
function joinPairs(tokens: string[], other: string[]): string[] {
  const out = [...tokens];
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i]!.length > 1 && other.includes(out[i]! + out[i + 1]!)) out.splice(i, 2, out[i]! + out[i + 1]!);
  }
  return out;
}

/** Indian registers put the family name first or last, and shorten names to initials, so order is ignored. */
export function matchDoctorName(given: string, registered: string): NameFit {
  let a = nameTokens(given);
  let b = nameTokens(registered);
  if (!a.length || !b.length) return 'different';
  [a, b] = [joinPairs(a, b), joinPairs(b, a)];
  const left = [...b];
  const take = (test: (t: string) => boolean) => {
    const i = left.findIndex(test);
    if (i < 0) return false;
    left.splice(i, 1);
    return true;
  };
  let whole = 0, near = 0, initials = 0;
  let rest = a.filter((t) => !(t.length > 1 && take((u) => u === t) && ++whole));
  rest = rest.filter((t) => !(t.length > 1 && take((u) => nearly(t, u)) && ++near));
  rest = rest.filter((t) => !(take((u) => (u.length === 1 || t.length === 1) && u[0] === t[0]) && ++initials));
  const unmatchedWords = rest.filter((t) => t.length > 1).length;
  const leftWords = left.filter((t) => t.length > 1).length;
  if (whole + near >= 2 && near <= 1 && (unmatchedWords === 0 || leftWords === 0)) return 'same';
  if (a.length === 1 && b.length === 1 && whole === 1) return 'same';
  if (whole + near >= 2) return 'similar';
  // "S. Kumar" for "Suresh Kumar", or a single name on its own.
  if (whole + near === 1 && unmatchedWords === 0 && (initials > 0 || a.length === 1)) return 'similar';
  return 'different';
}

const plain = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '');
/** "KMC 17797", "17797" and "017797" are one number. A letter prefix only has to agree when both have one. */
export function sameNumber(given: string, registered: string): boolean {
  const [a, b] = [plain(given), plain(registered)];
  if (!a || !b) return false;
  if (a === b) return true;
  const digits = (v: string) => v.replace(/^[A-Z]+/, '').replace(/^0+/, '');
  const prefix = (v: string) => v.match(/^[A-Z]+/)?.[0] ?? '';
  return /^\d+$/.test(digits(a)) && digits(a) === digits(b) && (!prefix(a) || !prefix(b));
}

/** The longest run that the register's own "contains" search will find. */
export const numberQuery = (given: string) => {
  const t = given.trim().toUpperCase();
  return /\d+\/\d+/.test(t) ? t.match(/\d+(?:\/\d+)+/)![0] : (t.match(/\d+/g) ?? []).sort((a, b) => b.length - a.length)[0]?.replace(/^0+(?=\d)/, '') ?? '';
};

export function degreeLevel(name: string): Degree['level'] {
  const d = name.toUpperCase().replace(/[^A-Z]/g, '');
  if (/^(MBBS|MBBCH|BACHELOR)|^LMP|^MB$|^MBCAL/.test(d)) return 'basic';
  if (/^(DM|MCH|DRNB|DOCTORATEOFMEDICINE|MAGISTER)/.test(d)) return 'super';
  if (/^DIPLOMATE|^DIPNB/.test(d)) return 'specialist';
  if (/^(DIP|DGO|DCH|DA$|DO$|DOMS|DLO|DMRD|DORTHO|DVD|DPM|DTCD|DCP|DPH|POSTGRADUATEDIPLOMA|PGD)/.test(d)) return 'diploma';
  if (/^(MD|MS|DNB|DOCTOROFMEDICINE|MASTEROFSURGERY|FRCS|MRCP)/.test(d)) return 'specialist';
  return 'other';
}
