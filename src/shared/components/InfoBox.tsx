import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors } from "@/shared/theme";

type InfoBoxProps = {
  tone?: "info" | "warning" | "danger";
  title?: string;
  children: ReactNode;
};

const TONES = {
  info: { background: colors.blueSoft, border: colors.blueBorder },
  warning: { background: colors.warningSoft, border: colors.warning },
  danger: { background: colors.dangerSoft, border: colors.danger },
} as const;

export function InfoBox({ tone = "info", title, children }: InfoBoxProps) {
  const palette = TONES[tone];
  return (
    <View
      style={[styles.box, { backgroundColor: palette.background, borderColor: palette.border }]}
      accessibilityRole={tone === "danger" ? "alert" : undefined}
    >
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {typeof children === "string" ? <Text style={styles.body}>{children}</Text> : children}
    </View>
  );
}

export const infoBoxText = StyleSheet.create({
  body: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
});

const styles = StyleSheet.create({
  box: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  title: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.ink,
  },
  body: infoBoxText.body,
});
