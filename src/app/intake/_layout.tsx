import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

import { IntakeProvider } from "@/features/intake/IntakeProvider";
import { colors } from "@/shared/theme";

/** Intake screens 1–5 share one in-memory draft; leaving the flow discards it. */
export default function IntakeLayout() {
  const { t } = useTranslation();
  const step = (n: number) => ({ title: t("common.stepOf", { step: n }) });

  return (
    <IntakeProvider>
      <Stack
        screenOptions={{
          headerTintColor: colors.ink,
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.background },
          contentStyle: { backgroundColor: colors.background },
          headerBackButtonDisplayMode: "minimal",
        }}
      >
        <Stack.Screen name="address" options={step(1)} />
        <Stack.Screen name="building" options={step(2)} />
        <Stack.Screen name="issues" options={step(3)} />
        <Stack.Screen name="emergency" options={step(4)} />
        <Stack.Screen name="landlord" options={step(5)} />
        <Stack.Screen name="summary" options={{ title: t("summary.headerTitle") }} />
      </Stack>
    </IntakeProvider>
  );
}
