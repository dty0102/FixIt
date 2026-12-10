# Repair Help

Expo app that helps renters get repairs made: a letter to the landlord, a saved case with a deadline reminder, and the right government channel to file with if the repair isn't made. v1 covers New York City and New Jersey, with general advice everywhere else.

- [System design](docs/system-design.md)

## Stack

- Expo SDK 58, Expo Router (`src/app`), strict TypeScript
- i18next / react-i18next (`en`, `es`, `zh-Hans`)
- AsyncStorage for local data (no account, no backend)

## Run

```bash
git clone https://github.com/dty0102/FixIt.git
cd FixIt
npm install
npx expo start
```

## Checks

```bash
npx tsc --noEmit
npx expo lint
npm test                  # unit tests (routing engine)
npm run validate-rules    # check data/rules/v1.json before shipping or publishing it
```

## Layout

| Path | Purpose |
| --- | --- |
| `src/app/` | Routes only |
| `src/features/` | Feature modules (routing, intake, letter, cases, reminders, handoff) |
| `src/shared/` | Components, theme, storage, localization |
| `data/rules/` | Routing rules bundle: places, issues, channels, routing and deadline rules |
| `scripts/` | `validate-rules.ts` |

## Status

- Milestone 1 (scaffold): home screen, language picker, placeholder for intake screen 1.
- Milestone 2 (routing): `src/features/routing` routes an address and issues to a filing channel and works out the landlord's deadline; `data/rules/v1.json` covers New York City and New Jersey. Wired into the intake in milestone 3.
- Milestone 3 (intake): screens 1–5 (address with the Census geocoder or the phone's location, building, issues with follow-ups and photos, emergency check, landlord notice) and a "Your plan" summary showing where to file and the landlord's deadline.
- Milestone 4 (letter): an English repair letter built from the intake, with a live preview; sent by email (PDF and photos attached), printed from a PDF with a "Received by" line, or sent another way; then proof of delivery (photos, or "no proof"). The delivery date starts the landlord's deadline.
- Milestone 5 (cases): "Save my case" stores the case on the phone (AsyncStorage, with photos, proof and the letter PDF copied into the app's documents folder) and schedules one local reminder on the deadline. Home lists cases, due ones first. The case screen shows the timeline and asks "Is it fixed?" once the deadline passes; if not, it shows where to file and "I filed it". Tapping the reminder opens the case.
- Milestone 6 (hand-off): "Here's where to file" gives each office an action built from the saved case: an English complaint email with the letter, photos and proof attached; the agency's web form in an in-app browser with tap-to-copy details; or a call button with a script in English (and the renter's language underneath). "I filed it" records the office and reference number. Polish, remote rules and EAS profiles (M7) come next.

Native modules (location, image picker, the date picker, mail composer, print, notifications, file system, web view, clipboard) need a development build or Expo Go on a phone; the web preview has fallbacks only for previewing layouts. Sending email needs a real phone with a mail account: the iOS Simulator has no Mail app, so it falls back to a `mailto:` link.
