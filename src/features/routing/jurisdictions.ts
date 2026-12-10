import type { Jurisdiction, JurisdictionLevel, RulesBundle } from "./types";
import { WORLD_JURISDICTION_ID } from "./types";

/** Census geography for an address (from the geocoder in milestone 3). */
export type GeoCodes = {
  /** 2-digit state FIPS, e.g. "34" */
  stateGeoid: string;
  /** 5-digit county GEOID, e.g. "34017" */
  countyGeoid?: string;
  /** 10-digit county subdivision GEOID, e.g. "3401736000" */
  countySubGeoid?: string;
};

const LEVEL_DEPTH: Record<JurisdictionLevel, number> = {
  world: 0,
  country: 1,
  state: 2,
  county: 3,
  city: 4,
};

function matches(j: Jurisdiction, geo: GeoCodes): boolean {
  const m = j.match;
  if (!m) {
    return false;
  }
  return Boolean(
    (geo.countySubGeoid && m.countySubGeoids?.includes(geo.countySubGeoid)) ||
      (geo.countyGeoid && m.countyGeoids?.includes(geo.countyGeoid)) ||
      m.stateGeoids?.includes(geo.stateGeoid),
  );
}

/**
 * The address's places, most specific first, ending at "world".
 * Picks the deepest jurisdiction whose match keys fit, then follows parents.
 * An address in a state the bundle doesn't know still gets [us, world].
 */
export function buildJurisdictionChain(bundle: RulesBundle, geo: GeoCodes | null): string[] {
  const byId = new Map(bundle.jurisdictions.map((j) => [j.id, j]));

  let start: Jurisdiction | undefined;
  if (geo) {
    for (const j of bundle.jurisdictions) {
      if (matches(j, geo) && (!start || LEVEL_DEPTH[j.level] > LEVEL_DEPTH[start.level])) {
        start = j;
      }
    }
    // Census only covers the US, so any geocoded address is at least in the US.
    start ??= byId.get("us");
  }

  const chain: string[] = [];
  const seen = new Set<string>();
  let current = start;
  while (current && !seen.has(current.id)) {
    chain.push(current.id);
    seen.add(current.id);
    current = current.parent ? byId.get(current.parent) : undefined;
  }
  if (!seen.has(WORLD_JURISDICTION_ID)) {
    chain.push(WORLD_JURISDICTION_ID);
  }
  return chain;
}
