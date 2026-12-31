import { describe, expect, it } from 'vitest';
import { ACCURACY } from '@/lib/care/results';
import { fixSpelling, guessWho, triage } from '@/lib/care/triage';
import { compile, tokenize, wordSet } from '@/lib/care/match';
import { load, score } from '../scripts/triage-accuracy';
import { CALM, CASES, EMERGENCIES, FRESH, TODAY } from './data/cases';

describe('which doctor', () => {
  it.each(CASES)('%s', (text, ok, who) => expect(ok).toContain(triage(text, who).doctors[0]!.id));
  it.each(FRESH)('%s', (text, ok) => expect(ok).toContain(triage(text).doctors[0]!.id));

  it('suggests two types when the symptoms fit both', () => {
    const r = triage('my joints hurt and I have itchy patches on my skin');
    expect(r.split).toBe(true);
    expect(r.doctors).toHaveLength(2);
    expect(r.doctors.map((d) => d.id)).toContain('derm');
  });
  it('suggests one type when only one fits', () => expect(triage('toothache').doctors.map((d) => d.id)).toEqual(['dental']));
  it('falls back to a general physician and says it did not understand', () => {
    expect(triage('asdf qwer')).toMatchObject({ understood: false, doctors: [{ id: 'gp' }], urgency: 'routine' });
  });
  it('names the symptoms it used in both languages', () => {
    const [d] = triage('pet me dard hai aur ulti ho rahi hai').doctors;
    expect(d!.because.length).toBeGreaterThan(0);
    for (const b of d!.because) { expect(b.en).toMatch(/[a-z]/); expect(b.hi).toMatch(/\p{Script=Devanagari}/u); }
  });
});

describe('danger signs', () => {
  it.each(EMERGENCIES)('emergency: %s', (t) => expect(triage(t).urgency).toBe('emergency'));
  it.each(TODAY)('today: %s', (t) => expect(triage(t).urgency).toBe('today'));
  it.each(CALM)('no warning: %s', (t) => expect(triage(t).urgency).toBe('routine'));
  it('gives the mental health line for thoughts of suicide', () => expect(triage('I want to die').flags[0]).toMatchObject({ line: 'mind' }));
  it('gives the poison line for poison', () => expect(triage('zeher kha liya').flags[0]).toMatchObject({ line: 'poison' }));
});

describe('who it is for', () => {
  it.each([
    ['my son is 8 years old', 'child'], ['my father is 65 years old', 'adult'], ['I am 6 months pregnant', 'pregnant'],
    ['my daughter is 24 years old', 'adult'], ['I cannot conceive a child', 'adult'], ['मेरे बच्चे को बुखार है', 'child'], ['I had knee pain for 2 years', 'adult'],
  ] as const)('%s: %s', (text, who) => expect(guessWho(text, 'adult')).toBe(who));
});

describe('matching', () => {
  it.each([['stomch', 'stomach'], ['vommiting', 'vomit']])('fixes %s', (bad, good) => expect(fixSpelling(bad)).toBe(good));
  it.each(['heating', 'mother', 'friend', 'sitting'])('leaves %s alone', (w) => expect(fixSpelling(w)).toBe(w));
  it('does not join words from different sentences', () => {
    const find = compile('knee ~ pain', { x: wordSet('x') });
    expect(find(tokenize('pain in my knee')).length).toBeGreaterThan(0);
    expect(find(tokenize('My knee is fine. The pain is in my jaw')).length).toBe(0);
  });
});

it('the published accuracy is what the code scores on the unseen set', () => {
  const { n, first, either, two, alwaysGp } = score(load('holdout'));
  expect({ n, first, either, two, alwaysGp }).toEqual(ACCURACY);
});
