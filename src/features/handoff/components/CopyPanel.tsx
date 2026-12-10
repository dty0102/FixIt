import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { colors } from "@/shared/theme";

import type { ComplaintField } from "../content";
import { CopyRow } from "./CopyRow";

/** The renter's details as tap-to-copy rows, for filling in an agency form by hand. */
export function CopyPanel({ fields }: { fields: ComplaintField[] }) {
  const { t } = useTranslation();
  return (
    <View>
      <Text style={styles.hint}>{t("webform.copyHint")}</Text>
      {fields.map((field) => (
        <CopyRow key={field.id} label={t(field.labelKey)} value={field.value} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
    color: colors.muted,
  },
});
