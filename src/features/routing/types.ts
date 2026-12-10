/**
 * Routing data model. Mirrors docs/system-design.md §5.1.
 * This module (and everything in src/features/routing) is pure TypeScript:
 * no React Native imports, so it runs in unit tests and Node scripts.
 */

export type LanguageCode = "en" | "es" | "zh-Hans";

/** Text shipped inside the rules bundle, so new channels need no app release. English is required. */
export type LocalizedText = { en: string } & Partial<Record<Exclude<LanguageCode, "en">, string>>;

export type JurisdictionLevel = "world" | "country" | "state" | "county" | "city";

export type Jurisdiction = {
  /** e.g. "us-nj-jersey-city" */
  id: string;
  name: string;
  level: JurisdictionLevel;
  /** null only for "world" */
  parent: string | null;
  /**
   * Census GEOIDs that place an address here.
   * state: 2 digits ("34"), county: 5 digits ("34017"),
   * countySub: 10 digits ("3401736000"; NJ municipalities are county subdivisions).
   */
  match?: {
    stateGeoids?: string[];
    countyGeoids?: string[];
    countySubGeoids?: string[];
  };
};

export const ISSUE_IDS = [
  "heat",
  "hot_water",
  "no_water_leak",
  "mold",
  "pests",
  "rats",
  "lead_paint",
  "electrical",
  "gas",
  "door_lock",
  "smoke_co",
  "windows",
  "elevator",
  "ceilings_walls_floors",
  "common_areas",
  "other",
] as const;

export type IssueId = (typeof ISSUE_IDS)[number];

export type FollowUpOption = {
  id: string;
  label: LocalizedText;
  /** Choosing this option makes the issue an emergency (shorter deadline). */
  emergency?: boolean;
  /** Choosing this option sends the renter to "Call 911 or your utility now" (gas smell). */
  callEmergencyServices?: boolean;
};

export type FollowUp = {
  id: string;
  question: LocalizedText;
  options: FollowUpOption[];
};

export type Issue = {
  id: IssueId;
  label: LocalizedText;
  /** Icon name, resolved by the UI. */
  icon: string;
  /**
   * always / never: fixed.
   * heat_season: emergency while the jurisdiction's heat season is on.
   * by_followup: emergency when the chosen follow-up option says so.
   */
  emergency: "always" | "never" | "heat_season" | "by_followup";
  followUps: FollowUp[];
};

export const SUBMIT_TYPES = ["email", "web_form", "phone", "pdf", "api"] as const;
export type SubmitType = (typeof SUBMIT_TYPES)[number];

export const PLACEHOLDERS = ["boardOfHealth", "codeEnforcement"] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];

export type Channel = {
  /** e.g. "nyc-311-hpd" */
  id: string;
  agency: string;
  submitType: SubmitType;
  url?: string;
  phone?: string;
  tty?: string;
  email?: string;
  /** Languages the agency serves, as BCP 47 tags. */
  languages: string[];
  /** "What to have ready" bullet points. */
  prepare: LocalizedText[];
  /** "What happens next" paragraph. */
  whatNext: LocalizedText;
  /** Reserved for the auto-fill pilot; unused in v1. */
  fieldMap?: Record<string, string>;
  /** Stand-in for a town's own office; the router swaps in the real one (§6.1 step 4). */
  placeholder?: Placeholder;
  /** false = researched but not confirmed; the UI says "We haven't confirmed this yet". */
  verified: boolean;
  /** ISO date (YYYY-MM-DD). */
  lastVerified: string;
};

export const SUBSIDIES = ["none", "nycha", "section8", "hud", "unknown"] as const;
export type Subsidy = (typeof SUBSIDIES)[number];

/** Facts from intake screen 2. null / "unknown" mean the renter said "I'm not sure". */
export type BuildingFacts = {
  /** Number of units; 3 means "3 or more". */
  units: 1 | 2 | 3 | null;
  ownerOccupied: boolean | null;
  subsidy: Subsidy;
};

export type RoutingConditions = {
  minUnits?: number;
  maxUnits?: number;
  ownerOccupied?: boolean;
  /** One subsidy type, or a list of types any of which match. */
  subsidy?: Subsidy | Subsidy[];
};

export type RoutingRule = {
  jurisdiction: string;
  issues: IssueId[] | "*";
  conditions: RoutingConditions;
  channel: string;
  step: "file" | "escalate";
  /** Lower number wins. */
  priority: number;
};

export type DeadlineRule = {
  jurisdiction: string;
  issues: IssueId[] | "*";
  conditions: {
    emergency?: boolean;
    minUnits?: number;
    maxUnits?: number;
    subsidy?: Subsidy | Subsidy[];
  };
  duration: number;
  unit: "hours" | "calendar_days" | "business_days";
  clockStarts: "notice_sent" | "notice_received";
  /** Legal source URL, or null when not yet verified. */
  source: string | null;
  lastVerified: string;
  /** true = a common guideline, not the law of the place. */
  fallback: boolean;
};

export type LocalOffices = {
  boardOfHealth?: string;
  codeEnforcement?: string;
  townHall?: string;
};

/** "MM-DD" */
export type MonthDay = string;

export type Season = { start: MonthDay; end: MonthDay };

export type RulesBundle = {
  schemaVersion: 1;
  /** "YYYY-MM-DD.N"; must increase for a remote bundle to replace the bundled one. */
  version: string;
  jurisdictions: Jurisdiction[];
  issues: Issue[];
  channels: Channel[];
  routingRules: RoutingRule[];
  deadlineRules: DeadlineRule[];
  localOffices: Record<string, LocalOffices>;
  seasons: { heat: Record<string, Season> };
  /** Free legal help, shown on the hand-off screen. Optional so older bundles stay valid. */
  legalAid?: LegalAid[];
};

/** A free legal help line or website for renters in a place. */
export type LegalAid = {
  id: string;
  /** Shown for addresses whose jurisdiction chain includes this id. */
  jurisdiction: string;
  name: string;
  phone?: string;
  url?: string;
  /** When the phone line is open. */
  hours?: LocalizedText;
  about: LocalizedText;
  languages: string[];
  /** The page the contact details were checked against. */
  source: string;
  verified: boolean;
  /** ISO date (YYYY-MM-DD). */
  lastVerified: string;
};

/** Channel id used when a town's office is unknown: "Call your town hall". Must exist in every bundle. */
export const GENERIC_TOWN_HALL_CHANNEL_ID = "town-hall-generic";

export const WORLD_JURISDICTION_ID = "world";
