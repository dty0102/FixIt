import type { Issue, IssueId, MonthDay, RulesBundle } from "./types";

/** One issue the renter picked on screen 3, with follow-up answers (follow-up id → option id). */
export type SelectedIssue = {
  id: IssueId;
  followUps: Record<string, string>;
};

function toMonthDay(date: Date): MonthDay {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${m}-${d}`;
}

/** Whether `date` is inside the heat season of the most specific place in the chain that defines one. */
export function isHeatSeason(bundle: RulesBundle, chain: string[], date: Date): boolean {
  const jurisdiction = chain.find((id) => bundle.seasons.heat[id]);
  if (!jurisdiction) {
    return false;
  }
  const { start, end } = bundle.seasons.heat[jurisdiction];
  const today = toMonthDay(date);
  // Seasons wrap the new year (Oct → May), so compare as a range that may cross Dec 31.
  return start <= end ? today >= start && today <= end : today >= start || today <= end;
}

function chosenOptions(issue: Issue, selected: SelectedIssue) {
  return issue.followUps.flatMap((followUp) => {
    const optionId = selected.followUps[followUp.id];
    const option = followUp.options.find((o) => o.id === optionId);
    return option ? [option] : [];
  });
}

export function isIssueEmergency(
  bundle: RulesBundle,
  chain: string[],
  selected: SelectedIssue,
  date: Date,
): boolean {
  const issue = bundle.issues.find((i) => i.id === selected.id);
  if (!issue) {
    return false;
  }
  switch (issue.emergency) {
    case "always":
      return true;
    case "never":
      return false;
    case "heat_season":
      return isHeatSeason(bundle, chain, date);
    case "by_followup":
      return chosenOptions(issue, selected).some((o) => o.emergency || o.callEmergencyServices);
  }
}

/** True when an answer means "call 911 or your utility now" (e.g. smelling gas). */
export function needsEmergencyServices(bundle: RulesBundle, selected: SelectedIssue[]): boolean {
  return selected.some((s) => {
    const issue = bundle.issues.find((i) => i.id === s.id);
    return issue ? chosenOptions(issue, s).some((o) => o.callEmergencyServices) : false;
  });
}
