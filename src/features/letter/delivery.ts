import * as MailComposer from "expo-mail-composer";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Linking } from "react-native";

import { letterToHtml, letterToText } from "./content";
import type { Letter } from "./types";

/** Renders the letter to a PDF. The print version has the "Received by" block. */
export async function createLetterPdf(letter: Letter, version: "email" | "print"): Promise<string> {
  const { uri } = await Print.printToFileAsync({
    html: letterToHtml(letter, { receivedBlock: version === "print" }),
  });
  return uri;
}

export type EmailOutcome = "sent" | "saved" | "cancelled" | "undetermined" | "mailto";

/**
 * Opens the phone's mail app with the letter in the body and as a PDF attachment.
 * Without a mail account (e.g. iPhone Mail not signed in), falls back to a mailto: link,
 * which can't carry attachments.
 */
export async function emailLetter(options: {
  to: string;
  letter: Letter;
  attachments: string[];
}): Promise<EmailOutcome> {
  const body = letterToText(options.letter);
  if (await MailComposer.isAvailableAsync()) {
    const result = await MailComposer.composeAsync({
      recipients: [options.to],
      subject: options.letter.subject,
      body,
      attachments: options.attachments,
    });
    return result.status;
  }
  const url =
    `mailto:${encodeURIComponent(options.to)}` +
    `?subject=${encodeURIComponent(options.letter.subject)}&body=${encodeURIComponent(body)}`;
  await Linking.openURL(url);
  return "mailto";
}

/** Opens the share sheet for the PDF, so the renter can print it, save it or send it to a print shop. */
export async function shareLetterPdf(uri: string, dialogTitle: string): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) {
    return false;
  }
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: "com.adobe.pdf", dialogTitle });
  return true;
}
