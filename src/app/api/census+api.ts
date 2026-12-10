import { coordinatesUrl, onelineAddressUrl } from "@/features/address/censusEndpoints";

/**
 * Web-only proxy for the US Census geocoder, which sends no CORS headers.
 * It only ever calls the Census host with fixed parameters built from
 * `address`, or from `x` (longitude) and `y` (latitude). Nothing is stored.
 */
const MAX_ADDRESS = 200;
const TIMEOUT_MS = 15000;

function bad(message: string, status = 400): Response {
  return Response.json({ error: message }, { status });
}

function upstreamUrl(params: URLSearchParams): string | null {
  const address = params.get("address")?.trim();
  if (address) {
    return address.length <= MAX_ADDRESS ? onelineAddressUrl(address) : null;
  }
  const x = params.get("x");
  const y = params.get("y");
  if (x === null || y === null || x.trim() === "" || y.trim() === "") {
    return null;
  }
  const longitude = Number(x);
  const latitude = Number(y);
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || Math.abs(longitude) > 180 || Math.abs(latitude) > 90) {
    return null;
  }
  return coordinatesUrl(latitude, longitude);
}

export async function GET(request: Request): Promise<Response> {
  const url = upstreamUrl(new URL(request.url).searchParams);
  if (!url) {
    return bad("Send an address (up to 200 characters), or x and y coordinates.");
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok) {
      return bad("The Census geocoder returned an error.", 502);
    }
    return Response.json(await response.json(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return bad("The Census geocoder could not be reached.", 502);
  }
}
