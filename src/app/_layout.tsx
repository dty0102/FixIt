import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { I18nextProvider, useTranslation } from "react-i18next";

import { CasesProvider } from "@/features/cases/CasesProvider";
import { configureNotifications } from "@/features/reminders/reminders";
import { useReminderNavigation } from "@/features/reminders/useReminderNavigation";
import { RulesProvider } from "@/features/rules/RulesProvider";
import { i18n, initLocalization } from "@/shared/localization";
import { colors } from "@/shared/theme";

SplashScreen.preventAutoHideAsync();
configureNotifications();

function RootNavigator() {
  const { t } = useTranslation();
  useReminderNavigation();

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen
          name="settings/language"
          options={{ title: t("language.title"), presentation: "modal" }}
        />
        <Stack.Screen name="settings/about" options={{ title: t("about.title"), presentation: "modal" }} />
        <Stack.Screen name="intake" options={{ headerShown: false }} />
        <Stack.Screen name="emergency" options={{ title: t("emergencyHelp.title") }} />
        <Stack.Screen name="case/[caseId]" options={{ title: t("caseDetail.headerTitle") }} />
        <Stack.Screen name="file/[caseId]/index" options={{ title: t("file.headerTitle") }} />
        <Stack.Screen name="file/[caseId]/email" options={{ title: t("fileEmail.headerTitle") }} />
        <Stack.Screen name="file/[caseId]/webform" options={{ title: "" }} />
        <Stack.Screen name="file/[caseId]/call" options={{ title: t("call.headerTitle") }} />
        <Stack.Screen name="file/[caseId]/done" options={{ title: t("filed.headerTitle") }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    initLocalization()
      .catch(() => undefined)
      .finally(() => {
        setReady(true);
        void SplashScreen.hideAsync();
      });
  }, []);

  if (!ready) {
    return null;
  }

  return (
    <I18nextProvider i18n={i18n}>
      <RulesProvider>
        <CasesProvider>
          <RootNavigator />
        </CasesProvider>
      </RulesProvider>
    </I18nextProvider>
  );
}
