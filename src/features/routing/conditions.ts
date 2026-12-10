import type { BuildingFacts, IssueId, Subsidy } from "./types";

/** A building fact the renter wasn't sure about, that a matching rule depends on. */
export type UncertainFact = "units" | "ownerOccupied" | "subsidy";

export type ConditionResult =
  | { match: false }
  | { match: true; uncertain: UncertainFact[] };

type CommonConditions = {
  minUnits?: number;
  maxUnits?: number;
  ownerOccupied?: boolean;
  subsidy?: Subsidy | Subsidy[];
};

/**
 * Checks building conditions. A condition on a fact the renter didn't know
 * still matches, but is reported as uncertain, so the UI can say
 * "this depends on how many units your building has".
 */
export function checkBuildingConditions(
  conditions: CommonConditions,
  building: BuildingFacts,
): ConditionResult {
  const uncertain: UncertainFact[] = [];

  if (conditions.minUnits !== undefined || conditions.maxUnits !== undefined) {
    if (building.units === null) {
      uncertain.push("units");
    } else if (
      (conditions.minUnits !== undefined && building.units < conditions.minUnits) ||
      (conditions.maxUnits !== undefined && building.units > conditions.maxUnits)
    ) {
      return { match: false };
    }
  }

  if (conditions.ownerOccupied !== undefined) {
    if (building.ownerOccupied === null) {
      uncertain.push("ownerOccupied");
    } else if (building.ownerOccupied !== conditions.ownerOccupied) {
      return { match: false };
    }
  }

  if (conditions.subsidy !== undefined) {
    const allowed = Array.isArray(conditions.subsidy) ? conditions.subsidy : [conditions.subsidy];
    if (building.subsidy === "unknown") {
      if (!allowed.includes("unknown")) {
        uncertain.push("subsidy");
      }
    } else if (!allowed.includes(building.subsidy)) {
      return { match: false };
    }
  }

  return { match: true, uncertain };
}

export function issueMatches(ruleIssues: IssueId[] | "*", issue: IssueId): boolean {
  return ruleIssues === "*" || ruleIssues.includes(issue);
}
