import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { StatusChip } from "@/features/cases/components/StatusChip";
import { useCases } from "@/features/cases/CasesProvider";
import { displayStatus, markFixed, startFiling, stopFiling } from "@/features/cases/logic";
import type { Case } from "@/features/cases/types";
import { findCaseChannel } from "@/features/handoff/content";
import { fromIsoDate } from "@/features/intake/logic";
import { issueIcon } from "@/features/intake/issueIcons";
import { formatUnit } from "@/features/letter/content";
import { shareLetterPdf } from "@/features/letter/delivery";
import { localize } from "@/features/routing";
import { useRules } from "@/features/rules/RulesProvider";
import { AppButton } from "@/shared/components/AppButton";
import { InfoBox } from "@/shared/components/InfoBox";
import { Screen } from "@/shared/components/Screen";
import { formatDate } from "@/shared/format";
import { colors } from "@/shared/theme";

function confirmDelete(title: string, body: string, confirm: string, cancel: string): Promise<boolean> {
  if (Platform.OS === "web") {
    return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  }
  return new Promise((resolve) =>
    Alert.alert(title, body, [
      { text: cancel, style: "cancel", onPress: () => resolve(false) },
      { text: confirm, style: "destructive", onPress: () => resolve(true) },
    ]),
  );
}

