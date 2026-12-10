import { buildingFacts, chainFor, summarizeIntake, urgentIssues } from "@/features/intake/logic";
import type { IntakeDraft } from "@/features/intake/types";
import {
  localize,
  resolveDeadline,
  type DeadlineRule,
  type RulesBundle,
  type SelectedIssue,
} from "@/features/routing";

import { formatLetterDate } from "./content";
import type { LetterInput } from "./types";

function durationWords(rule: DeadlineRule): string {
  const n = rule.duration;
  switch (rule.unit) {
    case "hours":
      return `${n} ${n === 1 ? "hour" : "hours"}`;
    case "calendar_days":
      return `${n} ${n === 1 ? "day" : "days"}`;
    case "business_days":
      return `${n} business ${n === 1 ? "day" : "days"}`;
  }
}

/** The earliest deadline among these issues, if the letter were delivered today. */
function requestedDeadline(bundle: RulesBundle, draft: IntakeDraft, issues: SelectedIssue[], today: Date) {
  if (issues.length === 0) {
    return undefined;
  }
  const deadline = resolveDeadline(bundle, chainFor(bundle, draft), issues, buildingFacts(draft), {
    sentAt: today,
    deliveredBy: "hand",
  });
  return deadline ? { duration: durationWords(deadline.rule), dueDate: formatLetterDate(deadline.dueAt) } : undefined;
}

/** Turns intake answers into letter input. Issue names are always English (the letter's language). */
export function letterInputFromDraft(bundle: RulesBundle, draft: IntakeDraft, today: Date): LetterInput {
  const urgent = new Set(urgentIssues(bundle, draft, today));
  const routing = summarizeIntake(bundle, draft, today).routing;
  const primary = routing.matches[0]?.channel;

  const issues = draft.issues.map((selected) => {
    const issue = bundle.issues.find((i) => i.id === selected.id);
    const details = (issue?.followUps ?? []).flatMap((f) => {
      const option = f.options.find((o) => o.id === selected.followUps[f.id]);
      // Yes/no answers ("Does a child under 6 live here?") read badly alone; keep the questions out.
      return option && !["yes", "no"].includes(option.id) ? [localize(option.label, "en")] : [];
    });
    return {
      label: issue ? localize(issue.label, "en") : selected.id,
      detail: details.join("; ") || undefined,
      urgent: urgent.has(selected.id),
    };
  });

  return {
    date: today,
    renter: {
      name: draft.renter.name,
      phone: draft.renter.phone || undefined,
      email: draft.renter.email || undefined,
    },
    landlord: { name: draft.landlordContact.name || undefined },
    addressLine: draft.address?.line ?? "",
    unit: draft.address?.unit,
    issues,
    description: draft.description || undefined,
    problemStarted: draft.problemStarted || undefined,
    photoCount: draft.photos.length,
    urgentDeadline: requestedDeadline(bundle, draft, draft.issues.filter((i) => urgent.has(i.id)), today),
    routineDeadline: requestedDeadline(bundle, draft, draft.issues.filter((i) => !urgent.has(i.id)), today),
    // Only name an agency the renter can actually reach; placeholders and "town hall" stay generic.
    agency: primary && !primary.placeholder && primary.id !== "town-hall-generic" ? primary.agency : undefined,
  };
}
