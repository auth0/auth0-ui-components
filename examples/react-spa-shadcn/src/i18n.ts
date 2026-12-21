import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enTranslations from './locales/en-US.json';

i18n.use(initReactI18next).init({
  lng: 'en-US',
  fallbackLng: 'en-US',
  resources: {
    'en-US': {
      translation: enTranslations,
    },
  },
  interpolation: {
    escapeValue: false, // React already does escaping
  },
});

export default i18n;
