export type NameMatch = 'exact' | 'close' | 'partial' | 'different';

export interface PersonName {
  first: string;
  middle?: string;
  last: string;
}

const TITLES = new Set(['DR', 'DOCTOR', 'MR', 'MRS', 'MS', 'MISS', 'PROF']);
const SUFFIXES = new Set(['JR', 'SR', 'II', 'III', 'IV']);
const CREDENTIALS = new Set(
  ('MD DO PHD PSYD DDS DMD DPM DC OD RN NP FNP PMHNP CRNA CNM PA PAC DNP APRN ARNP LCSW LICSW LMSW LCSWR MSW LPC LPCC ' +
    'LMFT LMHC LCPC LAC PT DPT OT OTR SLP CCC BCBA PHARMD RPH FACP FAAP FACS FACOG MPH MS MA MBA MBBS BCPS CNP FNPC FNPBC ' +
    'BDS MSD MDS MBCHB MBBCH MSC MSN BSN')
    .split(' '),
);
const ORG_FILLER = new Set(
  'INC INCORPORATED LLC LLP PLLC PC PA LTD CORP CORPORATION CO COMPANY LP PLC THE OF AND A AT FOR DBA'.split(' '),
);

/** Common US short forms. One group per line; any two names in a group are treated as the same. */
const NICKNAMES = [
  'ROBERT BOB ROB BOBBY ROBBIE BERT', 'WILLIAM BILL WILL BILLY LIAM', 'RICHARD RICK DICK RICH RICKY',
  'JAMES JIM JIMMY JAMIE', 'JOHN JACK JOHNNY JON', 'JONATHAN JON JONNY', 'MICHAEL MIKE MICKEY MICK',
  'THOMAS TOM TOMMY', 'CHARLES CHUCK CHARLIE', 'JOSEPH JOE JOEY', 'DANIEL DAN DANNY', 'DAVID DAVE DAVEY',
  'EDWARD ED EDDIE TED NED', 'THEODORE TED TEDDY THEO', 'ANTHONY TONY', 'STEPHEN STEVEN STEVE', 'MATTHEW MATT',
  'CHRISTOPHER CHRIS TOPHER', 'CHRISTINE CHRIS CHRISSY', 'CHRISTINA CHRIS TINA CHRISSY', 'NICHOLAS NICK', 'BENJAMIN BEN',
  'SAMUEL SAM', 'SAMANTHA SAM', 'ALEXANDER ALEX', 'ALEXANDRA ALEX SANDRA', 'ANDREW ANDY DREW', 'GREGORY GREG',
  'JEFFREY JEFFERY GEOFFREY JEFF', 'KENNETH KEN KENNY', 'LAWRENCE LARRY', 'LEONARD LEN LENNY', 'PATRICK PAT',
  'PATRICIA PAT PATTY TRICIA TRISH', 'PETER PETE', 'RONALD RON', 'TIMOTHY TIM', 'VINCENT VINCE', 'WALTER WALT',
  'ZACHARY ZACH ZACK', 'JOSHUA JOSH', 'JACOB JAKE', 'NATHANIEL NATHAN NATE', 'DOUGLAS DOUG', 'DONALD DON',
  'FREDERICK FRED', 'GERALD JERRY GERRY', 'HAROLD HAL HARRY', 'HENRY HANK HARRY', 'RAYMOND RAY', 'PHILIP PHILLIP PHIL',
  'ELIZABETH LIZ BETH BETTY ELIZA LIBBY BETSY', 'MARGARET MEG PEGGY MAGGIE MARGE', 'KATHERINE CATHERINE KATHRYN KATE KATHY CATHY KATIE KAY',
  'JENNIFER JEN JENNY', 'JESSICA JESS JESSIE', 'REBECCA BECKY BECCA', 'DEBORAH DEBRA DEB DEBBIE', 'SUSAN SUE SUZIE',
  'BARBARA BARB', 'DOROTHY DOT DOTTIE', 'VIRGINIA GINNY', 'VICTORIA VICKY VICKI TORI', 'KIMBERLY KIM', 'CYNTHIA CINDY',
  'PAMELA PAM', 'SANDRA SANDY', 'JACQUELINE JACKIE', 'JUDITH JUDY', 'TERESA THERESA TERRY TERRI TESS',
  'STEPHANIE STEPH', 'AMANDA MANDY', 'ABIGAIL ABBY', 'ALLISON ALISON ALLIE ALI', 'NANCY NAN', 'ANN ANNE ANNIE', 'ANNA ANNIE',
].map((line) => new Set(line.split(' ')));

