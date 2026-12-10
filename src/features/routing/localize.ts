import type { SelectedIssue } from "./emergency";
import type { LanguageCode, LocalizedText, RulesBundle } from "./types";

/** Picks the renter's language from bundle text, falling back to English. */
export function localize(text: LocalizedText, language: LanguageCode | string): string {
  return (text as Record<string, string | undefined>)[language] ?? text.en;
}

/**
 * The chosen follow-up answers for an issue, as a short phrase ("No heat at all").
 * Yes/no answers ("Does a child under 6 live here?") read badly alone, so they are left out.
 */
export function issueDetail(
  bundle: RulesBundle,
  selected: SelectedIssue,
  language: LanguageCode | string,
): string | undefined {
  const issue = bundle.issues.find((i) => i.id === selected.id);
  const details = (issue?.followUps ?? []).flatMap((f) => {
    const option = f.options.find((o) => o.id === selected.followUps[f.id]);
    return option && !["yes", "no"].includes(option.id) ? [localize(option.label, language)] : [];
  });
  return details.join("; ") || undefined;
}
