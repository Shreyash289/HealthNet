import type { Metadata } from 'next';
import Link from 'next/link';
import { Privacy, SuggestionMethod } from '@/components/method-shared';

export const metadata: Metadata = { title: 'How it works' };

export default function Page() {
  return (
    <div className="max-w-3xl space-y-10" lang="en-IN">
      <div className="band space-y-3">
        <h1 className="text-3xl font-bold sm:text-4xl">How HealthNet works</h1>
        <p className="text-lg text-muted">It matches your words to a type of doctor, then looks that type up on an open map. Here is what it can get wrong.</p>
      </div>
      <SuggestionMethod country="in" />
      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Checking a doctor</h2>
        <p>The <Link href="/check" className="font-semibold text-accent underline underline-offset-3">doctor check</Link> searches the <a href="https://nmc.org.in/information-desk/indian-medical-register">Indian Medical Register</a> live. It accepts initials, swapped surnames and common spellings, but it treats Manish and Manisha as different people. The register has gaps, so “not found” is never shown as a warning about the doctor.</p>
      </section>

      <Privacy />
    </div>
  );
}
