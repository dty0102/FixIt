import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useCases } from "@/features/cases/CasesProvider";
import { ChannelCard } from "@/features/handoff/components/ChannelCard";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { issueIcon } from "@/features/intake/issueIcons";
import { fromIsoDate, summarizeIntake, urgentIssues } from "@/features/intake/logic";
import { localize } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { formatDate } from "@/shared/format";
import { colors } from "@/shared/theme";

/**
 * End of intake: where to file and the landlord's deadline.
 * With no written notice yet, the next step is the letter; after that, the renter saves the case.
 */
export default function SummaryScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { bundle } = useRules();
  const { draft } = useIntake();
  const { addCaseFromDraft } = useCases();
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const lang = i18n.language;

  const now = useMemo(() => new Date(), []);
  const summary = useMemo(() => summarizeIntake(bundle, draft, now), [bundle, draft, now]);
  const urgent = new Set(urgentIssues(bundle, draft, now));
  const place = bundle.jurisdictions.find((j) => j.id === summary.chain[0]);
  const [primary, ...others] = summary.routing.matches;

  const save = async () => {
    setSaving(true);
    setSaveFailed(false);
    try {
      const result = await addCaseFromDraft(draft);
      if (!result) {
        setSaveFailed(true);
        return;
      }
      router.dismissTo("/");
      router.push({ pathname: "/case/[caseId]", params: { caseId: result.item.id } });
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  };

  const issueLabel = (id: string) => {
    const issue = bundle.issues.find((i) => i.id === id);
    return issue ? localize(issue.label, lang) : id;
  };

  return (
    <Screen
      scroll
      withHeader
      footer={
        <>
          {summary.nextStep === "letter" ? (
            <AppButton label={t("summary.writeLetter")} onPress={() => router.push("/intake/letter")} />
          ) : (
            <AppButton
              label={t(saving ? "summary.saving" : "summary.saveCase")}
              disabled={saving}
              onPress={() => void save()}
            />
          )}
          <AppButton label={t("summary.home")} variant="secondary" onPress={() => router.dismissTo("/")} />
        </>
      }
    >
      <ScreenTitle
        title={t("summary.title")}
        subtitle={
          draft.address?.geo && place && place.id !== "world"
            ? t("summary.area", { place: place.name })
            : t("summary.areaUnknown")
        }
      />

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("summary.repairs")}
        </Text>
        {draft.issues.map(({ id }) => {
          const issue = bundle.issues.find((i) => i.id === id);
          return (
            <Text key={id} style={styles.text}>
              {issue ? issueIcon(issue.icon) : ""} {issueLabel(id)}
              {urgent.has(id) ? <Text style={styles.urgent}> · {t("summary.urgent")}</Text> : null}
            </Text>
          );
        })}
      </View>

      {summary.deadline ? (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("summary.deadlineTitle")}
          </Text>
          <Text style={styles.text}>
            {t(summary.deadline.isFallback ? "summary.deadlineGuideline" : "summary.deadlineLegal", {
              date: formatDate(summary.deadline.dueAt, lang),
            })}
          </Text>
          {summary.deadlinePassed ? <InfoBox tone="warning">{t("summary.deadlinePassed")}</InfoBox> : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("summary.whereTitle")}
        </Text>
        {primary ? (
          <>
            <ChannelCard match={primary} bundle={bundle} primary />
            {others.length > 0 ? <Text style={styles.subheading}>{t("summary.otherOptions")}</Text> : null}
            {others.map((match) => (
              <ChannelCard key={match.channel.id} match={match} bundle={bundle} />
            ))}
          </>
        ) : (
          <InfoBox title={t("summary.fallbackTitle")}>{t("summary.fallbackBody")}</InfoBox>
        )}
        {primary && summary.routing.unroutedIssues.length > 0 ? (
          <InfoBox tone="warning">
            {t("summary.unrouted", { issues: summary.routing.unroutedIssues.map(issueLabel).join(", ") })}
          </InfoBox>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("summary.nextTitle")}
        </Text>
        {draft.letter.sent && draft.landlord.noticeDate ? (
          <Text style={[styles.text, styles.done]}>
            ✓ {t("summary.letterSent", { date: formatDate(fromIsoDate(draft.landlord.noticeDate), lang) })}
          </Text>
        ) : null}
        {draft.letter.sent && draft.letter.noProof ? <InfoBox tone="warning">{t("summary.letterNoProof")}</InfoBox> : null}
        <Text style={styles.text}>{t(`summary.next_${summary.nextStep}`)}</Text>
        {summary.nextStep !== "letter" ? <Text style={styles.muted}>{t("summary.saveHint")}</Text> : null}
        {saveFailed ? <InfoBox tone="danger">{t("summary.saveFailed")}</InfoBox> : null}
      </View>

      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
    marginBottom: 26,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  subheading: {
    marginTop: 6,
    fontSize: 15,
    fontWeight: "600",
    color: colors.muted,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
  done: {
    color: colors.success,
    fontWeight: "600",
  },
  urgent: {
    color: colors.danger,
    fontWeight: "600",
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  disclaimer: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
