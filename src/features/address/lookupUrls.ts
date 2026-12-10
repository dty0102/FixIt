import { coordinatesUrl, onelineAddressUrl } from "./censusEndpoints";

// Phones call the Census geocoder directly (native fetch has no CORS rules).
export const addressLookupUrl = onelineAddressUrl;

export function coordinatesLookupUrl(latitude: number, longitude: number): string {
  return coordinatesUrl(latitude, longitude);
}
