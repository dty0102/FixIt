import { useRouter } from "expo-router";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { callScript, languageTip } from "@/features/handoff/content";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { languageNativeName } from "@/shared/localization";
import { colors, radii } from "@/shared/theme";

const dial = (phone: string) => void Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`);

/** Call the office: a dial button and a script built from the case, in English with the renter's language below. */
export default function CallScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const lang = i18n.language;
  const { caseId, item, channel, bundle, loaded } = useFilingCase();

  if (!item || !channel) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }

  const english = callScript(i18n.getFixedT("en"), "en", bundle, item);
  const translated = lang === "en" ? null : callScript(t, lang, bundle, item);
  const tip = languageTip(channel, lang);

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("webform.filed")}
          variant={channel.phone ? "secondary" : "primary"}
          onPress={() => router.replace({ pathname: "/file/[caseId]/done", params: { caseId, channel: channel.id } })}
        />
      }
    >
      <ScreenTitle title={t("call.title", { agency: channel.agency })} />
      <View style={styles.body}>
        {channel.phone ? (
          <AppButton label={t("file.call", { phone: channel.phone })} onPress={() => dial(channel.phone as string)} />
        ) : (
          <InfoBox tone="warning">{t("call.noNumber")}</InfoBox>
        )}
        {channel.tty ? (
          <AppButton
            label={t("file.callTty", { phone: channel.tty })}
            variant="secondary"
            onPress={() => dial(channel.tty as string)}
          />
        ) : null}
        {tip.key ? (
          <InfoBox>{t(tip.key, { language: languageNativeName(lang).toLocaleLowerCase(lang) })}</InfoBox>
        ) : null}

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("call.scriptTitle")}
          </Text>
          {translated ? <Text style={styles.muted}>{t("call.scriptHintTranslated")}</Text> : null}
          {english.map((line, index) => (
            <View key={index} style={styles.line}>
              <Text style={styles.spoken} accessibilityLanguage="en">
                {line}
              </Text>
              {translated ? <Text style={styles.translation}>{translated[index]}</Text> : null}
            </View>
          ))}
        </View>

        <InfoBox>{t("call.writeDown")}</InfoBox>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 14,
  },
  section: {
    gap: 10,
    marginTop: 12,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  line: {
    gap: 4,
    padding: 14,
    borderRadius: radii.card / 2,
    backgroundColor: colors.card,
  },
  spoken: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: "600",
    color: colors.ink,
  },
  translation: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
  },
});
