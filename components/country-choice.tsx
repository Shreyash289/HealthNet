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
    <div role="group" aria-label={label} className="inline-flex rounded-md border border-line bg-sunken p-0.5">
      {(Object.keys(COUNTRIES) as Country[]).map((c) => (
        <Link key={c} href={sameJobIn(c, path) + query} scroll={small} aria-current={c === now ? 'true' : undefined}
          className={`rounded px-3 font-semibold ${small ? 'py-1.5' : 'py-2'} ${c === now ? 'bg-sign text-sign-ink' : 'text-muted hover:text-ink'}`}>
          {small && c === 'us' ? <><span aria-hidden>US</span><span className="sr-only">{names[c]}</span></> : names[c]}
        </Link>
      ))}
    </div>
  );
}
