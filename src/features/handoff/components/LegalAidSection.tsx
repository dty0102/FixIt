import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { localize, type LegalAid } from "@/features/routing";
import { AppButton } from "@/shared/components/AppButton";
import { colors, radii } from "@/shared/theme";

const dial = (phone: string) => void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`);

/** Free legal help for the renter's area, from the rules bundle. Renders nothing where there is none. */
export function LegalAidSection({ entries }: { entries: LegalAid[] }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  if (entries.length === 0) {
    return null;
  }
  return (
    <View style={styles.section}>
      <Text style={styles.heading} accessibilityRole="header">
        {t("legalAid.title")}
      </Text>
      <Text style={styles.muted}>{t("legalAid.intro")}</Text>
      {entries.map((aid) => (
        <View key={aid.id} style={styles.card}>
          <Text style={styles.name}>{aid.name}</Text>
          <Text style={styles.text}>{localize(aid.about, lang)}</Text>
          {aid.hours ? <Text style={styles.muted}>{localize(aid.hours, lang)}</Text> : null}
          {!aid.verified ? <Text style={styles.warning}>{t("summary.unverified")}</Text> : null}
          <View style={styles.actions}>
            {aid.phone ? (
              <AppButton
                label={t("file.call", { phone: aid.phone })}
                variant="secondary"
                onPress={() => dial(aid.phone as string)}
              />
            ) : null}
            {aid.url ? (
              <AppButton
                label={t("legalAid.website")}
                variant="secondary"
                accessibilityHint={aid.url}
                onPress={() => void Linking.openURL(aid.url as string)}
              />
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
    marginTop: 26,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  card: {
    gap: 6,
    padding: 16,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
  },
  name: {
    fontSize: 17,
    fontWeight: "700",
    color: colors.ink,
  },
  text: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  warning: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.warning,
  },
  actions: {
    gap: 8,
    marginTop: 6,
  },
});
