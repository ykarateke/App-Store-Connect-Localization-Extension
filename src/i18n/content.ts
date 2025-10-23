import i18n from 'i18next';
import { getLanguagePreference } from './storage';

// Import translations
import enConsole from './locales/en/console.json';
import trConsole from './locales/tr/console.json';

const resources = {
  en: {
    console: enConsole,
  },
  tr: {
    console: trConsole,
  },
};

/**
 * Initialize i18next for content script (no React)
 * Automatically loads language preference from chrome.storage.local
 */
export const initializeContentI18n = async (): Promise<void> => {
  const savedLanguage = await getLanguagePreference();

  await i18n.init({
    resources,
    lng: savedLanguage,
    fallbackLng: 'tr',
    defaultNS: 'console',
    ns: ['console'],
    interpolation: {
      escapeValue: false,
    },
  });
};

// Export a helper function to translate console messages
export const t = (key: string, params?: Record<string, any>): string => {
  return i18n.t(key, params);
};

export default i18n;
