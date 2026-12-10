import { isHeatSeason, isIssueEmergency, needsEmergencyServices } from "../emergency";

import { day, rules } from "./helpers";

const NYC = ["us-ny-nyc", "us-ny", "us", "world"];
const NJ = ["us-nj", "us", "world"];
const TX = ["us", "world"];

describe("heat season", () => {
  it("runs October through May in NYC", () => {
    expect(isHeatSeason(rules, NYC, day("2026-12-10"))).toBe(true);
    expect(isHeatSeason(rules, NYC, day("2027-05-15"))).toBe(true);
    expect(isHeatSeason(rules, NYC, day("2027-07-04"))).toBe(false);
    expect(isHeatSeason(rules, NYC, day("2026-10-01"))).toBe(true);
  });

  it("uses New Jersey's own season, which ends May 1", () => {
    expect(isHeatSeason(rules, NJ, day("2027-05-15"))).toBe(false);
    expect(isHeatSeason(rules, NJ, day("2027-04-30"))).toBe(true);
  });

  it("uses the world default elsewhere", () => {
    expect(isHeatSeason(rules, TX, day("2027-01-15"))).toBe(true);
  });
});

describe("isIssueEmergency", () => {
  it("treats heat as an emergency only in heat season", () => {
    expect(isIssueEmergency(rules, NYC, { id: "heat", followUps: {} }, day("2027-01-15"))).toBe(true);
    expect(isIssueEmergency(rules, NYC, { id: "heat", followUps: {} }, day("2027-07-15"))).toBe(false);
  });

  it("follows the chosen follow-up answer", () => {
    const date = day("2027-07-15");
    expect(isIssueEmergency(rules, NYC, { id: "hot_water", followUps: { hot_water_level: "none" } }, date)).toBe(true);
    expect(isIssueEmergency(rules, NYC, { id: "hot_water", followUps: { hot_water_level: "not_enough" } }, date)).toBe(false);
    expect(isIssueEmergency(rules, NYC, { id: "door_lock", followUps: { door_problem: "wont_lock" } }, date)).toBe(true);
    expect(isIssueEmergency(rules, NYC, { id: "electrical", followUps: {} }, date)).toBe(false);
  });

  it("never treats mold as an emergency", () => {
    expect(isIssueEmergency(rules, NYC, { id: "mold", followUps: {} }, day("2027-01-15"))).toBe(false);
  });
});

describe("needsEmergencyServices", () => {
  it("sends a gas smell to 911 / the utility", () => {
    expect(needsEmergencyServices(rules, [{ id: "gas", followUps: { gas_problem: "smell_gas" } }])).toBe(true);
  });

  it("does not for a stove that doesn't work", () => {
    expect(needsEmergencyServices(rules, [{ id: "gas", followUps: { gas_problem: "no_service" } }])).toBe(false);
    expect(needsEmergencyServices(rules, [{ id: "heat", followUps: {} }])).toBe(false);
  });
});
