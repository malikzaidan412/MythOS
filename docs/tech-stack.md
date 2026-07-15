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
| Mobile app | **React Native + Expo (SDK 57)** | iOS-first. Managed workflow; native folders generated on demand via `expo prebuild`. |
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
