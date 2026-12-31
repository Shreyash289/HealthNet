'use client';
import { useRef, useState, type FormEvent } from 'react';
import { useLang, type Both } from '@/lib/lang';
import { COUNCILS, type Degree, type Doctor, type RegisterResult, type RegisterVerdict } from '@/lib/register/types';
import { CountryChoice } from './country-choice';
import { ApiProblem, fetchRegister, type Problem } from './care/api';
import { Tag } from './status';

const LEVELS: Record<Degree['level'], Both | null> = {
  basic: { en: 'basic medical degree', hi: 'डॉक्टर की बुनियादी डिग्री' },
  specialist: { en: 'specialist degree', hi: 'विशेषज्ञ की डिग्री' },
  super: { en: 'super-specialist degree', hi: 'सुपर स्पेशलिस्ट डिग्री' },
  diploma: { en: 'diploma after the basic degree', hi: 'बुनियादी डिग्री के बाद डिप्लोमा' },
  other: null,
};

const VERDICTS: Record<RegisterVerdict, { tone: 'good' | 'warn' | 'bad' | 'idle'; tag: Both; title: Both; text: Both }> = {
  registered: {
    tone: 'good', tag: { en: 'Registered', hi: 'रजिस्टर्ड' },
    title: { en: 'This name and number are in the register', hi: 'यह नाम और नंबर रजिस्टर में है' },
    text: { en: 'Check that the degree below fits the treatment you are being offered.', hi: 'देख लें कि नीचे दी गई डिग्री उस इलाज से मेल खाती है जो आपको बताया जा रहा है।' },
  },
  similar: {
    tone: 'warn', tag: { en: 'Name differs a little', hi: 'नाम थोड़ा अलग है' },
    title: { en: 'The number is listed, but the name is not quite the same', hi: 'नंबर रजिस्टर में है, पर नाम पूरी तरह वही नहीं' },
    text: { en: 'It may be a short form or a spelling. Compare it with the full name on the doctor’s certificate.', hi: 'नाम छोटा लिखा हो सकता है या स्पेलिंग अलग हो सकती है। डॉक्टर के सर्टिफ़िकेट पर लिखे पूरे नाम से मिलाएँ।' },
  },
  mismatch: {
    tone: 'warn', tag: { en: 'Different name', hi: 'दूसरा नाम' },
    title: { en: 'This number is listed under another name', hi: 'यह नंबर किसी दूसरे नाम से दर्ज है' },
    text: { en: 'Check the digits and the state first, because each state numbers its own doctors. A name can also change after marriage. If it still does not match, ask to see the registration certificate.', hi: 'पहले अंक और राज्य जाँच लें, क्योंकि हर राज्य के नंबर अलग होते हैं। शादी के बाद नाम भी बदल सकता है। फिर भी मेल न खाए तो रजिस्ट्रेशन सर्टिफ़िकेट दिखाने को कहें।' },
  },
  other_number: {
    tone: 'warn', tag: { en: 'Number differs', hi: 'नंबर अलग है' },
    title: { en: 'The name is listed, but with a different number', hi: 'नाम रजिस्टर में है, पर नंबर अलग है' },
    text: { en: 'It may be a typing mistake, or another doctor with the same name. Compare it with the number on the certificate or prescription.', hi: 'टाइपिंग की गलती हो सकती है, या उसी नाम का कोई दूसरा डॉक्टर। सर्टिफ़िकेट या पर्चे पर लिखे नंबर से मिलाएँ।' },
  },
  choose: {
    tone: 'idle', tag: { en: 'Compare', hi: 'मिलाएँ' },
    title: { en: 'Entries in the register', hi: 'रजिस्टर में मिले नाम' },
    text: { en: 'Compare the number with the one on the doctor’s prescription or board. A matching name alone proves nothing.', hi: 'नंबर को डॉक्टर के पर्चे या बोर्ड पर लिखे नंबर से मिलाएँ। सिर्फ़ नाम मिलने से कुछ साबित नहीं होता।' },
  },
  narrow: {
    tone: 'idle', tag: { en: 'Too many matches', hi: 'बहुत सारे नाम' },
    title: { en: 'Too many entries match', hi: 'बहुत सारे नाम मिल रहे हैं' },
    text: { en: 'Choose the state, and add the full name and the number.', hi: 'राज्य चुनें, और पूरा नाम व नंबर भी लिखें।' },
  },
  not_found: {
    tone: 'idle', tag: { en: 'Not found', hi: 'नहीं मिला' },
    title: { en: 'We could not find this doctor in the register', hi: 'यह डॉक्टर रजिस्टर में नहीं मिला' },
    text: { en: 'This does not prove anything is wrong. The national register is incomplete and some well-known doctors are missing. Ask to see the registration certificate, or ask the state medical council.', hi: 'इससे यह साबित नहीं होता कि कुछ गलत है। राष्ट्रीय रजिस्टर अधूरा है और कई जाने-माने डॉक्टर इसमें नहीं हैं। रजिस्ट्रेशन सर्टिफ़िकेट दिखाने को कहें, या राज्य की मेडिकल काउंसिल से पूछें।' },
  },
  removed: {
    tone: 'bad', tag: { en: 'Has a mark', hi: 'निशान लगा है' },
    title: { en: 'The register has a removal mark on this entry', hi: 'रजिस्टर में इस नाम पर हटाने का निशान है' },
    text: { en: 'It may have been removed or suspended. Ask the state medical council before you go.', hi: 'हो सकता है इसे हटाया या रोका गया हो। जाने से पहले राज्य की मेडिकल काउंसिल से पूछें।' },
  },
};

