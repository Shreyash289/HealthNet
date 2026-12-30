import { OUTCOMES, type CallEntry } from './calls';

export type LetterKind = 'access' | 'bill';

function callRecord(entries: CallEntry[]): string {
  return entries
    .filter((e) => e.calls.length)
    .map((e, i) => [
      `${i + 1}. ${e.name} (NPI ${e.npi}), ${e.phone}`,
      ...e.calls.map((c) => `   ${c.date}: ${OUTCOMES[c.outcome]}${c.note ? `. ${c.note}` : ''}`),
    ].join('\n'))
    .join('\n');
}

export function buildLetter(kind: LetterKind, entries: CallEntry[]): string {
  const called = entries.filter((e) => e.calls.length);
  const dates = called.flatMap((e) => e.calls.map((c) => c.date)).sort();
  const offered = called.filter((e) => e.calls.some((c) => c.outcome === 'booked')).length;
  const span = dates.length ? (dates[0] === dates.at(-1) ? `on ${dates[0]}` : `between ${dates[0]} and ${dates.at(-1)}`) : 'on [dates]';
  const head = '[Your name]\n[Your address]\n[Date]\n\n[Plan name], Member Services\nMember ID: [member ID]\n\n';

  if (kind === 'access') {
    return `${head}Subject: Help finding in-network care

I used your provider directory to look for in-network care for [type of care]. I contacted ${called.length || '[number]'} listed provider${called.length === 1 ? '' : 's'} ${span}. ${offered ? `${offered} offered me an appointment.` : 'None offered me an appointment.'}

My record of calls:

${callRecord(entries) || '[Log your calls and they will appear here]'}

Please:
1. Send me the names of in-network providers who are accepting new patients and can see me within a reasonable time.
2. If you cannot, approve care from an out-of-network provider at my in-network cost. Plans often call this a network gap exception.
3. Correct the listings above.
4. Reply in writing. If you refuse, tell me why and how to appeal.

Sincerely,
[Your name]
`;
  }
  return `${head}Subject: Out-of-network bill after incorrect directory information
Claim number: [claim number]

On [date you checked], your directory listed [provider name] (NPI [NPI]) as in network. I relied on that and received care on [date of service]. You then processed the claim as out of network.

Under 42 U.S.C. 300gg-115(b), when a member relies on directory information that wrongly shows a provider as participating, the plan may not charge more cost sharing than it would for a participating provider. It must also apply the in-network deductible and out-of-pocket maximum.

Please reprocess this claim at my in-network cost and send me a corrected explanation of benefits. If you refuse, tell me why in writing and how to appeal.

Enclosed: [screenshot or printout of the directory listing], [the bill], [explanation of benefits]

Sincerely,
[Your name]
`;
}
