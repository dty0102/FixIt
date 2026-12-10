import * as Localization from "expo-localization";
import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";

import { getItem, setItem } from "@/shared/storage";
import type { LanguageCode } from "@/shared/types";
import { STORAGE_KEYS } from "@/shared/types";

import { DEFAULT_LANGUAGE, isLanguageCode } from "./languages";
import en from "./resources/en.json";
import es from "./resources/es.json";
import zhHans from "./resources/zh-Hans.json";

const resources = {
  en: { translation: en },
  es: { translation: es },
  "zh-Hans": { translation: zhHans },
} as const;

export function resolveDeviceLanguage(): LanguageCode {
  for (const locale of Localization.getLocales()) {
    if (isLanguageCode(locale.languageTag)) {
      return locale.languageTag;
    }
    if (locale.languageCode === "zh") {
      return "zh-Hans";
    }
    if (isLanguageCode(locale.languageCode)) {
      return locale.languageCode;
    }
  }
  return DEFAULT_LANGUAGE;
}

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  resources,
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  saveMissing: __DEV__,
  missingKeyHandler: (_lngs, _ns, key) => {
    if (__DEV__) {
      console.warn(`[i18n] Missing translation key: ${key}`);
    }
  },
});

/** Loads the saved language (or the device language) and applies it. */
export async function initLocalization(): Promise<LanguageCode> {
  const saved = await getItem(STORAGE_KEYS.LANGUAGE);
  const language = isLanguageCode(saved) ? saved : resolveDeviceLanguage();
  if (i18n.language !== language) {
    await i18n.changeLanguage(language);
  }
  return language;
}

export async function changeAppLanguage(language: LanguageCode): Promise<void> {
  await setItem(STORAGE_KEYS.LANGUAGE, language);
  await i18n.changeLanguage(language);
}

export { i18n };
export { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, isLanguageCode, languageNativeName } from "./languages";
