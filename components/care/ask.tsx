'use client';
import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { isSpecialty } from '@/lib/care/specialties';
import { triage, type Triage, type Who } from '@/lib/care/triage';
import { COUNTRIES, localNumbers, type Country } from '@/lib/country';
import { useLang } from '@/lib/lang';
import { describe, type PlaceType } from '@/lib/places/types';
import type { Where } from './api';
import { Places } from './places';
import { Sign } from './sign';

const EXAMPLES: Record<Country, string[]> = {
  in: ['Pet me dard aur ulti', 'Knee pain climbing stairs', 'नींद नहीं आती, घबराहट', 'Itchy red patches on skin', 'Sir dard aur chakkar'],
  us: ['Stomach pain and vomiting', 'Knee pain climbing stairs', 'Can’t sleep, always anxious', 'Itchy red patches on skin', 'Headache and dizziness'],
};

/** Kept in memory while the page is open, so switching country does not lose what someone typed. */
let carried: { text: string; who: Who; answer: Triage } | null = null;

async function askServer(text: string, who: Who, country: Country): Promise<Triage | null> {
  try {
    const res = await fetch('/api/triage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, who, country }), signal: AbortSignal.timeout(28_000) });
    return res.ok ? ((await res.json()) as Triage) : null;
  } catch { return null; }
}

export function Ask({ ai }: { ai: boolean }) {
  const { t, pick, country, local } = useLang();
  const base = country === 'us' ? '/us' : '';
  const { emergency: number, childUnder } = COUNTRIES[country];
  const say = (f: { en: string; hi: string }) => localNumbers(pick(f), country);
  const [text, setText] = useState(carried?.text ?? '');
  const [who, setWho] = useState<Who>(carried?.who ?? 'adult');
  const [answer, setAnswer] = useState<Triage | null>(carried?.answer ?? null);
  const [thinking, setThinking] = useState(false);
  const [show, setShow] = useState<PlaceType>(carried ? firstPlace(carried.answer) : 'gp');
  const [where, setWhere] = useState<Where | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const section = useRef<HTMLElement>(null);
  const alarm = useRef<HTMLDivElement>(null);
  const latest = useRef(0);

  const present = (a: Triage) => {
    carried = { text: text.trim(), who, answer: a };
    setAnswer(a);
    setShow(firstPlace(a));
    requestAnimationFrame(() => { (alarm.current ?? result.current)?.focus({ preventScroll: true }); section.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    const words = text.trim();
    if (words.length < 2) return;
    const run = ++latest.current;
    const local = triage(words, who, childUnder);
    // Warnings come from the rules on this device, so they never wait for the network.
    if (!ai || local.urgency === 'emergency') { setThinking(false); present(local); return; }
    setThinking(true);
    const better = await askServer(words, who, country);
    if (run !== latest.current) return;
    setThinking(false);
    present(better ?? local);
  }

  const WHO: [Who, string][] = [['adult', t('An adult', 'वयस्क')], ['child', t(`A child under ${childUnder}`, '14 साल से छोटा बच्चा')], ['pregnant', t('Someone pregnant', 'गर्भवती महिला')]];
  const emergency = answer?.urgency === 'emergency';
  const choices: PlaceType[] = answer ? [...(emergency ? ['hospital' as const] : []), ...answer.doctors.map((d) => d.id)] : [];
  const [first, second] = answer?.doctors ?? [];
  const mind = answer?.flags.some((f) => f.line === 'mind');
  const poison = answer?.flags.some((f) => f.line === 'poison');

  return (
    <div className="space-y-10">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_19rem]">
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <h1 className="text-[2rem] font-bold sm:text-[2.6rem]">{t('Tell us what is wrong. We will tell you which doctor to see.', 'तकलीफ़ बताइए। हम बताएँगे किस डॉक्टर को दिखाएँ।')}</h1>
          <p className="text-lg text-muted">{t('Then pick one near you and get directions.', 'फिर अपने पास का डॉक्टर चुनें और रास्ता देखें।')}</p>
        </div>
        <div>
          <label className="label text-base" htmlFor="symptoms">{t('What is the problem?', 'क्या तकलीफ़ है?')}</label>
          <textarea id="symptoms" className="field min-h-28 text-lg" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} required
            aria-describedby="symptoms-help" placeholder={t('Stomach ache since morning, and I vomited twice', 'सुबह से पेट में दर्द है, दो बार उल्टी हुई')} />
          <p id="symptoms-help" className="mt-1.5 text-muted">{t(local('Write in English, Hindi or Hinglish. Say where it hurts and since when.', 'Say where it hurts, what it feels like and since when.'), 'हिन्दी, English या Hinglish में लिखें। कहाँ और कब से तकलीफ़ है, यह भी बताएँ।')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted">{t('Try', 'जैसे')}</span>
          {EXAMPLES[country].map((x, i) => <button key={x} type="button" className={`chip ${i > 2 ? 'hidden sm:block' : ''}`} onClick={() => { setText(x); document.getElementById('symptoms')?.focus(); }}>{x}</button>)}
        </div>
        <fieldset>
          <legend className="label text-base">{t('Who is it for?', 'किसके लिए है?')}</legend>
          <div className="flex flex-wrap gap-2">
            {WHO.map(([id, label]) => (
              <label key={id} className="chip inline-flex cursor-pointer items-center">
                <input type="radio" name="who" value={id} checked={who === id} onChange={() => setWho(id)} className="sr-only" />{label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button className="btn min-h-13 px-6 text-lg" disabled={thinking || text.trim().length < 2}>{thinking ? t('Reading…', 'पढ़ रहे हैं…') : t('Find the right doctor', 'सही डॉक्टर बताएँ')}</button>
        </div>
        <p className="text-sm text-muted">{ai
          ? t('What you type is sent to Gemini, an AI by Google, to pick the type of doctor. Google may keep it, read it and use it to improve its products, so leave out names and phone numbers. HealthNet does not save it.', 'आप जो लिखते हैं वह डॉक्टर का प्रकार चुनने के लिए Gemini (Google का AI) को भेजा जाता है। Google इसे रख सकता है, पढ़ सकता है और अपने प्रोडक्ट सुधारने में इस्तेमाल कर सकता है, इसलिए नाम और फ़ोन नंबर न लिखें। HealthNet इसे सेव नहीं करता।')
          : t('What you type stays on this device.', 'आप जो लिखते हैं वह इसी फ़ोन या कंप्यूटर पर रहता है।')}</p>
      </form>
      {!answer && <Board />}
      </div>

      {answer && (
        <section ref={section} className="scroll-mt-4 space-y-6" aria-labelledby="answer">
          {emergency && (
            <div ref={alarm} tabIndex={-1} role="alert" className="outline-none space-y-4 rounded-lg border-2 border-bad bg-bad-soft p-5">
              <div className="space-y-1">
                {answer.flags.filter((f) => f.level === 'emergency').map((f) => <p key={f.id} className="text-xl font-bold text-bad">{say(f)}</p>)}
                <p className="text-lg">{t('Do not wait for an appointment.', 'अपॉइंटमेंट का इंतज़ार न करें।')}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {mind && <a className="btn btn-alarm" href={`tel:${local('14416', '988')}`}>{t(`Talk to someone now: ${local('14416', '988')}`, 'अभी बात करें: 14416')}</a>}
                <a className="btn btn-alarm" href={`tel:${number}`}>{t(`Call ${number}`, '112 पर कॉल करें')}</a>
                {country === 'in' && <a className="btn btn-quiet bg-surface" href="tel:108">{t('Ambulance 108', 'एम्बुलेंस 108')}</a>}
                {poison && <a className="btn btn-quiet bg-surface" href={`tel:${local('1800116117', '18002221222')}`}>{t(local('AIIMS poison centre 1800 116 117', 'Poison Help 1-800-222-1222'), 'एम्स ज़हर सूचना केंद्र 1800 116 117')}</a>}
              </div>
              {mind && <p>{t(local('14416 is Tele-MANAS, the free government mental health line. It is open day and night.', '988 is the Suicide and Crisis Lifeline. It is free, and you can call or text day and night.'), '14416 टेली-मानस है, सरकार की मुफ़्त मानसिक स्वास्थ्य हेल्पलाइन। यह दिन-रात खुली रहती है।')}</p>}
            </div>
          )}
          {answer.urgency === 'today' && (
            <div className="space-y-1 rounded-lg border border-warn bg-warn-soft p-4">
              <p className="font-bold text-warn">{t('See a doctor today', 'आज ही डॉक्टर को दिखाएँ')}</p>
              {answer.flags.map((f) => <p key={f.id}>{say(f)}</p>)}
            </div>
          )}

          <div className="space-y-4">
            <h2 id="answer" ref={result} tabIndex={-1} className="scroll-mt-4 text-2xl font-bold outline-none">
              {emergency ? t('After the emergency, this is who treats it', 'आपातकाल के बाद, इलाज यह डॉक्टर करते हैं')
                : answer.split ? t('Two kinds of doctor fit', 'दो तरह के डॉक्टर ठीक रहेंगे')
                  : t('See this doctor', 'इस डॉक्टर को दिखाएँ')}
            </h2>
            {!answer.understood && (
              <p className="max-w-2xl">{t('We did not recognise a symptom in that, so this is the safe first step. Try again with where it hurts, what it feels like and since when.',
                'हम इसमें कोई लक्षण नहीं पहचान पाए, इसलिए पहले सामान्य डॉक्टर को दिखाना ठीक है। कहाँ, कैसा और कब से दर्द है, यह लिखकर दोबारा कोशिश करें।')}</p>
            )}
            {answer.split && !emergency && first && second && (
              <p className="max-w-2xl">{t(`Start with the first one. If they find nothing, or send you on, see the second.`, 'पहले वाले से शुरू करें। अगर वहाँ कुछ न निकले या वे आगे भेजें, तो दूसरे को दिखाएँ।')}</p>
            )}
            <div className={`grid gap-4 ${second ? 'md:grid-cols-2' : 'max-w-xl'}`}>
              {first && <Sign {...first} because={answer.understood ? first.because : []} lead={second ? t('Start here', 'यहाँ से शुरू करें') : undefined} />}
              {second && <Sign {...second} lead={t('Or', 'या')} />}
            </div>
            <p className="max-w-2xl text-muted">{t('This is a suggestion from the words you typed, not a diagnosis. If you feel worse, go to a hospital.', 'यह आपके लिखे शब्दों के आधार पर सुझाव है, बीमारी की जाँच नहीं। तबीयत बिगड़े तो अस्पताल जाएँ।')}</p>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-bold">{t('Find one near you', 'अपने पास ढूँढें')}</h2>
            {choices.length > 1 && (
              <div role="group" aria-label={t('Show on the map', 'मैप पर दिखाएँ')} className="flex flex-wrap gap-2">
                {choices.map((c) => <button key={c} className="chip" aria-pressed={show === c} onClick={() => setShow(c)}>{pick(describe(c, country))}</button>)}
              </div>
            )}
            <Places type={show} where={where} setWhere={setWhere} />
            {isSpecialty(show) && <p>{t(local('Before you pay a new doctor, you can', 'Before your first visit, you can'), 'नए डॉक्टर को फ़ीस देने से पहले आप')} <Link href={`${base}/check`} className="font-semibold text-accent underline underline-offset-3">{t(local('check that they are registered', 'check the provider’s federal records'), 'उनका रजिस्ट्रेशन जाँच सकते हैं')}</Link>{t('.', '।')}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

const firstPlace = (a: Triage): PlaceType => (a.urgency === 'emergency' ? 'hospital' : a.doctors[0]!.id);

const COMMON: PlaceType[] = ['gp', 'paeds', 'gynae', 'ortho', 'derm', 'dental', 'eye', 'ent'];

/** The directory board by a hospital entrance, for people who already know where they are going. */
function Board() {
  const { t, lang, country, local } = useLang();
  const base = country === 'us' ? '/us' : '';
  const other = lang === 'hi' ? 'en' : 'hi';
  return (
    <nav aria-labelledby="board" className="sign px-5">
      <h2 id="board" className="text-lg font-semibold">{t('Already know who you need?', 'पता है किसे दिखाना है?')}</h2>
      <ul className="mt-2">
        {COMMON.map((id) => {
          const d = describe(id, country);
          return (
            <li key={id} className="border-t border-white/25">
              <Link href={`${base}/nearby?type=${id}`} className="group flex items-center justify-between gap-3 py-2 focus-visible:outline-white">
                <span className="leading-tight"><span className="block font-semibold group-hover:underline">{d[lang]}</span>{country === 'in' && <span lang={other === 'hi' ? 'hi' : 'en-IN'} className="text-[0.95rem] text-sign-quiet">{d[other]}</span>}</span>
                <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 10h13M11 5l5 5-5 5" /></svg>
              </Link>
            </li>
          );
        })}
        <li className="border-t border-white/25 pt-3"><Link href={`${base}/nearby`} className="font-semibold underline underline-offset-3 focus-visible:outline-white">{t(local('All doctors, hospitals and medicines', 'All doctors, hospitals and urgent care'), 'सभी डॉक्टर, अस्पताल और दवा')}</Link></li>
      </ul>
    </nav>
  );
}
