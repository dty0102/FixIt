import type { ConfirmedAddress } from "@/features/address";
import type { NoticeMethod } from "@/features/intake/types";
import type { BuildingFacts, IssueId, SelectedIssue, SubmitType } from "@/features/routing";

/** Stored status. "due" is never stored: it is a waiting case whose deadline has passed (see displayStatus). */
export type StoredStatus = "waiting" | "filing" | "filed" | "fixed";
export type CaseStatus = StoredStatus | "due";

/** A repair request saved on the phone once the landlord has written notice (design §5.2). */
export type Case = {
  id: string;
  createdAt: string;
  updatedAt: string;
  /** The rules bundle version used to route it. */
  rulesVersion: string;
  address: ConfirmedAddress;
  /** Most to least specific jurisdiction ids. */
  jurisdictionChain: string[];
  building: BuildingFacts;
  issues: SelectedIssue[];
  description: string;
  /** Free text from the letter screen, e.g. "in early November". */
  problemStarted?: string;
  /** File URIs in the case folder (or the picker URIs on web). */
  photos: string[];
  renter: { name: string; phone: string; email: string };
  landlordContact: { name: string; email: string };
  notice: {
    method: NoticeMethod;
    /** YYYY-MM-DD */
    sentOn: string;
    /** How the app's letter went out; absent when the renter wrote on their own (screen 5). */
    deliveredBy?: "email" | "print" | "other";
    letterPdf?: string;
    proofPhotos: string[];
    noProof: boolean;
  };
  deadline: {
    /** ISO timestamp */
    dueAt: string;
    issue: IssueId;
    emergency: boolean;
    isFallback: boolean;
    source: string | null;
    ruleJurisdiction: string;
  };
  status: StoredStatus;
  reminderId?: string;
  /** YYYY-MM-DD */
  fixedOn?: string;
  filings: Filing[];
};

/** "I filed it". Channel and reference are optional (filed another way; cases saved before M6). */
export type Filing = {
  /** YYYY-MM-DD */
  filedOn: string;
  channelId?: string;
  submitType?: SubmitType;
  /** Complaint or reference number the agency gave. */
  reference?: string;
};
