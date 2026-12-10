import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii } from "@/shared/theme";

export type Option<T extends string | number | boolean | null> = {
  value: T;
  label: string;
  description?: string;
};

type OptionGroupProps<T extends string | number | boolean | null> = {
  label?: string;
  options: Option<T>[];
  value: T | undefined;
  onChange: (value: T) => void;
  /** "row" lays short options side by side. */
  layout?: "column" | "row";
};

/** A single-choice question rendered as large tappable rows (radio group). */
export function OptionGroup<T extends string | number | boolean | null>({
  label,
  options,
  value,
  onChange,
  layout = "column",
}: OptionGroupProps<T>) {
  return (
    <View style={styles.group}>
      {label ? (
        <Text style={styles.label} accessibilityRole="header">
          {label}
        </Text>
      ) : null}
      <View style={[styles.options, layout === "row" && styles.row]} accessibilityRole="radiogroup">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <Pressable
              key={String(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={option.description ? `${option.label}. ${option.description}` : option.label}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.option,
                layout === "row" && styles.rowOption,
                selected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.optionText, selected && styles.selectedText]}>{option.label}</Text>
              {option.description ? <Text style={styles.description}>{option.description}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 10,
  },
  label: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "600",
    color: colors.ink,
  },
  options: {
    gap: 10,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  option: {
    minHeight: 52,
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    gap: 2,
  },
  rowOption: {
    flexGrow: 1,
    minWidth: 72,
    alignItems: "center",
  },
  selected: {
    borderColor: colors.blueBorder,
    backgroundColor: colors.blueSoft,
  },
  pressed: {
    opacity: 0.8,
  },
  optionText: {
    fontSize: 16,
    color: colors.ink,
  },
  selectedText: {
    fontWeight: "600",
  },
  description: {
    fontSize: 14,
    lineHeight: 19,
    color: colors.muted,
  },
});

export const optionRadius = radii.card;
