# Repair Help — System Design (v1)

**Status:** Draft v1 · **Derived from:** *Repair complaint routing: v1 design* (Dec 9, 2026)
**First release:** New York City and New Jersey, with a fallback everywhere else · **Clients:** iOS and Android (Expo SDK 58)

---

## 1. Scope and principles

| In v1 | Out of v1 |
| --- | --- |
| Address capture, building facts, repair issue picker with photos | Submitting to government systems from the app (Open311/API) |
| Repair letter to the landlord (PDF, email or print) with proof of delivery | Auto-fill pilot on web forms, and filling agency PDF forms |
| Saved cases on the phone with a deadline reminder | Accounts, cloud sync, web version |
| Routing table: place + issue + building → government channel | Rent, deposit, eviction and other issue types (§9) |
| Hand-off: email draft, web form with a copy helper, phone script | |

Principles:
1. **Landlord first, then the government.** Every path writes to the landlord first, unless the renter already did or it's an emergency.
2. **Routing is data, not code.** Adding a city means adding rows to a rules bundle, not shipping a new build.
3. **The renter presses send.** The app prepares filings but never submits them, and never stores government logins.
4. **Never overstate the law.** Each deadline shows whether it's a legal rule or a fallback guideline, and every channel shows a last-verified date and a "not legal advice" notice.
5. **Local by default.** Addresses, photos and cases stay on the phone. The only things that leave it are the address lookup (§7) and whatever the renter chooses to send.
6. **No backend in v1.** The only server piece is a static JSON file for rule updates.

---

## 2. Component architecture

```mermaid
flowchart LR
    subgraph Device["Mobile app (Expo / React Native)"]
        UI[Screens · Expo Router<br/>intake · letter · cases · hand-off]
        Intake[Intake draft<br/>in memory]
        Router[Routing engine<br/>pure TS]
        Rules[Rules loader]
        Letter[Letter builder<br/>HTML → PDF]
        Cases[Case store]
        Remind[Reminder scheduler]
        Handoff[Hand-off builders<br/>email · copy fields · call script]
        Addr[Address resolver]
        KV[(Local storage<br/>cases, rules cache)]
        Files[(App documents dir<br/>photos, PDFs)]
        UI --> Intake --> Router
        Router --> Rules
        UI --> Letter
        UI --> Cases --> KV
        Cases --> Files
        Cases --> Remind
        UI --> Handoff
        UI --> Addr
        Rules --> KV
    end

    subgraph OS["Phone OS services"]
        Mail[Mail app<br/>expo-mail-composer]
        Notif[Local notifications<br/>expo-notifications]
        GPS[Location<br/>expo-location]
        Cam[Camera / library<br/>expo-image-picker]
        Share[Share sheet / print<br/>expo-sharing · expo-print]
        Web[In-app WebView<br/>react-native-webview]
        Tel[Phone dialer · tel:]
    end

    subgraph Ext["External (network)"]
        Census[US Census Geocoder<br/>address → FIPS]
        RulesCDN[Static rules JSON<br/>EXPO_PUBLIC_RULES_URL]
        Agency[Agency sites<br/>NYC 311, NJ DCA, …]
    end

    Addr --> GPS
    Addr --> Census
    Rules --> RulesCDN
    Letter --> Share
    Letter --> Mail
    Remind --> Notif
    UI --> Cam
    Handoff --> Mail
    Handoff --> Web --> Agency
    Handoff --> Tel
```

| Module (`src/features/…`) | Responsibility | Depends on |
| --- | --- | --- |
| `address` | Turn typed text or GPS into a confirmed address and a jurisdiction chain | expo-location, Census API, rules (FIPS match) |
| `intake` | Screens 1–5 state: building facts, issues, follow-ups, emergency, landlord status | issue catalog from rules |
| `routing` | `resolveChannels`, `resolveDeadline`, `isEmergency`, `loadRules`. No React Native imports, unit tested | rules bundle |
| `letter` | Build the letter HTML, render the PDF, deliver it, capture proof | expo-print, expo-sharing, expo-mail-composer, expo-image-picker |
| `cases` | Case CRUD, status transitions, photo files | storage, expo-file-system |
| `reminders` | Schedule, cancel and re-schedule a notification per case; open the case on tap | expo-notifications |
| `handoff` | Screen 6: channel cards, email draft, WebView copy panel, call script | expo-mail-composer, react-native-webview, expo-clipboard, Linking |
| `shared` | Theme, components, i18n (en / es / zh-Hans), storage wrapper | ported from the Medicaid app |

