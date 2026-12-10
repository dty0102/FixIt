/**
 * The Census geocoder sends no CORS headers, so a browser can't call it directly.
 * On web the lookup goes through the same-origin API route src/app/api/census+api.ts.
 */
export function addressLookupUrl(address: string): string {
  return `/api/census?address=${encodeURIComponent(address)}`;
}

export function coordinatesLookupUrl(latitude: number, longitude: number): string {
  return `/api/census?x=${longitude}&y=${latitude}`;
}
