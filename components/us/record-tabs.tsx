'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CountryChoice } from '../country-choice';

const TABS = [['/us/check', 'Check one provider'], ['/us/find', 'Search the registry'], ['/us/audit', 'Audit a list'], ['/us/calls', 'Call list']] as const;

export function RecordTabs() {
  const path = usePathname();
  return (
    <div className="band tone-tangerine no-print flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Provider records" className="flex flex-wrap gap-2">
        {TABS.map(([href, label]) => <Link key={href} href={href} className="chip inline-flex items-center" aria-current={path === href ? 'page' : undefined}>{label}</Link>)}
      </nav>
      <div className="flex items-center gap-3"><span className="font-semibold">Doctor in</span><CountryChoice label="Country of the doctor" /></div>
    </div>
  );
}
