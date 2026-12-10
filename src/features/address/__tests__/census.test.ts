import { buildJurisdictionChain, getBundledRules } from "@/features/routing";

import {
  coordinatesUrl,
  GeocoderError,
  onelineAddressUrl,
  parseAddressMatches,
  parseCoordinates,
  searchAddress,
} from "../census";

import coordinatesJson from "./fixtures/coordinates-jersey-city.json";
import onelineJson from "./fixtures/oneline-jersey-city.json";

// Fixtures are trimmed real responses from the Census geocoder (Dec 2026).

describe("Census geocoder", () => {
  it("builds request URLs with the layers routing needs", () => {
    expect(onelineAddressUrl("280 Grove St, Jersey City, NJ")).toContain(
      "onelineaddress?address=280%20Grove%20St%2C%20Jersey%20City%2C%20NJ&",
    );
    expect(coordinatesUrl(40.7, -74.0)).toContain("coordinates?x=-74&y=40.7&");
    expect(onelineAddressUrl("x")).toContain("layers=States,Counties,County+Subdivisions");
  });

  it("parses an address match into a candidate with Census codes", () => {
    const [candidate] = parseAddressMatches(onelineJson);
    expect(candidate).toMatchObject({
      line: "280 Grove St, Jersey City, NJ 07302",
      street: "280 Grove St",
      city: "Jersey City",
      state: "NJ",
      zip: "07302",
      geo: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401736000" },
    });
    expect(candidate.latitude).toBeCloseTo(40.718, 2);
  });

  it("produces codes the router places in Jersey City", () => {
    const [candidate] = parseAddressMatches(onelineJson);
    expect(buildJurisdictionChain(getBundledRules(), candidate.geo)[0]).toBe("us-nj-jersey-city");
    expect(buildJurisdictionChain(getBundledRules(), parseCoordinates(coordinatesJson))[0]).toBe("us-nj-jersey-city");
  });

  it("returns no candidates when nothing matches", () => {
    expect(parseAddressMatches({ result: { addressMatches: [] } })).toEqual([]);
  });

  it("rejects an unexpected response", () => {
    expect(() => parseAddressMatches({ error: "x" })).toThrow(GeocoderError);
    expect(() => parseCoordinates({})).toThrow(GeocoderError);
  });

  it("reports network failures as GeocoderError", async () => {
    const failing = async () => {
      throw new Error("offline");
    };
    await expect(searchAddress("anything", failing)).rejects.toMatchObject({ kind: "network" });
    const notOk = async () => ({ ok: false, json: async () => ({}) });
    await expect(searchAddress("anything", notOk)).rejects.toMatchObject({ kind: "network" });
  });
});
