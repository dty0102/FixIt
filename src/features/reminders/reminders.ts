import * as Notifications from "expo-notifications";
import { AndroidImportance, IosAuthorizationStatus } from "expo-notifications";
import { Platform } from "react-native";

import type { ReminderContent } from "./content";

const CHANNEL_ID = "reminders";

/** Show reminders as a banner even when the app is open. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

/** Asks for permission if needed. On Android 13+ the prompt only appears once a channel exists. */
export async function ensureReminderPermission(channelName: string): Promise<boolean> {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: channelName,
        importance: AndroidImportance.HIGH,
      });
    }
    const allowed = (s: Notifications.NotificationPermissionsStatus) =>
      s.granted || s.ios?.status === IosAuthorizationStatus.PROVISIONAL;
    const current = await Notifications.getPermissionsAsync();
    if (allowed(current)) {
      return true;
    }
    if (!current.canAskAgain) {
      return false;
    }
    return allowed(await Notifications.requestPermissionsAsync());
  } catch {
    return false;
  }
}

/** Schedules a one-off reminder at the deadline. Returns its id, or undefined if the date has passed or it failed. */
export async function scheduleReminder(at: Date, content: ReminderContent, url: string): Promise<string | undefined> {
  if (at.getTime() <= Date.now()) {
    return undefined;
  }
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { title: content.title, body: content.body, data: { url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL_ID },
    });
  } catch {
    return undefined;
  }
}

export async function cancelReminder(id: string | undefined): Promise<void> {
  if (!id) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch {
    // Already delivered or gone.
  }
}
