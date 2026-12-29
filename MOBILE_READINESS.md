# Mobile Readiness Guide (v1.2.0 → v2.0.0 Android)

Not Another Planner **v1.2.0** remains a Windows desktop + web release (no Android package yet), structured so v2.0.0 can wrap or port cleanly with minimal refactoring.

## What v1.2.0 Already Establishes
- **Pure business logic (`src/lib/*`)**: Analytics (`analytics.ts`, `insightsAnalytics.ts`), dates, NLP quick-capture parsing, backup validation (`zod`), and theme resolution contain **zero** DOM or Tauri desktop assumptions.
- **Unified portable schema (`src/types/models.ts`, `src/db/database.ts`, `src/lib/backup.ts`)**: All data lives in typed, serializable IndexedDB records (Dexie v3) with full JSON export/import and non-destructive additive migrations.
- **Decoupled navigation state**: `NavTab` (`today`, `week`, `year`, `maps`, `insights`, `me`) and `InsightsRouteIntent` live inside `App.tsx` rather than inside `TopNav.tsx`, making a bottom tab bar swap straightforward on Android.
- **Responsive touch-ready visualizations**: All new charts (`TrendCharts.tsx`) use Recharts `<ResponsiveContainer>` with tap-friendly tooltips rather than hover-only desktop disclosures.
- **Responsive layout & safe-area foundations (`src/index.css`)**: Mobile breakpoint card spacing, `env(safe-area-inset-top)` / `env(safe-area-inset-bottom)` padding hooks, scrollable sub-tab pill strips, and 32px+ touch targets on narrow viewports.
- **Offline typography**: All 4 curated font packs are bundled locally via `@fontsource` (zero CDN dependencies).

## Deferred to v2.0.0
- Bottom navigation bar component for `< 640px` mobile viewports.
- Capacitor / Tauri 2 Mobile Android target, adaptive launcher icon, splash screen, and Play Store signing.
- Optional SQLite storage adapter swapping behind the same repository interface if native background reminders/widgets are added.
- Touch-specific drag/resize ergonomics on `WEEK` and `MAPS`.
