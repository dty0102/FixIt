import type { ConfirmedAddress } from "@/features/address";
import type { SelectedIssue, Subsidy } from "@/features/routing";

export type LandlordStatus = "written" | "verbal" | "none";
export type NoticeMethod = "email" | "mail" | "hand" | "other";

/** The repair letter the app wrote and how it was delivered (milestone 4). */
export type LetterState = {
  /** Set once the renter confirms the letter went out. */
  sent: boolean;
  deliveredBy?: "email" | "print" | "other";
  /** Local file URI of the letter PDF. */
  pdfUri?: string;
  /** Signed copy, photo at the door, mail receipt, or a screenshot. */
  proofPhotos: string[];
  /** Printed or other delivery with no proof; the case is still saved, flagged. */
  noProof: boolean;
};

/**
 * Answers from intake screens 1–5, held in memory until the case is saved.
 * undefined = not answered yet; null / "unknown" = the renter chose "I'm not sure".
 */
export type IntakeDraft = {
  address: ConfirmedAddress | null;
  units: 1 | 2 | 3 | null | undefined;
  ownerOccupied: boolean | null | undefined;
  subsidy: Subsidy | undefined;
  issues: SelectedIssue[];
  description: string;
  /** Picker URIs; copied into the case folder when the case is saved (features/cases/files.ts). */
  photos: string[];
  landlord: {
    status: LandlordStatus | undefined;
    /** YYYY-MM-DD, for written notice. */
    noticeDate?: string;
    method?: NoticeMethod;
  };
  /** Collected on the letter screen. */
  renter: { name: string; phone: string; email: string };
  landlordContact: { name: string; email: string };
  /** Free text, e.g. "early November". */
  problemStarted: string;
  letter: LetterState;
};

export const EMPTY_DRAFT: IntakeDraft = {
  address: null,
  units: undefined,
  ownerOccupied: undefined,
  subsidy: undefined,
  issues: [],
  description: "",
  photos: [],
  landlord: { status: undefined },
  renter: { name: "", phone: "", email: "" },
  landlordContact: { name: "", email: "" },
  problemStarted: "",
  letter: { sent: false, proofPhotos: [], noProof: false },
};
