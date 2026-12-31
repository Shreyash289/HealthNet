'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { COUNTRIES } from '@/lib/country';
import { useDocumentLang, useLang } from '@/lib/lang';
import { CountryChoice } from './country-choice';

const RECORDS = ['/us/check', '/us/find', '/us/audit', '/us/calls'];

export function Nav() {
  const path = usePathname();
  const { country, lang, setLang, t, local } = useLang();
  useDocumentLang();
  const base = country === 'us' ? '/us' : '';
  const links: [href: string, label: string, onPhones?: string][] = [
    [base || '/', t('Which doctor?', 'कौन सा डॉक्टर?')], [`${base}/nearby`, t('Near me', 'मेरे पास')],
    [`${base}/check`, t(local('Check a doctor', 'Check a provider'), 'डॉक्टर की जाँच'), t('Check', 'जाँच')], [`${base}/help`, t('Help', 'मदद')],
  ];
  const emergency = COUNTRIES[country].emergency;
  return (
    <header className="no-print border-b-2 border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-1.5 gap-y-1 px-4 py-2 md:gap-x-4">
        <Link href={base || '/'} className="flex items-center gap-1 py-2 text-lg sm:gap-1.5 sm:text-xl font-extrabold tracking-tight"><Mark />HealthNet</Link>
        <CountryChoice small label={t('Country', 'देश')} />
        <span className="grow md:hidden" />
        {country === 'in' && (
          <button type="button" className="min-h-10 rounded-xl px-1.5 font-bold text-accent sm:px-2 hover:bg-accent-soft md:order-2"
            lang={lang === 'hi' ? 'en' : 'hi'} onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}>
            {lang === 'hi' ? 'English' : 'हिन्दी'}
          </button>
        )}
        <a href={`tel:${emergency}`} className="inline-flex min-h-10 items-center rounded-xl bg-[#c0211a] px-2.5 font-bold text-white sm:px-3 md:order-3">
          <span className="hidden sm:inline">{t('Emergency', 'आपातकाल')}&nbsp;</span><span className="sr-only sm:hidden">{t('Emergency', 'आपातकाल')} </span>{emergency}
        </a>
        <nav aria-label={t('Main', 'मुख्य')} className="-mx-2 flex w-full flex-wrap md:order-1 md:mx-0 md:w-auto md:grow">
          {links.map(([href, label, short]) => {
            const here = path === href || (href === '/us/check' && RECORDS.includes(path));
            return (
              <Link key={href} href={href} aria-current={here ? 'page' : undefined}
                className={`rounded-xl px-2 py-2 text-base md:px-2.5 ${here ? 'bg-accent-soft font-bold text-accent' : 'font-medium text-muted hover:text-ink'}`}>
                {short ? <><span className="sm:hidden" aria-hidden>{short}</span><span className="sr-only sm:not-sr-only">{label}</span></> : label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

/** A chemist's green cross with a marigold side, so it reads as a solid block. */
const Mark = () => (
  <svg viewBox="0 0 28 28" className="size-6 sm:size-7" aria-hidden><path d="M11 4h8v6h6v8h-6v6h-8v-6H5v-8h6z" transform="translate(-1.4 1.6)" fill="#c28700" /><path d="M11 3h8v6h6v8h-6v6h-8v-6H5V9h6z" fill="#0f7040" stroke="#fff" strokeOpacity=".25" /></svg>
);
