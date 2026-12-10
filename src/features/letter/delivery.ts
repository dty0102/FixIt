import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { composeEmail, type EmailOutcome } from "@/shared/email";

import { letterToHtml, letterToText } from "./content";
import type { Letter } from "./types";

/** Renders the letter to a PDF. The print version has the "Received by" block. */
export async function createLetterPdf(letter: Letter, version: "email" | "print"): Promise<string> {
  const { uri } = await Print.printToFileAsync({
    html: letterToHtml(letter, { receivedBlock: version === "print" }),
  });
  return uri;
}

export type { EmailOutcome } from "@/shared/email";

/** Emails the letter: in the body, and as a PDF attachment when there is one. */
export function emailLetter(options: { to: string; letter: Letter; attachments: string[] }): Promise<EmailOutcome> {
  return composeEmail({
    to: options.to,
    subject: options.letter.subject,
    body: letterToText(options.letter),
    attachments: options.attachments,
  });
}

/** Opens the share sheet for the PDF, so the renter can print it, save it or send it to a print shop. */
export async function shareLetterPdf(uri: string, dialogTitle: string): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) {
    return false;
  }
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle });
  return true;
}
