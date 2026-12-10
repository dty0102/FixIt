import { checkBuildingConditions, issueMatches } from "./conditions";
import { isIssueEmergency, type SelectedIssue } from "./emergency";
import type { BuildingFacts, DeadlineRule, IssueId, RulesBundle } from "./types";

/** Days added for a mailed letter when a rule counts from receipt and the receipt date is unknown. */
export const MAIL_DAYS = 5;

export type NoticeInfo = {
  /** When the renter sent or handed over the written notice. */
  sentAt: Date;
  /** When the landlord received it, if known (e.g. signed copy or return receipt). */
  receivedAt?: Date;
  deliveredBy: "email" | "mail" | "hand" | "other";
};

export type Deadline = {
  dueAt: Date;
  /** The issue whose deadline comes first; reminders name it. */
  issue: IssueId;
  emergency: boolean;
  rule: DeadlineRule;
  /** true = a common guideline; false = the rule of the renter's place. */
  isFallback: boolean;
  source: string | null;
};

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** Adds weekdays, skipping Saturday and Sunday. Holidays are out of scope for v1. */
function addBusinessDays(date: Date, days: number): Date {
  const result = new Date(date);
  let remaining = days;
  while (remaining > 0) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return result;
}

function clockStart(rule: DeadlineRule, notice: NoticeInfo): Date {
  if (rule.clockStarts === "notice_sent") {
    return notice.sentAt;
  }
  if (notice.receivedAt) {
    return notice.receivedAt;
  }
  return notice.deliveredBy === "mail" ? addDays(notice.sentAt, MAIL_DAYS) : notice.sentAt;
}

export function computeDueAt(rule: DeadlineRule, notice: NoticeInfo): Date {
  const start = clockStart(rule, notice);
  switch (rule.unit) {
    case "hours":
      return new Date(start.getTime() + rule.duration * 60 * 60 * 1000);
    case "calendar_days":
      return addDays(start, rule.duration);
    case "business_days":
      return addBusinessDays(start, rule.duration);
  }
}

function findRule(
  bundle: RulesBundle,
  chain: string[],
  issue: IssueId,
  emergency: boolean,
  building: BuildingFacts,
): DeadlineRule | undefined {
  for (const jurisdiction of chain) {
    const rule = bundle.deadlineRules.find((r) => {
      if (r.jurisdiction !== jurisdiction || !issueMatches(r.issues, issue)) {
        return false;
      }
      if (r.conditions.emergency !== undefined && r.conditions.emergency !== emergency) {
        return false;
      }
      // A deadline must be certain: a rule that depends on an unknown fact doesn't apply.
      const result = checkBuildingConditions(r.conditions, building);
      return result.match && result.uncertain.length === 0;
    });
    if (rule) {
      return rule;
    }
  }
  return undefined;
}

/**
 * The landlord's deadline (docs/system-design.md §6.2): the most specific place
 * with a matching rule wins, per issue, and the earliest due date across issues wins.
 * Returns undefined only if the bundle lacks the "world" fallback rules.
 */
export function resolveDeadline(
  bundle: RulesBundle,
  chain: string[],
  issues: SelectedIssue[],
  building: BuildingFacts,
  notice: NoticeInfo,
): Deadline | undefined {
  let best: Deadline | undefined;

  for (const selected of issues) {
    const emergency = isIssueEmergency(bundle, chain, selected, notice.sentAt);
    const rule = findRule(bundle, chain, selected.id, emergency, building);
    if (!rule) {
      continue;
    }
    const dueAt = computeDueAt(rule, notice);
    if (!best || dueAt < best.dueAt) {
      best = {
        dueAt,
        issue: selected.id,
        emergency,
        rule,
        isFallback: rule.fallback,
        source: rule.source,
      };
    }
  }

  return best;
}
