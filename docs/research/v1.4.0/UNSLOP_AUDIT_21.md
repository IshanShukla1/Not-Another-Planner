# v1.4.0 — The 21 AI-Slop Indicators Audit

Inspected across `src/` (65+ TypeScript/TSX/CSS files) prior to v1.4.0 edits. Each indicator is classified as **Not used**, **Preserved intentionally**, or **Refined**.

| # | Indicator | Present? | Location / Evidence | Verdict | Action Taken |
|---|---|---|---|---|---|
| 1 | Cream backgrounds | No | Dark-mode only (`#04100b`–`#070d1a` across 7 themes) | Not used | Preserved dark-only visual identity. |
| 2 | Emojis as UI icons | Minor | `src/features/maps/MapsView.tsx:999` used `'✓ '` prefix inside `<select>` option | Refined | Replaced `'✓ '` string with semantic `(Done)` suffix; Lucide vector icons used everywhere else. |
| 3 | Em dashes everywhere | Minor | 36 occurrences in `.tsx` files (mostly legitimate separators or title labels) | Preserved / Light check | Kept clean prose and compound labels; no mechanical em-dash rewrites needed. |
| 4 | Three identical icon cards in a row | No | `Water \| Sleep \| Move` are 3 distinct visualizers (vessel fill, bar chart, ring gauge) | Not used | Preserved purposeful variety. |
| 5 | Overusing "quiet" | No | `0` matches across `src/` | Not used | None. |
| 6 | Pulsing green dots | No | `animate-pulse` appears only on genuine boot/skeleton loading states (`App.tsx:244`, `TodayView.tsx:94`) | Preserved intentionally | No decorative pulsing status dots exist. |
| 7 | "No clutter and no noise" | No | `0` matches across `src/` | Not used | None. |
| 8 | Generic purple gradients | No | Curated 7-theme dark system; `violet` is user-selectable only | Not used | Preserved intentional theme system. |
| 9 | Made-up statistics | No | All charts/KPIs computed directly from Dexie records; honest empty states verified in v1.2–v1.3.1 | Not used | Preserved strict data honesty. |
| 10 | Endless bento-box grids | Minor | Inner sub-panels sometimes used identical frosted borders inside cards | Refined | Introduced recessed `.nap-surface-well` token for nested content areas so glass depth has real hierarchy. |
| 11 | Repetitive two-word sentences | No | UI copy uses clear, natural descriptions and concise functional labels | Not used | Preserved. |
| 12 | Frosted glass on everything | Intentional | Core brand identity; nested elements previously risked identical translucency | Refined | Added surface tiering (canvas → `.nap-surface-well` → `.nap-card` → `.nap-header` / mobile bottom nav → `.nap-modal`). Preserved all 4 glass presets including **Pure Glass** & **Liquid Glass** SVG refraction filters. |
| 13 | Fake testimonials / reviews | No | `0` matches | Not used | None. |
| 14 | Arbitrarily numbered sections | No | Numbering used only for genuine sequences (Onboarding `1/5`, `Top 3`, `2027` priorities) | Not used | Preserved. |
| 15 | One italicized word per headline | No | `0` matches | Not used | None. |
| 16 | Excessive sparkle icons | **Yes** | `Sparkles` used generically across `CommandPalette.tsx`, `PersonalizationStudio.tsx`, `InsightsView.tsx`, `InsightsOverview.tsx`, `TopThreeCard.tsx`, `OnboardingTour.tsx`, `TopNav.tsx` | **Refined** | Replaced generic `Sparkles` with semantically accurate Lucide icons (`GraduationCap`, `Briefcase`, `Activity`, `BookOpen`, `SlidersHorizontal`, `Target`, `Compass`, `LayoutGrid`). Kept `TopNav` brand mark icon and custom-section icon picker option intact. |
| 17 | Fake dashboards atop screens | No | Every top hero card reflects live date, real completion %, and live schedule | Not used | Preserved. |
| 18 | Fake company logos | No | `0` matches | Not used | None. |
| 19 | Dreamy AI-generated photos | No | Only handcrafted theme-aware vector SVGs (`Illustrations.tsx`) + user-uploaded local wallpapers | Not used | Preserved authentic artwork & local wallpapers. |
| 20 | Decorative glowing diagrams | No | Connection lines exist solely inside functional `MAPS` node graphs | Preserved intentionally | Meaningful relationship visualization only. |
| 21 | Everything procedurally generated | No | Procedural logic serves real layout (`mapsLayout.ts`), charts, and theme adaptation | Preserved intentionally | No gratuitous procedural ornament. |
