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
    <article className={`stand-up @container min-w-0 tone-${tone} pb-2.5`}>
      {/* The picture only sits beside the name when the card is wide enough for the longest one, "Gastroenterologist". */}
      <Tilt className="sign grid h-full grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-4 gap-y-3">
        <div className="col-span-2 min-w-0 @md:col-span-1">
          {lead && <p className="mb-1 font-semibold text-tone-quiet">{lead}</p>}
          <h3 className="text-[1.75rem] font-extrabold leading-tight wrap-anywhere @md:text-[1.85rem]">{s[lang]}</h3>
        </div>
        <BodyShot shot={LOOKS[id].shot} className="col-start-2 row-start-2 size-20 @md:row-span-2 @md:row-start-1 @md:size-28" />
        <p className="col-start-1 row-start-2 min-w-0">{lang === 'hi' ? s.aboutHi : s.aboutEn}</p>
        {because.length > 0 && <p className="col-span-2 border-t-2 border-current/25 pt-3 text-tone-quiet">{t('You mentioned', 'आपने बताया')}: <span className="font-bold text-tone-ink">{because.map(pick).join(', ')}</span></p>}
      </Tilt>
    </article>
  );
}
