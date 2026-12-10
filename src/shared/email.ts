import * as MailComposer from "expo-mail-composer";
import { Linking } from "react-native";

export type EmailOutcome = "sent" | "saved" | "cancelled" | "undetermined" | "mailto";

/**
 * Opens the phone's mail app with a ready email; the renter presses send.
 * Without a mail account (e.g. iPhone Mail not signed in), falls back to a mailto: link,
 * which can't carry attachments.
 */
export async function composeEmail(options: {
  to: string;
  subject: string;
  body: string;
  attachments: string[];
}): Promise<EmailOutcome> {
  if (await MailComposer.isAvailableAsync()) {
    const result = await MailComposer.composeAsync({
      recipients: [options.to],
      subject: options.subject,
      body: options.body,
      attachments: options.attachments,
    });
    return result.status;
  }
  const url =
    `mailto:${encodeURIComponent(options.to)}` +
    `?subject=${encodeURIComponent(options.subject)}&body=${encodeURIComponent(options.body)}`;
  await Linking.openURL(url);
  return "mailto";
}
