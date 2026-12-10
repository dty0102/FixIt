import {
  buildJurisdictionChain,
  isIssueEmergency,
  needsEmergencyServices,
  resolveChannels,
  resolveDeadline,
  type BuildingFacts,
  type Deadline,
  type IssueId,
  type RoutingResult,
  type RulesBundle,
  type SelectedIssue,
} from "@/features/routing";

import type { IntakeDraft, NoticeMethod } from "./types";

/** Local date as YYYY-MM-DD. */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** YYYY-MM-DD as a local date at noon, so day arithmetic is safe across time zones. */
export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

export function chainFor(bundle: RulesBundle, draft: IntakeDraft): string[] {
  return buildJurisdictionChain(bundle, draft.address?.geo ?? null);
}

export function isInPlace(bundle: RulesBundle, draft: IntakeDraft, jurisdictionId: string): boolean {
  return chainFor(bundle, draft).includes(jurisdictionId);
}

export function buildingFacts(draft: IntakeDraft): BuildingFacts {
  return {
    units: draft.units ?? null,
    ownerOccupied: draft.ownerOccupied ?? null,
    subsidy: draft.subsidy ?? "unknown",
  };
}

export function isBuildingComplete(draft: IntakeDraft): boolean {
  return draft.units !== undefined && draft.ownerOccupied !== undefined && draft.subsidy !== undefined;
}

/** Follow-up questions for the selected issues that still need an answer. */
export function unansweredFollowUps(bundle: RulesBundle, issues: SelectedIssue[]): { issue: IssueId; followUp: string }[] {
  return issues.flatMap((selected) => {
    const issue = bundle.issues.find((i) => i.id === selected.id);
    return (issue?.followUps ?? [])
      .filter((f) => !selected.followUps[f.id])
      .map((f) => ({ issue: selected.id, followUp: f.id }));
  });
}

export function isIssuesComplete(bundle: RulesBundle, draft: IntakeDraft): boolean {
  return draft.issues.length > 0 && unansweredFollowUps(bundle, draft.issues).length === 0;
}

export function toggleIssue(issues: SelectedIssue[], id: IssueId): SelectedIssue[] {
  return issues.some((i) => i.id === id) ? issues.filter((i) => i.id !== id) : [...issues, { id, followUps: {} }];
}

export function answerFollowUp(
  issues: SelectedIssue[],
  id: IssueId,
  followUpId: string,
  optionId: string,
): SelectedIssue[] {
  return issues.map((i) => (i.id === id ? { ...i, followUps: { ...i.followUps, [followUpId]: optionId } } : i));
}

export function callEmergencyServices(bundle: RulesBundle, draft: IntakeDraft): boolean {
  return needsEmergencyServices(bundle, draft.issues);
}

/** Issues that count as emergencies today, so the landlord's deadline is shorter. */
export function urgentIssues(bundle: RulesBundle, draft: IntakeDraft, today: Date): IssueId[] {
  const chain = chainFor(bundle, draft);
  return draft.issues.filter((i) => isIssueEmergency(bundle, chain, i, today)).map((i) => i.id);
}

export function isLandlordComplete(draft: IntakeDraft): boolean {
  const { status, noticeDate, method } = draft.landlord;
  if (status === undefined) {
    return false;
  }
  return status !== "written" || (Boolean(noticeDate) && Boolean(method));
}

function deliveredBy(method: NoticeMethod | undefined): "email" | "mail" | "hand" | "other" {
  return method ?? "other";
}

export type IntakeSummary = {
  chain: string[];
  routing: RoutingResult;
  /** Only when the renter already wrote to the landlord; otherwise the letter sets the date. */
  deadline?: Deadline;
  deadlinePassed: boolean;
  /** "letter" = write the repair letter next; "wait" = save the case and wait; "file" = deadline passed. */
  nextStep: "letter" | "wait" | "file";
};

export function summarizeIntake(bundle: RulesBundle, draft: IntakeDraft, now: Date): IntakeSummary {
  const chain = chainFor(bundle, draft);
  const building = buildingFacts(draft);
  const routing = resolveChannels(
    bundle,
    chain,
    draft.issues.map((i) => i.id),
    building,
  );

  if (draft.landlord.status !== "written" || !draft.landlord.noticeDate) {
    return { chain, routing, deadlinePassed: false, nextStep: "letter" };
  }

  const deadline = resolveDeadline(bundle, chain, draft.issues, building, {
    sentAt: fromIsoDate(draft.landlord.noticeDate),
    deliveredBy: deliveredBy(draft.landlord.method),
  });
  const deadlinePassed = deadline ? deadline.dueAt.getTime() <= now.getTime() : false;
  return { chain, routing, deadline, deadlinePassed, nextStep: deadlinePassed ? "file" : "wait" };
}
