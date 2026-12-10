/**
 * US Census Geocoder: free, no key, US addresses only.
 * Docs: https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.html
 * NJ municipalities come back as "County Subdivisions", which is what NJ routing needs.
 * Shared by the app (native) and the web proxy route (src/app/api/census+api.ts).
 */
const BASE = "https://geocoding.geo.census.gov/geocoder/geographies";
const COMMON =
  "benchmark=Public_AR_Current&vintage=Current_Current&layers=States,Counties,County+Subdivisions&format=json";

export function onelineAddressUrl(address: string): string {
  return `${BASE}/onelineaddress?address=${encodeURIComponent(address)}&${COMMON}`;
}

export function coordinatesUrl(latitude: number, longitude: number): string {
  return `${BASE}/coordinates?x=${longitude}&y=${latitude}&${COMMON}`;
}
