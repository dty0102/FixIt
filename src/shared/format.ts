/** Formats a date for the renter's language, e.g. "December 19, 2026". */
export function formatDate(date: Date, language: string): string {
  try {
    return new Intl.DateTimeFormat(language, { year: "numeric", month: "long", day: "numeric" }).format(date);
  } catch {
    return date.toDateString();
  }
}
