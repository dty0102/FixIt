import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ChannelCard } from "@/features/handoff/components/ChannelCard";
import { LegalAidSection } from "@/features/handoff/components/LegalAidSection";
import { caseRouting } from "@/features/handoff/content";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { legalAidFor, localize, type Channel } from "@/features/routing";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

/** Screen 6: where to file, with a ready email, form helper or call script for each office. */
export default function FileScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const lang = i18n.language;
  const { caseId, item, bundle, loaded } = useFilingCase();

  if (!item) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }

  const routing = caseRouting(bundle, item);
  const [primary, ...others] = routing.matches;
  const go = (screen: "email" | "webform" | "call" | "done", channel?: Channel) =>
    router.push({
      pathname: `/file/[caseId]/${screen}`,
      params: channel ? { caseId, channel: channel.id } : { caseId },
    });

  const actions = (channel: Channel, isPrimary: boolean) => {
    const variant = isPrimary ? "primary" : "secondary";
    const buttons = [];
    if (channel.submitType === "email" && channel.email) {
      buttons.push(<AppButton key="email" label={t("file.writeEmail")} variant={variant} onPress={() => go("email", channel)} />);
    }
    if (channel.submitType === "web_form" && channel.url) {
      buttons.push(<AppButton key="form" label={t("file.openForm")} variant={variant} onPress={() => go("webform", channel)} />);
    }
    const lead = buttons.length === 0;
    buttons.push(
      <AppButton
        key="call"
        label={channel.phone ? t("file.call", { phone: channel.phone }) : t("file.seeScript")}
        variant={lead ? variant : "secondary"}
        onPress={() => go("call", channel)}
      />,
    );
    return buttons;
  };

  return (
    <Screen
      scroll
      withHeader
      footer={<AppButton label={t("file.filedOtherWay")} variant="secondary" onPress={() => go("done")} />}
    >
      <ScreenTitle title={t("file.title")} subtitle={t("file.subtitle")} />

      {primary ? (
        <View style={styles.cards}>
          <ChannelCard match={primary} bundle={bundle} primary>
            {actions(primary.channel, true)}
          </ChannelCard>
          {others.length > 0 ? <Text style={styles.subheading}>{t("summary.otherOptions")}</Text> : null}
          {others.map((match) => (
            <ChannelCard key={match.channel.id} match={match} bundle={bundle}>
              {actions(match.channel, false)}
            </ChannelCard>
          ))}
        </View>
      ) : (
        <InfoBox title={t("summary.fallbackTitle")}>{t("summary.fallbackBody")}</InfoBox>
      )}

      {primary && primary.channel.prepare.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("file.prepareTitle")}
          </Text>
          {primary.channel.prepare.map((line, index) => (
            <Text key={index} style={styles.text}>
              • {localize(line, lang)}
            </Text>
          ))}
        </View>
      ) : null}

      <LegalAidSection entries={legalAidFor(bundle, item.jurisdictionChain)} />

      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cards: {
    gap: 12,
  },
  subheading: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: "600",
    color: colors.muted,
  },
  section: {
    gap: 8,
    marginTop: 26,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  text: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.ink,
  },
  disclaimer: {
    marginTop: 26,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
