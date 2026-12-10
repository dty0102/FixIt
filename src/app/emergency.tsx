import { useRouter } from "expo-router";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AppButton } from "@/shared/components/AppButton";
import { InfoBox, infoBoxText } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

/** "Call 911 or your utility now": gas smell or fire skips the letter and the case. */
export default function EmergencyHelpScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Screen
      scroll
      withHeader
      footer={<AppButton label={t("emergencyHelp.home")} variant="secondary" onPress={() => router.dismissTo("/")} />}
    >
      <View style={styles.body}>
        <InfoBox tone="danger">
          <Text style={[infoBoxText.body, styles.strong]}>{t("emergencyHelp.fire")}</Text>
        </InfoBox>
        <AppButton label={t("emergencyHelp.call911")} onPress={() => void Linking.openURL("tel:911")} />
        <View style={styles.block}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("emergencyHelp.gasTitle")}
          </Text>
          <Text style={styles.text}>{t("emergencyHelp.gasBody")}</Text>
        </View>
        <View style={styles.block}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("emergencyHelp.afterTitle")}
          </Text>
          <Text style={styles.text}>{t("emergencyHelp.afterBody")}</Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 22,
    marginTop: 8,
  },
  strong: {
    fontWeight: "700",
    fontSize: 17,
    lineHeight: 24,
  },
  block: {
    gap: 6,
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.ink,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
});
