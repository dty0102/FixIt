import { EMPTY_DRAFT, type IntakeDraft } from "@/features/intake/types";

export const jerseyCity: NonNullable<IntakeDraft["address"]> = {
  line: "280 Grove St, Jersey City, NJ 07302",
  street: "280 Grove St",
  city: "Jersey City",
  state: "NJ",
  zip: "07302",
  unit: "Apt 4B",
  geo: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401736000" },
};

/** A Jersey City intake where the landlord was emailed about mold on Dec 1, 2026 (14-day guideline). */
export function sentDraft(changes: Partial<IntakeDraft> = {}): IntakeDraft {
  return {
    ...EMPTY_DRAFT,
    address: jerseyCity,
    units: 3,
    ownerOccupied: false,
    subsidy: "none",
    issues: [{ id: "mold", followUps: {} }],
    photos: ["file:///cache/a.jpg"],
    renter: { name: "Maria Lopez", phone: "201-555-0142", email: "" },
    landlordContact: { name: "Grove Street Management LLC", email: "" },
    problemStarted: "in early November",
    landlord: { status: "written", noticeDate: "2026-12-01", method: "email" },
    letter: { sent: true, deliveredBy: "email", pdfUri: "file:///cache/letter.pdf", proofPhotos: [], noProof: false },
    ...changes,
  };
}
