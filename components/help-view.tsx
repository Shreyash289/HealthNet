'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useLang } from '@/lib/lang';
import { CountryChoice } from './country-choice';

interface Line { n: string; tel: string; en: string; hi: string; moreEn: string; moreHi: string }
const us = (n: string, tel: string, en: string, moreEn: string): Line => ({ n, tel, en, hi: en, moreEn, moreHi: moreEn });
const US_LINES: Line[] = [
  us('911', '911', 'Any emergency', 'Ambulance, police and fire.'),
  us('988', '988', 'Suicide and Crisis Lifeline', 'Free, call or text, day and night.'),
  us('1-800-222-1222', '18002221222', 'Poison Help', 'Free expert advice about poison, medicines and bites.'),
  us('1-800-662-4357', '18006624357', 'SAMHSA National Helpline', 'Free treatment referrals for mental health and drug or alcohol use, in English and Spanish, day and night.'),
  us('211', '211', 'Local help', 'Food, housing, transport and health services near you.'),
];
const IN_LINES: Line[] = [
  { n: '112', tel: '112', en: 'Any emergency', hi: 'कोई भी आपातकाल', moreEn: 'Police, fire and ambulance.', moreHi: 'पुलिस, दमकल और एम्बुलेंस।' },
  { n: '108', tel: '108', en: 'Ambulance', hi: 'एम्बुलेंस', moreEn: 'Runs in most states. If it does not connect, call 112.', moreHi: 'ज़्यादातर राज्यों में चलता है। न लगे तो 112 पर कॉल करें।' },
  { n: '14416', tel: '14416', en: 'Tele-MANAS, mental health', hi: 'टेली-मानस, मानसिक स्वास्थ्य', moreEn: 'Free, day and night, in many Indian languages. Also 1800 89 14416.', moreHi: 'मुफ़्त, दिन-रात, कई भारतीय भाषाओं में। दूसरा नंबर 1800 89 14416।' },
  { n: '1800 116 117', tel: '1800116117', en: 'AIIMS poison centre', hi: 'एम्स ज़हर सूचना केंद्र', moreEn: 'Day and night, for swallowed poison, medicines and bites. Also 011 2658 9391.', moreHi: 'दिन-रात, ज़हर, दवा की ज़्यादा मात्रा और काटने पर। दूसरा नंबर 011 2658 9391।' },
  { n: '104', tel: '104', en: 'Health advice', hi: 'स्वास्थ्य सलाह', moreEn: 'Run by some states for health questions and complaints.', moreHi: 'कुछ राज्यों में स्वास्थ्य से जुड़े सवाल और शिकायत के लिए।' },
  { n: '14555', tel: '14555', en: 'Ayushman Bharat (PM-JAY)', hi: 'आयुष्मान भारत (PM-JAY)', moreEn: 'Questions about the card and which hospitals accept it.', moreHi: 'कार्ड और उसे मानने वाले अस्पतालों की जानकारी।' },
];

const KEYS = ['leaf', 'marigold', 'tangerine', 'parrot', 'jade'] as const;

