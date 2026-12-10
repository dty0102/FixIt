import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { CaseCard } from "@/features/cases/components/CaseCard";
import { useCases } from "@/features/cases/CasesProvider";
import { displayStatus, sortCases } from "@/features/cases/logic";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { Screen } from "@/shared/components/Screen";
import { languageNativeName } from "@/shared/localization";
import { colors, radii } from "@/shared/theme";

/**
 * Home: start a repair request and see saved cases, those needing an answer first.
 */
export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { bundle } = useRules();
  const { cases, loaded } = useCases();
  const now = new Date();
  const sorted = sortCases(cases, now);

  return (
    <Screen scroll>
      <View style={styles.topBar}>
        <Text style={styles.brand}>{t("common.appName")}</Text>
        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${languageNativeName(i18n.language)}, ${t("home.changeLanguage")}`}
            hitSlop={8}
            onPress={() => router.push("/settings/language")}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.language}>{languageNativeName(i18n.language)}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("about.title")}
            hitSlop={8}
            onPress={() => router.push("/settings/about")}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Text style={styles.language}>{t("home.about")}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.intro}>
        <Text style={styles.title} accessibilityRole="header">
          {t("home.title")}
        </Text>
        <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
      </View>

      <AppButton
        label={t("home.start")}
        accessibilityHint={t("home.startHint")}
        onPress={() => router.push("/intake/address")}
      />

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t("home.casesTitle")}
        </Text>
        {loaded && sorted.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t("home.noCases")}</Text>
          </View>
        ) : null}
        {sorted.map((item) => (
          <CaseCard
            key={item.id}
            item={item}
            status={displayStatus(item, now)}
            bundle={bundle}
            onPress={() => router.push({ pathname: "/case/[caseId]", params: { caseId: item.id } })}
          />
        ))}
      </View>

      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  brand: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
  },
  language: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.blue,
  },
  topActions: {
    flexDirection: "row",
    gap: 18,
  },
  pressed: {
    opacity: 0.6,
  },
  intro: {
    marginTop: 18,
    marginBottom: 22,
    gap: 8,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.muted,
  },
  section: {
    marginTop: 32,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
  },
  emptyText: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.muted,
  },
  disclaimer: {
    marginTop: "auto",
    paddingTop: 28,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