function Entry({ d }: { d: Doctor }) {
  const { t, pick } = useLang();
  return (
    <li className="space-y-2 p-4">
      <p className="text-lg font-semibold">{d.name}</p>
      <dl className="flex flex-wrap gap-x-6 gap-y-1">
        <div className="flex gap-1.5"><dt className="text-muted">{t('Number', 'नंबर')}</dt><dd className="font-semibold tabular-nums">{d.number}</dd></div>
        <div className="flex gap-1.5"><dt className="text-muted">{t('Council', 'काउंसिल')}</dt><dd>{d.council}</dd></div>
        {d.year && <div className="flex gap-1.5"><dt className="text-muted">{t('Registered in', 'रजिस्ट्रेशन का साल')}</dt><dd className="tabular-nums">{d.year}</dd></div>}
      </dl>
      {d.degrees.length > 0 && (
        <ul className="space-y-0.5">
          {d.degrees.map((g, i) => {
            const level = LEVELS[g.level];
            return <li key={i}><span className="font-semibold">{g.name}</span>{level && <span className="text-muted">, {pick(level)}</span>}{(g.from || g.year) && <span className="text-muted">, {[g.from, g.year].filter(Boolean).join(', ')}</span>}</li>;
          })}
        </ul>
      )}
    </li>
  );
}

