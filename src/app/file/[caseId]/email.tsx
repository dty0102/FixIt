import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { complaintEmail } from "@/features/handoff/content";
import { useFilingCase } from "@/features/handoff/useFilingCase";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { composeEmail } from "@/shared/email";
import { colors, radii } from "@/shared/theme";

/** A complaint email to the agency, with the letter, photos and proof attached; the renter sends it. */
export default function FileEmailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { caseId, item, channel, bundle, loaded } = useFilingCase();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<{ mailto: boolean } | null>(null);
  const [failed, setFailed] = useState(false);

  if (!item || !channel?.email) {
    return <Screen withHeader>{loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}</Screen>;
  }

  const email = complaintEmail(bundle, item, channel);
  const attachments = [
    ...(item.notice.letterPdf ? [item.notice.letterPdf] : []),
    ...item.photos,
    ...item.notice.proofPhotos,
  ];
  const done = () =>
    router.replace({ pathname: "/file/[caseId]/done", params: { caseId, channel: channel.id } });

  const send = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const outcome = await composeEmail({ ...email, attachments });
      if (outcome === "sent") {
        done();
      } else if (outcome !== "cancelled") {
        setConfirm({ mailto: outcome === "mailto" });
      }
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const footer = confirm ? (
    <>
      <AppButton label={t("deliver.confirmSentYes")} onPress={done} />
      <AppButton label={t("deliver.confirmSentNo")} variant="secondary" onPress={() => setConfirm(null)} />
    </>
  ) : (
    <AppButton label={t("fileEmail.send")} disabled={busy} onPress={() => void send()} />
  );

  return (
    <Screen scroll withHeader footer={footer}>
      <ScreenTitle title={t("fileEmail.title")} subtitle={t("fileEmail.subtitle")} />
      <View style={styles.page} accessibilityLanguage="en">
        <Text style={styles.meta}>
          {t("fileEmail.to")}: <Text style={styles.strong}>{email.to}</Text>
        </Text>
        <Text style={styles.meta}>
          {t("fileEmail.subject")}: <Text style={styles.strong}>{email.subject}</Text>
        </Text>
        <View style={styles.rule} />
        <Text style={styles.body}>{email.body}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("fileEmail.attachmentsTitle")}
        </Text>
        {item.notice.letterPdf ? <Text style={styles.text}>📄 {t("fileEmail.attachLetter")}</Text> : null}
        {item.photos.length > 0 ? (
          <Text style={styles.text}>🖼️ {t("fileEmail.attachPhotos", { count: item.photos.length })}</Text>
        ) : null}
        {item.notice.proofPhotos.length > 0 ? (
          <Text style={styles.text}>🧾 {t("fileEmail.attachProof", { count: item.notice.proofPhotos.length })}</Text>
        ) : null}
        {attachments.length === 0 ? <Text style={styles.muted}>{t("fileEmail.noAttachments")}</Text> : null}
      </View>

      {confirm ? (
        <InfoBox title={t("deliver.confirmSentTitle")}>{confirm.mailto ? t("deliver.mailtoNote") : null}</InfoBox>
      ) : null}
      {failed ? <InfoBox tone="danger">{t("summary.saveFailed")}</InfoBox> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 8,
    padding: 18,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  meta: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  strong: {
    color: colors.ink,
    fontWeight: "600",
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginVertical: 6,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.ink,
  },
  section: {
    gap: 8,
    marginTop: 24,
    marginBottom: 12,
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
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
});
