# MythOS

Mobile app foundation for **MythOS**. Phase 1 proves one end-to-end flow works:

```
iPhone app → Supabase Edge Function → OpenAI API → response back to iPhone app
```

Built with React Native, Expo (SDK 54), TypeScript, Expo Router, Supabase Edge
Functions, and the OpenAI API. iOS-first: develop on PC, build onto an iPhone
from a Mac.

See [`docs/tech-stack.md`](docs/tech-stack.md) for the stack rationale and
[`docs/setup-notes.md`](docs/setup-notes.md) for deeper, machine-specific notes.

## Project structure

This project uses **Expo Router**, so `src/app/` is the file-based routes
folder. All application code lives under `src/`:

```
src/
  app/
    _layout.tsx          # Root Stack navigator
    index.tsx            # Companion Test screen
  components/
    ResponseCard.tsx     # Reply / loading / error display
  lib/
    supabase.ts          # Supabase client (EXPO_PUBLIC_* env vars)
supabase/
  functions/
    companion-test/
      index.ts           # Deno Edge Function → OpenAI
docs/                    # tech-stack.md, setup-notes.md
.env.example             # Client env template
```

## 1. Install dependencies

```bash
npm install
```

> On Windows, if `node`/`npm` aren't recognised, Node is installed at
> `C:\Program Files\nodejs` — add it to your PATH.

## 2. Configure environment variables

Copy the template and fill in your Supabase values (Project Settings → API Keys):

```bash
cp .env.example .env
```

```
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Use the modern **Publishable** key (`sb_publishable_…`), the successor to the
legacy `anon` key. It is client-safe (database access is gated by RLS). The
**Secret** key (`sb_secret_…`) is server-only and must never go in the app.

The OpenAI key is **not** stored here — it lives server-side as a Supabase
Edge Function secret (see step 4).

## 3. Run the app

```bash
npx expo start
```

Scan the QR code with **Expo Go** on your iPhone (fine for early testing), or
press `i` / `a` for a simulator/emulator. The **Companion Test** screen has a
text input, a send button, a loading state, and a response area.

## 4. Deploy & test the Edge Function

Requires the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
# One-time
supabase login
supabase link --project-ref <your-project-ref>

# Store the OpenAI key server-side (never in the app bundle)
supabase secrets set OPENAI_API_KEY=sk-...
# Optional — defaults to gpt-4o in code:
supabase secrets set OPENAI_MODEL=gpt-4o

# Deploy (JWT verification off — the new publishable key isn't a JWT;
# the API gateway still requires a valid publishable key to reach it)
supabase functions deploy companion-test --no-verify-jwt
```

Test it directly with `curl`:

```bash
curl -i -X POST \
  "https://<your-project-ref>.supabase.co/functions/v1/companion-test" \
  -H "apikey: <your sb_publishable_ key>" \
  -H "Content-Type: application/json" \
  -d '{"message":"Say hello from MythOS."}'
```

Expected response:

```json
{ "reply": "Hello from MythOS." }
```

## 5. Prepare for iOS device installation (on a Mac)

The native `ios/` folder is git-ignored and generated on demand. On a Mac with
Xcode:

```bash
npm install
# (copy your .env values over — they are not in git)
npx expo prebuild
npx expo run:ios --device
```

## Contract

Request body: `{ "message": string }` · Response body: `{ "reply": string }`
