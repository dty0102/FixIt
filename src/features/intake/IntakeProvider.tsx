import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react";

import { EMPTY_DRAFT, type IntakeDraft } from "./types";

type IntakeContextValue = {
  draft: IntakeDraft;
  update: (changes: Partial<IntakeDraft>) => void;
  reset: () => void;
};

const IntakeContext = createContext<IntakeContextValue | null>(null);

/** Holds intake answers in memory while the renter moves through screens 1–5. */
export function IntakeProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<IntakeDraft>(EMPTY_DRAFT);

  const update = useCallback((changes: Partial<IntakeDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  }, []);
  const reset = useCallback(() => setDraft(EMPTY_DRAFT), []);

  const value = useMemo(() => ({ draft, update, reset }), [draft, update, reset]);
  return <IntakeContext.Provider value={value}>{children}</IntakeContext.Provider>;
}

export function useIntake(): IntakeContextValue {
  const value = useContext(IntakeContext);
  if (!value) {
    throw new Error("useIntake must be used within IntakeProvider");
  }
  return value;
}
