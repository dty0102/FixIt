/**
 * @jest-environment node
 */
import { GET } from "@/app/api/census+api";

// Jest resolves the native file here; the linter resolves web files first, so it sees two imports of one file.
// eslint-disable-next-line import/no-duplicates
import { addressLookupUrl as nativeAddressUrl, coordinatesLookupUrl as nativeCoordsUrl } from "../lookupUrls";
// eslint-disable-next-line import/no-duplicates
import { addressLookupUrl as webAddressUrl, coordinatesLookupUrl as webCoordsUrl } from "../lookupUrls.web";

const CENSUS = "https://geocoding.geo.census.gov/geocoder/geographies";

function request(query: string): Request {
  return new Request(`http://localhost:8081/api/census?${query}`);
}

describe("lookup URLs", () => {
  it("calls the Census geocoder directly on phones", () => {
    expect(nativeAddressUrl("280 Grove St")).toMatch(new RegExp(`^${CENSUS}/onelineaddress\\?address=280%20Grove%20St&`));
    expect(nativeCoordsUrl(40.7, -74)).toMatch(new RegExp(`^${CENSUS}/coordinates\\?x=-74&y=40.7&`));
  });

  it("goes through the same-origin proxy on web", () => {
    expect(webAddressUrl("280 Grove St, Jersey City")).toBe("/api/census?address=280%20Grove%20St%2C%20Jersey%20City");
    expect(webCoordsUrl(40.7, -74)).toBe("/api/census?x=-74&y=40.7");
  });
});

describe("GET /api/census", () => {
  const realFetch = global.fetch;
  let fetchMock: jest.Mock;

  beforeEach(() => {
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });
  afterEach(() => {
    global.fetch = realFetch;
  });

  it("proxies an address lookup to the Census geocoder", async () => {
    const body = { result: { addressMatches: [{ matchedAddress: "280 GROVE ST, JERSEY CITY, NJ, 07302" }] } };
    fetchMock.mockResolvedValue(Response.json(body));
    const response = await GET(request("address=280%20Grove%20St%2C%20Jersey%20City%2C%20NJ"));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(body);
    const calledUrl = String(fetchMock.mock.calls[0][0]);
    expect(calledUrl.startsWith(`${CENSUS}/onelineaddress?address=280%20Grove%20St%2C%20Jersey%20City%2C%20NJ&`)).toBe(true);
  });

  it("proxies a coordinates lookup", async () => {
    fetchMock.mockResolvedValue(Response.json({ result: { geographies: {} } }));
    const response = await GET(request("x=-74.05&y=40.72"));
    expect(response.status).toBe(200);
    expect(String(fetchMock.mock.calls[0][0])).toContain(`${CENSUS}/coordinates?x=-74.05&y=40.72&`);
  });

  it.each([
    ["nothing", ""],
    ["a blank address", "address=%20%20"],
    ["a too-long address", `address=${"a".repeat(201)}`],
    ["one coordinate", "x=-74"],
    ["text coordinates", "x=abc&y=40"],
    ["out-of-range coordinates", "x=-200&y=40"],
  ])("rejects %s with 400", async (_name, query) => {
    const response = await GET(request(query));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 502 when the Census geocoder fails or can't be reached", async () => {
    fetchMock.mockResolvedValueOnce(new Response("busy", { status: 503 }));
    expect((await GET(request("address=280%20Grove%20St"))).status).toBe(502);
    fetchMock.mockRejectedValueOnce(new TypeError("network"));
    expect((await GET(request("address=280%20Grove%20St"))).status).toBe(502);
  });
});
