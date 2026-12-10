import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useCases } from "@/features/cases/CasesProvider";
import { useRules } from "@/features/rules/RulesProvider";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { confirmDestructive } from "@/shared/confirm";
import { colors } from "@/shared/theme";

/** About and privacy: what the app keeps, the rules version, and deleting everything. */
export default function AboutScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { bundle, source } = useRules();
  const { cases, removeAllCases } = useCases();
  const [deleted, setDeleted] = useState(false);

  const deleteAll = async () => {
    const ok = await confirmDestructive(
      t("about.deleteAllTitle"),
      t("about.deleteAllBody", { count: cases.length }),
      t("caseDetail.deleteConfirm"),
      t("caseDetail.cancel"),
    );
    if (ok) {
      await removeAllCases();
      setDeleted(true);
    }
  };

  return (
    <Screen scroll withHeader>
      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("about.privacyTitle")}
        </Text>
        <Text style={styles.text}>• {t("about.privacyPhone")}</Text>
        <Text style={styles.text}>• {t("about.privacyCensus")}</Text>
        <Text style={styles.text}>• {t("about.privacySend")}</Text>
        <Text style={styles.text}>• {t("about.privacyLost")}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("about.rulesTitle")}
        </Text>
        <Text style={styles.text}>{t("about.rulesBody")}</Text>
        <Text style={styles.muted}>
          {t("about.rulesVersion", { version: bundle.version })} · {t(`about.source_${source}`)}
        </Text>
        <Text style={styles.muted}>
          {t("about.appVersion", { version: Constants.expoConfig?.version ?? "—" })}
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("about.dataTitle")}
        </Text>
        {deleted ? (
          <InfoBox>{t("about.deletedAll")}</InfoBox>
        ) : cases.length > 0 ? (
          <Pressable accessibilityRole="button" onPress={() => void deleteAll()} hitSlop={8} style={styles.delete}>
            <Text style={styles.deleteText}>{t("about.deleteAll", { count: cases.length })}</Text>
          </Pressable>
        ) : (
          <Text style={styles.muted}>{t("about.noData")}</Text>
        )}
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.done}>
        <Text style={styles.doneText}>{t("language.done")}</Text>
      </Pressable>
      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
    marginBottom: 26,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  delete: {
    paddingVertical: 8,
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.danger,
  },
  done: {
    alignSelf: "center",
    paddingVertical: 10,
  },
  doneText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.blue,
  },
  disclaimer: {
    marginTop: 12,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
