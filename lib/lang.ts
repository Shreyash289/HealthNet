'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { COUNTRIES, countryOf } from './country';
import { useLocalStore } from './store';

export type Lang = 'en' | 'hi';
export interface Both { en: string; hi: string }

/** The country comes from the address. The language is remembered in this browser; the US pages are in English. */
export function useLang() {
  const country = countryOf(usePathname());
  const [stored, store] = useLocalStore<Lang>('healthnet.lang', 'en');
  const lang: Lang = country === 'us' ? 'en' : stored;
  return {
    country, lang,
    setLang: (next: Lang) => store(() => next),
    /** Both versions sit next to each other in the code, so neither can go missing. */
    t: (en: string, hi: string) => (lang === 'hi' ? hi : en),
    /** English text that differs between the two countries. */
    local: (india: string, us: string) => (country === 'us' ? us : india),
    pick: (b: Both) => b[lang],
  };
}

/** Screen readers and hyphenation follow the page language. */
export function useDocumentLang() {
  const { country, lang } = useLang();
  useEffect(() => { document.documentElement.lang = lang === 'hi' ? 'hi' : COUNTRIES[country].locale; }, [country, lang]);
}
