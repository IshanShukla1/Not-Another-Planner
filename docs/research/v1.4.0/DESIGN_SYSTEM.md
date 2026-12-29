# NOT ANOTHER PLANNER — v1.4.0 Design System

## 1. Surface Hierarchy (Selective Glass)
Instead of applying identical translucency to every container, surfaces follow 5 distinct elevation tiers:

1. **Canvas (`--nap-bg-canvas` + optional local wallpaper + scrim):** Atmospheric backdrop.
2. **Recessed Well (`.nap-surface-well`):** Nested content areas inside cards (no nested `backdrop-filter`, subtle dark fill + hairline edge) so inner elements never feel doubly frosted.
3. **Primary Glass Tablet (`.nap-card`, `.nap-card-hero`):** Interactive cards and visualizers using the active Glass preset (`Subtle`, `Pure Glass`, `Rich`, `Liquid Glass`).
4. **Floating Navigation Chrome (`.nap-header`, `.nap-mobile-nav`):** Sticky top navigation (`md:+`) and mobile bottom navigation bar (`< md`) with safe-area padding.
5. **Overlay Sheet / Modal (`.nap-modal`):** Centered dialog on `sm:+`, thumb-reachable bottom sheet on `< sm` via `ModalDialog`.

## 2. Typography
- Preserves all 4 bundled offline OFL font packs: **Neo Classic** (`Barlow Condensed` + `Inter`), **Modern Geometric** (`Space Grotesk` + `DM Sans`), **Editorial Calm** (`Fraunces` + `Inter`), and **Precision Tech** (`JetBrains Mono` + `Inter`).
- All headings, KPI figures (`tabular-nums`), and labels scale cleanly from `320px` phones through `1440px+` desktops with zero horizontal clipping.

## 3. Iconography
- Single vector system: `lucide-react` (`stroke-[2]` default, `14–20px` optical sizing).
- Emojis are never substituted for UI icons.
- `Sparkles` is reserved strictly for the brand mark and the user-selectable custom-section icon picker. Functional areas use semantic icons:
  - Academics → `GraduationCap`
  - Work → `Briefcase`
  - Fitness & Wellbeing → `Activity`
  - Learning & Skills → `BookOpen`
  - Custom Sections → `LayoutGrid`
  - Personalization Studio → `SlidersHorizontal`
  - Top 3 → `Target`
  - Onboarding → `Compass`

## 4. Section Personalities
- **TODAY:** Daily command centre — hero date/progress, quick capture, Top 3, plan, trackers, habits, streaks, journal line, word of year.
- **WEEK:** Temporal workspace — 7-day interactive grid on desktop (`md:+`); day-strip selector + agenda list + non-drag rescheduling on mobile (`< md`).
- **2027:** Long-term compass — goals, milestones, Life Wheel radar, and annual heatmap (contained scroll at phone widths).
- **MAPS:** Freeform thinking canvas — pan/pinch-zoom, inline child creation, semantic node types, task/goal linking, and touch-friendly bottom-sheet editor.
- **INSIGHTS:** Activity workspace — overview charts, Reading Room, Academics, Work, Fitness & Wellbeing, Learning & Skills, Notes, and Custom Sections.
- **ME:** Profile, Personalization Studio (7 themes, 4 font packs, 4 glass presets including **Pure Glass** & **Liquid Glass**, time-of-day, local wallpapers), preferences, and data management.

## 5. Motion & Accessibility
- Root `<MotionConfig reducedMotion="user">` + CSS `@media (prefers-reduced-motion: reduce)`.
- Shared spring presets in `src/lib/motionPresets.ts`.
- Minimum comfortable touch targets (`44–48px` height for mobile navigation & primary actions).
- Zero essential hover-only controls; keyboard shortcuts (`Ctrl+K`, `?`, `Escape`) preserved on desktop.
