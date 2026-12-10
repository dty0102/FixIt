import bundledJson from "../../../data/rules/v1.json";

import type { RulesBundle } from "./types";
import { compareVersions, validateBundle } from "./validate";

export const RULES_CACHE_KEY = "rules.cache";
/** How often to look for a newer remote bundle. */
export const RULES_REFRESH_MS = 24 * 60 * 60 * 1000;

export type RulesSource = "bundled" | "cache" | "remote";

export type LoadedRules = {
  bundle: RulesBundle;
  source: RulesSource;
};

type CachedRules = {
  fetchedAt: string;
  bundle: unknown;
};

export type RulesLoaderDeps = {
  /** Remote bundle URL (EXPO_PUBLIC_RULES_URL); undefined = bundled only. */
  url?: string;
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  fetch: (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;
  now?: () => Date;
  /** Injected for tests; defaults to data/rules/v1.json. */
  bundled?: RulesBundle;
};

export function getBundledRules(): RulesBundle {
  const result = validateBundle(bundledJson);
  if (!result.ok) {
    // The bundled file is checked by tests and scripts/validate-rules.ts; this should never happen.
    throw new Error(`Bundled rules are invalid:\n${result.errors.join("\n")}`);
  }
  return result.bundle;
}

async function readCache(deps: RulesLoaderDeps): Promise<{ bundle: RulesBundle; fetchedAt: Date } | null> {
  try {
    const raw = await deps.getItem(RULES_CACHE_KEY);
    if (!raw) {
      return null;
    }
    const cached = JSON.parse(raw) as CachedRules;
    const result = validateBundle(cached.bundle);
    return result.ok ? { bundle: result.bundle, fetchedAt: new Date(cached.fetchedAt) } : null;
  } catch {
    return null;
  }
}

/**
 * Picks the rules to route with: a newer valid remote bundle if one is configured,
 * else the cached remote bundle if it is newer than the bundled one, else the bundled one.
 * Never throws for network or cache problems.
 */
export async function loadRules(deps: RulesLoaderDeps): Promise<LoadedRules> {
  const bundled = deps.bundled ?? getBundledRules();
  const now = deps.now?.() ?? new Date();

  let best: LoadedRules = { bundle: bundled, source: "bundled" };
  const cache = await readCache(deps);
  if (cache && compareVersions(cache.bundle.version, bundled.version) > 0) {
    best = { bundle: cache.bundle, source: "cache" };
  }

  if (!deps.url) {
    return best;
  }
  if (cache && now.getTime() - cache.fetchedAt.getTime() < RULES_REFRESH_MS) {
    return best;
  }

  try {
    const response = await deps.fetch(deps.url);
    if (!response.ok) {
      return best;
    }
    const result = validateBundle(await response.json());
    if (!result.ok) {
      if (__DEV__) {
        console.warn("[rules] Remote bundle rejected:", result.errors.slice(0, 5));
      }
      return best;
    }
    await deps.setItem(
      RULES_CACHE_KEY,
      JSON.stringify({ fetchedAt: now.toISOString(), bundle: result.bundle } satisfies CachedRules),
    );
    if (compareVersions(result.bundle.version, best.bundle.version) > 0) {
      return { bundle: result.bundle, source: "remote" };
    }
    return best;
  } catch {
    return best;
  }
}
