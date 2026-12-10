import { buildLetter, letterToHtml, letterToText } from "../content";
import type { LetterInput } from "../types";

const base: LetterInput = {
  date: new Date(2026, 11, 10, 12),
  renter: { name: "Alex Rivera", phone: "201-555-0100" },
  landlord: {},
  addressLine: "280 Grove St, Jersey City, NJ 07302",
  unit: "4B",
  issues: [
    { label: "Heat", detail: "No heat at all", urgent: true },
    { label: "Mold", urgent: false },
  ],
  photoCount: 2,
  urgentDeadline: { duration: "24 hours", dueDate: "December 11, 2026" },
  routineDeadline: { duration: "14 days", dueDate: "December 24, 2026" },
  agency: "NJ Department of Community Affairs, Bureau of Housing Inspection",
};

describe("buildLetter", () => {
  const letter = buildLetter(base);

  it("addresses the landlord and names the apartment", () => {
    expect(letter.to).toBe("Landlord / Managing Agent");
    expect(letter.re).toBe("Request for repairs at 280 Grove St, Apt 4B, Jersey City, NJ 07302");
    expect(letter.subject).toBe("Repair request: heat and 1 more, 280 Grove St, Apt 4B, Jersey City, NJ 07302");
    expect(letter.dateLine).toBe("December 10, 2026");
  });

  it("lists each repair with its detail and marks urgent ones", () => {
    expect(letter.items).toEqual(["Heat: no heat at all (urgent)", "Mold"]);
  });

  it("asks for urgent and routine repairs by their own dates", () => {
    expect(letter.paragraphsAfter).toContain(
      "Please fix the problems marked urgent within 24 hours, by December 11, 2026, and the other repairs within 14 days, by December 24, 2026.",
    );
  });

  it("mentions photos and the agency, and signs with contact details", () => {
    expect(letter.paragraphsAfter).toContain("I have 2 photos of these conditions.");
    expect(letter.paragraphsAfter.at(-1)).toMatch(/may contact the NJ Department of Community Affairs/);
    expect(letter.signature).toEqual([
      "Alex Rivera",
      "280 Grove St, Apt 4B, Jersey City, NJ 07302",
      "201-555-0100",
    ]);
  });

  it("uses the landlord's name, the start date and the description when given", () => {
    const named = buildLetter({
      ...base,
      landlord: { name: "Grove Street LLC" },
      problemStarted: "in early November",
      description: "The radiator in the bedroom is cold.",
      photoCount: 0,
      agency: undefined,
    });
    expect(named.to).toBe("Grove Street LLC");
    expect(named.paragraphsAfter).toEqual(
      expect.arrayContaining([
        "The radiator in the bedroom is cold.",
        "These problems started in early November.",
      ]),
    );
    expect(named.paragraphsAfter.join(" ")).not.toMatch(/photo/);
    expect(named.paragraphsAfter.at(-1)).toMatch(/local housing authorities/);
  });

  it("words a routine-only letter without 'urgent'", () => {
    const routine = buildLetter({ ...base, issues: [{ label: "Mold", urgent: false }], urgentDeadline: undefined });
    expect(routine.paragraphsAfter).toContain("Please make these repairs within 14 days, by December 24, 2026.");
    expect(routine.subject).toMatch(/^Repair request: mold, /);
  });

  it("keeps a unit that already says Apt or Unit", () => {
    expect(buildLetter({ ...base, unit: "Unit 3" }).re).toMatch(/280 Grove St, Unit 3, Jersey City/);
  });
});

describe("letter output", () => {
  const letter = buildLetter(base);

  it("renders plain text for the email body", () => {
    const text = letterToText(letter);
    expect(text).toMatch(/^December 10, 2026\n\nTo: Landlord \/ Managing Agent\nRe: Request for repairs/);
    expect(text).toContain("- Heat: no heat at all (urgent)\n- Mold");
    expect(text.trim().endsWith("201-555-0100")).toBe(true);
  });

  it("adds the Received by block only to the print version", () => {
    expect(letterToHtml(letter, { receivedBlock: true })).toContain("Received by");
    expect(letterToHtml(letter, { receivedBlock: false })).not.toContain("Received by");
  });

  it("escapes what the renter typed", () => {
    const html = letterToHtml(buildLetter({ ...base, description: "<script>x</script> & more" }), {
      receivedBlock: false,
    });
    expect(html).toContain("&lt;script&gt;x&lt;/script&gt; &amp; more");
    expect(html).not.toContain("<script>");
  });
});
