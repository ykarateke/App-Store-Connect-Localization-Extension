export type Language = 'tr' | 'en';

const LANGUAGE_STORAGE_KEY = 'appLanguage';
const DEFAULT_LANGUAGE: Language = 'tr';

/**
 * Get the stored language preference from chrome.storage.local
 */
export const getLanguagePreference = async (): Promise<Language> => {
  try {
    const result = await chrome.storage.local.get(LANGUAGE_STORAGE_KEY);
    const storedLanguage = result[LANGUAGE_STORAGE_KEY] as Language | undefined;

    // Validate stored language
    if (storedLanguage === 'tr' || storedLanguage === 'en') {
      return storedLanguage;
    }

    return DEFAULT_LANGUAGE;
  } catch (error) {
    console.error('Error reading language preference:', error);
    return DEFAULT_LANGUAGE;
  }
};

/**
 * Save language preference to chrome.storage.local
 */
export const setLanguagePreference = async (language: Language): Promise<void> => {
  try {
    await chrome.storage.local.set({ [LANGUAGE_STORAGE_KEY]: language });
  } catch (error) {
    console.error('Error saving language preference:', error);
    throw error;
  }
};

/**
 * Listen to language preference changes
 */
export const onLanguageChange = (
  callback: (language: Language) => void
): void => {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[LANGUAGE_STORAGE_KEY]) {
      const newLanguage = changes[LANGUAGE_STORAGE_KEY].newValue as Language;
      if (newLanguage === 'tr' || newLanguage === 'en') {
        callback(newLanguage);
      }
    }
  });
};
