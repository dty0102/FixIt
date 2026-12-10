import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { issueIcon } from "@/features/intake/issueIcons";
import { localize, type RulesBundle } from "@/features/routing";
import { formatDate } from "@/shared/format";
import { formatUnit } from "@/features/letter/content";
import { colors, radii } from "@/shared/theme";

import type { Case, CaseStatus } from "../types";
import { StatusChip } from "./StatusChip";

type CaseCardProps = {
  item: Case;
  status: CaseStatus;
  bundle: RulesBundle;
  onPress: () => void;
};

/** One saved case on the home screen. */
export function CaseCard({ item, status, bundle, onPress }: CaseCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [first, ...rest] = item.issues;
  const issue = bundle.issues.find((i) => i.id === first?.id);
  const title = issue ? localize(issue.label, lang) : (first?.id ?? "");
  const issuesText = rest.length > 0 ? `${title} ${t("home.moreIssues", { count: rest.length })}` : title;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("home.openCase", { issues: issuesText, status: t(`status.${status}`) })}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Text style={styles.icon} importantForAccessibility="no">
          {issue ? issueIcon(issue.icon) : "🛠️"}
        </Text>
        <View style={styles.flex}>
          <Text style={styles.title}>{issuesText}</Text>
          <Text style={styles.muted} numberOfLines={1}>
            {item.address.line}
            {item.address.unit ? `, ${formatUnit(item.address.unit)}` : ""}
          </Text>
        </View>
      </View>
      <View style={styles.footer}>
        <StatusChip status={status} />
        <Text style={styles.muted}>
          {t("home.deadlineOn", { date: formatDate(new Date(item.deadline.dueAt), lang) })}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 14,
    padding: 16,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  pressed: {
    opacity: 0.8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  icon: {
    fontSize: 28,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.ink,
  },
  muted: {
    fontSize: 14,
    color: colors.muted,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
});
