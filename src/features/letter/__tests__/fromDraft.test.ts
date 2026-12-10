import { answerFollowUp, toggleIssue } from "@/features/intake/logic";
import { EMPTY_DRAFT, type IntakeDraft } from "@/features/intake/types";
import { getBundledRules } from "@/features/routing";

import { letterInputFromDraft } from "../fromDraft";

const rules = getBundledRules();
const today = new Date(2026, 11, 10, 12);

function draft(changes: Partial<IntakeDraft>): IntakeDraft {
  return {
    ...EMPTY_DRAFT,
    address: {
      line: "280 Grove St, Jersey City, NJ 07302",
      street: "280 Grove St",
      city: "Jersey City",
      state: "NJ",
      zip: "07302",
      unit: "4B",
      geo: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401736000" },
    },
    units: 3,
    ownerOccupied: false,
    subsidy: "none",
    renter: { name: "Alex Rivera", phone: "", email: "" },
    ...changes,
  };
}

describe("letterInputFromDraft", () => {
  const issues = answerFollowUp(toggleIssue(toggleIssue([], "heat"), "mold"), "heat", "heat_level", "none");

  it("uses English issue names and follow-up details, and marks urgent ones", () => {
    const input = letterInputFromDraft(rules, draft({ issues }), today);
    expect(input.issues).toEqual([
      { label: "Heat", detail: "No heat at all", urgent: true },
      { label: "Mold", detail: undefined, urgent: false },
    ]);
  });

  it("asks for 24 hours for urgent issues and 14 days for the rest", () => {
    const input = letterInputFromDraft(rules, draft({ issues }), today);
    expect(input.urgentDeadline).toEqual({ duration: "24 hours", dueDate: "December 11, 2026" });
    expect(input.routineDeadline).toEqual({ duration: "14 days", dueDate: "December 24, 2026" });
  });

  it("names a real agency but not a 'call your town hall' card", () => {
    expect(letterInputFromDraft(rules, draft({ issues: toggleIssue([], "mold") }), today).agency).toBe(
      "NJ Department of Community Affairs, Bureau of Housing Inspection",
    );
    // Heat in Jersey City routes first to the board of health, which we don't have yet.
    expect(letterInputFromDraft(rules, draft({ issues }), today).agency).toBeUndefined();
  });

  it("leaves yes/no follow-up answers out of the letter", () => {
    const lead = answerFollowUp(toggleIssue([], "lead_paint"), "lead_paint", "child_under_6", "yes");
    expect(letterInputFromDraft(rules, draft({ issues: lead }), today).issues[0].detail).toBeUndefined();
  });
});
