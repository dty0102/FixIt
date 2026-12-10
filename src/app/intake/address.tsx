import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";

import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

/** Placeholder for intake screen 1 (milestone 3). */
export default function AddressScreen() {
  const { t } = useTranslation();

  return (
    <Screen withHeader>
      <Text style={styles.text}>{t("intake.placeholder")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: {
    marginTop: 12,
    fontSize: 16,
    lineHeight: 23,
    color: colors.muted,
  },
});
