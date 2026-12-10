import { checkBuildingConditions, issueMatches, type UncertainFact } from "./conditions";
import type {
  BuildingFacts,
  Channel,
  IssueId,
  RoutingRule,
  RulesBundle,
} from "./types";
import { GENERIC_TOWN_HALL_CHANNEL_ID } from "./types";

export type ChannelMatch = {
  /** The channel to show, with placeholders already swapped for the town's office. */
  channel: Channel;
  /** The placeholder this channel stands in for, when it was swapped. */
  replacedPlaceholder?: Channel;
  /** The issues this channel covers. */
  issues: IssueId[];
  step: RoutingRule["step"];
  priority: number;
  /** Where the winning rule lives, e.g. "us-nj". */
  jurisdiction: string;
  /** Building facts the renter wasn't sure of that this match depends on. */
  uncertain: UncertainFact[];
};

export type RoutingResult = {
  /** Sorted best first. matches[0] is the primary channel. Empty means fallback advice only. */
  matches: ChannelMatch[];
  /** Issues no rule covers; the UI adds the general advice for these. */
  unroutedIssues: IssueId[];
};

type Candidate = {
  rule: RoutingRule;
  jurisdiction: string;
  uncertain: UncertainFact[];
};

/** The most specific place in the chain with at least one matching rule decides the issue. */
function matchIssue(
  bundle: RulesBundle,
  chain: string[],
  issue: IssueId,
  building: BuildingFacts,
): Candidate[] {
  for (const jurisdiction of chain) {
    const candidates: Candidate[] = [];
    for (const rule of bundle.routingRules) {
      if (rule.jurisdiction !== jurisdiction || !issueMatches(rule.issues, issue)) {
        continue;
      }
      const result = checkBuildingConditions(rule.conditions, building);
      if (result.match) {
        candidates.push({ rule, jurisdiction, uncertain: result.uncertain });
      }
    }
    if (candidates.length > 0) {
      return candidates;
    }
  }
  return [];
}

/** Swaps a placeholder channel for the town's own office, else its town hall, else the generic card. */
function resolvePlaceholder(
  bundle: RulesBundle,
  chain: string[],
  channel: Channel,
  channelsById: Map<string, Channel>,
): Channel {
  if (!channel.placeholder) {
    return channel;
  }
  for (const jurisdiction of chain) {
    const offices = bundle.localOffices[jurisdiction];
    const officeId = offices?.[channel.placeholder] ?? offices?.townHall;
    const office = officeId ? channelsById.get(officeId) : undefined;
    if (office) {
      return office;
    }
  }
  const generic = channelsById.get(GENERIC_TOWN_HALL_CHANNEL_ID);
  if (!generic) {
    throw new Error(`Rules bundle is missing the "${GENERIC_TOWN_HALL_CHANNEL_ID}" channel`);
  }
  return generic;
}

/** Sort: file before escalate, certain before uncertain, lower priority, more issues covered. */
function compareMatches(a: ChannelMatch, b: ChannelMatch): number {
  return (
    Number(a.step === "escalate") - Number(b.step === "escalate") ||
    Number(a.uncertain.length > 0) - Number(b.uncertain.length > 0) ||
    a.priority - b.priority ||
    b.issues.length - a.issues.length
  );
}

/**
 * Routes each issue to its channels (docs/system-design.md §6.1), then groups
 * by channel so one filing can cover several issues.
 */
export function resolveChannels(
  bundle: RulesBundle,
  chain: string[],
  issues: IssueId[],
  building: BuildingFacts,
): RoutingResult {
  const channelsById = new Map(bundle.channels.map((c) => [c.id, c]));
  const grouped = new Map<string, ChannelMatch>();
  const unroutedIssues: IssueId[] = [];

  for (const issue of issues) {
    const candidates = matchIssue(bundle, chain, issue, building);
    if (candidates.length === 0) {
      unroutedIssues.push(issue);
      continue;
    }
    for (const { rule, jurisdiction, uncertain } of candidates) {
      const ruleChannel = channelsById.get(rule.channel);
      if (!ruleChannel) {
        throw new Error(`Routing rule points to unknown channel "${rule.channel}"`);
      }
      const channel = resolvePlaceholder(bundle, chain, ruleChannel, channelsById);
      const existing = grouped.get(channel.id);
      if (existing) {
        if (!existing.issues.includes(issue)) {
          existing.issues.push(issue);
        }
        // Keep the strongest reason to show this channel.
        if (rule.priority < existing.priority) {
          existing.priority = rule.priority;
        }
        if (rule.step === "file") {
          existing.step = "file";
        }
        existing.uncertain = existing.uncertain.filter((f) => uncertain.includes(f));
      } else {
        grouped.set(channel.id, {
          channel,
          replacedPlaceholder: channel === ruleChannel ? undefined : ruleChannel,
          issues: [issue],
          step: rule.step,
          priority: rule.priority,
          jurisdiction,
          uncertain: [...uncertain],
        });
      }
    }
  }

  return {
    matches: [...grouped.values()].sort(compareMatches),
    unroutedIssues,
  };
}
