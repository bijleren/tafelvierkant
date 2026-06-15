import { createContext, useContext, useState, type ReactNode } from 'react';
import { type Lang, getT, LANGUAGES } from '../lib/i18n';

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'nl',
  setLang: () => {},
  t: (k) => k,
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const stored = (typeof localStorage !== 'undefined' ? localStorage.getItem('lang') : null) as Lang | null;
  const valid = stored && LANGUAGES.some(l => l.code === stored) ? stored : 'nl';
  const [lang, setLangState] = useState<Lang>(valid);

  function setLang(l: Lang) {
    setLangState(l);
    localStorage.setItem('lang', l);
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t: getT(lang) }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
