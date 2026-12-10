import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { ScreenTitle } from "@/features/intake/components/ScreenTitle";
import { useIntake } from "@/features/intake/IntakeProvider";
import { issueIcon } from "@/features/intake/issueIcons";
import { urgentIssues } from "@/features/intake/logic";
import { localize } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox, infoBoxText } from "@/shared/components/InfoBox";
import { OptionGroup } from "@/shared/components/OptionGroup";
import { Screen } from "@/shared/components/Screen";

/** Screen 4: gas or fire goes to emergency help; otherwise shows which repairs count as urgent. */
export default function EmergencyCheckScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { bundle } = useRules();
  const { draft } = useIntake();
  const [danger, setDanger] = useState<boolean | undefined>();

  const urgent = urgentIssues(bundle, draft, new Date());
  const labelFor = (id: string) => {
    const issue = bundle.issues.find((i) => i.id === id);
    return issue ? `${issueIcon(issue.icon)} ${localize(issue.label, i18n.language)}` : id;
  };

  return (
    <Screen
      scroll
      withHeader
      footer={
        <AppButton
          label={t("common.continue")}
          disabled={danger === undefined}
          onPress={() => router.push(danger ? "/emergency" : "/intake/landlord")}
        />
      }
    >
      <ScreenTitle title={t("emergency.title")} />
      <View style={styles.body}>
        <OptionGroup<boolean>
          label={t("emergency.question")}
          layout="row"
          options={[
            { value: true, label: t("common.yes") },
            { value: false, label: t("common.no") },
          ]}
          value={danger}
          onChange={setDanger}
        />
        {urgent.length > 0 ? (
          <InfoBox tone="warning" title={t("emergency.urgentTitle")}>
            <View style={styles.list}>
              {urgent.map((id) => (
                <Text key={id} style={infoBoxText.body}>
                  {labelFor(id)}
                </Text>
              ))}
              <Text style={infoBoxText.body}>{t("emergency.urgentBody")}</Text>
            </View>
          </InfoBox>
        ) : (
          <InfoBox>{t("emergency.notUrgent")}</InfoBox>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: 24,
  },
  list: {
    gap: 4,
  },
});
