import type { RulesBundle } from "./types";
import {
  GENERIC_TOWN_HALL_CHANNEL_ID,
  ISSUE_IDS,
  PLACEHOLDERS,
  SUBMIT_TYPES,
  SUBSIDIES,
  WORLD_JURISDICTION_ID,
} from "./types";

export type ValidationResult =
  | { ok: true; bundle: RulesBundle }
  | { ok: false; errors: string[] };

const LEVELS = ["world", "country", "state", "county", "city"];
const DEADLINE_UNITS = ["hours", "calendar_days", "business_days"];
const CLOCK_STARTS = ["notice_sent", "notice_received"];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_DAY = /^\d{2}-\d{2}$/;
const VERSION = /^\d{4}-\d{2}-\d{2}\.\d+$/;

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isLocalized(value: unknown): boolean {
  return isObj(value) && isString(value.en) && Object.values(value).every((v) => typeof v === "string");
}

/**
 * Checks a rules bundle's shape and that every id it references exists.
 * Used on the remote bundle before it may replace the bundled one, and by
 * scripts/validate-rules.ts before publishing.
 */
export function validateBundle(input: unknown): ValidationResult {
  const errors: string[] = [];
  const err = (msg: string) => errors.push(msg);

  if (!isObj(input)) {
    return { ok: false, errors: ["bundle is not an object"] };
  }
  if (input.schemaVersion !== 1) err("schemaVersion must be 1");
  if (!isString(input.version) || !VERSION.test(input.version)) err('version must look like "YYYY-MM-DD.N"');

  const arrays = ["jurisdictions", "issues", "channels", "routingRules", "deadlineRules"] as const;
  for (const key of arrays) {
    if (!Array.isArray(input[key])) err(`${key} must be an array`);
  }
  if (!isObj(input.localOffices)) err("localOffices must be an object");
  if (!isObj(input.seasons) || !isObj(input.seasons.heat)) err("seasons.heat must be an object");
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const jurisdictions = input.jurisdictions as unknown[];
  const issues = input.issues as unknown[];
  const channels = input.channels as unknown[];
  const routingRules = input.routingRules as unknown[];
  const deadlineRules = input.deadlineRules as unknown[];

  // Jurisdictions
  const jurisdictionIds = new Set<string>();
  jurisdictions.forEach((j, i) => {
    const at = `jurisdictions[${i}]`;
    if (!isObj(j) || !isString(j.id)) return err(`${at}: id is required`);
    if (jurisdictionIds.has(j.id)) err(`${at}: duplicate id "${j.id}"`);
    jurisdictionIds.add(j.id);
    if (!isString(j.name)) err(`${at} (${j.id}): name is required`);
    if (!LEVELS.includes(j.level as string)) err(`${at} (${j.id}): bad level`);
    if (j.parent !== null && !isString(j.parent)) err(`${at} (${j.id}): parent must be an id or null`);
  });
  if (!jurisdictionIds.has(WORLD_JURISDICTION_ID)) err(`jurisdictions: "${WORLD_JURISDICTION_ID}" is required`);
  jurisdictions.forEach((j) => {
    if (isObj(j) && isString(j.parent) && !jurisdictionIds.has(j.parent)) {
      err(`jurisdiction "${String(j.id)}": unknown parent "${j.parent}"`);
    }
  });

  // Issues
  const issueIds = new Set<string>();
  issues.forEach((issue, i) => {
    const at = `issues[${i}]`;
    if (!isObj(issue) || !(ISSUE_IDS as readonly string[]).includes(issue.id as string)) {
      return err(`${at}: id must be one of the known issue ids`);
    }
    issueIds.add(issue.id as string);
    if (!isLocalized(issue.label)) err(`${at} (${String(issue.id)}): label needs English text`);
    if (!["always", "never", "heat_season", "by_followup"].includes(issue.emergency as string)) {
      err(`${at} (${String(issue.id)}): bad emergency value`);
    }
    if (!Array.isArray(issue.followUps)) return err(`${at}: followUps must be an array`);
    issue.followUps.forEach((f: unknown, k: number) => {
      if (!isObj(f) || !isString(f.id) || !isLocalized(f.question) || !Array.isArray(f.options)) {
        return err(`${at}.followUps[${k}]: needs id, question and options`);
      }
      f.options.forEach((o: unknown, n: number) => {
        if (!isObj(o) || !isString(o.id) || !isLocalized(o.label)) {
          err(`${at}.followUps[${k}].options[${n}]: needs id and label`);
        }
      });
    });
  });

  // Channels
  const channelIds = new Set<string>();
  channels.forEach((c, i) => {
    const at = `channels[${i}]`;
    if (!isObj(c) || !isString(c.id)) return err(`${at}: id is required`);
    const label = `${at} (${c.id})`;
    if (channelIds.has(c.id)) err(`${label}: duplicate id`);
    channelIds.add(c.id);
    if (!isString(c.agency)) err(`${label}: agency is required`);
    if (!(SUBMIT_TYPES as readonly string[]).includes(c.submitType as string)) err(`${label}: bad submitType`);
    if (c.submitType === "email" && !isString(c.email)) err(`${label}: email channel needs an email address`);
    if (c.submitType === "web_form" && !isString(c.url)) err(`${label}: web form channel needs a url`);
    if (c.placeholder !== undefined && !(PLACEHOLDERS as readonly string[]).includes(c.placeholder as string)) {
      err(`${label}: bad placeholder`);
    }
    if (!Array.isArray(c.languages)) err(`${label}: languages must be an array`);
    if (!Array.isArray(c.prepare) || !c.prepare.every(isLocalized)) err(`${label}: prepare needs English text`);
    if (!isLocalized(c.whatNext)) err(`${label}: whatNext needs English text`);
    if (typeof c.verified !== "boolean") err(`${label}: verified must be true or false`);
    if (!isString(c.lastVerified) || !ISO_DATE.test(c.lastVerified)) err(`${label}: lastVerified must be YYYY-MM-DD`);
  });
  if (!channelIds.has(GENERIC_TOWN_HALL_CHANNEL_ID)) {
    err(`channels: "${GENERIC_TOWN_HALL_CHANNEL_ID}" is required`);
  }

  const checkIssues = (value: unknown, at: string) => {
    if (value === "*") return;
    if (!Array.isArray(value) || value.length === 0) return err(`${at}: issues must be "*" or a non-empty list`);
    value.forEach((id) => {
      if (!issueIds.has(id as string)) err(`${at}: unknown issue "${String(id)}"`);
    });
  };
  const checkSubsidy = (value: unknown, at: string) => {
    if (value === undefined) return;
    const list = Array.isArray(value) ? value : [value];
    list.forEach((s) => {
      if (!(SUBSIDIES as readonly string[]).includes(s as string)) err(`${at}: unknown subsidy "${String(s)}"`);
    });
  };

  // Routing rules
  routingRules.forEach((r, i) => {
    const at = `routingRules[${i}]`;
    if (!isObj(r)) return err(`${at}: must be an object`);
    if (!jurisdictionIds.has(r.jurisdiction as string)) err(`${at}: unknown jurisdiction "${String(r.jurisdiction)}"`);
    if (!channelIds.has(r.channel as string)) err(`${at}: unknown channel "${String(r.channel)}"`);
    checkIssues(r.issues, at);
    if (!isObj(r.conditions)) err(`${at}: conditions must be an object`);
    else checkSubsidy(r.conditions.subsidy, at);
    if (r.step !== "file" && r.step !== "escalate") err(`${at}: step must be "file" or "escalate"`);
    if (typeof r.priority !== "number") err(`${at}: priority must be a number`);
  });

  // Deadline rules
  let worldEmergency = false;
  let worldRoutine = false;
  deadlineRules.forEach((r, i) => {
    const at = `deadlineRules[${i}]`;
    if (!isObj(r)) return err(`${at}: must be an object`);
    if (!jurisdictionIds.has(r.jurisdiction as string)) err(`${at}: unknown jurisdiction "${String(r.jurisdiction)}"`);
    checkIssues(r.issues, at);
    if (!isObj(r.conditions)) err(`${at}: conditions must be an object`);
    else checkSubsidy(r.conditions.subsidy, at);
    if (typeof r.duration !== "number" || r.duration <= 0) err(`${at}: duration must be a positive number`);
    if (!DEADLINE_UNITS.includes(r.unit as string)) err(`${at}: bad unit`);
    if (!CLOCK_STARTS.includes(r.clockStarts as string)) err(`${at}: bad clockStarts`);
    if (r.source !== null && !isString(r.source)) err(`${at}: source must be a URL or null`);
    if (r.fallback === false && r.source === null) err(`${at}: a non-fallback deadline needs a legal source`);
    if (typeof r.fallback !== "boolean") err(`${at}: fallback must be true or false`);
    if (!isString(r.lastVerified) || !ISO_DATE.test(r.lastVerified)) err(`${at}: lastVerified must be YYYY-MM-DD`);
    if (r.jurisdiction === WORLD_JURISDICTION_ID && r.issues === "*" && isObj(r.conditions)) {
      if (r.conditions.emergency === true) worldEmergency = true;
      if (r.conditions.emergency === false) worldRoutine = true;
    }
  });
  if (!worldEmergency || !worldRoutine) {
    err('deadlineRules: "world" needs an emergency and a non-emergency fallback rule for all issues');
  }

  // Local offices
  Object.entries(input.localOffices as Obj).forEach(([jurisdiction, offices]) => {
    if (!jurisdictionIds.has(jurisdiction)) err(`localOffices: unknown jurisdiction "${jurisdiction}"`);
    if (!isObj(offices)) return err(`localOffices.${jurisdiction}: must be an object`);
    Object.entries(offices).forEach(([kind, channelId]) => {
      if (!["boardOfHealth", "codeEnforcement", "townHall"].includes(kind)) {
        err(`localOffices.${jurisdiction}: unknown office kind "${kind}"`);
      }
      if (!channelIds.has(channelId as string)) err(`localOffices.${jurisdiction}.${kind}: unknown channel "${String(channelId)}"`);
    });
  });

  // Seasons
  Object.entries((input.seasons as Obj).heat as Obj).forEach(([jurisdiction, season]) => {
    if (!jurisdictionIds.has(jurisdiction)) err(`seasons.heat: unknown jurisdiction "${jurisdiction}"`);
    if (!isObj(season) || !MONTH_DAY.test(String(season.start)) || !MONTH_DAY.test(String(season.end))) {
      err(`seasons.heat.${jurisdiction}: start and end must be MM-DD`);
    }
  });

  // Legal aid (optional)
  if (input.legalAid !== undefined) {
    if (!Array.isArray(input.legalAid)) {
      err("legalAid must be an array");
    } else {
      const seen = new Set<string>();
      input.legalAid.forEach((a, i) => {
        const at = `legalAid[${i}]`;
        if (!isObj(a) || !isString(a.id)) return err(`${at}: needs an id`);
        const label = `${at} (${a.id})`;
        if (seen.has(a.id)) err(`${label}: duplicate id`);
        seen.add(a.id);
        if (!jurisdictionIds.has(a.jurisdiction as string)) err(`${label}: unknown jurisdiction "${String(a.jurisdiction)}"`);
        if (!isString(a.name)) err(`${label}: needs a name`);
        if (!isString(a.phone) && !isString(a.url)) err(`${label}: needs a phone or a url`);
        if (a.url !== undefined && !/^https:\/\//.test(String(a.url))) err(`${label}: url must start with https://`);
        if (a.hours !== undefined && !isLocalized(a.hours)) err(`${label}: hours needs English text`);
        if (!isLocalized(a.about)) err(`${label}: about needs English text`);
        if (!Array.isArray(a.languages)) err(`${label}: languages must be an array`);
        if (!isString(a.source)) err(`${label}: needs the source page it was checked against`);
        if (typeof a.verified !== "boolean") err(`${label}: verified must be true or false`);
        if (!isString(a.lastVerified) || !ISO_DATE.test(a.lastVerified)) err(`${label}: lastVerified must be YYYY-MM-DD`);
      });
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true, bundle: input as unknown as RulesBundle };
}

/** Channels, deadline rules and legal aid whose lastVerified is older than maxAgeDays (default 90). */
export function findStaleEntries(bundle: RulesBundle, now: Date, maxAgeDays = 90): string[] {
  const cutoff = now.getTime() - maxAgeDays * 24 * 60 * 60 * 1000;
  const stale = (date: string) => new Date(`${date}T00:00:00`).getTime() < cutoff;
  return [
    ...bundle.channels.filter((c) => stale(c.lastVerified)).map((c) => `channel ${c.id} (${c.lastVerified})`),
    ...bundle.deadlineRules
      .filter((r) => stale(r.lastVerified))
      .map((r) => `deadline rule ${r.jurisdiction} ${r.issues === "*" ? "*" : r.issues.join(",")} (${r.lastVerified})`),
    ...(bundle.legalAid ?? []).filter((a) => stale(a.lastVerified)).map((a) => `legal aid ${a.id} (${a.lastVerified})`),
  ];
}

/** Compares "YYYY-MM-DD.N" versions. Positive when a is newer. */
export function compareVersions(a: string, b: string): number {
  const [dateA, nA] = a.split(".");
  const [dateB, nB] = b.split(".");
  return dateA === dateB ? Number(nA) - Number(nB) : dateA < dateB ? -1 : 1;
}
