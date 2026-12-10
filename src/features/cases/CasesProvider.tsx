import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import type { IntakeDraft } from "@/features/intake/types";
import { caseUrl, reminderContent } from "@/features/reminders/content";
import { cancelReminder, ensureReminderPermission, scheduleReminder } from "@/features/reminders/reminders";
import { useRules } from "@/features/rules/RulesProvider";

import { deleteCaseFiles, storeCaseFiles } from "./files";
import { caseFromDraft, newCaseId } from "./logic";
import { deleteCase, loadCases, saveCase } from "./store";
import type { Case } from "./types";

type SaveResult = { item: Case; reminderScheduled: boolean } | null;

type CasesContextValue = {
  cases: Case[];
  /** false until saved cases have been read from storage. */
  loaded: boolean;
  getCase: (id: string) => Case | undefined;
  /** Saves the finished intake as a case, copies its files and schedules the deadline reminder. */
  addCaseFromDraft: (draft: IntakeDraft) => Promise<SaveResult>;
  /** Saves a changed case. A case that is fixed or filed no longer needs its reminder. */
  updateCase: (item: Case) => Promise<void>;
  removeCase: (id: string) => Promise<void>;
  /** Deletes every case, its files and its reminder. */
  removeAllCases: () => Promise<void>;
};

const CasesContext = createContext<CasesContextValue | null>(null);

export function CasesProvider({ children }: { children: ReactNode }) {
  const { t, i18n } = useTranslation();
  const { bundle } = useRules();
  const [cases, setCases] = useState<Case[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    loadCases()
      .catch(() => [])
      .then((stored) => {
        if (active) {
          setCases(stored);
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const put = useCallback(async (item: Case) => {
    await saveCase(item);
    setCases((current) => [...current.filter((c) => c.id !== item.id), item]);
  }, []);

  const addCaseFromDraft = useCallback(
    async (draft: IntakeDraft): Promise<SaveResult> => {
      const now = new Date();
      const created = caseFromDraft(bundle, draft, now, newCaseId(now));
      if (!created) {
        return null;
      }
      const files = await storeCaseFiles(created.id, {
        photos: created.photos,
        proofPhotos: created.notice.proofPhotos,
        letterPdf: created.notice.letterPdf,
      });
      let item: Case = {
        ...created,
        photos: files.photos,
        notice: { ...created.notice, proofPhotos: files.proofPhotos, letterPdf: files.letterPdf },
      };

      const dueAt = new Date(item.deadline.dueAt);
      let reminderScheduled = false;
      if (dueAt.getTime() > now.getTime() && (await ensureReminderPermission(t("reminder.channelName")))) {
        const reminderId = await scheduleReminder(
          dueAt,
          reminderContent(t, item, bundle, i18n.language),
          caseUrl(item.id),
        );
        item = { ...item, reminderId };
        reminderScheduled = reminderId !== undefined;
      }

      await put(item);
      return { item, reminderScheduled };
    },
    [bundle, i18n.language, put, t],
  );

  const updateCase = useCallback(
    async (item: Case) => {
      let next = item;
      if ((item.status === "fixed" || item.status === "filed") && item.reminderId) {
        await cancelReminder(item.reminderId);
        next = { ...item, reminderId: undefined };
      }
      await put(next);
    },
    [put],
  );

  const removeCase = useCallback(
    async (id: string) => {
      await cancelReminder(cases.find((c) => c.id === id)?.reminderId);
      deleteCaseFiles(id);
      await deleteCase(id);
      setCases((current) => current.filter((c) => c.id !== id));
    },
    [cases],
  );

  const removeAllCases = useCallback(async () => {
    for (const item of cases) {
      await cancelReminder(item.reminderId);
      deleteCaseFiles(item.id);
      await deleteCase(item.id);
    }
    setCases([]);
  }, [cases]);

  const getCase = useCallback((id: string) => cases.find((c) => c.id === id), [cases]);

  const value = useMemo(
    () => ({ cases, loaded, getCase, addCaseFromDraft, updateCase, removeCase, removeAllCases }),
    [cases, loaded, getCase, addCaseFromDraft, updateCase, removeCase, removeAllCases],
  );
  return <CasesContext.Provider value={value}>{children}</CasesContext.Provider>;
}

export function useCases(): CasesContextValue {
  const value = useContext(CasesContext);
  if (!value) {
    throw new Error("useCases must be used within CasesProvider");
  }
  return value;
}
