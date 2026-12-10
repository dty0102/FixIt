import bundledJson from "../../../../data/rules/v1.json";
import { compareVersions, findStaleEntries, validateBundle } from "../validate";

import { day, rules } from "./helpers";

describe("validateBundle", () => {
  it("accepts the bundled v1 rules", () => {
    const result = validateBundle(bundledJson);
    expect(result.ok ? [] : result.errors).toEqual([]);
  });

  it("reports references to unknown channels, jurisdictions and issues", () => {
    const broken = JSON.parse(JSON.stringify(rules));
    broken.routingRules.push({
      jurisdiction: "us-zz",
      issues: ["no_such_issue"],
      conditions: {},
      channel: "no-such-channel",
      step: "file",
      priority: 1,
    });
    broken.localOffices["us-nj-newark"] = { codeEnforcement: "missing-office" };
    const result = validateBundle(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join("\n")).toMatch(/unknown jurisdiction "us-zz"/);
      expect(result.errors.join("\n")).toMatch(/unknown channel "no-such-channel"/);
      expect(result.errors.join("\n")).toMatch(/unknown issue "no_such_issue"/);
      expect(result.errors.join("\n")).toMatch(/missing-office/);
    }
  });

  it("requires the world fallback deadlines and the town hall channel", () => {
    const broken = JSON.parse(JSON.stringify(rules));
    broken.deadlineRules = [];
    broken.channels = broken.channels.filter((c: { id: string }) => c.id !== "town-hall-generic");
    const result = validateBundle(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.join("\n")).toMatch(/world/);
      expect(result.errors.join("\n")).toMatch(/town-hall-generic/);
    }
  });

  it("requires a legal source on any deadline that isn't a fallback", () => {
    const broken = JSON.parse(JSON.stringify(rules));
    broken.deadlineRules.push({ ...broken.deadlineRules[0], fallback: false, source: null });
    expect(validateBundle(broken).ok).toBe(false);
  });

  it("rejects something that isn't a bundle", () => {
    expect(validateBundle(null).ok).toBe(false);
    expect(validateBundle({ schemaVersion: 2 }).ok).toBe(false);
  });
});

describe("findStaleEntries", () => {
  it("flags entries not verified in 90 days", () => {
    expect(findStaleEntries(rules, day("2026-12-10"))).toEqual([]);
    expect(findStaleEntries(rules, day("2027-06-01")).length).toBeGreaterThan(0);
  });
});

describe("compareVersions", () => {
  it("orders by date, then by the counter", () => {
    expect(compareVersions("2026-12-10.2", "2026-12-10.1")).toBeGreaterThan(0);
    expect(compareVersions("2026-12-10.10", "2026-12-10.9")).toBeGreaterThan(0);
    expect(compareVersions("2026-12-09.5", "2026-12-10.1")).toBeLessThan(0);
    expect(compareVersions("2026-12-10.1", "2026-12-10.1")).toBe(0);
  });
});
