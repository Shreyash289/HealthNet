import { z } from 'zod';
import { aiEnabled, improve } from '@/lib/care/ai';
import { triage } from '@/lib/care/triage';
import { COUNTRIES } from '@/lib/country';
import { allow, clientKey } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const maxDuration = 30;

const Body = z.object({ text: z.string().trim().min(2).max(600), who: z.enum(['adult', 'child', 'pregnant']).default('adult'), country: z.enum(['in', 'us']).default('in') });

/** The browser can answer by itself. This is only called when the site owner has switched Gemini on. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 });
  const { text, who, country } = parsed.data;
  const rules = triage(text, who, COUNTRIES[country].childUnder);
  // Over the limit, people still get the rules rather than an error.
  const answer = aiEnabled() && allow(clientKey(req, 'triage'), 10) ? await improve(rules, text, country) : rules;
  return Response.json(answer, { headers: { 'cache-control': 'no-store' } });
}
