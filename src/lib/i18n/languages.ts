export const LANGUAGES = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'bn', label: 'বাংলা', name: 'Bengali' },
] as const;

export type Language = (typeof LANGUAGES)[number]['code'];

export const LANGUAGE_STORAGE_KEY = 'joymaa_language';

function isLanguage(value: string | null): value is Language {
  return value === 'en' || value === 'bn';
}

/**
 * Saved choice wins; otherwise follow the browser, otherwise English.
 * Accepts tags like "bn-BD", "bn-IN" and "en-US".
 */
export function detectLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(saved)) return saved;
  } catch {
    // storage may be unavailable
  }

  const browserLanguage = navigator.language.toLowerCase();
  if (browserLanguage === 'bn' || browserLanguage.startsWith('bn-')) {
    return 'bn';
  }
  return 'en';
}

export function persistLanguage(language: Language): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // storage may be unavailable
  }
}
