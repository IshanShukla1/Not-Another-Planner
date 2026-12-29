# Mobile Readiness, Persistence Abstraction & v1.5.0 Delivery Plan

## 1. Viewport Coverage Targets
Tested and designed for:
- Small phones: `320px`, `360px`
- Standard phones: `375px`, `390px`
- Large phones: `414px`, `430px`
- Small tablets: `600px`, `768px`
- Large tablets: `820px`, `1024px`
- Desktop: `1280px`, `1440px+`

Safe-area support enabled via `viewport-fit=cover` in `index.html` and `env(safe-area-inset-bottom)` / `env(safe-area-inset-top)` padding on sticky chrome and bottom sheets.

## 2. Mobile UX Changes Implemented in v1.4.0
- **Dedicated Mobile Bottom Navigation (`MobileBottomNav.tsx`):** `TODAY`, `WEEK`, `2027`, `INSIGHTS`, and `MORE` (opens bottom sheet with `MAPS`, `ME`, `Quick Find`, and `Shortcuts`). Desktop floating pill bar preserved unchanged on `md:+`.
- **Responsive Bottom-Sheet Modals (`ModalDialog.tsx`):** Automatically docks as a thumb-friendly bottom sheet on `< sm` (`max-h-[90dvh]`, safe-area padding) and remains a centered glass dialog on `sm:+`.
- **WEEK Mobile Day Agenda (`WeekView.tsx`):** Replaces the 7-day horizontal time grid on `< md` with a tappable 7-day strip + vertical Agenda list with one-tap add, toggle, edit, and non-drag rescheduling via `EventPopover`.
- **TODAY Mobile Polish:** Fixed `HabitsCard` checkbox circle (`shrink-0 aspect-square`) so it never squeezes oval next to the 7-day strip at `320px–390px`.
- **MAPS Touch Ergonomics:** Responsive canvas height (`calc(100dvh - 156px)` on mobile), visible `+` child branching, pinch-to-zoom, and bottom-sheet node editing.
- **2027, INSIGHTS & ME:** Contained scroll on `AnnualHeatmap` (never triggers page-level horizontal overflow), wrapping/scrollable module tabs, and 1-column mobile scaling across Personalization Studio & Wallpaper preview.

## 3. Data Persistence Strategy (Dexie → SQLite Path for v1.5.0)
- **Desktop (v1.4.0):** Keep Dexie v4 (`not_another_planner_db`, 25 stores + `wallpapers` Blob store) untouched — zero migration risk to existing user data.
- **Android Risk:** WebView IndexedDB can be evicted under extreme OS storage pressure if not paired with native SQLite or persistent backup.
- **v1.5.0 Migration Path:**
  1. Introduce a thin repository adapter behind `src/lib/platform.ts` + existing JSON backup format (`exportDatabaseToJson` / `importDatabaseFromJson`).
  2. On Android (Capacitor), store structured tables in `@capacitor-community/sqlite` and wallpaper blobs in `@capacitor/filesystem` (`Directory.Data`).
  3. On first Android launch, allow one-tap import of any existing desktop JSON backup export.
  4. Keep the backup JSON schema versioned and backward-compatible across both engines.

## 4. Platform Separation (`src/lib/platform.ts`)
Centralizes runtime detection (`isTauriDesktop`, `isCapacitorNative`, `isMobileViewport`), platform labels, and safe file downloads so UI components avoid scattering `window.__TAURI_INTERNALS__` checks.

## 5. v1.5.0 Android Delivery Checklist
- [ ] Initialize Capacitor (`npx cap init`, `npx cap add android`) targeting the existing `dist/` output.
- [ ] Add `@capacitor/status-bar`, `@capacitor/app` (hardware back-button closes sheets/modals first), `@capacitor/haptics`, `@capacitor/filesystem`, `@capacitor/local-notifications`, and `@capacitor-community/sqlite`.
- [ ] Wire Android splash screen & adaptive icon from existing `app-icon.png`.
- [ ] Verify WebView `backdrop-filter` fallback gracefully degrades where SVG displacement isn't supported on older Android System WebView builds.
- [ ] Verify keyboard resize behavior (`adjustResize`) across all bottom-sheet forms.
- [ ] Build debug APK → device testing → signed release AAB for Play Store internal track.
