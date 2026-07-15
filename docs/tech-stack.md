# MythOS — Tech Stack

This document records the technologies chosen for Phase 1 and why.

## Goal of Phase 1

Prove one end-to-end flow works:

```
iPhone app → Supabase Edge Function → OpenAI API → response back to iPhone app
```

## Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Mobile app | **React Native 0.81 + Expo (SDK 54)** | iOS-first. Managed workflow; native folders generated on demand via `expo prebuild`. SDK 54 is pinned so the app runs in the current iOS **Expo Go** (see note below). |
| Language | **TypeScript** | `strict` mode enabled. |
| Navigation | **Expo Router** | File-based routing under `src/app`. Phase 1 has a single route. |
| Backend/API glue | **Supabase Edge Functions** | Deno runtime. Keeps the OpenAI key server-side. |
| Client SDK | **@supabase/supabase-js** | Used from the app to invoke the Edge Function. |
| AI | **OpenAI Chat Completions API** | Default model `gpt-4o`, overridable via `OPENAI_MODEL`. |
| Source control | **Git + GitHub** | Develop on PC, pull on macOS for iOS device builds. |

## Why these choices

- **Expo** gives the fastest path to running on a physical iPhone (Expo Go for
  early testing, `expo prebuild` + `run:ios` for a real device build) while
  allowing most development to happen on Windows.
- **Supabase Edge Functions** let the app call OpenAI without ever shipping the
  OpenAI key inside the app bundle. The key is stored as a server-side secret.
- **TypeScript** end-to-end (app + function) keeps the contract between client
  and server explicit.

## Why Expo SDK 54 (not the newest)

Expo Go runs exactly **one** SDK at a time, and the version the iOS App Store
serves is capped by the device's iOS version. As of setup, the newest iOS Expo
Go available was **SDK 54** (SDK 55's Expo Go was still awaiting App Store
release). `create-expo-app` scaffolds the latest SDK (57), which Expo Go can't
run — so the project is pinned to **SDK 54** to allow on-device testing in Expo
Go today. This only affects Expo Go; the later Mac-based device build
(`expo prebuild` / `run:ios`) is SDK-agnostic. Bump the SDK later once a matching
Expo Go is installable.

## Cross-platform development model

- Primary development happens on **PC (Windows)**; code is pushed to GitHub.
- The repo is pulled on a **MacBook** to build and install onto an iPhone using
  Xcode tooling (`expo prebuild`, `expo run:ios --device`).
- The `ios/` and `android/` native folders are **git-ignored** — they are
  regenerated with `expo prebuild`, so the same repo works on both machines.

## Request / response contract

Request (POST body to the `companion-test` function):

```json
{ "message": "Say hello from MythOS." }
```

Response:

```json
{ "reply": "Hello from MythOS." }
```
