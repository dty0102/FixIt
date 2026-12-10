import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { getBundledRules, loadRules, type LoadedRules } from "@/features/routing";
import { getItem, setItem } from "@/shared/storage";

const RulesContext = createContext<LoadedRules | null>(null);

/** Gives up on a slow network after 10 seconds; the app keeps the rules it has. */
async function fetchWithTimeout(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Provides the routing rules. Starts with the bundled rules so screens never wait,
 * then swaps in a newer remote bundle when EXPO_PUBLIC_RULES_URL is set.
 */
export function RulesProvider({ children }: { children: ReactNode }) {
  const [rules, setRules] = useState<LoadedRules>(() => ({ bundle: getBundledRules(), source: "bundled" }));

  useEffect(() => {
    let active = true;
    loadRules({
      url: process.env.EXPO_PUBLIC_RULES_URL || undefined,
      getItem,
      setItem,
      fetch: fetchWithTimeout,
    }).then((loaded) => {
      if (active && loaded.source !== "bundled") {
        setRules(loaded);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return <RulesContext.Provider value={rules}>{children}</RulesContext.Provider>;
}

export function useRules(): LoadedRules {
  const value = useContext(RulesContext);
  if (!value) {
    throw new Error("useRules must be used within RulesProvider");
  }
  return value;
}
