import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppLocale,
  DEFAULT_LOCALE,
  LOCALE_OPTIONS,
  LocaleOption,
  TRANSLATIONS,
  TranslationDictionary,
} from './translations';

const LOCALE_STORAGE_KEY = 'gio-da-sorte-locale';

function readStoredLocale(): AppLocale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'pt-BR' || raw === 'en-US' || raw === 'es-ES') {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return DEFAULT_LOCALE;
}

interface LanguageContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: TranslationDictionary;
  localeOption: LocaleOption;
  options: LocaleOption[];
  formatNumber: (value: number) => string;
  formatDateTime: (timestamp: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<AppLocale>(() => readStoredLocale());

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage quota / private mode failures
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const value = useMemo<LanguageContextValue>(() => {
    const t = TRANSLATIONS[locale] || TRANSLATIONS[DEFAULT_LOCALE];
    const localeOption = LOCALE_OPTIONS.find((opt) => opt.code === locale) || LOCALE_OPTIONS[0];

    const formatNumber = (num: number) => {
      try {
        return new Intl.NumberFormat(locale).format(num);
      } catch {
        return String(num);
      }
    };

    const formatDateTime = (timestamp: number) => {
      const safeTs = Number.isFinite(timestamp) ? timestamp : Date.now();
      try {
        return new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date(safeTs));
      } catch {
        return new Date(safeTs).toLocaleString();
      }
    };

    return {
      locale,
      setLocale,
      t,
      localeOption,
      options: LOCALE_OPTIONS,
      formatNumber,
      formatDateTime,
    };
  }, [locale, setLocale]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    // Safe fallback if a component is rendered outside provider (e.g., isolated unit test)
    const fallbackLocale = DEFAULT_LOCALE;
    return {
      locale: fallbackLocale,
      setLocale: () => {},
      t: TRANSLATIONS[fallbackLocale],
      localeOption: LOCALE_OPTIONS[0],
      options: LOCALE_OPTIONS,
      formatNumber: (num: number) => new Intl.NumberFormat(fallbackLocale).format(num),
      formatDateTime: (timestamp: number) =>
        new Intl.DateTimeFormat(fallbackLocale, {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date(timestamp)),
    };
  }
  return ctx;
}
