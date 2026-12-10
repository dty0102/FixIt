import { caseFromDraft } from "@/features/cases/logic";
import { sentDraft } from "@/features/cases/__tests__/fixtures";
import { getBundledRules } from "@/features/routing";
import { i18n, initLocalization } from "@/shared/localization";

import { caseUrl, reminderContent } from "../content";

const rules = getBundledRules();

beforeAll(async () => {
  await initLocalization();
});

it("names the issue and calls the fallback deadline a guideline", async () => {
  await i18n.changeLanguage("en");
  const item = caseFromDraft(rules, sentDraft(), new Date(2026, 11, 2), "c1");
  if (!item) {
    throw new Error("expected a case");
  }
  const content = reminderContent(i18n.t, item, rules, "en");
  expect(content.title).toBe("Is your repair done?");
  expect(content.body).toContain("Mold");
  expect(content.body).toContain("December 15, 2026");
  expect(content.body).toContain("common guideline");

  const legal = reminderContent(i18n.t, { ...item, deadline: { ...item.deadline, isFallback: false } }, rules, "en");
  expect(legal.body).toContain("legal deadline");
});

it("writes the reminder in the app's language", async () => {
  await i18n.changeLanguage("es");
  const item = caseFromDraft(rules, sentDraft(), new Date(2026, 11, 2), "c1");
  if (!item) {
    throw new Error("expected a case");
  }
  expect(reminderContent(i18n.t, item, rules, "es").title).toBe("¿Ya hicieron la reparación?");
});

it("links to the case", () => {
  expect(caseUrl("abc")).toBe("/case/abc");
});
