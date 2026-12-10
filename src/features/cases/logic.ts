import { buildingFacts, summarizeIntake, toIsoDate } from "@/features/intake/logic";
import type { IntakeDraft } from "@/features/intake/types";
import type { RulesBundle } from "@/features/routing";

import type { Case, CaseStatus, Filing } from "./types";

export function newCaseId(now: Date = new Date()): string {
  return `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Builds a case from a finished intake. Returns null until the landlord has written notice
 * (there is no deadline before that) or without a confirmed address.
 */
export function caseFromDraft(bundle: RulesBundle, draft: IntakeDraft, now: Date, id: string): Case | null {
  const summary = summarizeIntake(bundle, draft, now);
  const { deadline } = summary;
  const { noticeDate, method } = draft.landlord;
  if (!deadline || !draft.address || !noticeDate || !method) {
    return null;
  }
  const timestamp = now.toISOString();
  return {
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
    rulesVersion: bundle.version,
    address: draft.address,
    jurisdictionChain: summary.chain,
    building: buildingFacts(draft),
    issues: draft.issues,
    description: draft.description,
    problemStarted: draft.problemStarted.trim() || undefined,
    photos: draft.photos,
    renter: draft.renter,
    landlordContact: draft.landlordContact,
    notice: {
      method,
      sentOn: noticeDate,
      deliveredBy: draft.letter.sent ? draft.letter.deliveredBy : undefined,
      letterPdf: draft.letter.sent ? draft.letter.pdfUri : undefined,
      proofPhotos: draft.letter.proofPhotos,
      noProof: draft.letter.sent && draft.letter.noProof,
    },
    deadline: {
      dueAt: deadline.dueAt.toISOString(),
      issue: deadline.issue,
      emergency: deadline.emergency,
      isFallback: deadline.isFallback,
      source: deadline.source,
      ruleJurisdiction: deadline.rule.jurisdiction,
    },
    status: "waiting",
    filings: [],
  };
}

export function isDue(item: Case, now: Date): boolean {
  return now.getTime() >= new Date(item.deadline.dueAt).getTime();
}

/** Worked out when shown, so a missed or denied reminder never leaves a case stuck on "waiting". */
export function displayStatus(item: Case, now: Date): CaseStatus {
  return item.status === "waiting" && isDue(item, now) ? "due" : item.status;
}

function touch(item: Case, now: Date, changes: Partial<Case>): Case {
  return { ...item, ...changes, updatedAt: now.toISOString() };
}

export function markFixed(item: Case, now: Date): Case {
  return touch(item, now, { status: "fixed", fixedOn: toIsoDate(now) });
}

export function startFiling(item: Case, now: Date): Case {
  return touch(item, now, { status: "filing" });
}

/** Back out of filing: the case is waiting again, which shows as due once the deadline has passed. */
export function stopFiling(item: Case, now: Date): Case {
  return touch(item, now, { status: "waiting" });
}

export function markFiled(item: Case, now: Date, details: Omit<Filing, "filedOn"> = {}): Case {
  const filing: Filing = { filedOn: toIsoDate(now) };
  if (details.channelId) {
    filing.channelId = details.channelId;
    filing.submitType = details.submitType;
  }
  if (details.reference?.trim()) {
    filing.reference = details.reference.trim();
  }
  return touch(item, now, { status: "filed", filings: [...item.filings, filing] });
}

const ORDER: Record<CaseStatus, number> = { due: 0, filing: 1, waiting: 2, filed: 3, fixed: 4 };

/** Due first, then in progress, then waiting (soonest deadline first), then done. */
export function sortCases(cases: Case[], now: Date): Case[] {
  return [...cases].sort((a, b) => {
    const byStatus = ORDER[displayStatus(a, now)] - ORDER[displayStatus(b, now)];
    if (byStatus !== 0) {
      return byStatus;
    }
    return a.deadline.dueAt.localeCompare(b.deadline.dueAt) || b.createdAt.localeCompare(a.createdAt);
  });
}
