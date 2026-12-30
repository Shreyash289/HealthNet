import { leieStatus } from '@/lib/sources/leie';
import { lookupNpi } from '@/lib/sources/nppes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const [registry, exclusions] = await Promise.allSettled([lookupNpi('1881018208'), leieStatus()]);
  const body = {
    registry: registry.status === 'fulfilled' && registry.value ? 'ok' : 'unavailable',
    exclusionList: exclusions.status === 'fulfilled' ? exclusions.value : 'unavailable',
  };
  const ok = body.registry === 'ok' && body.exclusionList !== 'unavailable';
  return Response.json(body, { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } });
}
