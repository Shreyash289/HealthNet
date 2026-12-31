'use client';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { COUNTRIES, sameJobIn, type Country } from '@/lib/country';
import { toneOf, type Tone } from '@/lib/care/body';
import { useLang } from '@/lib/lang';
import { directionsUrl, mapsSearchUrl, showDistance, showHours, showRadius, shareUrl } from '@/lib/places/maps';
import { describe, isService, type Area, type NearbyResult, type Place, type PlaceType } from '@/lib/places/types';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CountryChoice } from '../country-choice';
import { Tag } from '../status';
import { ApiProblem, fetchNearby, type Problem, type Where } from './api';
import { PlaceMap } from './place-map';

type State = { step: 'ask' } | { step: 'locating' } | { step: 'loading' } | { step: 'done'; result: NearbyResult } | { step: 'failed'; why: Problem | 'denied' | 'no_fix' };

/** Asks where the person is, then lists and maps matching places. `where` is kept by the parent so switching doctor type does not ask again. */
export function Places({ type, tone = toneOf(type), where, setWhere }: { type: PlaceType; tone?: Tone; where: Where | null; setWhere: (w: Where) => void }) {
  const { t, lang, country, local } = useLang();
  const path = usePathname();
  const other: Country = country === 'us' ? 'in' : 'us';
  const [state, setState] = useState<State>({ step: where ? 'loading' : 'ask' });
  const [text, setText] = useState(where && 'place' in where ? where.place : '');
  const [active, setActive] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const what = describe(type, country);

  useEffect(() => {
    if (!where) return;
    let stale = false;
    setState({ step: 'loading' });
    setActive(null);
    fetchNearby(type, where, country).then(
      (result) => { if (!stale) { setState({ step: 'done', result }); requestAnimationFrame(() => heading.current?.focus({ preventScroll: true })); } },
      (err) => { if (!stale) setState({ step: 'failed', why: err instanceof ApiProblem ? err.kind : 'map_down' }); },
    );
    return () => { stale = true; };
  }, [type, where, country]);

  function locate() {
    if (!navigator.geolocation) { setState({ step: 'failed', why: 'no_fix' }); return; }
    setState({ step: 'locating' });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setText(''); setWhere({ point: { lat: coords.latitude, lng: coords.longitude } }); },
      (err) => setState({ step: 'failed', why: err.code === err.PERMISSION_DENIED ? 'denied' : 'no_fix' }),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }
  function search(e: FormEvent) {
    e.preventDefault();
    if (text.trim().length >= 2) setWhere({ place: text.trim() });
  }
  const pickArea = (a: Area) => { setText(a.label); setWhere({ point: { lat: a.lat, lng: a.lng }, label: a.label }); };
  const pickOnMap = useCallback((id: string) => {
    setActive(id);
    document.getElementById(`place-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, []);

  const busy = state.step === 'locating' || state.step === 'loading';
  const failures: Record<Problem | 'denied' | 'no_fix', string> = {
    denied: t(`Location is switched off for this site. Type your area or ${local('PIN', 'ZIP')} code instead.`, 'इस साइट के लिए लोकेशन बंद है। अपना इलाका या पिन कोड लिखें।'),
    no_fix: t(`Your device could not find where you are. Type your area or ${local('PIN', 'ZIP')} code instead.`, 'आपका फ़ोन लोकेशन नहीं ढूँढ पाया। अपना इलाका या पिन कोड लिखें।'),
    not_found: t(`We could not find that place in ${COUNTRIES[country].the}. Add the city, or use the ${local('6-digit PIN', '5-digit ZIP')} code.`, 'यह जगह नहीं मिली। शहर का नाम भी लिखें, या 6 अंकों का पिन कोड डालें।'),
    outside: t(`Your location is outside ${COUNTRIES[country].the}. Type an area to search there.`, 'आपकी लोकेशन भारत से बाहर है। भारत का कोई इलाका या पिन कोड लिखें।'),
    other_country: t(`You seem to be in ${COUNTRIES[other].the}, and this page searches ${COUNTRIES[country].the}.`, 'आप अमेरिका में लगते हैं, और यह पेज भारत में खोजता है।'),
    offline: t('No internet connection. Check it and try again.', 'इंटरनेट नहीं है। जाँच कर दोबारा कोशिश करें।'),
    busy: t('Too many searches in a minute. Wait a little and try again.', 'एक मिनट में बहुत सारी खोजें हो गईं। थोड़ा रुककर दोबारा कोशिश करें।'),
    invalid: t(`Type an area, a city or a ${local('6-digit PIN', '5-digit ZIP')} code.`, 'इलाका, शहर या 6 अंकों का पिन कोड लिखें।'),
    map_down: t('The map service is not answering right now. Search on Google Maps below, or try again in a minute.', 'मैप सेवा अभी जवाब नहीं दे रही। नीचे Google Maps पर खोजें, या एक मिनट बाद दोबारा कोशिश करें।'),
    register_down: '',
  };
  const near = state.step === 'done' && state.result.area.label ? state.result.area.label : where && 'place' in where ? where.place : 'me';
  const google = mapsSearchUrl(what.search, near);
  const matches = state.step === 'done' ? state.result.places.filter((p) => p.fit === 'match') : [];
  const hospitals = state.step === 'done' ? state.result.places.filter((p) => p.fit === 'hospital') : [];
  const places = state.step === 'done' ? state.result.places : [];

  const card = (p: Place) => {
    const n = places.indexOf(p) + 1;
    const go = directionsUrl(p);
    return (
      <li key={p.id} id={`place-${p.id}`} onMouseEnter={() => setActive(p.id)} onFocus={() => setActive(p.id)}
        className={`relative flex gap-3 p-4 ${active === p.id ? 'bg-accent-soft' : ''}`}>
        <span aria-hidden className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-full font-bold ${p.fit === 'match' ? `tone-${tone} bg-tone text-tone-ink` : 'bg-[#6b6a55] text-white'}`}>{n}</span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-start justify-between gap-3">
            {/* The whole card opens directions. The buttons below sit above this link. */}
            <h4 className="text-[1.1rem] font-semibold leading-snug">
              <a href={go} target="_blank" rel="noopener noreferrer" className="after:absolute after:inset-0">{p.name}</a>
            </h4>
            <span className="shrink-0 font-semibold tabular-nums">{showDistance(p.metres, country)}</span>
          </div>
          {p.address && <p className="text-muted">{p.address}</p>}
          {p.hours && <p className="text-sm text-muted">{t('Listed hours', 'दिया गया समय')}: {showHours(p.hours, lang)}</p>}
          {(p.government || p.open24) && (
            <p className="flex flex-wrap gap-2">
              {p.government && <Tag tone="good" label={t('Government', 'सरकारी')} />}
              {p.open24 && <Tag tone="idle" label={t('Listed as open 24 hours', '24 घंटे खुला (सूची के अनुसार)')} />}
            </p>
          )}
          <div className="relative z-10 flex flex-wrap gap-2 pt-1">
            <a className="btn" href={go} target="_blank" rel="noopener noreferrer"><Arrow />{t('Directions', 'रास्ता देखें')}<span className="sr-only"> {t(`to ${p.name}`, `${p.name} तक`)}</span></a>
            {p.phone && <a className="btn btn-quiet bg-surface" href={`tel:${p.phone}`}>{t('Call', 'कॉल करें')}<span className="sr-only"> {p.name}</span></a>}
            <a className="btn btn-quiet bg-surface" href={shareUrl(`${p.name}${p.phone ? `\n${p.phone}` : ''}\n${go}`, country)} target="_blank" rel="noopener noreferrer">{local('WhatsApp', 'Text')}<span className="sr-only"> {t(`: share ${p.name}`, `: ${p.name} भेजें`)}</span></a>
          </div>
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-5">
      <form onSubmit={search} className="panel space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">{t('Where are you?', 'आप कहाँ हैं?')}</h3>
          <CountryChoice label={t('Search in', 'किस देश में खोजें')} query={path.endsWith('nearby') ? `?type=${type}` : ''} />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <button type="button" className="btn" onClick={locate} disabled={busy}>{state.step === 'locating' ? t('Finding you…', 'लोकेशन ढूँढ रहे हैं…') : t('Use my location', 'मेरी लोकेशन लें')}</button>
          <span className="text-center text-muted sm:pb-2.5">{t('or', 'या')}</span>
          <div className="flex-1">
            <label className="label" htmlFor="place">{t(`Area, city or ${local('PIN', 'ZIP')} code`, 'इलाका, शहर या पिन कोड')}</label>
            <input id="place" className="field" value={text} onChange={(e) => setText(e.target.value)} maxLength={120} autoComplete="postal-code" placeholder={t(local('Koramangala, Bengaluru or 560034', 'Astoria, New York or 11102'), 'कोरमंगला, बेंगलुरु या 560034')} />
          </div>
          <button className="btn btn-quiet" disabled={busy || text.trim().length < 2}>{t('Search', 'खोजें')}</button>
        </div>
        <p className="text-sm text-muted">{t('Your location is used for this search only and is not saved.', 'आपकी लोकेशन सिर्फ़ इस खोज के लिए ली जाती है, सेव नहीं होती।')}</p>
      </form>

      <div aria-live="polite">
        {state.step === 'loading' && <p className="panel p-5">{t(`Looking for places near you…`, 'आपके पास की जगहें ढूँढ रहे हैं…')}</p>}
        {state.step === 'failed' && (
          <div className="panel space-y-3 p-5">
            <p className="font-semibold">{failures[state.why]}</p>
            {state.why === 'other_country' && <Link className="btn" href={sameJobIn(other, path) + (path.endsWith('nearby') ? `?type=${type}` : '')}>{t(`Switch to ${COUNTRIES[other].the}`, 'अमेरिका चुनें')}</Link>}
            {state.why === 'map_down' && (
              <div className="flex flex-wrap gap-2">
                <a className="btn" href={google} target="_blank" rel="noopener noreferrer">{t('Search on Google Maps', 'Google Maps पर खोजें')}</a>
                {where && <button className="btn btn-quiet" onClick={() => setWhere({ ...where })}>{t('Try again', 'दोबारा कोशिश करें')}</button>}
              </div>
            )}
          </div>
        )}
      </div>

      {state.step === 'done' && (
        <section className="space-y-4">
          <div className="space-y-1">
            <h3 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none">
              {what[lang]}{state.result.area.label ? t(` near ${state.result.area.label}`, `, ${state.result.area.label} के पास`) : t(' near you', ', आपके पास')}
            </h3>
            <p className="text-muted">
              {places.length === 0
                ? t(`Nothing is listed on the open map within ${showRadius(state.result.radiusKm, country)}. Google Maps may know more.`, `${state.result.radiusKm} किमी के अंदर खुले मैप पर कुछ नहीं मिला। Google Maps पर शायद मिल जाए।`)
                : t(`Best match first, then nearest, within ${showRadius(state.result.radiusKm, country)}. This map has no star ratings.`, `पहले सबसे सही, फिर सबसे पास, ${state.result.radiusKm} किमी के अंदर। इस मैप में स्टार रेटिंग नहीं होती।`)}
            </p>
            {state.result.others.length > 0 && (
              <p className="flex flex-wrap items-center gap-2 pt-1"><span className="text-muted">{t('Wrong place? Try', 'गलत जगह? यह देखें')}</span>
                {state.result.others.map((a) => <button key={a.label} className="chip" onClick={() => pickArea(a)}>{a.label}</button>)}
              </p>
            )}
          </div>
          {places.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-[1fr_26rem]">
              <div className="lg:order-2"><div className="lg:sticky lg:top-4">
                <PlaceMap from={state.result.area} places={places} tone={tone} active={active} onPick={pickOnMap} label={t('Map of the places listed', 'सूची की जगहों का मैप')} />
              </div></div>
              <div className="space-y-4">
                {matches.length > 0 && <ol className="panel divide-y divide-line overflow-hidden">{matches.map(card)}</ol>}
                {hospitals.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold">{t('General hospitals nearby', 'पास के बड़े अस्पताल')}</h4>
                    <p className="text-muted">{t('These may have this department. Call before you go.', 'यहाँ यह विभाग हो सकता है। जाने से पहले फ़ोन कर लें।')}</p>
                    <ol className="panel divide-y divide-line overflow-hidden">{hospitals.map(card)}</ol>
                  </div>
                )}
              </div>
            </div>
          )}
          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="min-w-0 flex-1 basis-64">{isService(type)
              ? t('Call first if you can. Timings and stock change.', 'हो सके तो पहले फ़ोन कर लें। समय और स्टॉक बदलते रहते हैं।')
              : t(local('Google Maps has reviews, photos and more clinics, most of all in small towns.', 'Google Maps has reviews, photos and more offices. Ask your insurance plan who is in network before you book.'), 'Google Maps पर रिव्यू, फ़ोटो और ज़्यादा क्लिनिक मिलते हैं, खासकर छोटे शहरों में।')}</p>
            <a className="btn btn-quiet" href={google} target="_blank" rel="noopener noreferrer">{t('See more on Google Maps', 'Google Maps पर और देखें')}</a>
          </div>
        </section>
      )}
    </div>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 20 20" className="size-4.5" fill="currentColor" aria-hidden><path d="M17.7 2.3a1 1 0 0 0-1.1-.2l-14 6a1 1 0 0 0 .1 1.9l5.6 1.7 1.7 5.6a1 1 0 0 0 1.9.1l6-14a1 1 0 0 0-.2-1.1z" /></svg>
);
