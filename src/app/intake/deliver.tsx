import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { toIsoDate } from "@/features/intake/logic";
import { createLetterPdf, emailLetter, shareLetterPdf } from "@/features/letter/delivery";
import { useDraftLetter } from "@/features/letter/useDraftLetter";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { colors } from "@/shared/theme";

type Method = "email" | "print" | "other";

const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

/** How the letter goes out: the mail app, a PDF to print, or some other way. */
export default function DeliverScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { draft, update } = useIntake();
  const letter = useDraftLetter();

  const [method, setMethod] = useState<Method | undefined>(draft.letter.deliveredBy);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // After the mail app closes without a clear "sent", ask the renter.
  const [confirm, setConfirm] = useState<{ pdfUri?: string; mailto: boolean } | null>(null);

  const landlordEmail = draft.landlordContact.email;
  const emailReady = looksLikeEmail(landlordEmail);

  const recordEmailSent = (pdfUri: string | undefined) => {
    update({
      landlord: { status: "written", noticeDate: toIsoDate(new Date()), method: "email" },
      letter: { ...draft.letter, sent: true, deliveredBy: "email", pdfUri, noProof: false },
    });
    router.dismissTo("/intake/summary");
  };

  const sendEmail = async () => {
    setBusy(true);
    setError(null);
    let pdfUri: string | undefined;
    try {
      pdfUri = await createLetterPdf(letter, "email");
    } catch {
      // The letter is also in the email body, so a missing PDF doesn't block sending.
      pdfUri = undefined;
    }
    try {
      const outcome = await emailLetter({
        to: landlordEmail.trim(),
        letter,
        attachments: [...(pdfUri ? [pdfUri] : []), ...draft.photos],
      });
      if (outcome === "sent") {
        recordEmailSent(pdfUri);
      } else if (outcome !== "cancelled") {
        setConfirm({ pdfUri, mailto: outcome === "mailto" });
      }
    } catch {
      setError(t("deliver.pdfError"));
    } finally {
      setBusy(false);
    }
  };

  const printLetter = async () => {
    setBusy(true);
    setError(null);
    try {
      const pdfUri = await createLetterPdf(letter, "print");
      update({ letter: { ...draft.letter, deliveredBy: "print", pdfUri } });
      const shared = await shareLetterPdf(pdfUri, t("deliver.print"));
      if (!shared) {
        setError(t("deliver.shareUnavailable"));
        return;
      }
      router.push({ pathname: "/intake/proof", params: { mode: "print" } });
    } catch {
      setError(t("deliver.pdfError"));
    } finally {
      setBusy(false);
    }
  };

  const footer = (() => {
    if (busy) {
      return (
        <View style={styles.busy} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.blue} />
          <Text style={styles.busyText}>{t("deliver.working")}</Text>
        </View>
      );
    }
    if (confirm) {
      return (
        <>
          <AppButton label={t("deliver.confirmSentYes")} onPress={() => recordEmailSent(confirm.pdfUri)} />
          <AppButton label={t("deliver.confirmSentNo")} variant="secondary" onPress={() => setConfirm(null)} />
        </>
      );
    }
    switch (method) {
      case "email":
        return <AppButton label={t("deliver.sendEmail")} disabled={!emailReady} onPress={() => void sendEmail()} />;
      case "print":
        return <AppButton label={t("deliver.makePdf")} onPress={() => void printLetter()} />;
      case "other":
        return (
          <AppButton
            label={t("deliver.continueToProof")}
            onPress={() => router.push({ pathname: "/intake/proof", params: { mode: "other" } })}
          />
        );
      default:
        return <AppButton label={t("common.continue")} disabled onPress={() => undefined} />;
    }
  })();

  return (
    <Screen scroll withHeader footer={footer}>
      <ScreenTitle title={t("deliver.title")} subtitle={t("deliver.subtitle")} />
      <View style={styles.body}>
        <OptionGroup<Method>
          options={[
            { value: "email", label: t("deliver.email"), description: t("deliver.emailDesc") },
            { value: "print", label: t("deliver.print"), description: t("deliver.printDesc") },
            { value: "other", label: t("deliver.other"), description: t("deliver.otherDesc") },
          ]}
          value={method}
          onChange={(value) => {
            setMethod(value);
            setConfirm(null);
            setError(null);
          }}
        />

        {method === "email" ? (
          <TextField
            label={t("deliver.landlordEmailLabel")}
            hint={emailReady ? undefined : t("deliver.landlordEmailNeeded")}
            value={landlordEmail}
            onChangeText={(email) => update({ landlordContact: { ...draft.landlordContact, email } })}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="off"
          />
        ) : null}

        {confirm ? (
          <InfoBox title={t("deliver.confirmSentTitle")}>{confirm.mailto ? t("deliver.mailtoNote") : null}</InfoBox>
        ) : null}
        {error ? <InfoBox tone="danger">{error}</InfoBox> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 24,
  },
  busy: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 54,
  },
  busyText: {
    fontSize: 16,
    color: colors.muted,
  },
});
