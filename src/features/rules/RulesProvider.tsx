import { createContext, ReactNode, useContext, useEffect, useState } from "react";

import { getBundledRules, loadRules, type LoadedRules } from "@/features/routing";
import { getItem, setItem } from "@/shared/storage";

const RulesContext = createContext<LoadedRules | null>(null);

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
      fetch: (url) => fetch(url),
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
