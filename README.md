---

All Creative Control Direction (Functions & Features) is made by Me. Claude Code simply helps with the logic and structure.

---
# Lumicidate

A custom routine & worldbuilding desktop app for creatives and neurodivergent folks —
including those with ADHD, autism, and AUDHD. Organize your life on a calendar you invented.

## Stack

- **Electron** desktop shell, **React + TypeScript** renderer (Vite)
- Local persistence via `electron-store`
- Custom calendar math and routine scheduling live in `shared/`, used by both the main
  process (for notification timing) and the renderer (for the UI)
- Notion (read-only) and Google Calendar integrations are stubbed in `electron/integrations/`,
  ready to wire up to real credentials

## Getting started

```bash
npm install
npm run dev            # Vite dev server for the renderer
npm run dev:electron   # in a second terminal: builds electron/ and launches the app
```

## Project layout

```
electron/         Main process: window, IPC handlers, notification scheduler, integrations
shared/           Framework-free domain types + calendar/routine logic (tested with vitest)
src/              React renderer: pages, components, zustand store
```

## Scripts

- `npm run dev` — Vite dev server
- `npm run dev:electron` — build + launch the Electron shell (point it at the dev server)
- `npm run build` — typecheck, build renderer, build electron main/preload
- `npm test` — run the calendar engine and routine scheduling unit tests
- `npm run typecheck` — TypeScript project check with no emit
- `npm run package` — build an unpublished local installer with electron-builder
- `npm run release` — build and publish a GitHub Release (used by CI; needs `GH_TOKEN`)

## Core concepts

- **Custom calendar first**: onboarding defines the world's days-of-week, months, and
  day length; the entire app renders dates through that lens.
- **Routines**: recurring tasks with `quick` / `regular` / `max` modes, flexible schedule
  types (daily, weekly, every-N-days, one-off), optional time-of-day, and auto-pause after
  repeated misses to reduce notification overwhelm.
- **Read-only Notion**: Notion can supply routine templates; Lumicidate is always the
  primary editor and never writes back.
- **Desktop-only notifications**: no email — a minute-resolution scheduler in the main
  process fires native notifications using the custom calendar's own time math.

## Release channels & auto-update

Lumicidate ships on two kinds of release path, both distributed as GitHub Releases and
checked in-app via `electron-updater`:

- **Stable** — tag `vX.X.X` (e.g. `v1.4.0`). The main path; most users stay here.
- **Alpha / Beta** — tag `vX.X.X-AlphaN` or `vX.X.X-BetaN` (e.g. `v1.4.0-Alpha1`,
  `v1.4.0-Beta2`). Alternate prerelease paths.

Pushing a matching tag triggers `.github/workflows/release.yml`, which runs
`scripts/apply-tag-version.mjs` to translate the tag into the npm-compatible semver
electron-builder expects (`v1.4.0-Alpha1` → `1.4.0-alpha.1`), then builds and publishes
installers plus the per-channel update-feed file (`latest.yml` for Stable, `alpha.yml` /
`beta.yml` for the alternates) via `electron-builder --publish always`.

In the app, Settings → App updates lets a user pick which channel to follow (Stable, Beta,
or Alpha) and check/download/install updates on it. Switching channels — including moving
back from Alpha/Beta to Stable — is always allowed; `electron/updater.ts` sets
`allowDowngrade: true` since returning to Stable can mean installing a lower version number
than a prerelease that's currently running. The tag parsing rules live in `shared/version.ts`
and are unit tested; `scripts/apply-tag-version.mjs` mirrors the same regex for CI.

### Packaging targets

Every release builds all three desktop platforms (the CI matrix in `release.yml` runs on
`ubuntu-latest`, `windows-latest`, and `macos-latest`):

| OS | Targets | Arch |
| --- | --- | --- |
| Windows | NSIS installer | x64, arm64 |
| macOS | `.dmg` + `.zip` | x64, arm64 |
| Linux | AppImage | x64, arm64 |

The macOS `.zip` isn't optional — `electron-updater`'s Squirrel.Mac backend needs it to
apply updates; the `.dmg` is just the initial-install artifact. Builds are currently
**unsigned** (no code-signing certs configured yet), so Windows/macOS will show an
"unknown publisher" warning until that's added — fine for internal testing, worth doing
before a public release.
