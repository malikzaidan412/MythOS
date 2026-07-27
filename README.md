# MythOS

MythOS is an Expo SDK 54 app for pressure-testing a simple life-myth structure:

```txt
Profile
  -> Arcs
      -> Canon
          -> child Arcs OR Scenes
      -> Narrative
```

The current app has two tabs:

- **Platform**: read-only display and navigation for arcs and scenes.
- **Workbench**: bare-bones editing for arcs, narratives, child arcs, and scenes.

Expo stays pinned to SDK 54 so it continues to run in the iOS Expo Go version
available for this project.

## Project Structure

```txt
src/
  app/
    _layout.tsx              # Platform / Workbench tabs
    platform/                # Read-only display surface
    workbench/               # Editing surface
  components/                # Shared UI components
  core/
    mythos.ts                # Arc, Scene, CanonMode and domain helpers
  data/
    mythos-repository.ts     # Supabase persistence functions
  lib/
    supabase.ts              # Supabase client
supabase/
  migrations/
    20260727090000_arcs_and_scenes.sql
```

## Install

```bash
npm install
```

## Environment

Copy `.env.example` to `.env` and fill in:

```txt
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

The prototype uses a fixed dev user and direct Supabase table access. RLS and real
auth should be added before real users.

## Run

PowerShell may block `npm.ps1`, so on Windows use:

```bash
npm.cmd run start
```

Then scan with Expo Go, or run web from the Expo terminal.

## Database

The current migration intentionally replaces the old Canon/Desire/session
prototype with:

- `profiles`
- `arcs`
- `scenes`

Apply migrations with the Supabase CLI after linking your project:

```bash
supabase db push
```
