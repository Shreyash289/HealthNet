import { z } from 'zod';
import { allow, clientKey } from '@/lib/rate-limit';
import { checkDoctor, RegisterUnavailableError } from '@/lib/register/imr';
import { COUNCILS } from '@/lib/register/types';

export const runtime = 'nodejs';
export const maxDuration = 45;

const Body = z.object({
  name: z.string().trim().max(100).default(''),
  number: z.string().trim().max(30).default(''),
  council: z.string().refine((c) => c === '' || COUNCILS.some(([code]) => code === c)).default(''),
}).refine((b) => (b.name.match(/\p{L}/gu)?.length ?? 0) >= 3 || /\d/.test(b.number));

export async function POST(req: Request) {
  if (!allow(clientKey(req, 'register'), 20)) return Response.json({ error: 'busy' }, { status: 429, headers: { 'retry-after': '60' } });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'invalid' }, { status: 400 });
  try {
    return Response.json(await checkDoctor(parsed.data), { headers: { 'cache-control': 'no-store' } });
  } catch (err) {
    if (err instanceof RegisterUnavailableError) return Response.json({ error: 'register_down' }, { status: 503 });
    throw err;
  }
}
