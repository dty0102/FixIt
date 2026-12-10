import * as Clipboard from "expo-clipboard";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors } from "@/shared/theme";

/** One detail for a form: tap to copy, then paste it into the agency's site. */
export function CopyRow({ label, value }: { label: string; value: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    await Clipboard.setStringAsync(value);
    setCopied(true);
    AccessibilityInfo.announceForAccessibility(t("handoffField.copied"));
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("handoffField.copyLabel", { label })}
      accessibilityHint={value}
      onPress={() => void copy()}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{value}</Text>
      </View>
      <Text style={[styles.action, copied && styles.copied]}>{copied ? `✓ ${t("handoffField.copied")}` : "⧉"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.line,
  },
  pressed: {
    opacity: 0.6,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
  value: {
    fontSize: 16,
    lineHeight: 22,
    color: colors.ink,
  },
  action: {
    fontSize: 18,
    color: colors.blue,
  },
  copied: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.success,
  },
});
