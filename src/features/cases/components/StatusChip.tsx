import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors, radii } from "@/shared/theme";

import type { CaseStatus } from "../types";

const TONES: Record<CaseStatus, { background: string; text: string }> = {
  waiting: { background: colors.blueSoft, text: colors.blue },
  due: { background: colors.dangerSoft, text: colors.danger },
  filing: { background: colors.warningSoft, text: colors.warning },
  filed: { background: colors.surface, text: colors.ink },
  fixed: { background: "#E8F5E9", text: colors.success },
};

export function StatusChip({ status }: { status: CaseStatus }) {
  const { t } = useTranslation();
  const tone = TONES[status];
  return (
    <View style={[styles.chip, { backgroundColor: tone.background }]}>
      <Text style={[styles.text, { color: tone.text }]}>{t(`status.${status}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  text: {
    fontSize: 13,
    fontWeight: "700",
  },
});
