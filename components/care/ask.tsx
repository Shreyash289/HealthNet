'use client';
import Link from 'next/link';
import { useMemo, useRef, useState, type FormEvent } from 'react';
import { hasPhrase, LOOKS, region, REGIONS, regionsIn, togglePhrase, toneOf, tonesFor, type RegionId } from '@/lib/care/body';
import { isSpecialty, type SpecialtyId } from '@/lib/care/specialties';
import { triage, type Triage, type Who } from '@/lib/care/triage';
import { COUNTRIES, localNumbers, type Country } from '@/lib/country';
import { useLang } from '@/lib/lang';
import { describe, type PlaceType } from '@/lib/places/types';
import { Figure } from '../body/figure';
import { BodyShot } from '../body/shot';
import type { Where } from './api';
import { Places } from './places';
import { Sign } from './sign';

/** Kept in memory while the page is open, so switching country does not lose what someone typed. */
let carried: { text: string; who: Who; answer: Triage } | null = null;

async function askServer(text: string, who: Who, country: Country): Promise<Triage | null> {
  try {
    const res = await fetch('/api/triage', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, who, country }), signal: AbortSignal.timeout(9_000) });
    return res.ok ? ((await res.json()) as Triage) : null;
  } catch { return null; }
}

export function Ask({ ai }: { ai: boolean }) {
  const { t, pick, lang, country, local } = useLang();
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
  const [part, setPart] = useState<RegionId | null>(null);
  const asking = useRef<HTMLFieldSetElement>(null);
  const lit = useMemo(() => regionsIn(text), [text]);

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

  /** Tapping the figure keeps focus where it is. Using the buttons moves it to the question that appears. */
  function choosePart(id: RegionId | null, focus = false) {
    setPart(id);
    requestAnimationFrame(() => { asking.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (focus) asking.current?.focus({ preventScroll: true }); });
  }

  const WHO: [Who, string][] = [['adult', t('An adult', 'वयस्क')], ['child', t(`A child under ${childUnder}`, '14 साल से छोटा बच्चा')], ['pregnant', t('Someone pregnant', 'गर्भवती महिला')]];
  const emergency = answer?.urgency === 'emergency';
  const choices: PlaceType[] = answer ? [...(emergency ? ['hospital' as const] : []), ...answer.doctors.map((d) => d.id)] : [];
  const [first, second] = answer?.doctors ?? [];
  const mind = answer?.flags.some((f) => f.line === 'mind');
  const poison = answer?.flags.some((f) => f.line === 'poison');

  const here = part ? region(part) : null;
  /** Pins and buttons match the board above them. */
  const toneFor = (type: PlaceType) => (type === second?.id ? toneB : toneOf(type));
  const [toneA, toneB] = first ? tonesFor(first.id, second?.id) : (['leaf', 'leaf'] as const);

  return (
    <div className="space-y-10">
      <div className="band">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-x-9 gap-y-5 lg:grid-cols-[minmax(0,1fr)_27rem] lg:grid-rows-[auto_1fr]">
          <div className="space-y-2">
            <h1 className="text-[2.25rem] leading-none sm:text-[3.5rem]">{t('Where does it hurt?', 'कहाँ तकलीफ़ है?')}</h1>
            <p className="max-w-xl text-lg text-muted">{t('Tap the body or write it in your own words. We tell you which doctor to see, and show the way to one near you.', 'शरीर पर टैप करें या अपने शब्दों में लिखें। हम बताएँगे किस डॉक्टर को दिखाएँ, और पास के डॉक्टर का रास्ता भी।')}</p>
          </div>
          <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start"><Figure selected={part} lit={lit} onPick={choosePart} /></div>

          <form onSubmit={submit} className="panel space-y-4 p-4 text-ink sm:p-5">
            <fieldset ref={asking} tabIndex={-1} className="min-w-0 outline-none">
              {here ? (
                <>
                  <legend className="mb-3 flex w-full items-center gap-3 text-lg font-bold">
                    <span className={`tone-${here.tone} contents`}><BodyShot shot={here.id} className="size-12" /></span>
                    <span className="min-w-0 flex-1 leading-tight">{pick(here)}: {t('what do you feel?', 'क्या हो रहा है?')}</span>
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {here.feelings.map((f) => {
                      const phrase = lang === 'hi' ? f.hi : country === 'us' ? f.us ?? f.en : f.en;
                      return <button key={f.en} type="button" className={`chip first-letter:uppercase tone-${here.tone}`} aria-pressed={hasPhrase(text, phrase)} onClick={() => setText(togglePhrase(text, phrase).slice(0, 600))}>{phrase}</button>;
                    })}
                    <button type="button" className="min-h-10 px-2 font-semibold text-accent underline underline-offset-3" onClick={() => choosePart(null, true)}>{t('Another part', 'दूसरी जगह')}</button>
                  </div>
                </>
              ) : (
                <>
                  <legend className="label text-base">{t('Tap the body, or pick a part', 'शरीर पर टैप करें, या यहाँ से चुनें')}</legend>
                  <div className="-mx-4 flex gap-x-1.5 gap-y-1 overflow-x-auto px-4 pb-1.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                    {REGIONS.map((x) => <button key={x.id} type="button" className={`chip chip-small shrink-0 tone-${x.tone}`} aria-pressed={lit.includes(x.id)} onClick={() => choosePart(x.id, true)}><span className="dot" aria-hidden />{pick(x)}</button>)}
                  </div>
                </>
              )}
            </fieldset>
            <div>
              <label className="label text-base" htmlFor="symptoms">{t('Your problem, in your words', 'अपनी तकलीफ़, अपने शब्दों में')}</label>
              <textarea id="symptoms" className="field min-h-24 text-lg" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} required
                aria-describedby="symptoms-help" placeholder={t('Stomach ache since morning, and I vomited twice', 'सुबह से पेट में दर्द है, दो बार उल्टी हुई')} />
              <p id="symptoms-help" className="mt-1.5 text-muted">{t(local('English, Hindi or Hinglish. Add since when.', 'Add what it feels like and since when.'), 'हिन्दी, English या Hinglish में। कब से है, यह भी लिखें।')}</p>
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
            <button className="btn min-h-14 w-full px-7 text-xl sm:w-auto" disabled={thinking || text.trim().length < 2}>{thinking ? t('Reading…', 'पढ़ रहे हैं…') : t('Find the right doctor', 'सही डॉक्टर बताएँ')}</button>
            <p className="text-sm text-muted">{ai
              ? t('What you type is sent to Gemini, an AI by Google, to pick the type of doctor. Google may keep it, read it and use it to improve its products, so leave out names and phone numbers. HealthNet does not save it.', 'आप जो लिखते हैं वह डॉक्टर का प्रकार चुनने के लिए Gemini (Google का AI) को भेजा जाता है। Google इसे रख सकता है, पढ़ सकता है और अपने प्रोडक्ट सुधारने में इस्तेमाल कर सकता है, इसलिए नाम और फ़ोन नंबर न लिखें। HealthNet इसे सेव नहीं करता।')
              : t('What you type stays on this device.', 'आप जो लिखते हैं वह इसी फ़ोन या कंप्यूटर पर रहता है।')}</p>
          </form>
        </div>
      </div>
      {!answer && <Board />}

      {answer && (
        <section ref={section} className="scroll-mt-4 space-y-6" aria-labelledby="answer">
          {emergency && (
            <div ref={alarm} tabIndex={-1} role="alert" className="outline-none space-y-4 rounded-[22px] border-3 border-bad bg-bad-soft p-5">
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
            <div className="space-y-1 rounded-[18px] border-2 border-warn bg-warn-soft p-4">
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
            <div className={`grid grid-cols-[minmax(0,1fr)] gap-6 ${second ? 'md:grid-cols-2' : 'max-w-xl'}`}>
              {first && <Sign {...first} tone={toneA} because={answer.understood ? first.because : []} lead={second ? t('Start here', 'यहाँ से शुरू करें') : undefined} />}
              {second && <Sign {...second} tone={toneB} lead={t('Or', 'या')} />}
            </div>
            <p className="max-w-2xl text-muted">{t('This is a suggestion from the words you typed, not a diagnosis. If you feel worse, go to a hospital.', 'यह आपके लिखे शब्दों के आधार पर सुझाव है, बीमारी की जाँच नहीं। तबीयत बिगड़े तो अस्पताल जाएँ।')}</p>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-bold">{t('Find one near you', 'अपने पास ढूँढें')}</h2>
            {choices.length > 1 && (
              <div role="group" aria-label={t('Show on the map', 'मैप पर दिखाएँ')} className="flex flex-wrap gap-2">
                {choices.map((c) => <button key={c} className={`chip tone-${toneFor(c)}`} aria-pressed={show === c} onClick={() => setShow(c)}><span className="dot" aria-hidden />{pick(describe(c, country))}</button>)}
              </div>
            )}
            <Places type={show} tone={toneFor(show)} where={where} setWhere={setWhere} />
            {isSpecialty(show) && <p>{t(local('Before you pay a new doctor, you can', 'Before your first visit, you can'), 'नए डॉक्टर को फ़ीस देने से पहले आप')} <Link href={`${base}/check`} className="font-semibold text-accent underline underline-offset-3">{t(local('check that they are registered', 'check the provider’s federal records'), 'उनका रजिस्ट्रेशन जाँच सकते हैं')}</Link>{t('.', '।')}</p>}
          </div>
        </section>
      )}
    </div>
  );
}

const firstPlace = (a: Triage): PlaceType => (a.urgency === 'emergency' ? 'hospital' : a.doctors[0]!.id);

const COMMON: SpecialtyId[] = ['gp', 'paeds', 'gynae', 'ortho', 'derm', 'dental', 'eye', 'ent'];

/** For people who already know where they are going: big keys in each doctor's colour. */
function Board() {
  const { t, lang, country, local } = useLang();
  const base = country === 'us' ? '/us' : '';
  return (
    <nav aria-labelledby="board" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="board" className="text-2xl font-bold">{t('Already know who you need?', 'पता है किसे दिखाना है?')}</h2>
        <Link href={`${base}/nearby`} className="font-semibold text-accent underline underline-offset-3">{t(local('All doctors, hospitals and medicines', 'All doctors, hospitals and urgent care'), 'सभी डॉक्टर, अस्पताल और दवा')}</Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {COMMON.map((id) => {
          const d = describe(id, country);
          return (
            <li key={id} className="grid">
              <Link href={`${base}/nearby?type=${id}`} className={`key tone-${LOOKS[id].tone} flex flex-col items-start gap-2.5 p-3.5 sm:flex-row sm:items-center`}>
                <BodyShot shot={LOOKS[id].shot} className="size-16" />
                <span className="text-[1.1rem] font-bold leading-tight">{d[lang]}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
