import { sentDraft } from "@/features/cases/__tests__/fixtures";
import { caseFromDraft } from "@/features/cases/logic";
import type { Case } from "@/features/cases/types";
import { getBundledRules } from "@/features/routing";
import { i18n, initLocalization } from "@/shared/localization";

import { callScript, caseRouting, complaintEmail, complaintFields, findCaseChannel, languageTip } from "../content";

const rules = getBundledRules();

function heatCase(): Case {
  const item = caseFromDraft(
    rules,
    sentDraft({
      issues: [
        { id: "heat", followUps: { heat_level: "none" } },
        { id: "mold", followUps: {} },
      ],
      photos: ["file:///a.jpg", "file:///b.jpg"],
    }),
    new Date(2026, 11, 2),
    "c1",
  );
  if (!item) {
    throw new Error("expected a case");
  }
  return item;
}

const channel = (id: string) => {
  const found = rules.channels.find((c) => c.id === id);
  if (!found) {
    throw new Error(id);
  }
  return found;
};

beforeAll(async () => {
  await initLocalization();
});

describe("complaintFields", () => {
  it("gives English values ready to paste, without empty ones", () => {
    const fields = complaintFields(rules, heatCase());
    const value = (id: string) => fields.find((f) => f.id === id)?.value;
    expect(value("address")).toBe("280 Grove St");
    expect(value("unit")).toBe("Apt 4B");
    expect(value("fullAddress")).toBe("280 Grove St, Apt 4B, Jersey City, NJ 07302");
    expect(value("problems")).toBe("Heat: no heat at all\nMold");
    expect(value("notice")).toBe("December 1, 2026, by email");
    expect(value("phone")).toBe("201-555-0142");
    expect(fields.some((f) => f.id === "email" || f.id === "description")).toBe(false);
    expect(fields.every((f) => f.labelKey.startsWith("handoffField."))).toBe(true);
  });
});

describe("complaintEmail", () => {
  it("writes to the agency in English with the notice and deadline", () => {
    const item = heatCase();
    const email = complaintEmail(rules, item, channel("nj-dca-bhi"));
    expect(email.to).toBe("BHIInspections@dca.nj.gov");
    expect(email.subject).toBe("Housing complaint: repairs not made, 280 Grove St, Apt 4B, Jersey City, NJ 07302");
    expect(email.body).toContain("- Heat: no heat at all\n- Mold");
    expect(email.body).toContain(
      "I notified my landlord, Grove Street Management LLC, in writing on December 1, 2026 (by email).",
    );
    expect(email.body).toContain("These problems started in early November.");
    expect(email.body).toContain("I have attached a copy of my letter to the landlord and 2 photos of the conditions.");
    expect(email.body).toMatch(/Thank you,\nMaria Lopez\n280 Grove St, Apt 4B/);
  });

  it("doesn't repeat 'in writing' for notice sent another way", () => {
    const item = heatCase();
    const other = { ...item, notice: { ...item.notice, method: "other" as const } };
    expect(complaintEmail(rules, other, channel("nj-dca-bhi")).body).toContain("in writing on December 1, 2026. The repairs");
  });

  it("names a single problem in the subject", () => {
    const item = { ...heatCase(), issues: [{ id: "mold" as const, followUps: {} }] };
    expect(complaintEmail(rules, item, channel("nj-dca-bhi")).subject).toMatch(/^Housing complaint: mold, /);
  });
});

describe("callScript", () => {
  it("reads in English, with the renter's language underneath", async () => {
    await i18n.changeLanguage("es");
    const item = heatCase();
    const english = callScript(i18n.getFixedT("en"), "en", rules, item);
    const spanish = callScript(i18n.t, "es", rules, item);
    expect(english[0]).toBe("Hello, I'm calling to file a housing complaint about repairs in my apartment.");
    expect(english[1]).toBe("My address is 280 Grove St, Apt 4B, Jersey City, NJ 07302.");
    expect(english[2]).toBe("The problems are: Heat: no heat at all; Mold.");
    expect(english[3]).toContain("on December 1, 2026");
    expect(spanish).toHaveLength(english.length);
    expect(spanish[0]).toMatch(/^Hola/);
    expect(spanish[2]).toContain("Calefacción");
  });

  it("suggests asking for the renter's language only where it's offered", () => {
    expect(languageTip(channel("nyc-311-phone"), "es")).toEqual({ key: "call.askForLanguage", offered: true });
    expect(languageTip(channel("nj-dca-bhi-phone"), "es")).toEqual({ key: "call.askInterpreter", offered: false });
    expect(languageTip(channel("nj-dca-bhi-phone"), "en").key).toBe("");
  });
});

describe("routing for a case", () => {
  it("finds the offices and resolves a channel id", () => {
    const item = heatCase();
    const ids = caseRouting(rules, item).matches.map((m) => m.channel.id);
    expect(ids).toContain("nj-dca-bhi");
    expect(findCaseChannel(rules, item, "nj-dca-bhi")?.email).toBe("BHIInspections@dca.nj.gov");
    expect(findCaseChannel(rules, item, undefined)).toBeUndefined();
  });
});