export function HelpView() {
  const { t, local, country } = useLang();
  const lines = country === 'us' ? US_LINES : IN_LINES;
  const out = (href: string, label: string) => <a className="btn btn-quiet" href={href} target="_blank" rel="noopener noreferrer">{label}</a>;
  const block = (title: string, body: ReactNode, links: ReactNode) => (
    <section className="grid gap-3 border-t border-line py-6 md:grid-cols-[16rem_1fr] md:gap-8">
      <h3 className="text-xl font-bold">{title}</h3>
      <div className="max-w-2xl space-y-3">{body}<div className="flex flex-wrap gap-2 pt-1">{links}</div></div>
    </section>
  );
  return (
    <div className="space-y-10">
      <div className="band tone-jade space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">{t('Numbers to call, and ways to pay less', 'ज़रूरी नंबर, और इलाज का खर्च कम करने के तरीके')}</h1>
        <p className="text-lg text-muted">{t(local('Government helplines and schemes, with links to the official sites.', 'National helplines and public services, with links to the official sites.'), 'सरकारी हेल्पलाइन और योजनाएँ, सरकारी साइटों के लिंक के साथ।')}</p>
        <div className="flex items-center gap-3 pt-2"><span className="font-semibold">{t('Show help for', 'किस देश की जानकारी')}</span><CountryChoice label={t('Country', 'देश')} /></div>
      </div>

      <section className="space-y-3">
        <h2 className="sr-only">{t('Helplines', 'हेल्पलाइन')}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lines.map((l, i) => (
            <li key={l.tel} className="grid">
              <a href={`tel:${l.tel}`} className={`key ${i === 0 ? 'key-alarm' : `tone-${KEYS[(i - 1) % KEYS.length]}`} flex flex-col gap-0.5 p-4`}>
                <span className="whitespace-nowrap text-[2rem] font-extrabold leading-tight tabular-nums">{l.n}</span>
                <span className="text-lg font-bold leading-tight">{t(l.en, l.hi)}</span>
                <span className="mt-1 text-tone-quiet">{t(l.moreEn, l.moreHi)}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      {country === 'us' ? (
        <section>
          <h2 className="mb-5 text-2xl font-bold">Care you can afford</h2>
          {block('Low-cost clinics', <p>Federally funded health centers see people with or without insurance and set fees by what you can pay. Many offer dental and mental health care too.</p>,
            out('https://findahealthcenter.hrsa.gov', 'Find a health center'))}
          {block('Health insurance', <p>See plans, find out if you qualify for savings or Medicaid, and check enrollment dates on the official marketplace.</p>,
            out('https://www.healthcare.gov', 'Open HealthCare.gov'))}
          {block('Compare hospitals and doctors', <p>Medicare publishes quality ratings for hospitals, nursing homes and other providers. Anyone can use it, not only people on Medicare.</p>,
            out('https://www.medicare.gov/care-compare/', 'Open Care Compare'))}
          {block('Wrong numbers in a plan directory', <p>If the doctors your plan lists do not answer or do not take new patients, keep a dated record of your calls. HealthNet turns it into a letter to the plan.</p>,
            <><Link className="btn" href="/us/calls">Start a call list</Link><Link className="btn btn-quiet" href="/us/find">Find providers to call</Link></>)}
        </section>
      ) : (
      <section>
        <h2 className="mb-5 text-2xl font-bold">{t('Schemes and services', 'योजनाएँ और सेवाएँ')}</h2>
        {block(t('Hospital bills: Ayushman Bharat', 'अस्पताल का खर्च: आयुष्मान भारत'),
          <><p>{t('Covers hospital treatment up to ₹5 lakh a year for each eligible family. Everyone aged 70 or over can get it, whatever their income.', 'हर पात्र परिवार को साल में ₹5 लाख तक का अस्पताल इलाज। 70 साल या उससे ज़्यादा उम्र के सभी लोग इसे ले सकते हैं, आमदनी चाहे जो हो।')}</p>
            <p>{t('Carry an Aadhaar card, and ask the hospital before admission whether it accepts the scheme.', 'आधार कार्ड साथ रखें, और भर्ती से पहले अस्पताल से पूछें कि वह योजना मानता है या नहीं।')}</p></>,
          <>{out('https://beneficiary.nha.gov.in', t('Check if you are eligible', 'देखें कि आप पात्र हैं या नहीं'))}{out('https://hospitals.pmjay.gov.in', t('Hospitals that accept it', 'इसे मानने वाले अस्पताल'))}<a className="btn btn-quiet" href="tel:1800110770">{t('70 or over: missed call 1800 110 770', '70+ के लिए मिस्ड कॉल 1800 110 770')}</a></>)}
        {block(t('Medicines: Jan Aushadhi', 'दवा: जन औषधि'),
          <p>{t('Government-backed stores sell generic medicines, usually 50% to 80% cheaper than brands. Show your prescription and ask for the generic name. India had 20,149 of these stores in June 2026.', 'सरकारी मदद से चलने वाली दुकानें जेनेरिक दवाएँ बेचती हैं, जो ब्रांड से आम तौर पर 50% से 80% सस्ती होती हैं। पर्चा दिखाएँ और जेनेरिक दवा माँगें। जून 2026 में भारत में ऐसी 20,149 दुकानें थीं।')}</p>,
          <><Link className="btn" href="/nearby?type=janaushadhi">{t('Find a store near you', 'पास की दुकान ढूँढें')}</Link>{out('https://janaushadhi.gov.in/near-by-kendra', t('Official store list', 'दुकानों की सरकारी सूची'))}</>)}
        {block(t('Doctor by video: eSanjeevani', 'वीडियो पर डॉक्टर: ई-संजीवनी'),
          <p>{t('The government’s free online consultation service. Useful for mild problems and follow-ups when travel is hard.', 'सरकार की मुफ़्त ऑनलाइन परामर्श सेवा। हल्की तकलीफ़ या दोबारा दिखाने के लिए, जब जाना मुश्किल हो।')}</p>,
          out('https://esanjeevani.mohfw.gov.in', t('Open eSanjeevani', 'ई-संजीवनी खोलें')))}
        {block(t('Hospital queue: book online', 'अस्पताल की लाइन: ऑनलाइन बुकिंग'),
          <p>{t('Book an OPD appointment at many government hospitals before you travel.', 'कई सरकारी अस्पतालों में जाने से पहले OPD का अपॉइंटमेंट बुक करें।')}</p>,
          <>{out('https://ors.gov.in', t('Book an OPD appointment', 'OPD अपॉइंटमेंट बुक करें'))}<Link className="btn btn-quiet" href="/nearby?type=government">{t('Government hospitals near you', 'पास के सरकारी अस्पताल')}</Link></>)}
        {block(t('Blood', 'ब्लड'),
          <p>{t('eRaktKosh shows the blood stock reported by blood centres. Call the centre before you go, because stock changes through the day.', 'ई-रक्तकोष पर ब्लड बैंकों का बताया स्टॉक दिखता है। जाने से पहले फ़ोन करें, क्योंकि स्टॉक दिन भर बदलता रहता है।')}</p>,
          <>{out('https://eraktkosh.mohfw.gov.in', t('Check blood stock', 'ब्लड का स्टॉक देखें'))}<Link className="btn btn-quiet" href="/nearby?type=blood">{t('Blood banks near you', 'पास के ब्लड बैंक')}</Link></>)}
        {block(t('Health records: ABHA', 'स्वास्थ्य रिकॉर्ड: आभा'),
          <p>{t('A free health ID that keeps prescriptions and reports in one place. You choose who can see them.', 'मुफ़्त हेल्थ आईडी, जिसमें पर्चे और रिपोर्ट एक जगह रहते हैं। कौन देख सकता है, यह आप तय करते हैं।')}</p>,
          out('https://abha.abdm.gov.in', t('Create an ABHA number', 'आभा नंबर बनाएँ')))}
      </section>
      )}
      <p className="text-muted">{t('Checked in December 2026. Rules change, so confirm on the official site.', 'दिसंबर 2026 में जाँचा गया। नियम बदलते हैं, इसलिए सरकारी साइट पर देख लें।')}</p>
    </div>
  );
}
