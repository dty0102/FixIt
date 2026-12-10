import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { LegalAidSection } from "@/features/handoff/components/LegalAidSection";
import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { chainFor } from "@/features/intake/logic";
import { LetterPreview } from "@/features/letter/components/LetterPreview";
import { useDraftLetter } from "@/features/letter/useDraftLetter";
import { legalAidFor } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { TextField } from "@/shared/components/TextField";
import { colors } from "@/shared/theme";

/** The repair letter: the renter's and landlord's details, and a live preview. */
export default function LetterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { draft, update } = useIntake();
  const { bundle } = useRules();
  const letter = useDraftLetter();
  const hasName = draft.renter.name.trim().length > 0;

  const setRenter = (patch: Partial<typeof draft.renter>) => update({ renter: { ...draft.renter, ...patch } });
  const setLandlord = (patch: Partial<typeof draft.landlordContact>) =>
    update({ landlordContact: { ...draft.landlordContact, ...patch } });

  return (
    <Screen
      scroll
      withHeader
      footer={
        <>
          {!hasName ? <Text style={styles.footerHint}>{t("letter.nameRequired")}</Text> : null}
          <AppButton label={t("letter.toDelivery")} disabled={!hasName} onPress={() => router.push("/intake/deliver")} />
        </>
      }
    >
      <ScreenTitle title={t("letter.title")} subtitle={t("letter.subtitle")} />

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("letter.yourDetails")}
        </Text>
        <TextField
          label={t("letter.nameLabel")}
          value={draft.renter.name}
          onChangeText={(name) => setRenter({ name })}
          autoComplete="name"
          textContentType="name"
          autoCapitalize="words"
        />
        <TextField
          label={t("letter.phoneLabel")}
          value={draft.renter.phone}
          onChangeText={(phone) => setRenter({ phone })}
          autoComplete="tel"
          textContentType="telephoneNumber"
          keyboardType="phone-pad"
        />
        <TextField
          label={t("letter.emailLabel")}
          value={draft.renter.email}
          onChangeText={(email) => setRenter({ email })}
          autoComplete="email"
          textContentType="emailAddress"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("letter.landlordDetails")}
        </Text>
        <TextField
          label={t("letter.landlordNameLabel")}
          hint={t("letter.landlordNameHint")}
          value={draft.landlordContact.name}
          onChangeText={(name) => setLandlord({ name })}
          autoCapitalize="words"
        />
        <TextField
          label={t("letter.landlordEmailLabel")}
          hint={t("letter.landlordEmailHint")}
          value={draft.landlordContact.email}
          onChangeText={(email) => setLandlord({ email })}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="off"
        />
        <TextField
          label={t("letter.startedLabel")}
          hint={t("letter.startedHint")}
          placeholder={t("letter.startedPlaceholder")}
          value={draft.problemStarted}
          onChangeText={(problemStarted) => update({ problemStarted })}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("letter.previewTitle")}
        </Text>
        <InfoBox>{t("letter.englishNote")}</InfoBox>
        <LetterPreview letter={letter} />
      </View>

      <LegalAidSection entries={legalAidFor(bundle, chainFor(bundle, draft))} />
      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 16,
    marginBottom: 28,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  disclaimer: {
    marginTop: 22,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
  footerHint: {
    fontSize: 14,
    textAlign: "center",
    color: colors.muted,
  },
});
