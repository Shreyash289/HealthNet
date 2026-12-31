import { CONCEPTS, RED_FLAGS, SETS, type Concept, type RedFlag, type Urgency } from './lexicon';
import { compile, fold, isDenied, oneEditApart, tokenize, wordSet, type Matcher, type Token } from './match';
import { SPECIALTY_IDS, type SpecialtyId } from './specialties';

export type Who = 'adult' | 'child' | 'pregnant';

export interface Triage {
  /** One doctor type, or two when the symptoms fit both. The first is the one to start with. */
  doctors: { id: SpecialtyId; because: Phrase[] }[];
  /** True when two doctor types fit about equally well. */
  split: boolean;
  urgency: Urgency | 'routine';
  flags: Pick<RedFlag, 'id' | 'level' | 'en' | 'hi' | 'line'>[];
  /** False when none of the words were recognised, so the answer is only a safe default. */
  understood: boolean;
  who: Who;
  source: 'rules' | 'ai';
}
export interface Phrase { en: string; hi: string }

const sets = Object.fromEntries(Object.entries(SETS).map(([k, v]) => [k, wordSet(v)]));
const inherentDenial = (p: string) => /(^|\s)(no|not|nahi|nahin|dont|doesnt|नहीं)(\s|$)/.test(p);
interface Compiled { find: Matcher; inherent: boolean }
const compileAll = (patterns: readonly string[]): Compiled[] => patterns.map((p) => ({ find: compile(p, sets), inherent: inherentDenial(p) }));

const concepts = CONCEPTS.map((c) => ({ concept: c, matchers: compileAll(c.match) }));
const flags = RED_FLAGS.map((f) => ({ flag: f, groups: f.all.map(compileAll) }));
const present = (tokens: Token[], matchers: Compiled[]) =>
  matchers.some(({ find, inherent }) => find(tokens).some((span) => !isDenied(tokens, span, inherent)));

/** Every word the matcher knows, for fixing one-letter slips such as "stomch" or "vommiting". */
const { words: KNOWN, stems: STEMS } = (() => {
  const words = new Set<string>();
  const stems = new Set<string>();
  const all = [...Object.values(SETS), ...CONCEPTS.flatMap((c) => c.match), ...RED_FLAGS.flatMap((f) => f.all.flat())];
  for (const w of fold(all.join(' ')).split(/[\s~]+/)) {
    if (!w || w.startsWith('@')) continue;
    if (w.endsWith('*')) stems.add(w.slice(0, -1)); else words.add(w);
  }
  return { words, stems };
})();
const stemList = [...STEMS];
/** Real words that sit one letter away from a symptom word. */
const LEAVE_ALONE = wordSet('heating threat version concern concerned concerning concerns breeding smelling moving mostly lately others mother father brother finding reading better bitter beaten between friend weekend sitting feeling falling filling telling selling spelling pregnancy');

export function fixSpelling(word: string): string {
  if (word.length < 6 || !/^[a-z]+$/.test(word) || KNOWN.has(word) || LEAVE_ALONE(word) || stemList.some((s) => word.startsWith(s))) return word;
  for (const known of KNOWN) if (known.length >= 6 && known[0] === word[0] && oneEditApart(word, known)) return known;
  for (const stem of stemList) {
    if (stem.length < 5 || stem[0] !== word[0]) continue;
    for (const n of [stem.length, stem.length + 1, stem.length - 1]) {
      if (n >= 5 && n <= word.length && oneEditApart(word.slice(0, n), stem)) return stem;
    }
  }
  return word;
}

function read(text: string): Token[] {
  const cleaned = fold(text)
    .replace(/\bperiods? of\b|\blong periods?\b/g, 'time')
    .replace(/\bcough(ing)? fits?\b/g, 'coughing')
    .replace(/\bback of\b/g, 'backof')
    .replace(/\b(come|comes|coming|came|went|go|goes|going|get|got) back\b/g, '$1')
    .replace(/\bback (to|again|and forth)\b/g, '$1');
  return tokenize(cleaned).map((t) => ({ ...t, text: fixSpelling(t.text) }));
}

const isChildWord = wordSet(SETS.child);
const isPregnantWord = wordSet(SETS.pregnant);
const AGE_YEARS = /\b(\d{1,2})\s*(?:-|\s)?\s*(?:years?|yrs?|yr|saal|sal|साल|वर्ष)(?:\s|-)*(?:old|ka|ki|ke|का|की|के)?/u;
const SMALL_AGE = /\b\d{1,2}\s*(?:-|\s)?\s*(?:months?|weeks?|days?|mahin[ae]|हफ्ते|महीने|दिन)\s*(?:-|\s)?\s*(?:old|ka|ki|ke|का|की|के)\b/u;
const NEWBORN = /\b(?:newborn|navjat|नवजात)|\b(?:[1-9]\d?|1\d\d)\s*-?\s*(?:days?|weeks?|din|hafte)\s*-?\s*(?:old|ka|ki)|\b[12]\s*-?\s*(?:months?|mahin[ae])\s*-?\s*(?:old|ka|ki)/u;

