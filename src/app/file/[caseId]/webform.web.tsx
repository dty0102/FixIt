import { useRouter } from "expo-router";
import { Linking, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { CopyPanel } from "@/features/handoff/components/CopyPanel";
import { complaintFields } from "@/features/handoff/content";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { colors } from "@/shared/theme";

/** Web preview: no in-app browser, so the form opens in a new tab with the copy panel here. */
export default function WebFormScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { caseId, item, channel, bundle, loaded } = useFilingCase();

  if (!item || !channel?.url) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }
  const url = channel.url;

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("webform.filed")}
          onPress={() => router.replace({ pathname: "/file/[caseId]/done", params: { caseId, channel: channel.id } })}
        />
      }
    >
      <ScreenTitle title={channel.agency} />
      <View style={styles.body}>
        <AppButton label={t("webform.openInBrowser")} variant="secondary" onPress={() => void Linking.openURL(url)} />
        <Text style={styles.heading} accessibilityRole="header">
          {t("webform.copyTitle")}
        </Text>
        <CopyPanel fields={complaintFields(bundle, item)} />
        <Text style={styles.privacy}>{t("webform.privacy")}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 14,
  },
  heading: {
    marginTop: 10,
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  privacy: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
});
