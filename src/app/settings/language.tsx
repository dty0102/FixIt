import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { AppButton } from "@/shared/components/AppButton";
import { Screen } from "@/shared/components/Screen";
import { changeAppLanguage, SUPPORTED_LANGUAGES } from "@/shared/localization";
import { colors, radii } from "@/shared/theme";

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();

  return (
    <Screen withHeader>
      <View style={styles.list} accessibilityRole="radiogroup">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const selected = i18n.language === lang.code;
          return (
            <Pressable
              key={lang.code}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => void changeAppLanguage(lang.code)}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                {lang.nativeName}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.footer}>
        <AppButton label={t("language.done")} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 12,
    marginTop: 12,
  },
  option: {
    minHeight: 56,
    justifyContent: "center",
    paddingHorizontal: 18,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  optionSelected: {
    borderColor: colors.blueBorder,
    backgroundColor: colors.blueSoft,
  },
  optionText: {
    fontSize: 17,
    color: colors.ink,
  },
  optionTextSelected: {
    fontWeight: "600",
  },
  footer: {
    marginTop: "auto",
  },
});
