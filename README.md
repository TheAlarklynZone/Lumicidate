---

All Creative Control Direction (Functions & Features) is made by Me. Claude Code simply helps with the logic and structure.

---
# Lumicidate

A custom routine & worldbuilding desktop app for creatives and neurodivergent folks —
including those with ADHD, autism, and AUDHD. Organize your life on a calendar you invented.

## Stack

- **Tauri 2** desktop shell with a **Rust** backend, **React + TypeScript** renderer (Vite).
  It uses the system webview instead of bundling Chromium, so installers and memory use stay small.
- Local persistence in a JSON file in the app data folder (written atomically). Data from the
  old Electron build is imported automatically the first time this build runs.
- Custom calendar math and routine scheduling live in `shared/` (TypeScript, used by the UI).
  The parts the notification scheduler needs are ported to Rust in `src-tauri/src/calendar.rs`
  and `schedule.rs`; keep the two in step.
- Notion (read-only) and Google Calendar integrations are stubbed in
  `src-tauri/src/integrations.rs`, ready to wire up to real credentials.

## Getting started

You need [Node.js](https://nodejs.org) 20+, the [Rust toolchain](https://rustup.rs), and
Tauri's [platform prerequisites](https://tauri.app/start/prerequisites/) (on Windows: the
Visual Studio C++ Build Tools and WebView2, which ships with Windows 11).

```bash
npm install
npm run dev     # launches the app window with hot reload (first run compiles Rust, so it's slow)
```

## Project layout

```
src-tauri/        Rust backend: window config, commands, store, notification scheduler, updater
  src/commands.rs     Commands behind window.lumicidate
  src/store.rs        JSON persistence (+ import from the old Electron data file)
  src/scheduler.rs    Minute-resolution reminder loop
  src/updater.rs      Channel-aware in-app updates from GitHub Releases
shared/           Framework-free domain types + calendar/routine logic (tested with vitest)
src/              React renderer: pages, components, zustand store, tauriBridge.ts
```

## Scripts

- `npm run dev` — run the app in development (Vite + Tauri window)
- `npm run dev:web` — Vite dev server only (no backend, so the app can't load data)
- `npm run build` — build release installers for the current OS into `src-tauri/target/release/bundle/`
- `npm run build:web` — typecheck and build the renderer only
- `npm test` — calendar engine, routine scheduling and version-tag unit tests (vitest)
- `npm run test:rust` — the Rust backend's unit tests (calendar math, scheduler, storage, models)
- `npm run typecheck` — TypeScript project check with no emit

## Core concepts

- **Custom calendar first**: the app opens on a starter calendar; Settings lets you define your world's days-of-week, months, and
  day length; the entire app renders dates through that lens.
- **Routines**: recurring tasks with `quick` / `regular` / `max` modes, flexible schedule
  types (daily, weekly, every-N-days, one-off), optional time-of-day, and auto-pause after
  repeated misses to reduce notification overwhelm.
- **Read-only Notion**: Notion can supply routine templates; Lumicidate is always the
  primary editor and never writes back.
- **Desktop-only notifications**: no email — a minute-resolution scheduler in the Rust
  backend fires native notifications using the custom calendar's own time math.

## Release channels & auto-update

Lumicidate ships on two kinds of release path, both distributed as GitHub Releases and
checked in-app through the Tauri updater:

- **Stable** — tag `vX.X.X` (e.g. `v1.4.0`). The main path; most users stay here.
- **Alpha / Beta** — tag `vX.X.X-AlphaN` or `vX.X.X-BetaN` (e.g. `v1.4.0-Alpha1`,
  `v1.4.0-Beta2`). Alternate prerelease paths, published as GitHub prereleases.

Pushing a matching tag triggers `.github/workflows/release.yml`, which runs the tests, then
`scripts/apply-tag-version.mjs` to translate the tag into the semver Tauri expects
(`v1.4.0-Alpha1` → `1.4.0-alpha.1`), then builds and publishes installers, their signatures,
and a `latest.json` update manifest via `tauri-action`.

In the app, Settings → App updates lets a user pick which channel to follow (Stable, Beta,
or Alpha) and check/download/install updates on it. Stable reads the manifest from the newest
regular release; Alpha and Beta look up the newest release on their path. Switching channels —
including moving back from Alpha/Beta to Stable — is always allowed: `src-tauri/src/updater.rs`
treats any version different from the running one as installable, because returning to Stable
can mean installing a lower version number than a prerelease that's currently running. The tag
parsing rules live in `shared/version.ts` and are unit tested; `scripts/apply-tag-version.mjs`
mirrors the same regex for CI.

### Update signing (one-time setup)

Tauri refuses to install an update that isn't signed. The public key is committed in
`src-tauri/tauri.conf.json`; the matching private key must be added to the GitHub repo as the
secret `TAURI_SIGNING_PRIVATE_KEY` (and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has a
password). Keep a safe copy of the private key: if it's lost, already-installed copies can
never be updated and users would have to reinstall.

### Packaging targets

Every release builds all three desktop platforms (the CI matrix in `release.yml`):

| OS | Targets | Arch |
| --- | --- | --- |
| Windows | NSIS installer, MSI | x64, arm64 |
| macOS | `.dmg` (+ `.app.tar.gz` for updates) | x64, arm64 |
| Linux | AppImage, `.deb`, `.rpm` | x64, arm64 |

Builds are currently **unsigned** by an OS code-signing certificate (only the update signature
above), so Windows/macOS will show an "unknown publisher" warning until that's added — fine for
internal testing, worth doing before a public release.
