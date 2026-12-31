import { aiEnabled, aiWorks } from '@/lib/care/ai';
import { findArea } from '@/lib/places/osm';
import { searchRegister } from '@/lib/register/imr';
import { leieStatus } from '@/lib/sources/leie';
import { lookupNpi } from '@/lib/sources/nppes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Each check is one real lookup of a public record. */
export async function GET() {
  const up = async (check: Promise<unknown>) => ((await check.catch(() => null)) ? 'ok' : 'unavailable');
  const [doctorRegister, placeSearch, gemini, usRegistry, usExclusionList] = await Promise.all([
    up(searchRegister({ number: '17797', council: 'KAR' }).then((p) => p.total > 0)),
    up(findArea('New Delhi').then((a) => a.length > 0)),
    aiEnabled() ? up(aiWorks()) : 'off',
    up(lookupNpi('1881018208')),
    leieStatus().catch(() => 'unavailable' as const),
  ]);
  const body = { doctorRegister, placeSearch, symptomRules: 'ok', gemini, us: { registry: usRegistry, exclusionList: usExclusionList } };
  const ok = doctorRegister === 'ok' && placeSearch === 'ok';
  return Response.json(body, { status: ok ? 200 : 503, headers: { 'cache-control': 'no-store' } });
}
