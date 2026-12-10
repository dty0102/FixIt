import type { GeoCodes } from "@/features/routing";

/** An address the renter picked or typed, with the Census codes the router needs. */
export type ConfirmedAddress = {
  /** One line for display and letters, e.g. "280 GROVE ST, JERSEY CITY, NJ, 07302". */
  line: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  unit?: string;
  latitude?: number;
  longitude?: number;
  /** null when the address couldn't be checked (offline or no match); routing then gives general advice. */
  geo: GeoCodes | null;
};

export type AddressCandidate = Omit<ConfirmedAddress, "unit">;
