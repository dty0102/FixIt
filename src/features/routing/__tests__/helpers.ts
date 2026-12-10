import { getBundledRules } from "../loadRules";
import type { BuildingFacts, RulesBundle } from "../types";

export const rules: RulesBundle = getBundledRules();

export function building(overrides: Partial<BuildingFacts> = {}): BuildingFacts {
  return { units: 1, ownerOccupied: false, subsidy: "none", ...overrides };
}

/** Census codes for test addresses. */
export const GEO = {
  brooklyn: { stateGeoid: "36", countyGeoid: "36047" },
  albany: { stateGeoid: "36", countyGeoid: "36001" },
  jerseyCity: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401736000" },
  hoboken: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401732250" },
  hackensack: { stateGeoid: "34", countyGeoid: "34003", countySubGeoid: "3400328680" },
  austin: { stateGeoid: "48", countyGeoid: "48453" },
} as const;

/** Local date at noon, so tests don't depend on the machine's time zone. */
export function day(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

/** A deep copy of the bundled rules with extra data, for testing rules the v1 data doesn't have yet. */
export function withExtraRules(extra: Partial<Pick<RulesBundle, "jurisdictions" | "deadlineRules" | "routingRules" | "channels">>): RulesBundle {
  const copy: RulesBundle = JSON.parse(JSON.stringify(rules));
  copy.jurisdictions.push(...(extra.jurisdictions ?? []));
  copy.deadlineRules.push(...(extra.deadlineRules ?? []));
  copy.routingRules.push(...(extra.routingRules ?? []));
  copy.channels.push(...(extra.channels ?? []));
  return copy;
}
