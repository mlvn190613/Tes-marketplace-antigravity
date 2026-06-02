'use client';

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const LanguageContext = createContext();

const locales = {};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState('id');
  const [translations, setTranslations] = useState({});
  const [isLoaded, setIsLoaded] = useState(false);

  const loadTranslations = useCallback(async (lang) => {
    if (locales[lang]) {
      setTranslations(locales[lang]);
      setIsLoaded(true);
      return;
    }
    try {
      const data = await import(`../locales/${lang}.json`);
      locales[lang] = data.default || data;
      setTranslations(locales[lang]);
      setIsLoaded(true);
    } catch (err) {
      console.error('Failed to load translations:', err);
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('mlvn-lang');
    const lang = saved || 'id';
    setLanguage(lang);
    loadTranslations(lang);
  }, [loadTranslations]);

  const switchLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem('mlvn-lang', lang);
    loadTranslations(lang);
  };

  const t = useCallback((key, fallback) => {
    const keys = key.split('.');
    let value = translations;
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return fallback || key;
      }
    }
    return typeof value === 'string' ? value : fallback || key;
  }, [translations]);

  return (
    <LanguageContext.Provider value={{ language, switchLanguage, t, isLoaded }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
