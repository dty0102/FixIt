import { useLocalSearchParams } from "expo-router";

import { useCases } from "@/features/cases/CasesProvider";
import type { Case } from "@/features/cases/types";
import type { Channel, RulesBundle } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";

import { findCaseChannel } from "./content";

/** The case (and channel, when the route names one) for the filing screens. */
export function useFilingCase(): {
  caseId: string;
  item: Case | undefined;
  channel: Channel | undefined;
  bundle: RulesBundle;
  loaded: boolean;
} {
  const { caseId, channel: channelId } = useLocalSearchParams<{ caseId: string; channel?: string }>();
  const { getCase, loaded } = useCases();
  const { bundle } = useRules();
  const item = getCase(caseId);
  return { caseId, item, channel: item ? findCaseChannel(bundle, item, channelId) : undefined, bundle, loaded };
}
