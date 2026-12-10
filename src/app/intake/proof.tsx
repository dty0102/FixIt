import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { fromIsoDate, toIsoDate } from "@/features/intake/logic";
import { AppButton } from "@/shared/components/AppButton";
import { DateField } from "@/shared/components/DateField";
import { InfoBox } from "@/shared/components/InfoBox";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { PhotoPicker } from "@/shared/components/PhotoPicker";
import { Screen } from "@/shared/components/Screen";
import { formatDate } from "@/shared/format";
import { colors } from "@/shared/theme";

const MAX_PROOF_PHOTOS = 4;

/**
 * Proof of delivery for a printed letter (mailed or handed over) or one sent another way.
 * The delivery date starts the landlord's deadline.
 */
export default function ProofScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const mode = modeParam === "print" ? "print" : "other";
  const { draft, update } = useIntake();

  const today = new Date();
  const [handover, setHandover] = useState<"mail" | "hand" | undefined>(
    draft.landlord.method === "mail" || draft.landlord.method === "hand" ? draft.landlord.method : undefined,
  );
  const [date, setDate] = useState(draft.landlord.noticeDate ? fromIsoDate(draft.landlord.noticeDate) : today);
  const [photos, setPhotos] = useState(draft.letter.proofPhotos);
  const [noProof, setNoProof] = useState(draft.letter.noProof);

  const ready = (mode === "other" || handover !== undefined) && (photos.length > 0 || noProof);

  const save = () => {
    update({
      landlord: { status: "written", noticeDate: toIsoDate(date), method: mode === "print" ? handover : "other" },
      letter: { ...draft.letter, sent: true, deliveredBy: mode, proofPhotos: photos, noProof: photos.length === 0 },
    });
    router.dismissTo("/intake/summary");
  };

  return (
    <Screen scroll withHeader footer={<AppButton label={t("proof.save")} disabled={!ready} onPress={save} />}>
      <ScreenTitle title={t(mode === "print" ? "proof.titlePrint" : "proof.titleOther")} />
      <View style={styles.body}>
        {mode === "print" ? (
          <OptionGroup<"mail" | "hand">
            options={[
              { value: "mail", label: t("proof.mailed"), description: t("proof.mailedDesc") },
              { value: "hand", label: t("proof.handed"), description: t("proof.handedDesc") },
            ]}
            value={handover}
            onChange={setHandover}
          />
        ) : null}

        <DateField
          label={t(mode === "print" ? "proof.dateDelivered" : "proof.dateSent")}
          value={date}
          maximumDate={today}
          displayValue={formatDate(date, i18n.language)}
          onChange={setDate}
        />

        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("proof.photosTitle")}
          </Text>
          <Text style={styles.hint}>{t(mode === "print" ? "proof.photosHintPrint" : "proof.photosHintOther")}</Text>
          <PhotoPicker
            photos={photos}
            max={MAX_PROOF_PHOTOS}
            onChange={(next) => {
              setPhotos(next);
              if (next.length > 0) {
                setNoProof(false);
              }
            }}
          />
          {photos.length === 0 ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: noProof }}
              onPress={() => setNoProof(!noProof)}
              style={({ pressed }) => [styles.check, pressed && styles.pressed]}
            >
              <View style={[styles.box, noProof && styles.boxChecked]}>
                {noProof ? (
                  <Text style={styles.tick} importantForAccessibility="no">
                    ✓
                  </Text>
                ) : null}
              </View>
              <Text style={styles.checkLabel}>{t("proof.noProof")}</Text>
            </Pressable>
          ) : null}
          {noProof ? <InfoBox tone="warning">{t("proof.noProofNote")}</InfoBox> : null}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 24,
  },
  section: {
    gap: 14,
  },
  heading: {
    fontSize: 19,
    fontWeight: "700",
    color: colors.ink,
  },
  hint: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
  },
  check: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 44,
  },
  pressed: {
    opacity: 0.7,
  },
  box: {
    width: 26,
    height: 26,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.blueBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: {
    backgroundColor: colors.blue,
    borderColor: colors.blue,
  },
  tick: {
    color: colors.white,
    fontSize: 16,
    fontWeight: "700",
  },
  checkLabel: {
    flex: 1,
    fontSize: 16,
    color: colors.ink,
  },
});
