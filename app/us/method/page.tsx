import type { Metadata } from 'next';
import { Privacy, SuggestionMethod } from '@/components/method-shared';
import { VerdictTag } from '@/components/status';
import type { Verdict } from '@/lib/types';
import { WEIGHTS } from '@/lib/verify';

export const metadata: Metadata = { title: 'How it works' };

const VERDICTS: [Verdict, string][] = [
  ['excluded', 'The NPI is on the federal exclusion list.'],
  ['mismatch', 'The NPI is real but belongs to someone else.'],
  ['invalid', 'The NPI fails its check digit, is missing from the registry, or is inactive.'],
  ['review', 'The provider is real, but a contact detail or part of the name differs, or a similar name is on the exclusion list.'],
  ['incomplete', 'Something is missing, or a source did not respond. This says nothing about the provider.'],
  ['consistent', 'Everything that could be compared agrees.'],
];
const WEIGHT_LABELS = { name: 'Name', npi: 'NPI is active', phone: 'Phone', address: 'Address', freshness: 'Record age', website: 'Website', exclusion: '' };

export default function Page() {
  return (
    <div className="max-w-3xl space-y-10">
      <div className="band space-y-3">
        <h1 className="text-3xl font-bold sm:text-4xl">How HealthNet works</h1>
        <p className="text-lg text-muted">The first part suggests a type of doctor and finds one near you. The second part checks a provider against federal records.</p>
      </div>

      <SuggestionMethod country="us" />
      <Privacy />

      <div className="space-y-3 border-t border-line pt-8">
        <h2 className="text-2xl font-bold">Checking a provider</h2>
        <p>Every result here comes from fixed rules over public records, so you can trace each one back to its source. No AI model is involved.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Why this exists</h2>
        <p>Health plan directories are often wrong. In a 2025 review of behavioral health networks, the HHS Office of Inspector General found <a href="https://oig.hhs.gov/reports/all/2025/many-medicare-advantage-and-medicaid-managed-care-plans-have-limited-behavioral-health-provider-networks-and-inactive-providers">many plans listing inactive providers</a>. People call number after number and nobody can see them.</p>
        <p>There is a second problem. An NPI can stay active in the registry after its owner is <a href="https://oig.hhs.gov/exclusions/background/">excluded from federal health programs</a>, so looking up the number alone can clear someone it should not. We looked up a random 300 of the excluded providers who have an NPI, in December 2026. 278 of them, or 93%, were still shown as active.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Sources</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li><a href="https://npiregistry.cms.hhs.gov/">NPI registry</a>, run by CMS. Looked up live. Providers update their own records, so it can be out of date too.</li>
          <li><a href="https://oig.hhs.gov/exclusions/">OIG exclusion list</a>. A copy is kept with the app and refreshed monthly. Dates of birth and home addresses are removed from the copy.</li>
          <li>The provider’s own website, if you give one.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Results</h2>
        <dl className="panel divide-y divide-line">
          {VERDICTS.map(([v, text]) => <div key={v} className="grid gap-2 p-4 sm:grid-cols-[14rem_1fr]"><dt><VerdictTag verdict={v} /></dt><dd>{text}</dd></div>)}
        </dl>
        <p>The match score is the share of completed checks that agreed, weighted as follows: {Object.entries(WEIGHTS).filter(([, w]) => w).map(([k, w]) => `${WEIGHT_LABELS[k as keyof typeof WEIGHTS]} ${w}`).join(', ')}. A detail that differs earns 40% of its weight. Checks that could not run are left out, so an outage never lowers a score. Exclusion, a wrong name or an invalid NPI overrides the score.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">How well it works</h2>
        <p>The rules were tested on 360 real registry records that were not used while writing them. Each record was turned into correct listings with ordinary variations, and into bad listings with known errors.</p>
        <div className="overflow-x-auto">
          <table className="panel w-full min-w-[34rem] border-separate border-spacing-0 text-left [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-2.5 [&_th]:px-4 [&_th]:py-2.5">
            <thead><tr><th scope="col">Test</th><th scope="col">Listings</th><th scope="col">Version 1</th><th scope="col">Now</th></tr></thead>
            <tbody>
              <tr><td>Bad listings accepted (lower is better)</td><td>1,500</td><td>76.0%</td><td className="font-semibold">0.2%</td></tr>
              <tr><td>Correct listings accepted</td><td>1,500</td><td>100%</td><td className="font-semibold">99.9%</td></tr>
              <tr><td>Correct listings rejected</td><td>1,500</td><td>0%</td><td className="font-semibold">0%</td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-muted">The records are real but the errors were generated, so real directories will behave differently. The 3 bad listings that got through had a different middle name next to a two-word surname.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">What it cannot tell you</h2>
        <ul className="list-disc space-y-2 pl-5">
          <li>Whether a provider takes your plan or is accepting new patients. Only a call can answer that.</li>
          <li>Whether a licence is in good standing. Check with the state licensing board.</li>
          <li>Whether care is good. Matching records say nothing about quality.</li>
          <li>For certain, that a name on the exclusion list is the same person. About nine in ten entries have no NPI, so name matches are marked as possible and need confirming on the OIG site.</li>
          <li>Anything about providers outside the United States.</li>
        </ul>
      </section>
    </div>
  );
}
