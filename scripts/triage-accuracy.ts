/** Scores the symptom rules against a public dataset. Run: npm run accuracy  (add --errors to list misses). */
import { readFileSync } from 'node:fs';
import { triage } from '../lib/care/triage';
import type { SpecialtyId } from '../lib/care/specialties';

/** Which doctors would be a sensible first visit for each diagnosis. Fixed before the rules were scored. */
export const ACCEPTABLE: Record<string, SpecialtyId[]> = {
  allergy: ['ent', 'derm', 'gp'], arthritis: ['ortho', 'rheum'], 'bronchial asthma': ['pulmo', 'gp'], 'cervical spondylosis': ['ortho', 'neuro'],
  'chicken pox': ['gp', 'derm'], 'common cold': ['gp', 'ent'], dengue: ['gp'], diabetes: ['endo', 'gp'], 'drug reaction': ['gp', 'derm'],
  'fungal infection': ['derm'], 'gastroesophageal reflux disease': ['gastro'], hypertension: ['cardio', 'gp'], impetigo: ['derm'],
  jaundice: ['gastro', 'gp'], malaria: ['gp'], migraine: ['neuro'], 'peptic ulcer disease': ['gastro'], pneumonia: ['pulmo', 'gp'],
  psoriasis: ['derm'], typhoid: ['gp', 'gastro'], 'urinary tract infection': ['uro', 'gp'], 'varicose veins': ['vascular', 'surgery'],
};

export interface Row { input_text: string; output_text: string }
export const load = (split: 'tuning' | 'holdout'): Row[] =>
  readFileSync(new URL(`../tests/data/symptoms-${split}.jsonl`, import.meta.url), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Row);

export function score(rows: Row[]) {
  const by: Record<string, { n: number; first: number; either: number }> = {};
  const misses: string[] = [];
  let first = 0, either = 0, two = 0, gpOnly = 0;
  for (const r of rows) {
    const ok = ACCEPTABLE[r.output_text]!;
    const ids = triage(r.input_text).doctors.map((d) => d.id);
    const b = (by[r.output_text] ??= { n: 0, first: 0, either: 0 });
    b.n++;
    if (ok.includes(ids[0]!)) { first++; b.first++; }
    if (ids.some((i) => ok.includes(i))) { either++; b.either++; } else misses.push(`${r.output_text} -> ${ids.join('+')}: ${r.input_text}`);
    if (ids.length > 1) two++;
    if (ok.includes('gp')) gpOnly++;
  }
  const pct = (n: number) => Math.round((n / rows.length) * 1000) / 10;
  return { n: rows.length, first: pct(first), either: pct(either), two: pct(two), alwaysGp: pct(gpOnly), by, misses };
}

if (process.argv[1]?.endsWith('triage-accuracy.ts')) {
  const only = process.argv.find((a) => a === '--tuning');
  for (const split of only ? (['tuning'] as const) : (['tuning', 'holdout'] as const)) {
    const s = score(load(split));
    console.log(`${split}: ${s.n} descriptions | first suggestion fits ${s.first}% | either fits ${s.either}% | two suggested ${s.two}% | always saying "general physician" would score ${s.alwaysGp}%`);
    if (split === 'tuning') console.table(s.by);
    if (split === 'tuning' && process.argv.includes('--errors')) console.log(s.misses.join('\n'));
  }
}
