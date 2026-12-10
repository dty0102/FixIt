import { buildJurisdictionChain, type GeoCodes } from "../jurisdictions";
import { resolveChannels } from "../resolveChannels";
import type { BuildingFacts, IssueId } from "../types";

import { building, GEO, rules } from "./helpers";

function route(geo: GeoCodes, issues: IssueId[], facts: Partial<BuildingFacts> = {}) {
  return resolveChannels(rules, buildJurisdictionChain(rules, geo), issues, building(facts));
}

const ids = (result: ReturnType<typeof route>) => result.matches.map((m) => m.channel.id);

describe("resolveChannels — New York City", () => {
  it("sends a private rental to HPD via 311 online, with the 311 phone line second", () => {
    const result = route(GEO.brooklyn, ["mold"]);
    expect(ids(result)).toEqual(["nyc-311-hpd", "nyc-311-phone"]);
    expect(result.matches[0]).toMatchObject({ jurisdiction: "us-ny-nyc", issues: ["mold"], uncertain: [] });
    expect(result.unroutedIssues).toEqual([]);
  });

  it("sends NYCHA public housing to NYCHA, not HPD", () => {
    expect(ids(route(GEO.brooklyn, ["heat"], { subsidy: "nycha" }))).toEqual(["nycha"]);
  });

  it("leads with HPD and adds NYCHA, flagged uncertain, when the renter isn't sure about subsidy", () => {
    const result = route(GEO.brooklyn, ["heat"], { subsidy: "unknown" });
    expect(ids(result)).toEqual(["nyc-311-hpd", "nyc-311-phone", "nycha"]);
    expect(result.matches[0].uncertain).toEqual([]);
    expect(result.matches[2].uncertain).toEqual(["subsidy"]);
  });
});

describe("resolveChannels — New Jersey", () => {
  it("sends 3+ unit housing code problems to the state Bureau of Housing Inspection", () => {
    const result = route(GEO.hackensack, ["mold"], { units: 3 });
    expect(ids(result)).toEqual(["nj-dca-bhi", "nj-dca-bhi-phone"]);
    expect(result.matches[0]).toMatchObject({ jurisdiction: "us-nj", step: "file" });
  });

  it("sends 1–2 unit buildings to the town's code enforcement office when we know it", () => {
    const result = route(GEO.jerseyCity, ["mold"], { units: 2 });
    expect(ids(result)).toEqual(["jersey-city-code-compliance"]);
    expect(result.matches[0].replacedPlaceholder?.id).toBe("local-code-enforcement");
  });

  it("says 'call your town hall' when the town's office isn't in the data", () => {
    const result = route(GEO.hackensack, ["mold"], { units: 1 });
    expect(ids(result)).toEqual(["town-hall-generic"]);
  });

  it("sends heat to the local board of health first, ahead of the state for 3+ units", () => {
    // Jersey City has no board of health entry yet, so the placeholder becomes the town hall card.
    const result = route(GEO.jerseyCity, ["heat"], { units: 3 });
    expect(ids(result)).toEqual(["town-hall-generic", "nj-dca-bhi", "nj-dca-bhi-phone"]);
    expect(result.matches[0].replacedPlaceholder?.id).toBe("local-board-of-health");
  });

  it("puts the HUD office first for HUD-subsidized housing (priority 0)", () => {
    const result = route(GEO.jerseyCity, ["heat"], { units: 3, subsidy: "hud" });
    expect(ids(result)[0]).toBe("hud-nj-office");
    expect(ids(result)).toContain("nj-dca-bhi");
  });

  it("shows both state and town options, flagged uncertain, when units are unknown", () => {
    const result = route(GEO.jerseyCity, ["mold"], { units: null });
    expect(ids(result).sort()).toEqual(["jersey-city-code-compliance", "nj-dca-bhi", "nj-dca-bhi-phone"].sort());
    expect(result.matches.every((m) => m.uncertain.includes("units"))).toBe(true);
  });

  it("groups several issues by channel so one filing covers them", () => {
    const result = route(GEO.hackensack, ["heat", "mold"], { units: 3 });
    const bhi = result.matches.find((m) => m.channel.id === "nj-dca-bhi");
    const townHall = result.matches.find((m) => m.channel.id === "town-hall-generic");
    expect(bhi?.issues).toEqual(["heat", "mold"]);
    expect(townHall?.issues).toEqual(["heat"]);
    // The state covers more issues at the same tier, but the board of health rule has a lower priority number.
    expect(result.matches[0].channel.id).toBe("town-hall-generic");
  });
});

describe("resolveChannels — places we don't cover", () => {
  it("returns no channels so the app shows the general advice", () => {
    const result = route(GEO.austin, ["heat", "mold"]);
    expect(result.matches).toEqual([]);
    expect(result.unroutedIssues).toEqual(["heat", "mold"]);
  });

  it("returns no channels for an upstate New York address (no statewide rule yet)", () => {
    expect(route(GEO.albany, ["mold"]).matches).toEqual([]);
  });
});