---

## 3. Workflows

### 3.1 Renter journey

```mermaid
flowchart TD
    H[Home: saved cases + Start] --> A[1 · Address]
    A --> B[2 · Building]
    B --> I[3 · Issues + follow-ups + photos]
    I --> E{4 · Gas leak or fire?}
    E -- yes --> X[Call 911 / utility now<br/>no case created]
    E -- no --> L{5 · Told landlord?}
    L -- "Yes, in writing" --> D[Enter notice date]
    L -- "Yes, not in writing" --> W[Explain it usually doesn't count]
    W --> LT
    L -- No --> LT[Write letter from 1–4]
    LT --> DV{Deliver}
    DV -- Email --> S
    DV -- Print --> P[Proof: photo / signature / receipt + date]
    DV -- Other way --> O[Enter date + screenshot]
    P --> S
    O --> S
    D --> S[Save case · compute deadline · schedule reminder]
    S --> R{Deadline passed?}
    R -- no --> WAIT[Case: waiting]
    R -- yes --> F
    WAIT -- reminder tap --> Q{Fixed?}
    Q -- yes --> C[Case: fixed]
    Q -- no --> F[6 · Here's where to file]
    F --> M[Email drafted] & WF[Web form + copy panel] & PH[Call + script]
    M & WF & PH --> FD[Renter taps 'I filed it' → Case: filed]
```

