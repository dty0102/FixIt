import type { ReminderContent } from "./content";

// Local notifications aren't available on web; the case list still shows cases as due.
export function configureNotifications(): void {}

export async function ensureReminderPermission(_channelName: string): Promise<boolean> {
  return false;
}

export async function scheduleReminder(_at: Date, _content: ReminderContent, _url: string): Promise<string | undefined> {
  return undefined;
}

export async function cancelReminder(_id: string | undefined): Promise<void> {}
