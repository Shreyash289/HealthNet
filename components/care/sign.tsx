'use client';
import { specialty, type SpecialtyId } from '@/lib/care/specialties';
import type { Phrase } from '@/lib/care/triage';
import { useLang } from '@/lib/lang';

/** Hospital boards in India carry both languages, so this does too, whichever one the page is in. */
export function Sign({ id, because, lead }: { id: SpecialtyId; because: Phrase[]; lead?: string }) {
  const { country, lang, t, pick } = useLang();
  const s = specialty(id, country);
  const other = lang === 'hi' ? 'en' : 'hi';
  return (
    <article className="sign flex flex-col gap-3">
      {lead && <p className="font-medium text-sign-quiet">{lead}</p>}
      <div>
        <h3 className="text-[1.75rem] font-bold leading-tight">{s[lang]}</h3>
        {country === 'in' && <p lang={other === 'hi' ? 'hi' : 'en-IN'} className="mt-1 text-xl text-sign-quiet">{s[other]}</p>}
      </div>
      <p>{lang === 'hi' ? s.aboutHi : s.aboutEn}</p>
      {because.length > 0 && <p className="mt-auto border-t border-white/30 pt-3 text-sign-quiet">{t('You mentioned', 'आपने बताया')}: <span className="font-semibold text-sign-ink">{because.map(pick).join(', ')}</span></p>}
    </article>
  );
}
