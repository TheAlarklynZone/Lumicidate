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
