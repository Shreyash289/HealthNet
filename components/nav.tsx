'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/', 'Check'], ['/find', 'Find'], ['/audit', 'Audit'], ['/calls', 'Call list'], ['/method', 'How it works']] as const;

export function Nav() {
  const path = usePathname();
  return (
    <header className="no-print border-b border-line bg-surface">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
        <Link href="/" className="py-2 text-lg font-bold tracking-tight">HealthNet</Link>
        <nav aria-label="Main" className="-mx-2 flex flex-wrap text-[0.95rem]">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
              className={`rounded-md px-2.5 py-2 ${path === href ? 'bg-accent-soft font-semibold text-accent' : 'text-muted hover:text-ink'}`}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
