import { StyleSheet, Text, TextInput, View } from "react-native";

import { colors } from "@/shared/theme";

type DateFieldProps = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
  displayValue: string;
};

function toIso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** Web preview fallback: the native picker isn't available on web, so accept YYYY-MM-DD. */
export function DateField({ label, value, onChange }: DateFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        defaultValue={toIso(value)}
        placeholder="YYYY-MM-DD"
        onChangeText={(text) => {
          const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
          if (match) {
            onChange(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
          }
        }}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  input: {
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.ink,
  },
});
