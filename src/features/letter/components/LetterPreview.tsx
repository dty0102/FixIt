import { StyleSheet, Text, View } from "react-native";

import { colors, radii } from "@/shared/theme";

import type { Letter } from "../types";

/** The letter as a page, in English, exactly as it will be sent. */
export function LetterPreview({ letter }: { letter: Letter }) {
  return (
    <View style={styles.page} accessibilityLanguage="en">
      <Text style={styles.text}>{letter.dateLine}</Text>
      <Text style={styles.text}>To: {letter.to}</Text>
      <Text style={[styles.text, styles.bold]}>Re: {letter.re}</Text>
      {letter.paragraphsBefore.map((p, i) => (
        <Text key={i} style={styles.text}>
          {p}
        </Text>
      ))}
      <View style={styles.list}>
        {letter.items.map((item, i) => (
          <Text key={i} style={styles.text}>
            • {item}
          </Text>
        ))}
      </View>
      {letter.paragraphsAfter.map((p, i) => (
        <Text key={i} style={styles.text}>
          {p}
        </Text>
      ))}
      <Text style={styles.text}>{letter.closing}</Text>
      <View>
        {letter.signature.map((line, i) => (
          <Text key={i} style={styles.text}>
            {line}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 12,
    padding: 18,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  text: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
  },
  bold: {
    fontWeight: "700",
  },
  list: {
    gap: 4,
    paddingLeft: 4,
  },
});
