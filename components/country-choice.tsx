'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { COUNTRIES, countryOf, sameJobIn, type Country } from '@/lib/country';
import { useLang } from '@/lib/lang';

const HINDI: Record<Country, string> = { in: 'भारत', us: 'अमेरिका' };

/** Two links rather than a form control: each country has its own address, so either can be shared or bookmarked. */
export function CountryChoice({ label, query = '', small = false }: { label: string; query?: string; small?: boolean }) {
  const path = usePathname();
  const { lang } = useLang();
  const now = countryOf(path);
  const names = lang === 'hi' ? HINDI : { in: COUNTRIES.in.name, us: COUNTRIES.us.name };
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-[14px] border-2 border-line bg-sunken p-0.5">
      {(Object.keys(COUNTRIES) as Country[]).map((c) => (
        <Link key={c} href={sameJobIn(c, path) + query} scroll={small} aria-current={c === now ? 'true' : undefined}
          className={`rounded-[10px] font-semibold ${small ? 'px-2 py-1.5 sm:px-3' : 'px-3 py-2'} ${c === now ? 'bg-accent text-accent-ink' : 'text-muted hover:text-ink'}`}>
          {small && c === 'us' ? <><span aria-hidden>US</span><span className="sr-only">{names[c]}</span></> : names[c]}
        </Link>
      ))}
    </div>
  );
}
