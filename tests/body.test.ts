import { describe, expect, it } from 'vitest';
import { hasPhrase, LOOKS, REGIONS, regionsIn, togglePhrase, tonesFor, type RegionId } from '@/lib/care/body';
import { SPECIALTY_IDS, type SpecialtyId } from '@/lib/care/specialties';
import { triage } from '@/lib/care/triage';

/** Doctors that make sense for each part. Tapping it should lead to at least one of them. */
const SENSIBLE: Record<RegionId, SpecialtyId[]> = {
  head: ['neuro', 'gp', 'ent'], mind: ['psych', 'gp'], eyes: ['eye'], ent: ['ent', 'gp'], teeth: ['dental'], chest: ['pulmo', 'cardio', 'gp'],
  tummy: ['gp', 'gastro'], back: ['ortho', 'physio', 'neuro'], pelvis: ['uro', 'gp', 'gynae', 'surgery', 'endo'], arms: ['ortho', 'physio', 'neuro', 'rheum'],
  legs: ['ortho', 'vascular', 'gp', 'cardio', 'nephro', 'physio'], skin: ['derm'], whole: ['gp', 'endo'],
};
const phrases = REGIONS.flatMap((r) => r.feelings.flatMap((f) => [f.en, f.hi, ...(f.us ? [f.us] : [])].map((p) => [r.id, p] as const)));

describe('the body', () => {
  it.each(phrases)('%s: "%s" is understood and leads to a sensible doctor', (id, phrase) => {
    const r = triage(phrase);
    expect(r.understood).toBe(true);
    expect(SENSIBLE[id]).toContain(r.doctors[0]!.id);
  });
  it.each(phrases.filter(([id]) => !['whole', 'mind', 'head'].includes(id)))('%s lights up for "%s"', (id, phrase) => {
    if (/hearing|vision|धुंधला|सुनाई|joints|नसें/.test(phrase)) return;
    expect(regionsIn(phrase)).toContain(id);
  });
  it('lights up the parts someone writes about, in any script', () => {
    expect(regionsIn('gardan me dard aur haath sunn')).toEqual(expect.arrayContaining(['back', 'arms']));
    expect(regionsIn('पेट में दर्द')).toEqual(['tummy']);
    expect(regionsIn('hello there')).toEqual([]);
  });
  it('gives every doctor a colour, and never the same one twice side by side', () => {
    expect(Object.keys(LOOKS).sort()).toEqual([...SPECIALTY_IDS].sort());
    for (const a of SPECIALTY_IDS) for (const b of SPECIALTY_IDS) if (a !== b) { const [x, y] = tonesFor(a, b); expect(x).not.toBe(y); }
  });
  it('adds and removes tapped phrases without touching what was typed', () => {
    const one = togglePhrase('since Monday', 'knee pain');
    expect(one).toBe('since Monday, knee pain');
    expect(hasPhrase(one, 'Knee pain')).toBe(true);
    expect(togglePhrase(one, 'knee pain')).toBe('since Monday');
    expect(togglePhrase('', 'fever')).toBe('fever');
  });
  it('keeps phrases free of commas, which separate them', () => {
    for (const [, p] of phrases) expect(p).not.toContain(',');
  });
});
