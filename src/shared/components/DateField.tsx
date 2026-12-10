import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/shared/theme";

type DateFieldProps = {
  label: string;
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
  /** Formatted date shown on the Android button. */
  displayValue: string;
};

/** Date question: inline picker on iOS, a button that opens the Material dialog on Android. */
export function DateField({ label, value, onChange, maximumDate, displayValue }: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === "android" ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: ${displayValue}`}
            onPress={() => setOpen(true)}
            style={styles.button}
          >
            <Text style={styles.buttonText}>{displayValue}</Text>
          </Pressable>
          {open ? (
            <DateTimePicker
              value={value}
              mode="date"
              presentation="dialog"
              maximumDate={maximumDate}
              onValueChange={(_event, date) => {
                setOpen(false);
                onChange(date);
              }}
              onDismiss={() => setOpen(false)}
            />
          ) : null}
        </>
      ) : (
        <DateTimePicker
          value={value}
          mode="date"
          maximumDate={maximumDate}
          onValueChange={(_event, date) => onChange(date)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 8,
    alignItems: "flex-start",
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.ink,
  },
  button: {
    minHeight: 50,
    justifyContent: "center",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 16,
    alignSelf: "stretch",
  },
  buttonText: {
    fontSize: 16,
    color: colors.ink,
  },
});