export function RegisterForm() {
  const { t, pick } = useLang();
  const [name, setName] = useState('');
  const [number, setNumber] = useState('');
  const [council, setCouncil] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<RegisterResult | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const ready = name.replace(/[^\p{L}]/gu, '').length >= 3 || /\d/.test(number);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true); setProblem(null); setResult(null);
    try {
      setResult(await fetchRegister({ name, number, council }));
      requestAnimationFrame(() => title.current?.focus());
    } catch (err) { setProblem(err instanceof ApiProblem ? err.kind : 'register_down'); }
    setBusy(false);
  }
  const v = result && VERDICTS[result.verdict];
  const problems: Partial<Record<Problem, string>> = {
    offline: t('No internet connection. Check it and try again.', 'इंटरनेट नहीं है। जाँच कर दोबारा कोशिश करें।'),
    busy: t('Too many checks in a minute. Wait a little and try again.', 'एक मिनट में बहुत सारी जाँच हो गई। थोड़ा रुककर कोशिश करें।'),
    invalid: t('Type a name in English letters, or a registration number.', 'अंग्रेज़ी अक्षरों में नाम या रजिस्ट्रेशन नंबर लिखें।'),
  };

  return (
    <div className="space-y-8">
      <div className="band tone-tangerine space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">{t('Is this doctor registered?', 'क्या यह डॉक्टर रजिस्टर्ड है?')}</h1>
        <p className="text-lg text-muted">{t('Check a name and number against the Indian Medical Register, kept by the National Medical Commission. The number is usually on the prescription or the clinic board.',
          'नाम और नंबर को इंडियन मेडिकल रजिस्टर से मिलाएँ, जिसे नेशनल मेडिकल कमीशन रखता है। नंबर अक्सर पर्चे या क्लिनिक के बोर्ड पर लिखा होता है।')}</p>
      </div>
      <form onSubmit={submit} className="panel max-w-3xl space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">{t('Doctor in', 'डॉक्टर किस देश में हैं')}</span><CountryChoice label={t('Country of the doctor', 'डॉक्टर का देश')} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="dname">{t('Doctor’s name', 'डॉक्टर का नाम')}</label>
            <input id="dname" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} autoComplete="off" placeholder="Dr Anita Sharma" aria-describedby="dname-help" />
            <p id="dname-help" className="mt-1 text-sm text-muted">{t('In English letters, as the register uses them.', 'अंग्रेज़ी अक्षरों में लिखें, रजिस्टर में नाम वैसे ही हैं।')}</p></div>
          <div><label className="label" htmlFor="dnum">{t('Registration number', 'रजिस्ट्रेशन नंबर')}</label>
            <input id="dnum" className="field" value={number} onChange={(e) => setNumber(e.target.value)} maxLength={30} autoComplete="off" placeholder="17797" /></div>
        </div>
        <div className="sm:max-w-sm"><label className="label" htmlFor="dstate">{t('State council', 'राज्य की काउंसिल')}</label>
          <select id="dstate" className="field" value={council} onChange={(e) => setCouncil(e.target.value)}>
            <option value="">{t('Any state', 'कोई भी राज्य')}</option>
            {COUNCILS.map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select></div>
        <button className="btn" disabled={busy || !ready}>{busy ? t('Checking the register…', 'रजिस्टर देख रहे हैं…') : t('Check the register', 'रजिस्टर में जाँचें')}</button>
      </form>

      <div aria-live="polite" className="max-w-3xl">
        {problem && <div className="panel space-y-3 p-5"><p className="font-semibold">{problems[problem] ?? t('The medical register is not answering right now. This says nothing about the doctor. Try again in a few minutes.', 'मेडिकल रजिस्टर अभी जवाब नहीं दे रहा। इससे डॉक्टर के बारे में कुछ पता नहीं चलता। कुछ मिनट बाद कोशिश करें।')}</p>
          {!problems[problem] && <a href="https://nmc.org.in/information-desk/indian-medical-register" target="_blank" rel="noopener noreferrer">{t('Open the official register', 'सरकारी रजिस्टर खोलें')}</a>}</div>}
        {result && v && (
          <section className="space-y-4">
            <div className="space-y-2">
              <Tag tone={v.tone} label={pick(v.tag)} />
              <h2 ref={title} tabIndex={-1} className="text-2xl font-bold outline-none">{pick(v.title)}</h2>
              <p>{pick(v.text)}</p>
              {result.total > result.doctors.length && result.doctors.length > 0 && <p className="text-muted">{t(`Showing ${result.doctors.length} of ${result.total.toLocaleString('en-IN')}.`, `${result.total.toLocaleString('en-IN')} में से ${result.doctors.length} दिखाए गए हैं।`)}</p>}
            </div>
            {result.doctors.length > 0 && <ul className="panel divide-y divide-line">{result.doctors.map((d, i) => <Entry key={`${d.council}${d.number}${i}`} d={d} />)}</ul>}
          </section>
        )}
      </div>

      <section className="max-w-3xl space-y-3">
        <h2 className="text-xl font-bold">{t('What this can and cannot tell you', 'इससे क्या पता चलता है और क्या नहीं')}</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>{t('It covers doctors of modern medicine (MBBS and above). Dentists, Ayurveda and homoeopathy doctors, and physiotherapists are not in it.', 'इसमें सिर्फ़ एलोपैथी के डॉक्टर (MBBS और ऊपर) हैं। दाँत के डॉक्टर, आयुर्वेद, होम्योपैथी और फ़िज़ियोथेरेपिस्ट इसमें नहीं हैं।')}</li>
          <li>{t('Being registered does not measure how good a doctor is.', 'रजिस्टर में होने से यह पता नहीं चलता कि डॉक्टर कितना अच्छा है।')}</li>
          <li>{t('HealthNet leaves out the birth dates, parents’ names and home addresses that the register shows.', 'रजिस्टर में दिखने वाली जन्मतिथि, माता-पिता का नाम और घर का पता HealthNet नहीं दिखाता।')}</li>
        </ul>
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <a href="https://nmc.org.in/information-desk/indian-medical-register" target="_blank" rel="noopener noreferrer">{t('Official register', 'सरकारी रजिस्टर')}</a>
          <a href="https://nmc.org.in/indian-medical-register/black-list-doctors" target="_blank" rel="noopener noreferrer">{t('Official blacklist', 'सरकारी ब्लैकलिस्ट')}</a>
          <a href="https://nmc.org.in/information-desk/state-medical-councils" target="_blank" rel="noopener noreferrer">{t('State medical councils', 'राज्यों की मेडिकल काउंसिल')}</a>
        </p>
      </section>
    </div>
  );
}
