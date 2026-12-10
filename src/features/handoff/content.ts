import type { TFunction } from "i18next";

import type { Case } from "@/features/cases/types";
import { fromIsoDate } from "@/features/intake/logic";
import { addressWithUnit, formatLetterDate } from "@/features/letter/content";
import {
  issueDetail,
  localize,
  resolveChannels,
  type Channel,
  type RoutingResult,
  type RulesBundle,
} from "@/features/routing";
import { formatDate } from "@/shared/format";

/** Where to file for a saved case, under the rules the app has now. */
export function caseRouting(bundle: RulesBundle, item: Case): RoutingResult {
  return resolveChannels(
    bundle,
    item.jurisdictionChain,
    item.issues.map((i) => i.id),
    item.building,
  );
}

/** Every channel that could be offered for the case, by id (resolved placeholders included). */
export function findCaseChannel(bundle: RulesBundle, item: Case, channelId: string | undefined): Channel | undefined {
  if (!channelId) {
    return undefined;
  }
  return (
    caseRouting(bundle, item).matches.find((m) => m.channel.id === channelId)?.channel ??
    bundle.channels.find((c) => c.id === channelId)
  );
}

/** "Heat: no heat at all" lines, in the given language. */
function problemLines(bundle: RulesBundle, item: Case, language: string): string[] {
  return item.issues.map((selected) => {
    const issue = bundle.issues.find((i) => i.id === selected.id);
    const label = issue ? localize(issue.label, language) : selected.id;
    const detail = issueDetail(bundle, selected, language);
    return detail ? `${label}: ${detail.charAt(0).toLocaleLowerCase(language)}${detail.slice(1)}` : label;
  });
}

const METHOD_WORDS: Record<Case["notice"]["method"], string> = {
  email: "by email",
  mail: "by mail",
  hand: "by hand",
  other: "in writing",
};

export type ComplaintField = {
  id: string;
  /** i18n key for the label shown to the renter. */
  labelKey: string;
  /** In English, the language agency forms expect. */
  value: string;
};

/** The answers an agency form usually asks for, ready to copy one at a time. Empty ones are left out. */
export function complaintFields(bundle: RulesBundle, item: Case): ComplaintField[] {
  const fields: [string, string | undefined][] = [
    ["address", item.address.street || item.address.line.split(", ")[0]],
    ["unit", item.address.unit?.trim()],
    ["city", item.address.city],
    ["zip", item.address.zip],
    ["fullAddress", addressWithUnit(item.address.line, item.address.unit)],
    ["problems", problemLines(bundle, item, "en").join("\n")],
    ["description", item.description.trim()],
    ["started", item.problemStarted],
    ["landlord", item.landlordContact.name.trim()],
    [
      "notice",
      `${formatLetterDate(fromIsoDate(item.notice.sentOn))}, ${METHOD_WORDS[item.notice.method]}`,
    ],
    ["deadline", formatLetterDate(new Date(item.deadline.dueAt))],
    ["name", item.renter.name.trim()],
    ["phone", item.renter.phone.trim()],
    ["email", item.renter.email.trim()],
  ];
  return fields
    .filter((f): f is [string, string] => Boolean(f[1]?.trim()))
    .map(([id, value]) => ({ id, labelKey: `handoffField.${id}`, value }));
}

export type ComplaintEmail = { to: string; subject: string; body: string };

/** A complaint email to an agency, in English, from the renter's own mail app. */
export function complaintEmail(bundle: RulesBundle, item: Case, channel: Channel): ComplaintEmail {
  const address = addressWithUnit(item.address.line, item.address.unit);
  const problems = problemLines(bundle, item, "en");
  const attachments = [
    item.notice.letterPdf ? "a copy of my letter to the landlord" : undefined,
    item.photos.length > 0 ? `${item.photos.length === 1 ? "a photo" : `${item.photos.length} photos`} of the conditions` : undefined,
    item.notice.proofPhotos.length > 0 ? "proof that the letter was delivered" : undefined,
  ].filter((v): v is string => Boolean(v));
  const contact = [item.renter.phone.trim(), item.renter.email.trim()].filter(Boolean);
  const landlord = item.landlordContact.name.trim();

  const paragraphs = [
    "Hello,",
    `I am a tenant at ${address}, and I would like to file a housing complaint about conditions in my apartment that my landlord has not repaired:`,
    problems.map((p) => `- ${p}`).join("\n"),
    item.description.trim() || undefined,
    item.problemStarted ? `These problems started ${item.problemStarted}.` : undefined,
    `I notified my landlord${landlord ? `, ${landlord},` : ""} in writing on ${formatLetterDate(
      fromIsoDate(item.notice.sentOn),
    )}${item.notice.method === "other" ? "" : ` (${METHOD_WORDS[item.notice.method]})`}. The repairs were due by ${formatLetterDate(
      new Date(item.deadline.dueAt),
    )} and have not been made.`,
    attachments.length > 0 ? `I have attached ${joinList(attachments)}.` : undefined,
    "Please let me know how to schedule an inspection, and send me a complaint or reference number.",
    ["Thank you,", item.renter.name.trim(), address, ...contact].filter(Boolean).join("\n"),
  ].filter((p): p is string => Boolean(p));

  return {
    to: channel.email ?? "",
    subject: `Housing complaint: ${problems.length === 1 ? problems[0].split(":")[0].toLowerCase() : "repairs not made"}, ${address}`,
    body: paragraphs.join("\n\n"),
  };
}

function joinList(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** What to say on the phone, one line at a time, in the language of `t` (English to read aloud; the renter's to understand it). */
export function callScript(t: TFunction, language: string, bundle: RulesBundle, item: Case): string[] {
  return [
    t("callScript.intro"),
    t("callScript.address", { address: addressWithUnit(item.address.line, item.address.unit) }),
    t("callScript.problems", { problems: problemLines(bundle, item, language).join("; ") }),
    t("callScript.notice", {
      noticeDate: formatDate(fromIsoDate(item.notice.sentOn), language),
      dueDate: formatDate(new Date(item.deadline.dueAt), language),
    }),
    t(item.notice.letterPdf || item.photos.length > 0 ? "callScript.evidence" : "callScript.evidenceLetter"),
    t("callScript.ask"),
  ];
}

/** "Ask for Spanish" when the office offers the renter's language; otherwise ask about an interpreter. */
export function languageTip(channel: Channel, language: string): { key: string; offered: boolean } {
  if (language === "en") {
    return { key: "", offered: true };
  }
  return channel.languages.includes(language)
    ? { key: "call.askForLanguage", offered: true }
    : { key: "call.askInterpreter", offered: false };
}
