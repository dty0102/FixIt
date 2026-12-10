import { buildJurisdictionChain } from "../jurisdictions";

import { GEO, rules } from "./helpers";

describe("buildJurisdictionChain", () => {
  it("puts an NYC address in the city, then the state", () => {
    expect(buildJurisdictionChain(rules, GEO.brooklyn)).toEqual(["us-ny-nyc", "us-ny", "us", "world"]);
  });

  it("uses the NJ municipality (county subdivision) for Jersey City", () => {
    expect(buildJurisdictionChain(rules, GEO.jerseyCity)).toEqual([
      "us-nj-jersey-city",
      "us-nj-hudson",
      "us-nj",
      "us",
      "world",
    ]);
  });

  it("stops at the county for an NJ town without its own entry", () => {
    expect(buildJurisdictionChain(rules, GEO.hoboken)).toEqual(["us-nj-hudson", "us-nj", "us", "world"]);
  });

  it("stops at the state for a county without its own entry", () => {
    expect(buildJurisdictionChain(rules, GEO.hackensack)).toEqual(["us-nj", "us", "world"]);
    expect(buildJurisdictionChain(rules, GEO.albany)).toEqual(["us-ny", "us", "world"]);
  });

  it("puts a US address in a state we don't cover in the US", () => {
    expect(buildJurisdictionChain(rules, GEO.austin)).toEqual(["us", "world"]);
  });

  it("falls back to world when there is no geography", () => {
    expect(buildJurisdictionChain(rules, null)).toEqual(["world"]);
  });
});
