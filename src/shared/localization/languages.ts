import type { LanguageCode } from "@/shared/types";

export interface LanguageOptionDef {
  code: LanguageCode;
  /** Native-script display name (always shown in that language). */
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOptionDef[] = [
  { code: "en", nativeName: "English" },
  { code: "es", nativeName: "Español" },
  { code: "zh-Hans", nativeName: "简体中文" },
];

export const DEFAULT_LANGUAGE: LanguageCode = "en";

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  return SUPPORTED_LANGUAGES.some((lang) => lang.code === value);
}

export function languageNativeName(code: string | null | undefined): string {
  return SUPPORTED_LANGUAGES.find((lang) => lang.code === code)?.nativeName ?? "English";
}
