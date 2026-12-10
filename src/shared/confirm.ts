import { Alert, Platform } from "react-native";

/** A destructive yes/no question. Alert.alert is a no-op on web, so the web preview uses window.confirm. */
export function confirmDestructive(title: string, body: string, confirm: string, cancel: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  }
  return new Promise((resolve) =>
    Alert.alert(title, body, [
      { text: cancel, style: "cancel", onPress: () => resolve(false) },
      { text: confirm, style: "destructive", onPress: () => resolve(true) },
    ]),
  );
}
