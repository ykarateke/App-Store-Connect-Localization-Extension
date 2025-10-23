import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLanguagePreference } from './storage';

// Import English translations
import enCommon from './locales/en/common.json';
import enMessages from './locales/en/messages.json';
import enConsole from './locales/en/console.json';
import enLanguages from './locales/en/languages.json';

// Import Turkish translations
import trCommon from './locales/tr/common.json';
import trMessages from './locales/tr/messages.json';
import trConsole from './locales/tr/console.json';
import trLanguages from './locales/tr/languages.json';

const resources = {
  en: {
    common: enCommon,
    messages: enMessages,
    console: enConsole,
    languages: enLanguages,
  },
  tr: {
    common: trCommon,
    messages: trMessages,
    console: trConsole,
    languages: trLanguages,
  },
};

/**
 * Initialize i18next with react-i18next
 * Automatically loads language preference from chrome.storage.local
 */
export const initializeI18n = async (): Promise<void> => {
  const savedLanguage = await getLanguagePreference();

  await i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: savedLanguage,
      fallbackLng: 'tr',
      defaultNS: 'common',
      ns: ['common', 'messages', 'console', 'languages'],
      interpolation: {
        escapeValue: false, // React already escapes values
      },
      react: {
        useSuspense: false,
      },
    });
};

export default i18n;
