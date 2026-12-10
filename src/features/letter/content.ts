import type { Letter, LetterInput } from "./types";

/**
 * The repair request letter. It is written in English so landlords and agencies can read it;
 * the app explains it in the renter's language. Plain, factual wording; not legal advice.
 */

export function formatLetterDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(date);
}

/** "280 Grove St, Jersey City, NJ 07302" + "4B" → "280 Grove St, Apt 4B, Jersey City, NJ 07302". */
export function formatUnit(unit: string): string {
  return /^(apt|unit|#|suite|fl)/i.test(unit.trim()) ? unit.trim() : `Apt ${unit.trim()}`;
}

export function addressWithUnit(addressLine: string, unit?: string): string {
  if (!unit?.trim()) {
    return addressLine;
  }
  const [street, ...rest] = addressLine.split(", ");
  return [`${street}, ${formatUnit(unit)}`, ...rest].join(", ");
}

function deadlineSentence(input: LetterInput): string | undefined {
  const { urgentDeadline: urgent, routineDeadline: routine } = input;
  const hasUrgent = input.issues.some((i) => i.urgent);
  const hasRoutine = input.issues.some((i) => !i.urgent);

  if (hasUrgent && hasRoutine && urgent && routine) {
    return (
      `Please fix the problems marked urgent within ${urgent.duration}, by ${urgent.dueDate}, ` +
      `and the other repairs within ${routine.duration}, by ${routine.dueDate}.`
    );
  }
  const only = hasUrgent ? urgent : routine;
  if (!only) {
    return undefined;
  }
  return hasUrgent
    ? `These problems are urgent. Please fix them within ${only.duration}, by ${only.dueDate}.`
    : `Please make these repairs within ${only.duration}, by ${only.dueDate}.`;
}

export function buildLetter(input: LetterInput): Letter {
  const address = addressWithUnit(input.addressLine, input.unit);
  const firstIssue = input.issues[0]?.label.toLowerCase() ?? "repairs";
  const more = input.issues.length > 1 ? ` and ${input.issues.length - 1} more` : "";

  const items = input.issues.map((issue) => {
    const detail = issue.detail ? `: ${issue.detail.charAt(0).toLowerCase()}${issue.detail.slice(1)}` : "";
    return `${issue.label}${detail}${issue.urgent ? " (urgent)" : ""}`;
  });

  const before = [
    `I am the tenant at ${address}. I am writing to ask you to make the following repairs in my home:`,
  ];

  const after: string[] = [];
  if (input.description?.trim()) {
    after.push(input.description.trim());
  }
  if (input.problemStarted?.trim()) {
    after.push(`These problems started ${input.problemStarted.trim()}.`);
  }
  const deadline = deadlineSentence(input);
  if (deadline) {
    after.push(deadline);
  }
  after.push("Please contact me to arrange a time to make the repairs.");
  if (input.photoCount > 0) {
    after.push(
      input.photoCount === 1
        ? "I have a photo of these conditions."
        : `I have ${input.photoCount} photos of these conditions.`,
    );
  }
  after.push(
    input.agency
      ? `I am keeping a copy of this letter. If the repairs are not made, I may contact the ${input.agency}.`
      : "I am keeping a copy of this letter. If the repairs are not made, I may contact the local housing authorities.",
  );

  const contact = [input.renter.phone, input.renter.email].filter((v): v is string => Boolean(v?.trim()));

  return {
    subject: `Repair request: ${firstIssue}${more}, ${address}`,
    dateLine: formatLetterDate(input.date),
    to: input.landlord.name?.trim() || "Landlord / Managing Agent",
    re: `Request for repairs at ${address}`,
    paragraphsBefore: before,
    items,
    paragraphsAfter: after,
    closing: "Sincerely,",
    signature: [input.renter.name.trim(), address, ...contact],
  };
}

/** Plain-text version for the email body. */
export function letterToText(letter: Letter): string {
  return [
    letter.dateLine,
    "",
    `To: ${letter.to}`,
    `Re: ${letter.re}`,
    "",
    ...letter.paragraphsBefore,
    "",
    ...letter.items.map((item) => `- ${item}`),
    "",
    ...letter.paragraphsAfter.flatMap((p) => [p, ""]),
    letter.closing,
    ...letter.signature,
  ].join("\n");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * HTML for the PDF. The print version adds a "Received by" block for the landlord
 * or super to sign, which is the renter's proof of delivery.
 */
export function letterToHtml(letter: Letter, options: { receivedBlock: boolean }): string {
  const p = (text: string) => `<p>${escapeHtml(text)}</p>`;
  const received = options.receivedBlock
    ? `<div class="received">
        <p><strong>Received by (landlord, managing agent or superintendent):</strong></p>
        <table>
          <tr><td>Name:</td><td class="line"></td></tr>
          <tr><td>Signature:</td><td class="line"></td></tr>
          <tr><td>Date:</td><td class="line"></td></tr>
        </table>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(letter.subject)}</title>
<style>
  @page { margin: 54pt; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; font-size: 12pt; line-height: 1.45; color: #111; }
  p { margin: 0 0 10pt; }
  ul { margin: 0 0 12pt 18pt; padding: 0; }
  li { margin-bottom: 4pt; }
  .meta p { margin-bottom: 2pt; }
  .gap { height: 12pt; }
  .signature p { margin: 0; }
  .received { margin-top: 36pt; padding-top: 12pt; border-top: 1px solid #999; }
  .received table { width: 100%; border-collapse: collapse; }
  .received td { padding: 14pt 6pt 2pt 0; vertical-align: bottom; white-space: nowrap; width: 1%; }
  .received td.line { border-bottom: 1px solid #111; width: auto; }
</style>
</head>
<body>
  ${p(letter.dateLine)}
  <div class="gap"></div>
  <div class="meta">
    ${p(`To: ${letter.to}`)}
    ${p(`Re: ${letter.re}`)}
  </div>
  <div class="gap"></div>
  ${letter.paragraphsBefore.map(p).join("\n  ")}
  <ul>
    ${letter.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("\n    ")}
  </ul>
  ${letter.paragraphsAfter.map(p).join("\n  ")}
  ${p(letter.closing)}
  <div class="gap"></div>
  <div class="signature">
    ${letter.signature.map(p).join("\n    ")}
  </div>
  ${received}
</body>
</html>`;
}
