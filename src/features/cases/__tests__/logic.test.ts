import { getBundledRules } from "@/features/routing";

import {
  caseFromDraft,
  displayStatus,
  markFiled,
  markFixed,
  newCaseId,
  sortCases,
  startFiling,
  stopFiling,
} from "../logic";
import type { Case } from "../types";
import { sentDraft } from "./fixtures";

const rules = getBundledRules();
const savedAt = new Date(2026, 11, 2, 9, 0);

function saved(changes: Partial<Case> = {}): Case {
  const item = caseFromDraft(rules, sentDraft(), savedAt, "case-1");
  if (!item) {
    throw new Error("expected a case");
  }
  return { ...item, ...changes };
}

describe("caseFromDraft", () => {
  it("copies the intake, notice and deadline into a waiting case", () => {
    const item = saved();
    expect(item.status).toBe("waiting");
    expect(item.rulesVersion).toBe(rules.version);
    expect(item.jurisdictionChain[0]).toBe("us-nj-jersey-city");
    expect(item.notice).toMatchObject({
      method: "email",
      sentOn: "2026-12-01",
      deliveredBy: "email",
      letterPdf: "file:///cache/letter.pdf",
      noProof: false,
    });
    expect(item.deadline).toMatchObject({ issue: "mold", emergency: false, isFallback: true });
    expect(new Date(item.deadline.dueAt).getDate()).toBe(15);
    expect(item.photos).toEqual(["file:///cache/a.jpg"]);
    expect(item.problemStarted).toBe("in early November");
  });

  it("needs written notice first", () => {
    expect(caseFromDraft(rules, sentDraft({ landlord: { status: "none" } }), savedAt, "x")).toBeNull();
  });

  it("leaves the letter out when the renter wrote on their own", () => {
    const item = caseFromDraft(
      rules,
      sentDraft({ letter: { sent: false, proofPhotos: [], noProof: false } }),
      savedAt,
      "x",
    );
    expect(item?.notice.deliveredBy).toBeUndefined();
    expect(item?.notice.letterPdf).toBeUndefined();
  });
});

describe("status", () => {
  it("shows a waiting case as due once the deadline arrives", () => {
    const item = saved();
    const dueAt = new Date(item.deadline.dueAt);
    expect(displayStatus(item, new Date(dueAt.getTime() - 1))).toBe("waiting");
    expect(displayStatus(item, dueAt)).toBe("due");
  });

  it("moves through filing to filed, or back", () => {
    const now = new Date(2026, 11, 20);
    const filing = startFiling(saved(), now);
    expect(displayStatus(filing, now)).toBe("filing");
    expect(displayStatus(stopFiling(filing, now), now)).toBe("due");
    const filed = markFiled(filing, now);
    expect(filed.status).toBe("filed");
    expect(filed.filings).toEqual([{ filedOn: "2026-12-20" }]);
    expect(filed.updatedAt).toBe(now.toISOString());
  });

  it("records the office and reference number", () => {
    const now = new Date(2026, 11, 20);
    const filed = markFiled(startFiling(saved(), now), now, {
      channelId: "nj-dca-bhi",
      submitType: "email",
      reference: "  BHI-1234 ",
    });
    expect(filed.filings).toEqual([
      { filedOn: "2026-12-20", channelId: "nj-dca-bhi", submitType: "email", reference: "BHI-1234" },
    ]);
  });

  it("records when it was fixed", () => {
    expect(markFixed(saved(), new Date(2026, 11, 9))).toMatchObject({ status: "fixed", fixedOn: "2026-12-09" });
  });
});

describe("sortCases", () => {
  it("puts due cases first and fixed ones last", () => {
    const now = new Date(2026, 11, 20);
    const due = saved({ id: "due" });
    const fixed = saved({ id: "fixed", status: "fixed" });
    const waiting = saved({ id: "waiting", deadline: { ...saved().deadline, dueAt: "2027-01-05T12:00:00.000Z" } });
    const filing = saved({ id: "filing", status: "filing" });
    expect(sortCases([fixed, waiting, filing, due], now).map((c) => c.id)).toEqual([
      "due",
      "filing",
      "waiting",
      "fixed",
    ]);
  });
});

it("makes distinct ids", () => {
  expect(newCaseId()).not.toBe(newCaseId());
});
