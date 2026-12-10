import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

import { fromIsoDate } from "@/features/intake/logic";
import { GENERIC_TOWN_HALL_CHANNEL_ID, localize, type ChannelMatch, type RulesBundle } from "@/features/routing";
import { formatDate } from "@/shared/format";
import { colors, radii } from "@/shared/theme";

type ChannelCardProps = {
  match: ChannelMatch;
  bundle: RulesBundle;
  primary?: boolean;
  /** Hand-off buttons (screen 6). */
  children?: ReactNode;
};

/** A filing channel: who, how to reach them, what happens next, and (on screen 6) what to do. */
export function ChannelCard({ match, bundle, primary = false, children }: ChannelCardProps) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const { channel } = match;
  // "Call your town hall" standing in for a town office we don't have yet: name the office to ask for.
  const askFor = channel.id === GENERIC_TOWN_HALL_CHANNEL_ID ? match.replacedPlaceholder : undefined;

  const contact = [
    channel.url,
    channel.email,
    channel.phone ? `☎ ${channel.phone}` : undefined,
    channel.tty ? `TTY ${channel.tty}` : undefined,
  ].filter(Boolean);
  const issueNames = match.issues
    .map((id) => bundle.issues.find((i) => i.id === id))
    .map((issue) => (issue ? localize(issue.label, lang) : ""))
    .filter(Boolean)
    .join(", ");

  return (
    <View style={[styles.card, primary && styles.primary]}>
      {primary ? <Text style={styles.badge}>{t("summary.startHere")}</Text> : null}
      <Text style={styles.agency}>{askFor ? askFor.agency : channel.agency}</Text>
      {askFor ? <Text style={styles.body}>{localize(askFor.whatNext, lang)}</Text> : null}
      {contact.length > 0 ? <Text style={styles.contact}>{contact.join("\n")}</Text> : null}
      <Text style={styles.meta}>{t("summary.covers", { issues: issueNames })}</Text>
      {match.uncertain.map((fact) => (
        <Text key={fact} style={styles.warning}>
          {t(`summary.dependsOn_${fact}`)}
        </Text>
      ))}
      {primary || askFor ? <Text style={styles.body}>{localize(channel.whatNext, lang)}</Text> : null}
      {!channel.verified ? <Text style={styles.warning}>{t("summary.unverified")}</Text> : null}
      {askFor ? null : (
        <Text style={styles.meta}>
          {t("summary.lastChecked", { date: formatDate(fromIsoDate(channel.lastVerified), lang) })}
        </Text>
      )}
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    padding: 16,
    gap: 6,
  },
  primary: {
    borderColor: colors.blueBorder,
    backgroundColor: colors.blueSoft,
  },
  badge: {
    alignSelf: "flex-start",
    fontSize: 12,
    fontWeight: "700",
    color: colors.white,
    backgroundColor: colors.blue,
    borderRadius: radii.pill,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  agency: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "700",
    color: colors.ink,
  },
  contact: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.ink,
  },
  body: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.ink,
  },
  meta: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
  actions: {
    marginTop: 8,
    gap: 8,
  },
  warning: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
    color: colors.warning,
  },
});
