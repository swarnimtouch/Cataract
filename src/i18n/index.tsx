import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LangCode, LocalizedText } from '../config/types';
import en, { type Messages } from './locales/en';

type DeepPartial<T> = T extends readonly (infer U)[]
  ? readonly DeepPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;

export type LocaleMessages = DeepPartial<Messages>;

/**
 * Registered locales. To add one, create src/i18n/locales/<code>.ts that
 * exports a LocaleMessages object and add it here, e.g.
 *   import hi from './locales/hi';
 *   hi: hi,
 */
const LOCALES: Partial<Record<LangCode, LocaleMessages>> = {
  en,
};

export const AVAILABLE_LANGS = Object.keys(LOCALES) as LangCode[];

/** BCP-47 tags used for <html lang> and text-to-speech voices. */
export const BCP47: Record<LangCode, string> = { en: 'en-IN', hi: 'hi-IN', gu: 'gu-IN' };

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: unknown): T {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return (override === undefined ? base : (override as T));
  }
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(override)) {
    out[k] = deepMerge((base as Record<string, unknown>)[k], v);
  }
  return out as T;
}

/** Replace {placeholders} in a string. */
export function fmt(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
}

interface I18nValue {
  lang: LangCode;
  setLang: (l: LangCode) => void;
  m: Messages;
  /** Resolve a LocalizedText from config into the current language. */
  L: (t: LocalizedText) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function initialLang(): LangCode {
  const fromUrl = new URLSearchParams(window.location.search).get('lang') as LangCode | null;
  if (fromUrl && AVAILABLE_LANGS.includes(fromUrl)) return fromUrl;
  try {
    const stored = localStorage.getItem('cya-lang') as LangCode | null;
    if (stored && AVAILABLE_LANGS.includes(stored)) return stored;
  } catch {
    /* storage unavailable */
  }
  return 'en';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>(initialLang);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    try {
      localStorage.setItem('cya-lang', l);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = BCP47[lang].split('-')[0];
  }, [lang]);

  const value = useMemo<I18nValue>(() => {
    const m = lang === 'en' ? en : deepMerge(en, LOCALES[lang]);
    const L = (t: LocalizedText) => (typeof t === 'string' ? t : (t[lang] ?? t.en ?? Object.values(t)[0] ?? ''));
    return { lang, setLang, m, L };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
