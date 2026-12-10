import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { fromIsoDate, isLandlordComplete, toIsoDate } from "@/features/intake/logic";
import type { LandlordStatus, NoticeMethod } from "@/features/intake/types";
import { DateField } from "@/shared/components/DateField";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { Screen } from "@/shared/components/Screen";
import { formatDate } from "@/shared/format";

/** Screen 5: has the landlord been told in writing? Phone or in person usually doesn't count. */
export default function LandlordScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { draft, update } = useIntake();
  const { status, noticeDate, method } = draft.landlord;

  const today = new Date();
  const dateValue = noticeDate ? fromIsoDate(noticeDate) : today;

  const setStatus = (value: LandlordStatus) =>
    update({
      landlord:
        value === "written"
          ? { status: value, noticeDate: noticeDate ?? toIsoDate(today), method }
          : { status: value },
    });

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("common.continue")}
          disabled={!isLandlordComplete(draft)}
          onPress={() => router.push("/intake/summary")}
        />
      }
    >
      <ScreenTitle title={t("landlord.title")} subtitle={t("landlord.subtitle")} />
      <View style={styles.body}>
        <OptionGroup<LandlordStatus>
          options={[
            { value: "written", label: t("landlord.written"), description: t("landlord.writtenHint") },
            { value: "verbal", label: t("landlord.verbal"), description: t("landlord.verbalHint") },
            { value: "none", label: t("landlord.none") },
          ]}
          value={status}
          onChange={setStatus}
        />

        {status === "verbal" ? (
          <InfoBox tone="warning" title={t("landlord.verbalNoteTitle")}>
            {t("landlord.verbalNoteBody")}
          </InfoBox>
        ) : null}

        {status === "written" ? (
          <>
            <DateField
              label={t("landlord.dateLabel")}
              value={dateValue}
              maximumDate={today}
              displayValue={formatDate(dateValue, i18n.language)}
              onChange={(date) => update({ landlord: { ...draft.landlord, noticeDate: toIsoDate(date) } })}
            />
            <OptionGroup<NoticeMethod>
              label={t("landlord.methodLabel")}
              options={[
                { value: "email", label: t("landlord.methodEmail") },
                { value: "mail", label: t("landlord.methodMail") },
                { value: "hand", label: t("landlord.methodHand") },
                { value: "other", label: t("landlord.methodOther") },
              ]}
              value={method}
              onChange={(value) => update({ landlord: { ...draft.landlord, method: value } })}
            />
          </>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 24,
  },
});
