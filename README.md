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
- Milestone 2 (routing): `src/features/routing` routes an address and issues to a filing channel and works out the landlord's deadline; `data/rules/v1.json` covers New York City and New Jersey. Not wired into screens yet.