/** People often say who it is for in the text and forget to pick it from the list. */
export function guessWho(text: string, chosen: Who, childUnder = 14): Who {
  if (chosen !== 'adult') return chosen;
  const words = tokenize(text);
  if (words.some((w) => isPregnantWord(w.text)) && !/\bnot pregnant\b/.test(fold(text))) return 'pregnant';
  const years = fold(text).match(AGE_YEARS)?.[1];
  if (years && Number(years) >= childUnder) return 'adult';
  if (/\bold\b|\b(son|daughter|beta|beti|he|she)\b|बेट[ाी]/u.test(fold(text)) && years && Number(years) < childUnder) return 'child';
  if (SMALL_AGE.test(fold(text))) return 'child';
  // "I cannot conceive a child" is about an adult.
  return words.some((w) => isChildWord(w.text)) && /\b(my|our|mera|mere|meri|hamare|baby|infant|toddler|newborn)\b|मेर[ेाी]|बच्च|शिशु/u.test(fold(text)) && !/conceiv|pregnan|infertil|ivf|trying|nahi ho|नहीं हो/u.test(fold(text))
    ? 'child' : 'adult';
}

/** Two types fit when the runner-up has most of the evidence the leader has. */
const SPLIT_RATIO = 0.6;
const MIN_EVIDENCE = 2;
/** Doctors who see children for these problems directly, without a paediatrician first. */
const CHILD_DIRECT: SpecialtyId[] = ['dental', 'eye', 'ent', 'ortho'];

export function triage(text: string, chosen: Who = 'adult', childUnder = 14): Triage {
  const tokens = read(text);
  const who = guessWho(text, chosen, childUnder);
  let found: Concept[] = concepts.filter(({ matchers }) => present(tokens, matchers)).map(({ concept }) => concept);
  const explained = new Set(found.flatMap((c) => c.replaces ?? []));
  found = found.filter((c) => !explained.has(c.id));

  const raised = flags.filter(({ groups }) => groups.every((g) => present(tokens, g))).map(({ flag }) => flag);
  const has = (id: string) => found.some((c) => c.id === id);
  if (has('fever') && who === 'child' && NEWBORN.test(fold(text))) {
    raised.unshift({ id: 'newborn_fever', level: 'emergency', all: [], en: 'Fever in a baby under three months needs a hospital now.', hi: 'तीन महीने से छोटे शिशु को बुखार हो तो तुरंत अस्पताल जाएँ।' });
  }
  const urgency = raised.some((f) => f.level === 'emergency') ? 'emergency' : raised.length ? 'today' : 'routine';

  const score = new Map<SpecialtyId, number>();
  const add = (id: SpecialtyId, n: number) => score.set(id, (score.get(id) ?? 0) + n);
  for (const c of found) for (const [id, n] of Object.entries(c.to)) add(id as SpecialtyId, n);
  for (const f of raised) if (f.to) add(f.to, f.level === 'emergency' ? 4 : 1);
  // A fever with a rash is usually an infection that needs blood tests, not a skin clinic.
  if (has('fever') && has('rash')) add('gp', 2);
  if (has('rash') && !has('fever') && (has('appetite') || has('vomiting') || has('body_ache') || has('weakness') || has('headache'))) add('gp', 2);
  if (has('joint_pain') && (has('fever') || has('vomiting') || has('chills'))) add('gp', 1.5);
  // Chest pain with a cough points to the lungs. Any emergency warning still shows.
  if (has('cough') && (has('breathless') || has('chest_pain'))) add('pulmo', 4);
  if (has('chest_pain') && has('acidity')) add('gastro', 1.5);
  if (has('slow_healing') && has('numbness')) add('endo', 1.5);
  if (has('headache') && has('vision')) add('neuro', 1.5);
  if (has('thirst') && has('frequent_urine')) add('endo', 2);
  if (has('leg_swelling') && has('breathless')) add('cardio', 2);

  const ranked = SPECIALTY_IDS.filter((id) => score.has(id)).sort((a, b) => score.get(b)! - score.get(a)!);
  const top = ranked[0] ? score.get(ranked[0])! : 0;
  let picks: SpecialtyId[] = top < MIN_EVIDENCE ? ['gp'] : [ranked[0]!];
  let split = false;
  const second = ranked[1];
  if (top >= MIN_EVIDENCE && second && score.get(second)! >= MIN_EVIDENCE && score.get(second)! >= top * SPLIT_RATIO) {
    picks.push(second);
    split = true;
  }

  if (who === 'child') {
    const direct = picks.find((p) => CHILD_DIRECT.includes(p));
    const other = picks.find((p) => p !== 'gp' && p !== 'paeds' && score.get(p)! >= 3);
    picks = direct && picks[0] === direct ? [direct, 'paeds'] : other ? ['paeds', other] : ['paeds'];
    split = picks.length === 2;
  } else if (who === 'pregnant') {
    const other = ranked.find((p) => p !== 'gynae' && score.get(p)! >= 3);
    picks = other === 'dental' || other === 'eye' ? [other, 'gynae'] : other ? ['gynae', other] : ['gynae'];
    split = picks.length === 2;
  }

  const because = (id: SpecialtyId): Phrase[] => {
    const own = found.filter((c) => (c.to as Partial<Record<SpecialtyId, number>>)[id]);
    return (own.length ? own : found).slice(0, 4).map(({ en, hi }) => ({ en, hi }));
  };
  return {
    doctors: picks.map((id) => ({ id, because: because(id) })),
    split, urgency, who, source: 'rules',
    understood: found.length > 0 || raised.length > 0,
    flags: raised.slice(0, 2).map(({ id, level, en, hi, line }) => ({ id, level, en, hi, ...(line && { line }) })),
  };
}
