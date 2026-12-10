import { useMemo } from "react";

import { useIntake } from "@/features/intake/IntakeProvider";
import { useRules } from "@/features/rules/RulesProvider";

import { buildLetter } from "./content";
import { letterInputFromDraft } from "./fromDraft";
import type { Letter } from "./types";

/** The letter for the current intake draft, dated today. */
export function useDraftLetter(): Letter {
  const { bundle } = useRules();
  const { draft } = useIntake();
  return useMemo(() => buildLetter(letterInputFromDraft(bundle, draft, new Date())), [bundle, draft]);
}
