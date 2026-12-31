'use client';
import { useRef, useState } from 'react';
import { SPECIALTY_IDS } from '@/lib/care/specialties';
import { toneOf } from '@/lib/care/body';
import { useLang } from '@/lib/lang';
import { describe, SERVICES_IN, type PlaceType } from '@/lib/places/types';
import type { Where } from './api';
import { Places } from './places';

export function Nearby({ initial }: { initial: PlaceType }) {
  const { t, pick, country, local } = useLang();
  const base = country === 'us' ? '/us' : '';
  const [type, setType] = useState<PlaceType>(initial);
  const [where, setWhere] = useState<Where | null>(null);
  const results = useRef<HTMLDivElement>(null);
  const choose = (next: PlaceType) => {
    setType(next);
    window.history.replaceState(null, '', `${base}/nearby?type=${next}`);
    if (where) results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const group = (title: string, ids: PlaceType[]) => (
    <fieldset>
      <legend className="label text-base">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {ids.map((id) => (
          <label key={id} className={`chip tone-${toneOf(id)} inline-flex cursor-pointer items-center`}>
            <input type="radio" name="type" value={id} checked={type === id} onChange={() => choose(id)} className="sr-only" /><span className="dot" aria-hidden />{pick(describe(id, country))}
          </label>
        ))}
      </div>
    </fieldset>
  );
  return (
    <div className="space-y-8">
      <div className="band tone-parrot space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">{t('Find care near you', 'अपने पास इलाज ढूँढें')}</h1>
        <p className="text-lg text-muted">{t('Pick what you need, then share where you are.', 'क्या चाहिए चुनें, फिर बताएँ आप कहाँ हैं।')}</p>
      </div>
      <div className="space-y-5">
        {group(t(local('Hospitals, medicines and tests', 'Hospitals, urgent care and tests'), 'अस्पताल, दवा और जाँच'), SERVICES_IN[country])}
        {group(t('Doctors', 'डॉक्टर'), SPECIALTY_IDS)}
      </div>
      <div ref={results} className="scroll-mt-4"><Places type={type} where={where} setWhere={setWhere} /></div>
    </div>
  );
}
