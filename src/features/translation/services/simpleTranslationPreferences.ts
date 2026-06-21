import { LANGUAGE_CONFIGS } from '@/constants';

export const SIMPLE_TRANSLATION_TARGET_LANGUAGE_STORAGE_KEY =
  'prism-simple-translation-target-language';

export const SIMPLE_TRANSLATION_SOURCE_LANGUAGE_STORAGE_KEY =
  'prism-simple-translation-source-language';

export const AUTO_SOURCE_LANGUAGE = 'auto';

function isKnownLanguage(language: unknown): language is string {
  return typeof language === 'string' && language in LANGUAGE_CONFIGS;
}

export function loadSimpleTargetLanguage(fallbackLanguages: string[]) {
  try {
    const saved = localStorage.getItem(
      SIMPLE_TRANSLATION_TARGET_LANGUAGE_STORAGE_KEY,
    );

    if (isKnownLanguage(saved)) {
      return saved;
    }
  } catch (error) {
    console.error('Failed to load simple target language', error);
  }

  const fallbackLanguage = fallbackLanguages.find(isKnownLanguage);
  return fallbackLanguage || 'Chinese';
}

export function persistSimpleTargetLanguage(language: string) {
  if (!isKnownLanguage(language)) {
    return;
  }

  localStorage.setItem(SIMPLE_TRANSLATION_TARGET_LANGUAGE_STORAGE_KEY, language);
}

export function loadSimpleSourceLanguage() {
  try {
    const saved = localStorage.getItem(
      SIMPLE_TRANSLATION_SOURCE_LANGUAGE_STORAGE_KEY,
    );

    if (saved === AUTO_SOURCE_LANGUAGE || isKnownLanguage(saved)) {
      return saved;
    }
  } catch (error) {
    console.error('Failed to load simple source language', error);
  }

  return AUTO_SOURCE_LANGUAGE;
}

export function persistSimpleSourceLanguage(language: string) {
  if (language !== AUTO_SOURCE_LANGUAGE && !isKnownLanguage(language)) {
    return;
  }

  localStorage.setItem(SIMPLE_TRANSLATION_SOURCE_LANGUAGE_STORAGE_KEY, language);
}
