import { afterEach, describe, expect, it, vi } from 'vitest';
import { combine, improve } from '@/lib/care/ai';
import { triage } from '@/lib/care/triage';

const phrase = [{ en: 'chest pain', hi: 'सीने में दर्द' }];
type Answer = Parameters<typeof combine>[1];
const say = (over: Partial<Answer>): Answer => ({ about_health: true, doctors: [{ type: 'gp', because: phrase }], urgency: 'routine', ...over });

describe('Claude can add to the rules but not weaken them', () => {
  it('keeps an emergency the rules raised', () => {
    const r = combine(triage('chest pain and sweating'), say({ urgency: 'routine' }));
    expect(r.urgency).toBe('emergency');
    expect(r.flags.some((f) => f.id === 'chest_danger')).toBe(true);
  });
  it('can raise the urgency', () => {
    const r = combine(triage('knee pain'), say({ urgency: 'emergency' }));
    expect(r.urgency).toBe('emergency');
    expect(r.flags[0]!.id).toBe('ai_emergency');
  });
  it('shows at most two types and drops repeats', () => {
    const r = combine(triage('knee pain'), say({ doctors: ['ortho', 'ortho', 'physio', 'rheum'].map((type) => ({ type: type as 'ortho', because: phrase })) }));
    expect(r.doctors.map((d) => d.id)).toEqual(['ortho', 'physio']);
  });
  it('always includes a paediatrician for a child and a gynaecologist in pregnancy', () => {
    expect(combine(triage('fever', 'child'), say({})).doctors.map((d) => d.id)).toEqual(['paeds']);
    expect(combine(triage('back pain', 'pregnant'), say({ doctors: [{ type: 'ortho', because: phrase }] })).doctors.map((d) => d.id)).toEqual(['gynae', 'ortho']);
  });
  it('keeps the rules when Claude says it is not about health', () => {
    const rules = triage('toothache');
    expect(combine(rules, say({ about_health: false })).doctors).toEqual(rules.doctors);
  });
});

describe('when Claude does not answer', () => {
  afterEach(() => vi.restoreAllMocks());
  it('uses the rules after an error, and does not log the symptoms', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const rules = triage('private symptom words, toothache');
    expect(await improve(rules, 'private symptom words, toothache', 'in', async () => { throw new Error('down'); })).toBe(rules);
    expect(JSON.stringify(log.mock.calls)).not.toContain('private');
  });
  it('uses the rules after a declined or cut-off answer', async () => {
    const rules = triage('toothache');
    expect(await improve(rules, 'toothache', 'in', async () => null)).toBe(rules);
  });
});

it('sends the request the API expects and reads the reply', async () => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'test-only');
  vi.stubEnv('HEALTHNET_MODEL', '');
  vi.resetModules();
  const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    sent.push({ url: String(url), headers: new Headers(init.headers), body: JSON.parse(String(init.body)) });
    return Response.json({
      id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
      content: [{ type: 'text', text: JSON.stringify(say({ doctors: [{ type: 'neuro', because: [{ en: 'headache', hi: 'सिरदर्द' }] }] })) }],
    });
  });
  const ai = await import('@/lib/care/ai');
  const r = await ai.improve(triage('sir me dard'), 'sir me dard');
  expect(r).toMatchObject({ source: 'ai', doctors: [{ id: 'neuro' }] });
  expect(sent).toHaveLength(1);
  expect(sent[0]!.url).toContain('/v1/messages');
  expect(sent[0]!.headers.get('anthropic-beta')).toContain('server-side-fallback-2026-07-01');
  expect(sent[0]!.body).toMatchObject({ model: 'claude-opus-5-6', fallbacks: 'default', output_config: { effort: 'low', format: { type: 'json_schema' } } });
  expect(sent[0]!.body).not.toHaveProperty('thinking');
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
