import type { LegalAid, RulesBundle } from "./types";

/** Legal help for an address: every entry along its jurisdiction chain, most local first. */
export function legalAidFor(bundle: RulesBundle, chain: string[]): LegalAid[] {
  const entries = bundle.legalAid ?? [];
  return chain.flatMap((jurisdiction) => entries.filter((a) => a.jurisdiction === jurisdiction));
}
