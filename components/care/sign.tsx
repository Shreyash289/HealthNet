'use client';
import { LOOKS, type Tone } from '@/lib/care/body';
import { specialty, type SpecialtyId } from '@/lib/care/specialties';
import type { Phrase } from '@/lib/care/triage';
import { useLang } from '@/lib/lang';
import { BodyShot } from '../body/shot';
import { Tilt } from '../tilt';

/** One doctor type, in the language of the page. */
export function Sign({ id, because, lead, tone }: { id: SpecialtyId; because: Phrase[]; lead?: string; tone: Tone }) {
  const { country, lang, t, pick } = useLang();
  const s = specialty(id, country);
  return (
    <article className={`stand-up tone-${tone} pb-2.5`}>
      <Tilt className="sign grid h-full grid-cols-[1fr_auto] items-start gap-x-4 gap-y-3">
        <div>
          {lead && <p className="mb-1 font-semibold text-tone-quiet">{lead}</p>}
          <h3 className="text-[1.85rem] font-extrabold leading-tight">{s[lang]}</h3>
        </div>
        <BodyShot shot={LOOKS[id].shot} className="size-24 sm:size-28" />
        <p className="col-span-2">{lang === 'hi' ? s.aboutHi : s.aboutEn}</p>
        {because.length > 0 && <p className="col-span-2 border-t-2 border-current/25 pt-3 text-tone-quiet">{t('You mentioned', 'आपने बताया')}: <span className="font-bold text-tone-ink">{because.map(pick).join(', ')}</span></p>}
      </Tilt>
    </article>
  );
}
