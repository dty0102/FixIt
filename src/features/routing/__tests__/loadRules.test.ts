import { loadRules, RULES_CACHE_KEY, type RulesLoaderDeps } from "../loadRules";
import type { RulesBundle } from "../types";

import { rules } from "./helpers";

const URL = "https://rules.example.org/v1.json";
const NOW = new Date("2026-12-10T12:00:00Z");

function bundleWithVersion(version: string): RulesBundle {
  return { ...JSON.parse(JSON.stringify(rules)), version };
}

function setup(options: {
  url?: string;
  cache?: { fetchedAt: Date; bundle: unknown };
  remote?: unknown;
  remoteFails?: boolean;
}) {
  const store = new Map<string, string>();
  if (options.cache) {
    store.set(
      RULES_CACHE_KEY,
      JSON.stringify({ fetchedAt: options.cache.fetchedAt.toISOString(), bundle: options.cache.bundle }),
    );
  }
  const fetch = jest.fn(async () => {
    if (options.remoteFails) {
      throw new Error("offline");
    }
    return { ok: true, json: async () => options.remote };
  });
  const deps: RulesLoaderDeps = {
    url: options.url,
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    fetch,
    now: () => NOW,
    bundled: bundleWithVersion("2026-12-10.1"),
  };
  return { deps, fetch, store };
}

describe("loadRules", () => {
  it("uses the bundled rules when no remote URL is set", async () => {
    const { deps, fetch } = setup({});
    await expect(loadRules(deps)).resolves.toMatchObject({ source: "bundled" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("uses and caches a newer valid remote bundle", async () => {
    const { deps, store } = setup({ url: URL, remote: bundleWithVersion("2026-12-20.1") });
    const loaded = await loadRules(deps);
    expect(loaded.source).toBe("remote");
    expect(loaded.bundle.version).toBe("2026-12-20.1");
    expect(store.has(RULES_CACHE_KEY)).toBe(true);
  });

  it("keeps the bundled rules when the remote bundle is older", async () => {
    const { deps } = setup({ url: URL, remote: bundleWithVersion("2026-11-01.1") });
    await expect(loadRules(deps)).resolves.toMatchObject({ source: "bundled" });
  });

  it("rejects an invalid remote bundle", async () => {
    const { deps, store } = setup({ url: URL, remote: { version: "2027-01-01.1" } });
    await expect(loadRules(deps)).resolves.toMatchObject({ source: "bundled" });
    expect(store.has(RULES_CACHE_KEY)).toBe(false);
  });

  it("falls back to a newer cached bundle when offline", async () => {
    const { deps } = setup({
      url: URL,
      remoteFails: true,
      cache: { fetchedAt: new Date("2026-12-01T00:00:00Z"), bundle: bundleWithVersion("2026-12-15.1") },
    });
    const loaded = await loadRules(deps);
    expect(loaded.source).toBe("cache");
    expect(loaded.bundle.version).toBe("2026-12-15.1");
  });

  it("doesn't fetch again within 24 hours of the last fetch", async () => {
    const { deps, fetch } = setup({
      url: URL,
      cache: { fetchedAt: new Date("2026-12-10T06:00:00Z"), bundle: bundleWithVersion("2026-12-15.1") },
    });
    await expect(loadRules(deps)).resolves.toMatchObject({ source: "cache" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("ignores a corrupt cache", async () => {
    const { deps } = setup({ cache: { fetchedAt: NOW, bundle: { nope: true } } });
    await expect(loadRules(deps)).resolves.toMatchObject({ source: "bundled" });
  });
});
