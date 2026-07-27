# MythOS Tech Stack

## Current Goal

Build the smallest usable MythOS structure:

```txt
Arc -> Canon / Narrative -> Scene
```

The app should let a user create and edit arcs/scenes in Workbench, then view the
same material through Platform.

## Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Mobile app | React Native 0.81 + Expo SDK 54 | Kept on SDK 54 for iOS Expo Go compatibility. |
| Web preview | Expo web | Useful for fast iteration, not a separate product surface yet. |
| Language | TypeScript | Shared domain types live in `src/core`. |
| Navigation | Expo Router | Tabs for Platform and Workbench, nested stacks for arc detail. |
| Data | Supabase Postgres | Current tables are `profiles`, `arcs`, and `scenes`. |

## Architecture Direction

The app is mobile-first, but the domain layer is plain TypeScript. If MythOS later
needs a dedicated web app, the `src/core` and `src/data` layers can be extracted
into shared packages without changing the Arc/Scene model.

## Deferred

- Real auth and RLS
- Public sharing and discovery
- Assistant/session processing
- Recommendations
- Premium/workflow tooling
