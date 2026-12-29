# NOT ANOTHER PLANNER — v1.0.0

A local-first personal operating system for daily planning, habit tracking, weekly scheduling, annual goals, life-wheel assessments, mind mapping, and note capture.

## Features

- **Today** — Daily progress hero, `Clear Your Head` natural-language quick capture (`Sort it →`), `Top 3` priorities, grouped `Today's Plan`, `The List` backlog, interactive `Water`, `Sleep`, `Move`, `Habits`, `Reading`, `Check-In`, `Streaks`, `One Line a Day`, and your yearly anchor word/goal.
- **Week** — 7-day drag-and-drop calendar (`@dnd-kit/core`), duration resizing, natural-language quick-add, recurring event editor popover, soft Undo toast, `Habits This Week`, and live `The Week in Numbers`.
- **2027 (Yearly Dashboard)** — Word of the Year, annual goals with milestones, segmented Life Wheel sliders synced with a draggable SVG radar chart, and a multi-year contribution activity heatmap.
- **Maps** — Interactive pan/zoom mind-map canvas (`@xyflow/react`) supporting custom hubs, nested branches, node dragging, connecting/disconnecting edges, and multiple maps.
- **Notes** — Quick capture bar, full-text search, categories, pinning, archiving, autosave, and one-click conversion into Today tasks.
- **Dynamic Time & Day Themes** — Subtle automatic visual adaptation across Morning (`05:00–11:59`), Afternoon (`12:00–16:59`), Evening (`17:00–20:59`), and Night (`21:00–04:59`), blended with a restrained accent shift for Monday–Sunday. Switchable between **Automatic** and **Permanent Original** in `Me`.
- **First-Time Onboarding** — Concise 5-step guided walkthrough shown once on first launch, with a **Replay Tutorial** button in `Me`.
- **Clean Start** — Ships completely free of demonstration data, with intentional empty states in every section.

## Desktop Installation (Windows 10/11, 64-bit)

Release artifacts are placed in [`release/`](./release/):

- `Not Another Planner_1.0.0_x64-setup.exe` — NSIS installer (recommended, installs for the current user with Start Menu & desktop shortcuts, no admin rights required).
- `Not Another Planner_1.0.0_x64_en-US.msi` — Windows Installer (`.msi`) package.
- `NOT_ANOTHER_PLANNER_User_Manual_v1.0.pdf` — Official User Manual & Welcome Edition.

No Node.js, browser, or localhost server is required to run the installed application.

## Data Storage & Privacy

All data is stored **100% locally** on your machine — no account, cloud service, or API key is used.

- **Installed Windows Desktop App:** IndexedDB database inside WebView2 persistent app data:
  `%LOCALAPPDATA%\com.notanotherplanner.desktop\EBWebView`
  This folder lives outside the installation directory, so your data survives closing the app, restarting Windows, and upgrading to newer versions.
- **Backups:** Open **Me → Data & Backup** to export or import a validated JSON snapshot at any time.

## Updates & Uninstalling

- **Updating:** Install a newer version over the existing one. Your data in `%LOCALAPPDATA%\com.notanotherplanner.desktop\EBWebView` is preserved automatically.
- **Uninstalling:** Remove **Not Another Planner** via Windows **Settings → Apps → Installed apps**.

## Development

```bash
npm install
npm run dev          # Local web dev server
npm run test         # Vitest unit tests (vitest run)
npm run build        # TypeScript check + Vite production build
npm run tauri dev    # Run desktop shell in dev mode
npm run tauri build  # Build Windows executable + NSIS/MSI installers
```
