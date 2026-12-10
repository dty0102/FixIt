import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { issueIcon } from "@/features/intake/issueIcons";
import {
  answerFollowUp,
  callEmergencyServices,
  isIssuesComplete,
  toggleIssue,
  unansweredFollowUps,
} from "@/features/intake/logic";
import { localize } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { PhotoPicker } from "@/shared/components/PhotoPicker";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { colors } from "@/shared/theme";

const MAX_PHOTOS = 6;

/** Screen 3: repair issue grid (multi-select), one follow-up per issue, optional photos and description. */
export default function IssuesScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { bundle } = useRules();
  const { draft, update } = useIntake();

  const lang = i18n.language;
  const selectedIds = new Set(draft.issues.map((i) => i.id));
  const complete = isIssuesComplete(bundle, draft);
  const missingAnswers = draft.issues.length > 0 && unansweredFollowUps(bundle, draft.issues).length > 0;

  const next = () => {
    router.push(callEmergencyServices(bundle, draft) ? "/emergency" : "/intake/emergency");
  };

  const followUpIssues = draft.issues.flatMap((selected) => {
    const issue = bundle.issues.find((i) => i.id === selected.id);
    return issue && issue.followUps.length > 0 ? [{ selected, issue }] : [];
  });

  return (
    <Screen
      scroll
      withHeader
      footer={
        <>
          {!complete ? (
            <Text style={styles.footerHint}>{missingAnswers ? t("issues.needFollowUps") : t("issues.needIssue")}</Text>
          ) : null}
          <AppButton label={t("common.continue")} disabled={!complete} onPress={next} />
        </>
      }
    >
      <ScreenTitle title={t("issues.title")} subtitle={t("issues.subtitle")} />

      <View style={styles.grid}>
        {bundle.issues.map((issue) => {
          const selected = selectedIds.has(issue.id);
          const label = localize(issue.label, lang);
          return (
            <Pressable
              key={issue.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={label}
              onPress={() => update({ issues: toggleIssue(draft.issues, issue.id) })}
              style={({ pressed }) => [styles.tile, selected && styles.tileSelected, pressed && styles.pressed]}
            >
              <Text style={styles.icon} importantForAccessibility="no">
                {issueIcon(issue.icon)}
              </Text>
              <Text style={[styles.tileLabel, selected && styles.tileLabelSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {followUpIssues.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle} accessibilityRole="header">
            {t("issues.followUpsTitle")}
          </Text>
          {followUpIssues.flatMap(({ selected, issue }) =>
            issue.followUps.map((followUp) => (
              <OptionGroup<string>
                key={`${issue.id}.${followUp.id}`}
                label={`${issueIcon(issue.icon)} ${localize(followUp.question, lang)}`}
                options={followUp.options.map((o) => ({ value: o.id, label: localize(o.label, lang) }))}
                value={selected.followUps[followUp.id]}
                onChange={(optionId) =>
                  update({ issues: answerFollowUp(draft.issues, issue.id, followUp.id, optionId) })
                }
              />
            )),
          )}
        </View>
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle} accessibilityRole="header">
          {t("issues.photosTitle")}
        </Text>
        <PhotoPicker photos={draft.photos} max={MAX_PHOTOS} onChange={(photos) => update({ photos })} />
        <Text style={styles.note}>{t("issues.photosNote")}</Text>
        <TextField
          label={t("issues.descriptionLabel")}
          placeholder={t("issues.descriptionPlaceholder")}
          value={draft.description}
          onChangeText={(description) => update({ description })}
          multiline
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  tile: {
    width: "31%",
    flexGrow: 1,
    minHeight: 96,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    padding: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  tileSelected: {
    borderColor: colors.blueBorder,
    backgroundColor: colors.blueSoft,
  },
  pressed: {
    opacity: 0.8,
  },
  icon: {
    fontSize: 26,
  },
  tileLabel: {
    fontSize: 13,
    lineHeight: 17,
    textAlign: "center",
    color: colors.ink,
  },
  tileLabelSelected: {
    fontWeight: "600",
  },
  section: {
    marginTop: 28,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  footerHint: {
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
  },
});
