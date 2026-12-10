import type { GeoCodes } from "@/features/routing";

import type { AddressCandidate } from "./types";

/**
 * US Census Geocoder: free, no key, US addresses only.
 * Docs: https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html
 * NJ municipalities come back as "County Subdivisions", which is what NJ routing needs.
 */
const BASE = "https://geocoding.geo.census.gov/geocoder/geographies";
const COMMON =
  "benchmark=Public_AR_Current&vintage=Current_Current&layers=States,Counties,County+Subdivisions&format=json";
const TIMEOUT_MS = 15000;

export class GeocoderError extends Error {
  constructor(public readonly kind: "network" | "bad_response") {
    super(`Census geocoder ${kind}`);
  }
}

export function onelineAddressUrl(address: string): string {
  return `${BASE}/onelineaddress?address=${encodeURIComponent(address)}&${COMMON}`;
}

export function coordinatesUrl(latitude: number, longitude: number): string {
  return `${BASE}/coordinates?x=${longitude}&y=${latitude}&${COMMON}`;
}

type Geography = { GEOID?: string };
type Geographies = Record<string, Geography[] | undefined>;

function geoFromGeographies(g: Geographies | undefined): GeoCodes | null {
  const state = g?.States?.[0]?.GEOID;
  if (!state) {
    return null;
  }
  return {
    stateGeoid: state,
    countyGeoid: g?.Counties?.[0]?.GEOID,
    countySubGeoid: g?.["County Subdivisions"]?.[0]?.GEOID,
  };
}

type Match = {
  matchedAddress?: string;
  coordinates?: { x?: number; y?: number };
  addressComponents?: { city?: string; state?: string; zip?: string };
  geographies?: Geographies;
};

function titleCase(value: string): string {
  return value.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

/** Parses an onelineaddress response into candidates. Throws GeocoderError on an unexpected shape. */
export function parseAddressMatches(json: unknown): AddressCandidate[] {
  const matches = (json as { result?: { addressMatches?: Match[] } })?.result?.addressMatches;
  if (!Array.isArray(matches)) {
    throw new GeocoderError("bad_response");
  }
  return matches.flatMap((m) => {
    if (!m.matchedAddress) {
      return [];
    }
    // "280 GROVE ST, JERSEY CITY, NJ, 07302" → street is the part before the first comma.
    const street = m.matchedAddress.split(",")[0]?.trim() ?? m.matchedAddress;
    const city = m.addressComponents?.city ?? "";
    const state = m.addressComponents?.state ?? "";
    const zip = m.addressComponents?.zip ?? "";
    return [
      {
        line: `${titleCase(street)}, ${titleCase(city)}, ${state} ${zip}`.trim(),
        street: titleCase(street),
        city: titleCase(city),
        state,
        zip,
        latitude: m.coordinates?.y,
        longitude: m.coordinates?.x,
        geo: geoFromGeographies(m.geographies),
      },
    ];
  });
}

/** Parses a coordinates response into Census codes, or null outside the US. */
export function parseCoordinates(json: unknown): GeoCodes | null {
  const result = (json as { result?: { geographies?: Geographies } })?.result;
  if (!result) {
    throw new GeocoderError("bad_response");
  }
  return geoFromGeographies(result.geographies);
}

type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

async function getJson(url: string, fetchImpl: FetchLike): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new GeocoderError("network");
    }
    return await response.json();
  } catch (error) {
    throw error instanceof GeocoderError ? error : new GeocoderError("network");
  } finally {
    clearTimeout(timer);
  }
}

export async function searchAddress(address: string, fetchImpl: FetchLike = fetch): Promise<AddressCandidate[]> {
  return parseAddressMatches(await getJson(onelineAddressUrl(address), fetchImpl));
}

export async function lookupCoordinates(
  latitude: number,
  longitude: number,
  fetchImpl: FetchLike = fetch,
): Promise<GeoCodes | null> {
  return parseCoordinates(await getJson(coordinatesUrl(latitude, longitude), fetchImpl));
}