Non-emergency issues that are still urgent (no heat in winter, no water, sparking wires, a door that won't lock) set `emergency = true`. That shortens the deadline (§6.2) but keeps the letter step.

### 3.2 Screen and route map (`src/app/`)

| Route | Screen | Notes |
| --- | --- | --- |
| `/` | Home | List of saved cases by status, "Start a repair request" |
| `/intake/address` | 1 · Where do you live? | Text + "Find", or "Use my location"; pick from matches; unit field |
| `/intake/building` | 2 · What kind of building? | Units 1 / 2 / 3+, owner lives there, subsidy (none / NYCHA / Section 8 / HUD / not sure) |
| `/intake/issues` | 3 · What's wrong? | Multi-select grid, one follow-up per category, optional photos and description |
| `/intake/emergency` | 4 · Is it an emergency? | Gas or fire → `/emergency` |
| `/intake/landlord` | 5 · Have you told your landlord? | Three answers; date picker for "in writing" |
| `/intake/summary` | Your plan | Where to file, the landlord's deadline (if already told in writing) and the next step. With no written notice, its button opens the letter. After delivery it shows "Letter sent" and the deadline from the delivery date |
| `/emergency` | Call 911 / utility | Generic advice for now: 911, or the emergency number on the gas bill |
| `/intake/letter` | Your letter | Renter and landlord details, when the problems started, and a live English preview. Built in `features/letter` from the draft; the deadlines it asks for come from `resolveDeadline` |
| `/intake/deliver` | Send the letter | Email (mail app with the PDF and photos attached; asks "Did you send it?" when the result is unclear or it fell back to `mailto:`), print (PDF with a "Received by" block via the share sheet), or another way |
| `/intake/proof?mode=print\|other` | Proof of delivery | Mailed or handed over (print), the date, proof photos, or "I don't have proof" (sets `noProof`) |
| `/case/[caseId]` | Case detail | Status, timeline, deadline and its source, photos and proof, "Share the letter". Waiting: "It's fixed". Due: "Is it fixed?" (no → filing). Filing: where to file (channels recomputed from the saved chain, issues and building under the current rules) and "I filed it". Delete. Reminder taps open it |
| `/file/[caseId]` | 6 · Here's where to file | Primary card plus secondary channels, each with its actions (email → "Write the email", web form → "Open the form", any phone → "Call"; no number → "What to say on the phone"), what to have ready, free legal help (`legalAidFor`), disclaimer |
| `/file/[caseId]/email?channel=` | Agency email | English complaint email built from the case (problems, notice date and method, deadline), letter PDF + photos + proof attached; the renter sends it from their mail app |
| `/file/[caseId]/webform?channel=` | WebView + copy panel | `incognito` WebView of the agency form; tap-to-copy rows (English values); never injects or submits; no login storage. Web preview: opens a new tab instead |
| `/file/[caseId]/call?channel=` | Call script | `tel:` (and TTY) buttons; script read in English with the renter's language underneath; tip to ask for their language when the channel offers it, else an interpreter |
| `/file/[caseId]/done?channel=` | "I filed it" | Optional reference number; stores `{filedOn, channelId, submitType, reference}` on the case |
| `/settings/about` (modal) | About and privacy | What stays on the phone, rules version and where it came from (built in, cached or downloaded), app version, "Delete all my cases" with a confirm |

`intake/_layout.tsx` holds the in-memory `IntakeDraft`, including the letter screens, so the letter is built from the same draft and needs no case ID. The draft becomes a `Case` only when it's saved, after screen 5 (or after the letter is delivered).

Delivering the letter records the same written notice as screen 5's "Yes, in writing": `landlord = {status: "written", noticeDate, method}` with method `email`, `mail`, `hand` or `other`. The deadline then follows §6.2 (mailed letters add `MAIL_DAYS` when the clock starts on receipt).

---

## 4. State machines

### 4.1 Case status

```mermaid
stateDiagram-v2
    [*] --> draft: intake done, letter not yet delivered
    draft --> waiting: notice date recorded, deadline in future
    draft --> due: notice date recorded, deadline already passed
    waiting --> due: deadline reached (reminder fires)
    due --> fixed: renter says "Fixed"
    due --> filing: renter says "Not fixed" → screen 6
    filing --> filed: renter taps "I filed it"
    filing --> due: backs out
    filed --> fixed: repair made later
    fixed --> [*]
```

- `waiting → due` is evaluated when the app opens (`now ≥ dueAt`), not only when a notification is tapped, so a denied or missed notification doesn't strand a case. As built (M5), `due` is never stored: the stored status stays `waiting` and `displayStatus()` shows it as due; "backs out" of filing stores `waiting` again.
- As built (M5), `draft` cases aren't saved yet: a case is created only once written notice is recorded (from the letter flow or screen 5). Resuming an unsent letter from home is deferred.
- `noProof: true` is a flag, not a status. The case keeps moving, and the flag is shown on the hand-off screen.
- A filed case can get a second follow-up reminder. That's optional in v1, with a default of 14 days.

### 4.2 Reminder lifecycle
`scheduled(notificationId)` → `delivered` → `opened`. The schedule is cancelled when the case moves to fixed or filed, and set again if the notice date is edited. The notification ID is stored on the case.

---

## 5. Data model

### 5.1 Rules bundle (`data/rules/v1.json`, also served remotely)

The source of truth is `src/features/routing/types.ts`; this is a summary.

```ts
type RulesBundle = {
  schemaVersion: 1;
  version: string;              // "2026-12-10.1"; must increase for a remote override to win
  jurisdictions: Jurisdiction[];
  issues: Issue[];
  channels: Channel[];
  routingRules: RoutingRule[];
  deadlineRules: DeadlineRule[];
  localOffices: Record<JurisdictionId, { boardOfHealth?: ChannelId; codeEnforcement?: ChannelId; townHall?: ChannelId }>;
  seasons: { heat: Record<JurisdictionId, { start: "MM-DD"; end: "MM-DD" }> };
  legalAid?: LegalAid[];        // free legal help, shown on the letter and hand-off screens
};

type LegalAid = {
  id: string; jurisdiction: JurisdictionId;     // shown for every address under this place, most local first
  name: string; phone?: string; url?: string;   // at least one of phone or url (https)
  hours?: LocalizedText; about: LocalizedText; languages: string[];
  source: string; verified: boolean; lastVerified: string;
};

type Jurisdiction = {
  id: string;                   // "us-nj-jersey-city"
  name: string;
  level: "world" | "country" | "state" | "county" | "city";
  parent: string | null;        // "us-nj-hudson" → "us-nj" → "us" → "world"
  match?: { stateGeoids?: string[]; countyGeoids?: string[]; countySubGeoids?: string[] };  // Census GEOIDs
};

type Issue = {
  id: "heat" | "hot_water" | "no_water_leak" | "mold" | "pests" | "rats" | "lead_paint" | "electrical"
    | "gas" | "door_lock" | "smoke_co" | "windows" | "elevator" | "ceilings_walls_floors" | "common_areas" | "other";
  label: LocalizedText;
  icon: string;
  emergency: "always" | "never" | "heat_season" | "by_followup";
  followUps: { id: string; question: LocalizedText;
    options: { id: string; label: LocalizedText; emergency?: boolean; callEmergencyServices?: boolean }[] }[];
};

// Text lives in the bundle, not the app's translation files, so a new channel needs no app release.
type LocalizedText = { en: string; es?: string; "zh-Hans"?: string };

type Channel = {
  id: string;                   // "nyc-311-hpd"
  agency: string;
  submitType: "email" | "web_form" | "phone" | "pdf" | "api";
  url?: string; phone?: string; tty?: string; email?: string;
  languages: string[];
  prepare: LocalizedText[];     // "what to have ready"
  whatNext: LocalizedText;
  fieldMap?: Record<string, string>;            // reserved for the auto-fill pilot; unused in v1
  placeholder?: "boardOfHealth" | "codeEnforcement";
  verified: boolean; lastVerified: string;      // ISO date
};

type RoutingRule = {
  jurisdiction: string; issues: Issue["id"][] | "*";
  conditions: { minUnits?: number; maxUnits?: number; ownerOccupied?: boolean; subsidy?: Subsidy | Subsidy[] };
  channel: string; step: "file" | "escalate"; priority: number;   // lower wins
};

type DeadlineRule = {
  jurisdiction: string; issues: Issue["id"][] | "*";
  conditions: { emergency?: boolean; minUnits?: number; maxUnits?: number; subsidy?: Subsidy | Subsidy[] };
  duration: number; unit: "hours" | "calendar_days" | "business_days";
  clockStarts: "notice_sent" | "notice_received";
  source: string | null; lastVerified: string; fallback: boolean;
};

type Subsidy = "none" | "nycha" | "section8" | "hud" | "unknown";
```

What the v1 data holds:

| Area | Data | Verified? |
| --- | --- | --- |
| New York City | 311 → HPD (online, then phone) for private rentals, including Section 8 and HUD; NYCHA for public housing (Customer Contact Center 718-707-7771, MyNYCHA) | Yes (NYCHA checked Dec 10, 2026) |
| New Jersey, statewide | Heat and hot water → local board of health; 3+ units → DCA Bureau of Housing Inspection (email, then phone); 1–2 units → town code enforcement; HUD-subsidized → HUD NJ office | Yes, from the official pages |
| New Jersey towns | Jersey City code enforcement → Office of Code Compliance. Newark, Paterson and Elizabeth are in the place list, with no offices yet | Jersey City yes; others not yet researched |
| Deadlines | Only the `world` fallback pair (24 hours / 14 days). No place-specific deadline is verified yet | Fallback |
| Heat season | NYC Oct 1–May 31, NJ Oct 1–May 1, world default Oct 1–May 31 | The NJ end date still needs checking |
| Legal aid | NYC: Housing Court Answers hotline; New York State: LawHelpNY; New Jersey: Legal Services of New Jersey hotline | Yes, from the groups' own pages (Dec 10, 2026) |
| Census codes | NYC's 5 counties; Jersey City, Newark, Paterson, Elizabeth and their counties | Yes, checked against the live Census geocoder (Dec 10, 2026) |

### 5.2 Case (on the phone)

```ts
type Case = {
  id: string; createdAt: string; updatedAt: string;
  rulesVersion: string;                           // the bundle used to route it
  address: { line1: string; unit?: string; city: string; state: string; zip: string; lat?: number; lng?: number };
  jurisdictionChain: string[];                    // most to least specific
  building: { units: 1 | 2 | 3 | null; ownerOccupied: boolean | null; subsidy: Subsidy };  // 3 = "3 or more"; null = not sure
  issues: { id: Issue["id"]; followUps: Record<string, string>; startedOn?: string }[];
  description?: string; photos: string[];          // file URIs in the app documents dir
  emergency: boolean;
  renter: { name?: string; phone?: string; email?: string };
  landlord: { name?: string; email?: string };
  notice: {
    method: "email" | "printed" | "other" | "prior_writing";
    sentOn?: string; receivedOn?: string;
    proofPhotos: string[]; noProof: boolean; letterPdf?: string;
  };
  deadline?: { dueAt: string; ruleJurisdiction: string; isFallback: boolean; source: string | null };
  status: "draft" | "waiting" | "due" | "filing" | "filed" | "fixed";
  reminderId?: string;
  filings: { filedOn: string; channelId?: string; submitType?: string; reference?: string }[];
};
```

### 5.3 Storage layout

| Key / path | Contents |
| --- | --- |
| `cases.v1.index` | Array of case IDs (the home list reads each case) |
| `cases.v1.<id>` | One `Case` JSON |
| `rules.cache` | Last valid remote `RulesBundle` + fetchedAt |
| `prefs.language` | Same as the Medicaid app |
| `<documentDir>/cases/<id>/` | Photos, proof photos, letter PDF |

Storage uses the existing wrapper pattern (`src/shared/storage`, AsyncStorage with an in-memory fallback). The schema is versioned in the key, so a future migration is a read-old / write-new pass.

---

## 6. Core algorithms

### 6.1 Channel routing: "most specific matching place wins"
1. `chain = [city?, county, state, country, world]` from §7.
2. For each level, from most to least specific: take the rules with `rule.jurisdiction === level.id`, whose issues match, and whose conditions hold. A condition on a fact the renter wasn't sure of (`units: null`, `subsidy: "unknown"`, `ownerOccupied: null`) still matches, but the match is marked **uncertain** with the facts it depends on. The UI then says, for example, "this depends on how many units your building has".
3. Stop at the first level with matches. Sort: `file` before `escalate`, certain before uncertain, lower `priority`, then more issues covered. The first one is **primary**; the rest, deduplicated by channel, are **secondary**.
4. Resolve placeholders: a `placeholder` channel is swapped for `localOffices[town][placeholder]`. If that is missing, use the `townHall` office. If that is missing too, use a generic "Call your town hall" card.
5. No match at any level → fallback card: "Write to your landlord (done), then call your town hall or local housing office."
6. Multiple issues: route each issue, then group by channel. One filing can cover several issues.

Example (NJ, from the design doc): a 3+ unit HUD building in Jersey City with no heat matches three NJ rules at the `us-nj` level. HUD (priority 0) is primary; the local board of health (1) and DCA BHI (2) are secondary. Jersey City has no board of health entry yet, so that card becomes "Call your town hall".

### 6.2 Deadline
Use the same walk over `deadlineRules` with `{emergency, units, subsidy}`. Unlike routing, a deadline rule that depends on a fact the renter wasn't sure of is skipped, so the app never states a legal deadline it can't be sure applies. The `world` rules (24 hours if emergency, 14 calendar days otherwise, `fallback: true`) mean every address gets a deadline.
- `start = notice.sentOn`. If `clockStarts === "notice_received"`: use `receivedOn` if known; otherwise add `MAIL_DAYS` (5) for printed-and-mailed letters, and nothing for email or hand delivery.
- `business_days` skips Saturday and Sunday. Holidays are out of scope for v1.
- If there are several issues, the earliest `dueAt` wins, and the reminder names that issue.
- Reminder copy: if `isFallback`, "a common guideline"; otherwise "the legal deadline in your state".

### 6.3 Emergency
`emergency = any issue where (always) or (by_followup and the chosen option is an emergency) or (heat_season and today is inside seasons.heat for the most specific jurisdiction that has one)`. Emergency is worked out per issue, so each issue gets the right deadline. An option with `callEmergencyServices` (smelling gas), or a "fire" answer on screen 4, goes to `/emergency` before anything is saved.

---

## 7. External integrations

| Integration | Use | Notes |
| --- | --- | --- |
| **US Census Geocoder** (`geocoding.geo.census.gov`) | `onelineaddress` → matched addresses with state, county and county-subdivision GEOIDs (`layers=States,Counties,County+Subdivisions`). `coordinates` → the same GEOIDs for a GPS point, but no street address | Free, no key. NJ municipalities are county subdivisions, which gives town-level NJ routing. NYC = 5 county GEOIDs. Has no CORS headers: phones call it directly; the web build goes through the API route `src/app/api/census+api.ts` (`/api/census?address=` or `?x=&y=`), which only calls the Census host with fixed parameters |
| expo-location | "Use my location": one GPS reading → the phone's reverse geocoder for the street address → Census `coordinates` for the GEOIDs → the address is put in the search box for the renter to confirm | Asks for foreground permission only |
| Rules URL (`EXPO_PUBLIC_RULES_URL`) | Fetch on launch (at most every 24 h, 10 s timeout), validate, cache; used only if its `version` is newer than the bundled one | Bundled snapshot when offline or invalid. Publish with `npm run build-rules` → `dist/rules/v1.json` on any public HTTPS host |
| expo-mail-composer | Letter email, agency complaint email with attachments | If unavailable, fall back to a `mailto:` link without attachments |
| expo-print + expo-sharing | Letter PDF (print version has a "Received by" block) | |
| expo-notifications | Local notification at `dueAt`, `data: {caseId}` | Deep link handled in the root layout, including cold start |
| react-native-webview + expo-clipboard | Agency web form with a tap-to-copy panel | No injected scripts in v1 |
| Linking `tel:` | Phone channels | Shows the TTY too when present |

---

## 8. Privacy, safety, trust

- **No account, no backend.** Cases never leave the phone unless the renter sends them. The trade-off, stated in the app: losing the phone loses the cases.
- The Census lookup sends the address to a US government service. Say so on screen 1.
- Photos are stored in the app sandbox, not the camera roll. Deleting a case deletes its folder.
- "Not legal advice" and a legal-aid link appear on the letter and hand-off screens. Every channel shows when it was last verified, and unverified channels (NYCHA, NJ towns) are labelled "We haven't confirmed this yet".
- **Accessibility:** text colours meet WCAG AA (4.5:1) on every background; radios and checkboxes expose `aria-checked`; buttons have labels that match their visible text. Audited with axe-core on the web preview.
- **Stale data risk:** `scripts/validate-rules.ts` checks references and flags `lastVerified` older than 90 days. It runs in CI and before each rules publish.

---

## 9. Extensibility (from the doc's expansion plan)
- New places = new `jurisdictions`, `routingRules` and `deadlineRules` rows + `localOffices`. No code changes.
- New issue types (security deposits next): add a `caseType` to `Case`, its own `issues` + letter template + channels. Intake, routing, deadlines, cases and reminders are reused. `submitType` gets `"court"` for small claims.
- Open311 and auto-fill reuse the existing `submitType: "api"` and `fieldMap` fields, which v1 already reserves.

---

## 10. Project structure and build order

```
FixIt/                             # repository root
  app.json  eas.json  package.json  tsconfig.json
  data/rules/v1.json
  docs/system-design.md            # this document
  scripts/validate-rules.ts
  src/app/                         # routes from §3.2
  src/features/{address,intake,routing,letter,cases,reminders,handoff}/
  src/shared/{components,theme.ts,storage,localization}/
```

Milestones:
1. Scaffold the app and port shared pieces.
2. Routing engine + `v1.json` + unit tests.
3. Intake screens 1–5.
4. Letter, delivery and proof.
5. Cases and reminders.
6. Hand-off screen 6.
7. Translations, accessibility, offline and error states, remote rules, EAS profiles.

## 11. Open decisions
- An address autocomplete provider. Census has no autocomplete; any provider needs a key and is a third party.
- The NJ per-town office data and the NYCHA channel need verification before launch.
- The landlord letter wording needs legal review, plus state-specific variants.
- The app name, icons and bundle ID. `app.json` uses the placeholder `org.repairhelp.app` for iOS and Android; it must be replaced before the first store build.
- Where to host the remote rules file (it must be publicly readable), and whether to add EAS Update for over-the-air app updates (not configured).
