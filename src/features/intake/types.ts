import type { ConfirmedAddress } from "@/features/address";
import type { SelectedIssue, Subsidy } from "@/features/routing";

export type LandlordStatus = "written" | "verbal" | "none";
export type NoticeMethod = "email" | "mail" | "hand" | "other";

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
  /** Picker URIs; copied into the case folder when the case is saved (milestone 5). */
  photos: string[];
  landlord: {
    status: LandlordStatus | undefined;
    /** YYYY-MM-DD, for written notice. */
    noticeDate?: string;
    method?: NoticeMethod;
  };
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
};
