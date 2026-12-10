import type { TFunction } from "i18next";

import type { Case } from "@/features/cases/types";
import { localize, type RulesBundle } from "@/features/routing";
import { formatDate } from "@/shared/format";

export type ReminderContent = { title: string; body: string };

/** The deadline reminder, in the app's language at the time it is scheduled. */
export function reminderContent(t: TFunction, item: Case, bundle: RulesBundle, language: string): ReminderContent {
  const issue = bundle.issues.find((i) => i.id === item.deadline.issue);
  const issueLabel = issue ? localize(issue.label, language) : item.deadline.issue;
  return {
    title: t("reminder.title"),
    body: t(item.deadline.isFallback ? "reminder.bodyGuideline" : "reminder.bodyLegal", {
      issue: issueLabel,
      date: formatDate(new Date(item.deadline.dueAt), language),
    }),
  };
}

/** The route a reminder opens. */
export const caseUrl = (id: string) => `/case/${id}`;