/** One saved case: its deadline, timeline and, once the deadline passes, "Is it fixed?" and where to file. */
export default function CaseScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const lang = i18n.language;
  const { caseId } = useLocalSearchParams<{ caseId: string }>();
  const { bundle } = useRules();
  const { getCase, updateCase, removeCase, loaded } = useCases();
  const item = getCase(caseId);
  const [busy, setBusy] = useState(false);

  const now = new Date();
  if (!item) {
    return (
      <Screen withHeader>
        {loaded ? <InfoBox tone="warning">{t("caseDetail.notFound")}</InfoBox> : null}
      </Screen>
    );
  }

  const status = displayStatus(item, now);
  const dueAt = new Date(item.deadline.dueAt);
  const date = (iso: string) => formatDate(fromIsoDate(iso), lang);

  const change = async (next: Case) => {
    setBusy(true);
    try {
      await updateCase(next);
    } finally {
      setBusy(false);
    }
  };

  const openFiling = () => router.push({ pathname: "/file/[caseId]", params: { caseId: item.id } });

  const remove = async () => {
    const ok = await confirmDelete(
      t("caseDetail.deleteTitle"),
      t("caseDetail.deleteBody"),
      t("caseDetail.deleteConfirm"),
      t("caseDetail.cancel"),
    );
    if (ok) {
      await removeCase(item.id);
      router.dismissTo("/");
    }
  };

  const issueLabel = (id: string) => {
    const issue = bundle.issues.find((i) => i.id === id);
    return issue ? `${issueIcon(issue.icon)} ${localize(issue.label, lang)}` : id;
  };

  const footer = (() => {
    switch (status) {
      case "waiting":
        return (
          <AppButton
            label={t("caseDetail.fixedEarly")}
            variant="secondary"
            disabled={busy}
            onPress={() => void change(markFixed(item, new Date()))}
          />
        );
      case "due":
        return (
          <>
            <AppButton
              label={t("caseDetail.fixedNo")}
              disabled={busy}
              onPress={() => void change(startFiling(item, new Date())).then(openFiling)}
            />
            <AppButton
              label={t("caseDetail.fixedYes")}
              variant="secondary"
              disabled={busy}
              onPress={() => void change(markFixed(item, new Date()))}
            />
          </>
        );
      case "filing":
        return (
          <>
            <AppButton label={t("caseDetail.seeWhereToFile")} disabled={busy} onPress={openFiling} />
            <AppButton
              label={t("caseDetail.notNow")}
              variant="secondary"
              disabled={busy}
              onPress={() => void change(stopFiling(item, new Date()))}
            />
          </>
        );
      case "filed":
        return (
          <AppButton
            label={t("caseDetail.fixedEarly")}
            variant="secondary"
            disabled={busy}
            onPress={() => void change(markFixed(item, new Date()))}
          />
        );
      default:
        return null;
    }
  })();

  const lastFiling = item.filings[item.filings.length - 1];

  return (
    <Screen scroll withHeader footer={footer}>
      <View style={styles.header}>
        <StatusChip status={status} />
        <Text style={styles.title} accessibilityRole="header">
          {item.issues.map((i) => issueLabel(i.id)).join(" · ")}
        </Text>
        <Text style={styles.muted}>
          {item.address.line}
          {item.address.unit ? `, ${formatUnit(item.address.unit)}` : ""}
        </Text>
      </View>

      {status === "waiting" ? (
        <InfoBox>
          {`${t("caseDetail.waitingBody", { date: formatDate(dueAt, lang) })} ${t(
            item.reminderId ? "caseDetail.reminderOn" : "caseDetail.reminderOff",
          )}`}
        </InfoBox>
      ) : null}
      {status === "due" ? (
        <InfoBox tone="warning" title={t("caseDetail.dueTitle")}>
          {t("caseDetail.dueBody", { date: formatDate(dueAt, lang) })}
        </InfoBox>
      ) : null}
      {status === "filed" && lastFiling ? (
        <InfoBox>{t("caseDetail.filedBody", { date: date(lastFiling.filedOn) })}</InfoBox>
      ) : null}
      {status === "fixed" && item.fixedOn ? (
        <InfoBox>{t("caseDetail.fixedBody", { date: date(item.fixedOn) })}</InfoBox>
      ) : null}

      {status === "filing" ? <InfoBox title={t("file.title")}>{t("caseDetail.filingBody")}</InfoBox> : null}

      <View style={styles.section}>
        <Text style={styles.heading} accessibilityRole="header">
          {t("caseDetail.timelineTitle")}
        </Text>
        <TimelineItem
          text={t(`caseDetail.eventNotice_${item.notice.method}`, { date: date(item.notice.sentOn) })}
          done
        />
        <TimelineItem text={t("caseDetail.eventSaved", { date: formatDate(new Date(item.createdAt), lang) })} done />
        <TimelineItem
          text={t("caseDetail.eventDeadline", { date: formatDate(dueAt, lang) })}
          detail={t(item.deadline.isFallback ? "caseDetail.deadlineGuideline" : "caseDetail.deadlineLegal")}
          done={now >= dueAt}
        />
        {item.filings.map((filing, index) => {
          const office = findCaseChannel(bundle, item, filing.channelId);
          return (
            <TimelineItem
              key={index}
              text={
                office
                  ? t("caseDetail.eventFiledWith", { agency: office.agency, date: date(filing.filedOn) })
                  : t("caseDetail.eventFiled", { date: date(filing.filedOn) })
              }
              detail={filing.reference ? t("caseDetail.reference", { reference: filing.reference }) : undefined}
              done
            />
          );
        })}
        {item.fixedOn ? <TimelineItem text={t("caseDetail.eventFixed", { date: date(item.fixedOn) })} done /> : null}
      </View>

      {item.photos.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("caseDetail.photosTitle")}
          </Text>
          <Thumbnails uris={item.photos} />
        </View>
      ) : null}

      {item.notice.deliveredBy ? (
        <View style={styles.section}>
          <Text style={styles.heading} accessibilityRole="header">
            {t("caseDetail.proofTitle")}
          </Text>
          {item.notice.proofPhotos.length > 0 ? <Thumbnails uris={item.notice.proofPhotos} /> : null}
          {item.notice.noProof ? <InfoBox tone="warning">{t("summary.letterNoProof")}</InfoBox> : null}
          {item.notice.letterPdf ? (
            <AppButton
              label={t("caseDetail.shareLetter")}
              variant="secondary"
              onPress={() => void shareLetterPdf(item.notice.letterPdf as string, t("caseDetail.shareLetter"))}
            />
          ) : null}
        </View>
      ) : null}

      <Pressable accessibilityRole="button" onPress={() => void remove()} style={styles.deleteButton} hitSlop={8}>
        <Text style={styles.deleteText}>{t("caseDetail.delete")}</Text>
      </Pressable>
      <Text style={styles.disclaimer}>{t("common.notLegalAdvice")}</Text>
    </Screen>
  );
}

function TimelineItem({ text, detail, done }: { text: string; detail?: string; done: boolean }) {
  return (
    <View style={styles.timelineRow}>
      <View style={[styles.dot, done && styles.dotDone]} />
      <View style={styles.flex}>
        <Text style={styles.text}>{text}</Text>
        {detail ? <Text style={styles.muted}>{detail}</Text> : null}
      </View>
    </View>
  );
}

function Thumbnails({ uris }: { uris: string[] }) {
  return (
    <View style={styles.photos}>
      {uris.map((uri) => (
        <Image key={uri} source={{ uri }} style={styles.photo} contentFit="cover" accessibilityIgnoresInvertColors />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    color: colors.ink,
  },
  section: {
    gap: 12,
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
  muted: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  dot: {
    width: 12,
    height: 12,
    marginTop: 6,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.blueBorder,
  },
  dotDone: {
    backgroundColor: colors.blue,
    borderColor: colors.blue,
  },
  flex: {
    flex: 1,
  },
  photos: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  photo: {
    width: 92,
    height: 92,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  deleteButton: {
    alignSelf: "center",
    marginTop: 34,
    paddingVertical: 10,
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.danger,
  },
  disclaimer: {
    marginTop: 18,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
    textAlign: "center",
  },
});
