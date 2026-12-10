import type { LanguageCode, LocalizedText } from "./types";

/** Picks the renter's language from bundle text, falling back to English. */
export function localize(text: LocalizedText, language: LanguageCode | string): string {
  return (text as Record<string, string | undefined>)[language] ?? text.en;
}
