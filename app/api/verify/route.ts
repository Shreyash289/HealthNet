import { z } from 'zod';
import { allow, clientKey } from '@/lib/rate-limit';
import { verifyProvider } from '@/lib/verify';

export const runtime = 'nodejs';
export const maxDuration = 30;

const field = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);
const Body = z
  .object({ name: field(160), npi: field(20), phone: field(40), address: field(240), website: field(300) })
  .refine((b) => b.name || b.npi, { message: 'Enter a provider name or an NPI.' });

export async function POST(req: Request) {
  if (!allow(clientKey(req, 'verify'), 240)) {
    return Response.json({ error: 'Too many checks in a minute. Wait a moment and try again.' }, { status: 429, headers: { 'retry-after': '60' } });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? 'Invalid request' }, { status: 400 });
  return Response.json(await verifyProvider(parsed.data), { headers: { 'cache-control': 'no-store' } });
}
