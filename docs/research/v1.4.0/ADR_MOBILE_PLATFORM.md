# ADR-001: Mobile Platform Choice for v1.5.0 Android Deliverable

**Status:** Accepted (Target: v1.5.0)  
**Date:** 2026-12-29  
**Context:** NOT ANOTHER PLANNER is a local-first React 19 + TypeScript + Vite + Tailwind CSS v4 app packaged on Windows via Tauri 2. Version 1.5.0 will ship an installable Android APK/AAB (eventual Google Play release).

## Options Evaluated

| Criterion | Option A: Capacitor (Android) | Option B: Tauri 2 Mobile (Android) |
|---|---|---|
| Code reuse (UI + logic) | ~98% shared React/Vite `dist/` | ~98% shared React/Vite `dist/` |
| Desktop continuity | Keep Tauri 2 on Windows; Capacitor wraps the exact same `dist/` on Android | Single framework across desktop & mobile |
| Plugin maturity (Android) | Very high (years in production; robust community + official plugins) | Maturing; smaller third-party mobile plugin catalog |
| SQLite storage on Android | `@capacitor-community/sqlite` — battle-tested, supports migrations & encryption (SQLCipher) | `tauri-plugin-sql` (Rust `sqlx`) — clean migrations, but harder to extend for Android-specific encryption/extensions |
| Local notifications & lifecycle | Mature first-party `@capacitor/local-notifications`, `@capacitor/app`, `@capacitor/filesystem`, `@capacitor/haptics` | Official plugins exist, fewer edge-case fixes for Android OEM battery limits |
| Build & tooling complexity | Standard Node + Gradle/Android Studio (no Rust NDK cross-compile matrix) | Requires Rust toolchain + Android NDK/SDK + strict capability matrices on every plugin |
| Long-term Play Store maintenance | Predictable Gradle/SDK upgrades | Tight coupling to Rust crate + Tauri mobile plugin versions |

## Decision
**Select Option A: Capacitor for Android in v1.5.0**, while **keeping Tauri 2 for Windows Desktop**.

Because the UI, analytics, state, theme engine, motion, wallpaper processing, and backup layers live completely inside the framework-agnostic Vite bundle (`dist/`), pairing Tauri 2 (desktop) + Capacitor (Android) avoids forcing Rust NDK complexity into mobile development while gaining battle-tested Android lifecycle, local notifications, filesystem, and SQLite plugins.

## Consequences
- **Positive:** Faster, safer v1.5.0 Play Store delivery; zero disruption to the working Windows Tauri 2 desktop app; mature SQLite & notification plugins.
- **Tradeoff:** Two thin native shell configs (`src-tauri/` for Windows, `android/` via Capacitor for mobile) — mitigated by keeping platform checks isolated in `src/lib/platform.ts`.
