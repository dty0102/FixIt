import { getBundledRules } from "@/features/routing";

import {
  answerFollowUp,
  callEmergencyServices,
  fromIsoDate,
  isBuildingComplete,
  isIssuesComplete,
  isLandlordComplete,
  summarizeIntake,
  toggleIssue,
  toIsoDate,
  unansweredFollowUps,
  urgentIssues,
} from "../logic";
import { EMPTY_DRAFT, type IntakeDraft } from "../types";

const rules = getBundledRules();

const jerseyCity: IntakeDraft["address"] = {
  line: "280 Grove St, Jersey City, NJ 07302",
  street: "280 Grove St",
  city: "Jersey City",
  state: "NJ",
  zip: "07302",
  geo: { stateGeoid: "34", countyGeoid: "34017", countySubGeoid: "3401736000" },
};

function draft(changes: Partial<IntakeDraft>): IntakeDraft {
  return { ...EMPTY_DRAFT, address: jerseyCity, units: 3, ownerOccupied: false, subsidy: "none", ...changes };
}

describe("dates", () => {
  it("round-trips local dates", () => {
    expect(toIsoDate(fromIsoDate("2026-12-01"))).toBe("2026-12-01");
  });
});

describe("screen completeness", () => {
  it("treats 'not sure' as an answer on the building screen", () => {
    expect(isBuildingComplete(EMPTY_DRAFT)).toBe(false);
    expect(isBuildingComplete(draft({ units: null, ownerOccupied: null, subsidy: "unknown" }))).toBe(true);
  });

  it("needs every follow-up answered before continuing", () => {
    let issues = toggleIssue([], "heat");
    issues = toggleIssue(issues, "mold");
    expect(unansweredFollowUps(rules, issues)).toEqual([{ issue: "heat", followUp: "heat_level" }]);
    expect(isIssuesComplete(rules, draft({ issues }))).toBe(false);
    issues = answerFollowUp(issues, "heat", "heat_level", "none");
    expect(isIssuesComplete(rules, draft({ issues }))).toBe(true);
  });

  it("toggles issues off again", () => {
    expect(toggleIssue(toggleIssue([], "mold"), "mold")).toEqual([]);
  });

  it("needs a date and method for written notice", () => {
    expect(isLandlordComplete(draft({ landlord: { status: "none" } }))).toBe(true);
    expect(isLandlordComplete(draft({ landlord: { status: "written" } }))).toBe(false);
    expect(isLandlordComplete(draft({ landlord: { status: "written", noticeDate: "2026-12-01", method: "email" } }))).toBe(true);
  });
});

describe("emergencies", () => {
  it("sends a gas smell to emergency services", () => {
    const issues = answerFollowUp(toggleIssue([], "gas"), "gas", "gas_problem", "smell_gas");
    expect(callEmergencyServices(rules, draft({ issues }))).toBe(true);
  });

  it("lists issues that shorten the landlord's deadline", () => {
    const issues = answerFollowUp(toggleIssue(toggleIssue([], "heat"), "mold"), "heat", "heat_level", "none");
    expect(urgentIssues(rules, draft({ issues }), fromIsoDate("2026-12-10"))).toEqual(["heat"]);
    expect(urgentIssues(rules, draft({ issues }), fromIsoDate("2027-07-10"))).toEqual([]);
  });
});

describe("summarizeIntake", () => {
  const mold = toggleIssue([], "mold");

  it("routes and asks for a letter when the landlord wasn't told in writing", () => {
    const summary = summarizeIntake(rules, draft({ issues: mold, landlord: { status: "verbal" } }), fromIsoDate("2026-12-10"));
    expect(summary.nextStep).toBe("letter");
    expect(summary.deadline).toBeUndefined();
    expect(summary.routing.matches[0].channel.id).toBe("nj-dca-bhi");
  });

  it("waits when written notice was given and the deadline hasn't passed", () => {
    const summary = summarizeIntake(
      rules,
      draft({ issues: mold, landlord: { status: "written", noticeDate: "2026-12-05", method: "email" } }),
      fromIsoDate("2026-12-10"),
    );
    expect(summary.nextStep).toBe("wait");
    expect(toIsoDate(summary.deadline!.dueAt)).toBe("2026-12-19");
  });

  it("goes straight to filing when the deadline has passed", () => {
    const summary = summarizeIntake(
      rules,
      draft({ issues: mold, landlord: { status: "written", noticeDate: "2026-11-01", method: "email" } }),
      fromIsoDate("2026-12-10"),
    );
    expect(summary.nextStep).toBe("file");
    expect(summary.deadlinePassed).toBe(true);
  });

  it("gives general advice for an unchecked address", () => {
    const summary = summarizeIntake(rules, draft({ address: { ...jerseyCity!, geo: null }, issues: mold, landlord: { status: "none" } }), new Date());
    expect(summary.chain).toEqual(["world"]);
    expect(summary.routing.matches).toEqual([]);
  });
});
