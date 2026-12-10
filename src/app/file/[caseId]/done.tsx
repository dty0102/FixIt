import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { useCases } from "@/features/cases/CasesProvider";
import { markFiled } from "@/features/cases/logic";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";

/** "I filed it": which office (from the route) and the reference number, if they gave one. */
export default function FiledScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { caseId, item, channel, loaded } = useFilingCase();
  const { updateCase } = useCases();
  const [reference, setReference] = useState("");
  const [saving, setSaving] = useState(false);

  if (!item) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }

  const save = async () => {
    setSaving(true);
    try {
      await updateCase(
        markFiled(item, new Date(), { channelId: channel?.id, submitType: channel?.submitType, reference }),
      );
      router.dismissTo({ pathname: "/case/[caseId]", params: { caseId } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      scroll
      withHeader
      footer={<AppButton label={t("filed.save")} disabled={saving} onPress={() => void save()} />}
    >
      <ScreenTitle
        title={channel ? t("filed.titleWith", { agency: channel.agency }) : t("filed.title")}
        subtitle={t("filed.subtitle")}
      />
      <View style={styles.body}>
        <TextField
          label={t("filed.referenceLabel")}
          hint={t("filed.referenceHint")}
          value={reference}
          onChangeText={setReference}
          autoCapitalize="characters"
          autoCorrect={false}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 20,
  },
});
