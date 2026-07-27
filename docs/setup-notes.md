# MythOS Setup Notes

## Development Model

Use Expo Go first. The project is pinned to Expo SDK 54 because newer Expo Go
versions were not working for the target iPhone during setup.

On Windows, PowerShell may block `npm.ps1`. Use the command shim instead:

```bash
npm.cmd run start
npm.cmd run lint
```

## Environment

The app reads Supabase values from `.env`:

```txt
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

Restart Expo after changing environment variables.

## Database

The current schema is intentionally bare:

- `profiles`
- `arcs`
- `scenes`

The fixed dev user is:

```txt
00000000-0000-0000-0000-000000000001
```

RLS is disabled for prototype speed. Add auth, RLS policies, and safer API
boundaries before real users or public data.

## Product Shape

Workbench edits the data. Platform displays the same data.

```txt
Arc
  -> Canon
      -> child Arcs OR Scenes
  -> Narrative
```
