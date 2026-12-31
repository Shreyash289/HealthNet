'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { OUTCOMES, useCallList, type CallEntry, type Outcome } from '@/lib/calls';
import { buildLetter, type LetterKind } from '@/lib/letters';

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function Entry({ entry, list }: { entry: CallEntry; list: ReturnType<typeof useCallList> }) {
  const [outcome, setOutcome] = useState<Outcome | ''>('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  return (
    <li className="space-y-3 p-4 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{entry.name}</h3>
          <p className="text-sm text-muted">{[entry.specialty, entry.address].filter(Boolean).join(', ')}</p>
        </div>
        <div className="flex gap-2">
          {entry.phone && <a className="btn btn-quiet" href={`tel:${entry.phone}`}>{entry.phone}</a>}
          <button className="btn btn-quiet" onClick={() => list.remove(entry.npi)} aria-label={`Remove ${entry.name}`}>Remove</button>
        </div>
      </div>
      {entry.calls.length > 0 && (
        <ul className="space-y-1 border-l-2 border-line pl-3 text-sm">
          {entry.calls.map((c) => (
            <li key={c.id}><span className="font-mono">{c.date}</span> {OUTCOMES[c.outcome]}{c.note && `. ${c.note}`}{' '}
              <button className="px-1 text-accent underline" onClick={() => list.unlog(entry.npi, c.id)}>Undo</button></li>
          ))}
        </ul>
      )}
      <form className="grid gap-2 sm:grid-cols-[10rem_15rem_1fr_auto]" onSubmit={(e) => {
        e.preventDefault();
        if (!outcome) return;
        list.log(entry.npi, { date, outcome, note: note.trim() });
        setOutcome('');
        setNote('');
      }}>
        <input type="date" className="field" aria-label="Date of call" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        <select className="field" aria-label="What happened" value={outcome} onChange={(e) => setOutcome(e.target.value as Outcome)} required>
          <option value="">What happened?</option>
          {Object.entries(OUTCOMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input className="field" aria-label="Who you spoke to, or a note" placeholder="Who you spoke to, or a note" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn">Log call</button>
      </form>
    </li>
  );
}

export function CallsView() {
  const list = useCallList();
  const [kind, setKind] = useState<LetterKind>('access');
  const [copied, setCopied] = useState(false);
  const draft = useMemo(() => buildLetter(kind, list.entries), [kind, list.entries]);
  const [edited, setEdited] = useState<{ from: string; text: string } | null>(null);
  const text = edited?.from === draft ? edited.text : draft;
  const called = list.entries.filter((e) => e.calls.length);
  const offered = called.filter((e) => e.calls.some((c) => c.outcome === 'booked')).length;

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-xl font-bold">Your calls</h2>
        {list.entries.length === 0
          ? <div className="panel p-6"><p>No providers yet. <Link href="/us/find" className="font-semibold text-accent underline">Find providers</Link> and add them to this list.</p></div>
          : <>
              <p>{called.length === 0 ? 'Log each call as you make it.' : `You have called ${called.length} of ${list.entries.length}. ${offered === 0 ? 'None' : offered} offered an appointment.`}</p>
              <ul className="panel divide-y divide-line">{list.entries.map((e) => <Entry key={e.npi} entry={e} list={list} />)}</ul>
            </>}
        <details className="panel px-5 py-3 sm:px-6">
          <summary className="cursor-pointer font-semibold">What to ask on the phone</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Does this provider still practise at this address?</li>
            <li>Are they accepting new patients?</li>
            <li>Are they in network for my exact plan? Read out the plan name from your card.</li>
            <li>When is the first appointment?</li>
            <li>What is your name, so I can note who I spoke to?</li>
          </ol>
        </details>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">Write to your plan</h2>
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
          <legend className="sr-only">Reason for writing</legend>
          {([['access', 'I can’t find anyone in network'], ['bill', 'I was billed after the directory was wrong']] as const).map(([k, label]) => (
            <label key={k} className="flex min-h-11 items-center gap-2"><input type="radio" name="kind" className="size-4 accent-accent" checked={kind === k} onChange={() => setKind(k)} />{label}</label>
          ))}
        </fieldset>
        {kind === 'bill' && (
          <p className="max-w-2xl text-sm text-muted">This federal rule covers employer plans and insurance you buy yourself, for plan years from 2022. It does not clearly cover Medicare Advantage or Medicaid. For those, call your plan or 1-800-MEDICARE (1-800-633-4227).</p>
        )}
        <label className="sr-only" htmlFor="letter">Letter</label>
        <textarea id="letter" className="field min-h-96 font-mono text-sm" value={text} onChange={(e) => setEdited({ from: draft, text: e.target.value })} />
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn" onClick={() => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); })}>{copied ? 'Copied' : 'Copy letter'}</button>
          <p className="text-sm text-muted">Fill in the parts in [brackets]. Your call list stays in this browser, and nothing you type here is sent to us.</p>
        </div>
        <p className="max-w-2xl">Still stuck? The federal No Surprises Help Desk takes billing complaints at <a href="tel:18009853059">1-800-985-3059</a> or <a href="https://www.cms.gov/medical-bill-rights/help/submit-a-complaint">online</a>. Your state insurance department handles complaints about a plan’s network.</p>
      </section>
    </div>
  );
}
