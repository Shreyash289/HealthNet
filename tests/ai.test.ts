import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aiEnabled, aiWorks, combine, improve } from '@/lib/care/ai';
import { triage } from '@/lib/care/triage';

const phrase = [{ en: 'chest pain', hi: 'सीने में दर्द' }];
type Answer = Parameters<typeof combine>[1];
const say = (over: Partial<Answer>): Answer => ({ about_health: true, doctors: [{ type: 'gp', because: phrase }], urgency: 'routine', ...over });

describe('Gemini can add to the rules but not weaken them', () => {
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
  it('only shows Hindi written in Devanagari', () => {
    const because = [{ en: 'neck pain', hi: 'gardan me dard' }, { en: 'sweating', hi: 'کمزور اور پسینہ' }, { en: 'ear pain', hi: 'कान में दर्द, 2 दिन से' }];
    expect(combine(triage('ear pain'), say({ doctors: [{ type: 'ent', because }] })).doctors[0]!.because).toEqual([because[2]]);
  });
  it('shows what the rules found when no phrase can be shown', () => {
    const rules = triage('toothache');
    const r = combine(rules, say({ doctors: [{ type: 'dental', because: [{ en: 'toothache', hi: 'daant dard' }] }] }));
    expect(r.doctors[0]!.because).toEqual(rules.doctors[0]!.because);
    expect(r.doctors[0]!.because.length).toBeGreaterThan(0);
  });
  it('keeps the rules when Gemini says it is not about health', () => {
    const rules = triage('toothache');
    expect(combine(rules, say({ about_health: false })).doctors).toEqual(rules.doctors);
  });
});

describe('when Gemini does not answer', () => {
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

describe('the request to Gemini', () => {
  const sent: { url: string; headers: Headers; body: Record<string, unknown> | null }[] = [];
  /** Answers each call with the next reply, then repeats the last one. */
  const google = (...replies: (() => Response)[]) => {
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      sent.push({ url: String(url), headers: new Headers(init.headers), body: init.body ? JSON.parse(String(init.body)) : null });
      return replies[Math.min(sent.length, replies.length) - 1]!();
    });
  };
  const reply = (text: string, status = 'completed') => () => Response.json({
    id: 'v1_1', object: 'interaction', model: 'gemini-3.5-flash-lite', status,
    steps: [{ type: 'thought', signature: 'abc' }, { type: 'model_output', content: [{ type: 'text', text }] }],
  });
  const fail = (code: number) => () => Response.json({ error: { code: 'x', message: 'sir me dard' } }, { status: code });
  const good = JSON.stringify(say({ doctors: [{ type: 'neuro', because: [{ en: 'headache', hi: 'सिरदर्द' }] }] }));
  const rules = triage('sir me dard');
  const ask = () => improve(rules, 'sir me dard');

  beforeEach(() => {
    sent.length = 0;
    vi.stubEnv('GEMINI_API_KEY', ' test-only\n');
    vi.stubEnv('GEMINI_MODEL', '');
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('is what the API expects, and the reply is used', async () => {
    google(reply(good));
    expect(await ask()).toMatchObject({ source: 'ai', doctors: [{ id: 'neuro' }] });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    // Spaces picked up while copying the key are dropped.
    expect(sent[0]!.headers.get('x-goog-api-key')).toBe('test-only');
    expect(sent[0]!.body).toMatchObject({
      model: 'gemini-3.5-flash-lite', generation_config: { thinking_level: 'minimal' },
      response_format: { type: 'text', mime_type: 'application/json', schema: { type: 'object', required: ['about_health', 'doctors', 'urgency'] } },
    });
    expect(JSON.stringify(sent[0]!.body)).not.toContain('$schema');
  });
  it('asks Google not to store the symptoms', async () => {
    google(reply(good));
    await ask();
    expect(sent[0]!.body).toHaveProperty('store', false);
  });
  it('uses the model the site owner chose', async () => {
    vi.stubEnv('GEMINI_MODEL', 'gemini-3.8-flash');
    google(reply(good));
    await ask();
    expect(sent[0]!.body).toMatchObject({ model: 'gemini-3.8-flash', generation_config: { thinking_level: 'low' } });
  });
  it('tries once more when Google is overloaded', async () => {
    google(fail(503), reply(good));
    expect(await ask()).toMatchObject({ source: 'ai' });
    expect(sent).toHaveLength(2);
  });
  it.each([['a wrong key', 400, 1], ['a used-up free quota', 429, 1], ['Google being down', 503, 2]])('falls back to the rules after %s', async (_, code, calls) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    google(fail(code));
    expect(await ask()).toBe(rules);
    expect(sent).toHaveLength(calls);
    expect(log.mock.calls[0]).toContain(`HTTP ${code}`);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/dard|test-only/);
  });
  it.each([
    ['is cut short', reply(good.slice(0, 40), 'incomplete')],
    ['is not JSON', reply('sir me dard')],
    ['names an unknown type of doctor', reply(good.replace('neuro', 'wizard'))],
    ['is empty', reply('')],
    ['has another shape', () => Response.json({ candidates: [] })],
  ])('falls back to the rules when the reply %s', async (_, res) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    google(res);
    expect(await ask()).toBe(rules);
    expect(JSON.stringify(log.mock.calls)).not.toContain('dard');
  });
  it('gives up on a slow reply and uses the rules', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('slow', 'TimeoutError')));
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => { init.signal!.throwIfAborted(); });
    expect(await ask()).toBe(rules);
    expect(timeout.mock.calls[0]![0]).toBeLessThanOrEqual(6_000);
  });
  it('can check the key without sending any symptoms', async () => {
    google(() => Response.json({ name: 'models/gemini-3.5-flash-lite' }), fail(400));
    expect(await aiWorks()).toBe(true);
    expect(await aiWorks()).toBe(false);
    expect(sent[0]).toMatchObject({ url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite', body: null });
  });
  it('is off without a key', () => {
    expect(aiEnabled()).toBe(true);
    vi.stubEnv('GEMINI_API_KEY', ' ');
    expect(aiEnabled()).toBe(false);
  });
});
