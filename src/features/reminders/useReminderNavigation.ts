import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

/** Opens the case a reminder points to, whether the tap launched the app or arrived while it was open. */
export function useReminderNavigation(): void {
  const router = useRouter();

  useEffect(() => {
    const open = (notification: Notifications.Notification) => {
      const url = notification.request.content.data?.url;
      if (typeof url === "string" && url.startsWith("/case/")) {
        router.push(url as `/case/${string}`);
      }
    };

    // A tap that launched the app from closed.
    const launch = Notifications.getLastNotificationResponse();
    if (launch) {
      open(launch.notification);
      Notifications.clearLastNotificationResponse();
    }

    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      open(response.notification);
      Notifications.clearLastNotificationResponse();
    });

    return () => {
      subscription.remove();
    };
  }, [router]);
}
