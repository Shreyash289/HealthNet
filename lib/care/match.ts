/**
 * A small phrase matcher for English, Hindi and Hinglish (Hindi typed in English letters).
 *
 *   'sore throat'       words in this order, with at most two words between them
 *   '@chest ~ @pain'    both within seven words of each other in one sentence, any order
 *   'breath*'           any word starting with "breath"
 *   '@chest'            any word from the named set
 */
export interface Token {
  text: string;
  sentence: number;
  /** Goes up at commas and at words like "and" and "but", so "no fever, but cough" only denies the fever. */
  clause: number;
}
export type Span = { start: number; end: number };
export type Matcher = (tokens: Token[]) => Span[];

const CLAUSE_WORDS = new Set(['and', 'but', 'aur', 'lekin', 'magar', 'और', 'लेकिन', 'मगर', 'although', 'though', 'however']);

/** Two spellings of the same Devanagari word should compare equal. */
export function fold(value: string): string {
  return value.normalize('NFC').toLowerCase().replace(/['’`]/g, '').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902');
}

export function tokenize(value: string): Token[] {
  const tokens: Token[] = [];
  let sentence = 0;
  let clause = 0;
  for (const [part] of fold(value).matchAll(/[\p{L}\p{M}\p{N}]+|[.!?;\n।|]|,/gu)) {
    if (/^[.!?;\n।|]$/.test(part)) { sentence++; clause++; continue; }
    if (part === ',') { clause++; continue; }
    if (CLAUSE_WORDS.has(part)) clause++;
    tokens.push({ text: part, sentence, clause });
  }
  return tokens;
}

type WordTest = (word: string) => boolean;

export function wordSet(words: string): WordTest {
  const exact = new Set<string>();
  const prefixes: string[] = [];
  for (const w of fold(words).split(/\s+/).filter(Boolean)) {
    if (w.endsWith('*')) prefixes.push(w.slice(0, -1));
    else exact.add(w);
  }
  return (word) => exact.has(word) || prefixes.some((p) => word.startsWith(p));
}

const SEQUENCE_GAP = 2;
const NEAR = 7;

function sequence(tests: WordTest[]): Matcher {
  return (tokens) => {
    const spans: Span[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (!tests[0]!(tokens[i]!.text)) continue;
      let at = i;
      let ok = true;
      for (const test of tests.slice(1)) {
        let next = -1;
        for (let j = at + 1; j <= Math.min(tokens.length - 1, at + 1 + SEQUENCE_GAP); j++) {
          if (tokens[j]!.sentence !== tokens[i]!.sentence) break;
          if (test(tokens[j]!.text)) { next = j; break; }
        }
        if (next < 0) { ok = false; break; }
        at = next;
      }
      if (ok) spans.push({ start: i, end: at });
    }
    return spans;
  };
}

export function compile(pattern: string, sets: Record<string, WordTest>): Matcher {
  const toSequence = (part: string) =>
    sequence(part.trim().split(/\s+/).map((word) => {
      if (!word.startsWith('@')) return wordSet(word);
      const set = sets[word.slice(1)];
      if (!set) throw new Error(`Unknown word set ${word}`);
      return set;
    }));
  const sides = pattern.split('~').map(toSequence);
  if (sides.length === 1) return sides[0]!;
  if (sides.length > 2) throw new Error(`Only one ~ is allowed: ${pattern}`);
  const [left, right] = sides as [Matcher, Matcher];
  return (tokens) => {
    const spans: Span[] = [];
    const rights = right(tokens);
    for (const a of left(tokens)) {
      for (const b of rights) {
        if (a.start <= b.end && b.start <= a.end) continue;
        const [first, second] = a.start < b.start ? [a, b] : [b, a];
        if (second.start - first.end > NEAR || tokens[first.start]!.sentence !== tokens[second.end]!.sentence) continue;
        spans.push({ start: first.start, end: second.end });
      }
    }
    return spans;
  };
}

const DENIES_BEFORE = wordSet('no not without never deny denies dont doesnt didnt isnt nor neither bina बिना');
const STILL_GOING = wordSet('stop* go* get* sure only just know');
const DENIES_AFTER = wordSet('nahi nahin nhi nai नहीं नही');

/**
 * "no chest pain", "chest pain nahi hai". Phrases that are themselves a denial, such as
 * "neend nahi aati" (cannot sleep), pass `inherent` and are left alone.
 */
export function isDenied(tokens: Token[], span: Span, inherent: boolean): boolean {
  if (inherent) return false;
  const first = tokens[span.start]!;
  const last = tokens[span.end]!;
  for (let i = span.start - 1; i >= Math.max(0, span.start - 4); i--) {
    if (tokens[i]!.clause !== first.clause) break;
    if (DENIES_BEFORE(tokens[i]!.text) && !STILL_GOING(tokens[i + 1]!.text)) return true;
  }
  // "my chest has no pain", but not "the pain does not stop".
  for (let i = span.start + 1; i < span.end; i++) {
    if (DENIES_BEFORE(tokens[i]!.text) && !STILL_GOING(tokens[i + 1]!.text)) return true;
  }
  for (let i = span.end + 1; i <= Math.min(tokens.length - 1, span.end + 2); i++) {
    if (tokens[i]!.clause !== last.clause) break;
    if (DENIES_AFTER(tokens[i]!.text)) return true;
  }
  return false;
}

/** Edit distance of one, counting a swap of neighbours as one edit. */
export function oneEditApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return short.slice(i) === long.slice(i + 1);
}
