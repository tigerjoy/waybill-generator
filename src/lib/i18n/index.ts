import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { bn } from './bn.ts';
import { en } from './en.ts';
import { detectLanguage } from './languages.ts';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    bn: { translation: bn },
  },
  lng: detectLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'bn'],
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
