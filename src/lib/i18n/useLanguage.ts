import { useTranslation } from 'react-i18next';
import { persistLanguage, type Language } from './languages.ts';

/**
 * Typed access to the current language. `useTranslation` re-renders on
 * language changes, so callers get fresh text automatically.
 */
export function useLanguage(): {
  language: Language;
  setLanguage: (next: Language) => void;
} {
  const { i18n } = useTranslation();
  const language = i18n.language as Language;

  const setLanguage = (next: Language) => {
    persistLanguage(next);
    void i18n.changeLanguage(next);
  };

  return { language, setLanguage };
}
