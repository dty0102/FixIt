import { buildJurisdictionChain } from "../jurisdictions";
import { legalAidFor } from "../legalAid";
import { validateBundle } from "../validate";

import { GEO, rules } from "./helpers";

const ids = (geo: (typeof GEO)[keyof typeof GEO]) =>
  legalAidFor(rules, buildJurisdictionChain(rules, geo)).map((a) => a.id);

describe("legalAidFor", () => {
  it("lists New York City help first, then statewide", () => {
    expect(ids(GEO.brooklyn)).toEqual(["housing-court-answers", "lawhelpny"]);
  });

  it("gives the rest of the state the statewide entry only", () => {
    expect(ids(GEO.albany)).toEqual(["lawhelpny"]);
  });

  it("covers New Jersey towns through the state", () => {
    expect(ids(GEO.jerseyCity)).toEqual(["lsnj-hotline"]);
  });

  it("has nothing for places without data", () => {
    expect(ids(GEO.austin)).toEqual([]);
  });
});

describe("legal aid validation", () => {
  it("accepts bundles without legal aid", () => {
    const copy = JSON.parse(JSON.stringify(rules));
    delete copy.legalAid;
    expect(validateBundle(copy).ok).toBe(true);
  });

  it("needs a way to reach them, a source and a known place", () => {
    const copy = JSON.parse(JSON.stringify(rules));
    copy.legalAid.push({
      id: "lawhelpny",
      jurisdiction: "us-zz",
      name: "X",
      url: "http://insecure.example",
      about: { en: "x" },
      languages: [],
      verified: true,
      lastVerified: "2026-12-10",
    });
    const result = validateBundle(copy);
    expect(result.ok ? [] : result.errors).toEqual([
      "legalAid[3] (lawhelpny): duplicate id",
      'legalAid[3] (lawhelpny): unknown jurisdiction "us-zz"',
      "legalAid[3] (lawhelpny): url must start with https://",
      "legalAid[3] (lawhelpny): needs the source page it was checked against",
    ]);
  });
});