export function normalize(value: string | undefined | null): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[’'`.]/g, '')
    .replace(/&/g, ' AND ')
    .replace(/[^A-Z0-9,\- ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Split a free-text person name, handling "Last, First", titles and trailing credentials. */
export function parsePerson(value: string): PersonName {
  const commaParts = normalize(value).split(',').map((p) => p.trim()).filter(Boolean);
  const strip = (part: string) =>
    part.split(' ').filter((t) => t && !TITLES.has(t) && !SUFFIXES.has(t) && !CREDENTIALS.has(t.replace(/-/g, '')));
  const [head = [], ...rest] = commaParts.map(strip);
  const after = rest.flat();
  // "SMITH, JANE" puts the family name first; "JANE SMITH, MD" leaves nothing after the comma.
  const tokens = after.length > 0 ? [...after, ...head] : head;
  if (tokens.length === 0) return { first: '', last: '' };
  if (tokens.length === 1) return { first: '', last: tokens[0]! };
  if (after.length > 0) {
    return { first: after[0]!, middle: after.slice(1).join(' ') || undefined, last: head.join(' ') };
  }
  return { first: tokens[0]!, middle: tokens.slice(1, -1).join(' ') || undefined, last: tokens.at(-1)! };
}

/** Jaro-Winkler similarity, 0 to 1. Tolerates the typos people make in names. */
export function similarity(a: string, b: string): number {
  if (a === b) return a ? 1 : 0;
  if (!a || !b) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const usedB = new Array<boolean>(b.length).fill(false);
  const matchedA: string[] = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = Math.max(0, i - range); j <= Math.min(b.length - 1, i + range); j++) {
      if (!usedB[j] && a[i] === b[j]) {
        usedB[j] = true;
        matchedA.push(a[i]!);
        break;
      }
    }
  }
  const m = matchedA.length;
  if (m === 0) return 0;
  const matchedB = [...b].filter((_, j) => usedB[j]);
  const transpositions = matchedA.filter((c, i) => c !== matchedB[i]).length / 2;
  const jaro = (m / a.length + m / b.length + (m - transpositions) / m) / 3;
  let prefix = 0;
  while (prefix < 4 && a[prefix] && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

const RANK: Record<NameMatch, number> = { exact: 3, close: 2, partial: 1, different: 0 };
export const stronger = (a: NameMatch, b: NameMatch): NameMatch => (RANK[a] >= RANK[b] ? a : b);
/** One small difference is normal. Two at once could be another person, so a human should look. */
const combine = (a: NameMatch, b: NameMatch): NameMatch =>
  a === 'close' && b === 'close' ? 'partial' : RANK[a] <= RANK[b] ? a : b;

const squash = (s: string) => s.replace(/[- ]/g, '');

function firstNameMatch(a: string, b: string): NameMatch {
  if (!a || !b) return 'partial';
  if (squash(a) === squash(b)) return 'exact';
  if (NICKNAMES.some((group) => group.has(a) && group.has(b))) return 'close';
  if (a.length === 1 || b.length === 1) return a[0] === b[0] ? 'partial' : 'different';
  // MARIA and MARIO are one letter apart, so a near miss here is only ever partial.
  return similarity(a, b) >= 0.9 ? 'partial' : 'different';
}

function lastNameMatch(a: string, b: string): NameMatch {
  if (!a || !b) return 'different';
  if (squash(a) === squash(b)) return 'exact';
  // Against a one-word family name, "GARCIA LOPEZ" can be two surnames, but in "QUENTIN ADAMS" the
  // extra word is a middle name. The split that treats it as one will judge it.
  if (a.endsWith(` ${b}`)) return 'different';
  if (a.includes(' ') && !/[- ]/.test(b)) return a.split(' ')[0] === b ? 'close' : 'different';
  const partsA = a.split(/[- ]/).filter((p) => p.length > 2);
  const partsB = b.split(/[- ]/).filter((p) => p.length > 2);
  if ((partsA.length > 1 || partsB.length > 1) && partsA.some((p) => partsB.includes(p))) return 'close';
  return squash(a).length > 3 && similarity(squash(a), squash(b)) >= 0.93 ? 'close' : 'different';
}

/**
 * Every way the text could be read as "first ... last". A comma may separate "Last, First" or
 * introduce credentials we have never seen, so both readings are kept.
 */
function readings(value: string): { tokens: string[]; swapped: boolean }[] {
  const strip = (part: string) =>
    part.split(' ').filter((t) => t && !TITLES.has(t) && !SUFFIXES.has(t) && !CREDENTIALS.has(t.replace(/-/g, '')));
  const [head = [], ...rest] = normalize(value).split(',').map((p) => strip(p.trim()));
  const after = rest.flat();
  const out = [{ tokens: head, swapped: false }];
  if (after.length) out.push({ tokens: [...after, ...head], swapped: false });
  if (head.length === 2) out.push({ tokens: [head[1]!, head[0]!], swapped: true });
  return out;
}

export function matchPerson(given: string, registry: PersonName): NameMatch {
  const first = normalize(registry.first);
  const middle = normalize(registry.middle);
  const last = normalize(registry.last);
  let best: NameMatch = 'different';
  for (const { tokens, swapped } of readings(given)) {
    if (tokens.length === 1 && lastNameMatch(tokens[0]!, last) !== 'different') best = stronger(best, 'partial');
    // Family names and given names can both be several words, so try each place the name could split.
    for (let i = 1; i < tokens.length; i++) {
      const family = lastNameMatch(tokens.slice(i).join(' '), last);
      if (family === 'different') continue;
      const [lead = '', ...extra] = tokens.slice(0, i);
      let person = firstNameMatch([lead, ...extra].join(' '), first);
      if (RANK[person] < 3) {
        const middlesDisagree = Boolean(extra.length && middle && extra[0]![0] !== middle[0]);
        const byLead = firstNameMatch(lead, first);
        person = stronger(person, middlesDisagree && RANK[byLead] > 1 ? 'partial' : byLead);
        // "MARIA" for "MARIA LIZBETH" is fine; "MARIA TERESA" for "MARIA LIZBETH" is not.
        if (first.startsWith(`${lead} `)) person = stronger(person, extra.length ? 'partial' : 'close');
        // Some people practise under their middle name.
        if (middle.length > 1 && RANK[firstNameMatch(lead, middle)] >= 2) person = stronger(person, 'close');
      }
      const result = combine(family, person);
      best = stronger(best, swapped && result === 'exact' ? 'close' : result);
    }
  }
  return best;
}

export function orgTokens(value: string): string[] {
  return normalize(value).replace(/[-,]/g, ' ').split(' ').filter((t) => t && !ORG_FILLER.has(t));
}

/** Words so common in clinic names that sharing only these says nothing about identity. */
const GENERIC = new Set(
  ('CLINIC CLINICS CENTER CENTERS HEALTH HEALTHCARE CARE MEDICAL MEDICINE HOSPITAL GROUP SERVICES SERVICE ASSOCIATES FAMILY ' +
    'PHARMACY DENTAL PHYSICIANS PHYSICIAN COMMUNITY REGIONAL COUNTY CITY SYSTEM PRACTICE WELLNESS THERAPY REHABILITATION HOME').split(' '),
);

export function matchOrganization(given: string, registry: string): NameMatch {
  const a = orgTokens(given);
  const b = orgTokens(registry);
  if (a.length === 0 || b.length === 0) return 'different';
  if (a.join('') === b.join('')) return 'exact';
  const found = (t: string, list: string[]) => list.some((u) => u === t || (t.length > 4 && similarity(t, u) >= 0.93));
  const weight = (t: string) => (GENERIC.has(t) ? 0.25 : 1);
  const total = [...a, ...b].reduce((s, t) => s + weight(t), 0);
  const shared = a.filter((t) => found(t, b)).reduce((s, t) => s + weight(t), 0) + b.filter((t) => found(t, a)).reduce((s, t) => s + weight(t), 0);
  if (!a.some((t) => !GENERIC.has(t) && found(t, b))) return 'different';
  const score = shared / total;
  return score >= 0.8 ? 'close' : score >= 0.5 ? 'partial' : 'different';
}
