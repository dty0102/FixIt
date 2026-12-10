import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { isBuildingComplete, isInPlace } from "@/features/intake/logic";
import type { Subsidy } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

/** Screen 2: building size, owner-occupied, subsidy. Every question offers "I'm not sure". */
export default function BuildingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bundle } = useRules();
  const { draft, update } = useIntake();

  const inNyc = isInPlace(bundle, draft, "us-ny-nyc");
  const subsidyOptions: { value: Subsidy; label: string }[] = [
    { value: "none", label: t("building.subsidyNone") },
    ...(inNyc ? [{ value: "nycha" as const, label: t("building.subsidyNycha") }] : []),
    { value: "section8", label: t("building.subsidySection8") },
    { value: "hud", label: t("building.subsidyHud") },
    { value: "unknown", label: t("common.notSure") },
  ];
  const anyNotSure = draft.units === null || draft.ownerOccupied === null || draft.subsidy === "unknown";

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("common.continue")}
          disabled={!isBuildingComplete(draft)}
          onPress={() => router.push("/intake/issues")}
        />
      }
    >
      <ScreenTitle title={t("building.title")} />
      <View style={styles.questions}>
        <OptionGroup<1 | 2 | 3 | null>
          label={t("building.units")}
          layout="row"
          options={[
            { value: 1, label: t("building.unitsOne") },
            { value: 2, label: t("building.unitsTwo") },
            { value: 3, label: t("building.unitsThree") },
            { value: null, label: t("common.notSure") },
          ]}
          value={draft.units}
          onChange={(units) => update({ units })}
        />
        <OptionGroup<boolean | null>
          label={t("building.owner")}
          layout="row"
          options={[
            { value: true, label: t("common.yes") },
            { value: false, label: t("common.no") },
            { value: null, label: t("common.notSure") },
          ]}
          value={draft.ownerOccupied}
          onChange={(ownerOccupied) => update({ ownerOccupied })}
        />
        <OptionGroup<Subsidy>
          label={t("building.subsidy")}
          options={subsidyOptions}
          value={draft.subsidy}
          onChange={(subsidy) => update({ subsidy })}
        />
        {anyNotSure ? <Text style={styles.hint}>{t("building.notSureHint")}</Text> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  questions: {
    gap: 26,
  },
  hint: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
