import { MAIL_DAYS, resolveDeadline, type NoticeInfo } from "../resolveDeadline";
import type { DeadlineRule, Jurisdiction } from "../types";

import { building, day, rules, withExtraRules } from "./helpers";

const NYC = ["us-ny-nyc", "us-ny", "us", "world"];
const TX = ["us-tx", "us", "world"];

const emailed = (iso: string): NoticeInfo => ({ sentAt: day(iso), deliveredBy: "email" });

const texas: Jurisdiction = { id: "us-tx", name: "Texas", level: "state", parent: "us", match: { stateGeoids: ["48"] } };
const texasRule: DeadlineRule = {
  jurisdiction: "us-tx",
  issues: "*",
  conditions: {},
  duration: 7,
  unit: "calendar_days",
  clockStarts: "notice_received",
  source: "https://example.org/tx-rule",
  lastVerified: "2026-12-09",
  fallback: false,
};
const txRules = withExtraRules({ jurisdictions: [texas], deadlineRules: [texasRule] });

describe("resolveDeadline — fallback rules", () => {
  it("gives 14 days for a routine repair and says it is a guideline", () => {
    const deadline = resolveDeadline(rules, NYC, [{ id: "mold", followUps: {} }], building(), emailed("2026-12-01"));
    expect(deadline?.dueAt).toEqual(day("2026-12-15"));
    expect(deadline?.isFallback).toBe(true);
    expect(deadline?.emergency).toBe(false);
  });

  it("gives 24 hours for an emergency (no heat in December)", () => {
    const deadline = resolveDeadline(rules, NYC, [{ id: "heat", followUps: {} }], building(), emailed("2026-12-01"));
    expect(deadline?.dueAt).toEqual(day("2026-12-02"));
    expect(deadline?.emergency).toBe(true);
  });

  it("uses the earliest deadline across issues and names that issue", () => {
    const deadline = resolveDeadline(
      rules,
      NYC,
      [
        { id: "mold", followUps: {} },
        { id: "heat", followUps: {} },
      ],
      building(),
      emailed("2026-12-01"),
    );
    expect(deadline?.issue).toBe("heat");
    expect(deadline?.dueAt).toEqual(day("2026-12-02"));
  });

  it("returns a date in the past when the notice was sent long ago", () => {
    const deadline = resolveDeadline(rules, NYC, [{ id: "mold", followUps: {} }], building(), emailed("2026-01-01"));
    expect(deadline!.dueAt.getTime()).toBeLessThan(day("2026-12-10").getTime());
  });
});

describe("resolveDeadline — place rules", () => {
  it("prefers the state's rule over the world fallback", () => {
    const deadline = resolveDeadline(txRules, TX, [{ id: "mold", followUps: {} }], building(), emailed("2026-12-01"));
    expect(deadline?.dueAt).toEqual(day("2026-12-08"));
    expect(deadline?.isFallback).toBe(false);
    expect(deadline?.source).toBe("https://example.org/tx-rule");
  });

  it("adds mailing days when the clock starts on receipt of a mailed letter", () => {
    const notice: NoticeInfo = { sentAt: day("2026-12-01"), deliveredBy: "mail" };
    const deadline = resolveDeadline(txRules, TX, [{ id: "mold", followUps: {} }], building(), notice);
    expect(deadline?.dueAt).toEqual(day(`2026-12-${String(8 + MAIL_DAYS).padStart(2, "0")}`));
  });

  it("uses the actual receipt date when the renter has it", () => {
    const notice: NoticeInfo = { sentAt: day("2026-12-01"), receivedAt: day("2026-12-03"), deliveredBy: "mail" };
    const deadline = resolveDeadline(txRules, TX, [{ id: "mold", followUps: {} }], building(), notice);
    expect(deadline?.dueAt).toEqual(day("2026-12-10"));
  });

  it("counts business days, skipping weekends", () => {
    const bundle = withExtraRules({
      jurisdictions: [texas],
      deadlineRules: [{ ...texasRule, duration: 5, unit: "business_days", clockStarts: "notice_sent" }],
    });
    // Friday Dec 4, 2026 + 5 business days = Friday Dec 11.
    const deadline = resolveDeadline(bundle, TX, [{ id: "mold", followUps: {} }], building(), emailed("2026-12-04"));
    expect(deadline?.dueAt).toEqual(day("2026-12-11"));
  });

  it("ignores a place rule that depends on a building fact the renter didn't know", () => {
    const bundle = withExtraRules({
      jurisdictions: [texas],
      deadlineRules: [{ ...texasRule, conditions: { minUnits: 3 } }],
    });
    const deadline = resolveDeadline(
      bundle,
      TX,
      [{ id: "mold", followUps: {} }],
      building({ units: null }),
      emailed("2026-12-01"),
    );
    expect(deadline?.isFallback).toBe(true);
  });
});
