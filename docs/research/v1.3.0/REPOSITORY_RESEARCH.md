# Open-Source Repository Research — Project NORTHSTAR (v1.3.0)

All repositories were shallow-cloned (`git clone --depth 1 --single-branch`) into the isolated scratch workspace:
`C:\Users\ISHAN\.gemini\antigravity\brain\94879313-8b98-415a-855c-7e2ab5a611e7\scratch\northstar-research\repos\`

**Security safeguard:** Zero install scripts, build scripts, or third-party binaries were executed. Zero code or assets were copied into NOT ANOTHER PLANNER.

---

## 1. Super Productivity (`super-productivity`)
- **URL:** https://github.com/johannesjo/super-productivity
- **Owner:** Johannes Millan
- **Version / Commit:** `v20.4.0` (`5a2fae8`, `2026-12-29`)
- **License:** MIT (compatible with MIT-licensed NOT ANOTHER PLANNER)
- **Stack:** Angular, TypeScript, NgRx Store, **Capacitor Android** (`android/`, `capacitor.config.ts`)
- **Why selected:** Leading open-source, local-first productivity & time-management app that already ships on desktop *and* Android.
- **Key files inspected:**
  - `src/app/core-ui/mobile-bottom-nav/mobile-bottom-nav.component.ts` (337 lines)
  - `src/app/core-ui/mobile-bottom-nav/mobile-bottom-nav-slot.ts`
  - `src/app/core-ui/shortcut/dialog-keyboard-shortcuts/`
  - `android/` and `capacitor.config.ts` (confirmed present)
- **Verified architectural & UX patterns:**
  1. **Configurable slot-based mobile bottom navigation** (`readStoredBottomNavSlot` / `writeStoredBottomNavSlot`): keeps bottom nav uncluttered (4–5 thumb slots) while letting users swap secondary slots to their most-used views (`Today`, `Planner`, `Insights`, etc.), paired with `performHapticFeedback()` and `LongPressDirective`.
  2. **First-class keyboard shortcuts dialog** (`dialog-keyboard-shortcuts`): makes power-user shortcuts discoverable without memorizing docs.
  3. **Capacitor packaging pattern:** confirms a single local-first TypeScript SPA can ship cleanly to Google Play Store via Capacitor once navigation & touch ergonomics are decoupled from desktop chrome.
- **Relevance to NOT ANOTHER PLANNER:** **Very High** for **v1.3.0** (keyboard shortcuts modal) and **v2.0.0** (slot-based mobile bottom navigation + Capacitor evaluation).

---

## 2. Memos (`memos`)
- **URL:** https://github.com/usememos/memos
- **Owner:** usememos
- **Commit:** `953676f` (`2026-12-29`)
- **License:** MIT
- **Stack:** React, TypeScript, Tailwind CSS, Vite (frontend in `web/`), Go backend
- **Why selected:** Directly matches our React + TypeScript + Tailwind stack for quick note capture, filtering, and retrieval.
- **Key files inspected:**
  - `web/src/components/MemoFilters.tsx` (223 lines)
  - `web/src/components/MemoEditor/MemoEditor.tsx`
  - `web/src/components/MemoEditor/view/useSearchMatchHighlight.ts`
- **Verified architectural & UX patterns:**
  1. **Unified `FilterChip` bar** (`FILTER_CONFIGS` dictionary mapping `tagSearch`, `contentSearch`, `displayTime`, `pinned`, `property.hasTaskList`, etc.): renders every active filter as a consistent, removable pill chip with optional inline edit trigger. Directly solves fragmented filter states in `INSIGHTS → Notes`.
  2. **Search match highlighting hook** (`useSearchMatchHighlight.ts`): keeps retrieval fast and visually verifiable without heavyweight full-text engines.
- **Relevance to NOT ANOTHER PLANNER:** **High** for **v1.3.0** (`INSIGHTS → Notes` unified filter chips + search match clarity).

---

## 3. shadcn/ui (`shadcn-ui`)
- **URL:** https://github.com/shadcn-ui/ui
- **Owner:** shadcn
- **Commit:** `00d00f6` (`2026-12-29`)
- **License:** MIT
- **Stack:** React 19, TypeScript, Tailwind CSS v4 (`apps/v4/registry/bases/{radix,base,aria}/ui/`)
- **Why selected:** Gold-standard copy/adapt component architecture for React + Tailwind v4, including accessible command palettes, dialogs, sheets, and mobile drawers.
- **Key files inspected:**
  - `apps/v4/registry/bases/radix/ui/command.tsx` (203 lines)
  - Directory audit of `dialog.tsx`, `drawer.tsx`, `sheet.tsx` across `radix`, `base`, and `aria` bases
- **Verified architectural & UX patterns:**
  1. **`CommandDialog` composition**: wraps `cmdk` inside an accessible `Dialog` with `sr-only` `DialogTitle` & `DialogDescription` so screen readers announce the command palette cleanly while sighted users get a crisp Spotlight-style modal.
  2. **Dual desktop/mobile overlay pattern (`Dialog` vs `Drawer`/`Sheet`)**: desktop forms stay centered modals; narrow viewports (`< 640px`) promote the exact same form body into a thumb-friendly bottom drawer.
- **Relevance to NOT ANOTHER PLANNER:** **Very High** for **v1.3.0** (`Ctrl+K` Command Palette + accessible modal standardization) and **v2.0.0** (bottom-sheet drawers on Android).

---

## 4. Radix UI Primitives (`radix-primitives`)
- **URL:** https://github.com/radix-ui/primitives
- **Owner:** WorkOS
- **Commit:** `c86dc05` (`2026-12-28`)
- **License:** MIT
- **Stack:** React, TypeScript (unstyled accessible primitives)
- **Why selected:** Directly addresses the exact accessibility gaps observed in our codebase audit (missing modal focus traps, nested dialog focus restoration, live announcements, keyboard dismissal).
- **Key files inspected:**
  - `packages/react/focus-scope/src/focus-scope.tsx` (685 lines)
  - Package inventory: `alert-dialog`, `announce`, `dialog`, `dismissable-layer`, `dropdown-menu`, `focus-guards`, `focus-scope`, `hover-card`, `popover`, `tabs`, `tooltip`
- **Verified architectural & UX patterns:**
  1. **Nested `FocusScope` mount coordination** (`ParentFocusScopeContext`): prevents nested dialogs/popovers from stealing focus unpredictably and restores focus cleanly to the invoking trigger on unmount — fixing our current hand-rolled modal overlays in `HabitsCard`, `StreaksCard`, `ReadingRoom`, `CustomSectionsManager`, and `EventPopover`.
  2. **Explicit `announce` primitive**: complements our `ToastProvider` `aria-live` region for non-toast state updates (task checked, filter applied, tab changed).
- **Relevance to NOT ANOTHER PLANNER:** **Very High** (safe, minimal runtime dependency candidate for **v1.3.0** — e.g., `@radix-ui/react-dialog` only, NOT an entire UI framework).

---

## 5. Vikunja (`vikunja`)
- **URL:** https://github.com/go-vikunja/vikunja
- **Owner:** go-vikunja
- **Commit:** `cbf1908` (`2026-12-27`)
- **License:** **AGPL-3.0** ⚠️ *(Strict warning: **DO NOT copy or adapt code** into MIT-licensed NOT ANOTHER PLANNER. Study UX concepts only.)*
- **Stack:** Vue 3 frontend (`vikunja-frontend v2.9.1`), TypeScript, TipTap/ProseMirror, Go backend
- **Why selected:** Mature open-source task & project manager with advanced structured filtering and saved views.
- **Key files inspected:**
  - `frontend/src/components/input/filter/FilterAutocomplete.ts` (533 lines)
  - Directory listing of `savedFilters.ts`, `ProjectsNavigation.vue`
- **Verified UX patterns (concept-only):**
  1. **Contextual filter autocomplete**: surfaces operator & field suggestions (e.g. project, label, due) while typing rather than hiding power filters inside dense dropdown trees.
  2. **Saved filter views**: turns recurring queries (e.g., *"High priority due this week"*) into one-click views.
- **Relevance to NOT ANOTHER PLANNER:** **Medium** — save full query-language filtering for **Future v1.x** (would add premature complexity to v1.3.0). A simpler `Ctrl+K` quick-find palette delivers ~80% of the benefit at ~20% of the effort.

---

## Summary Comparison Matrix

| Repo | License | Stack Match | Primary Lesson for NOT ANOTHER PLANNER | Reuse Status |
|---|---|---|---|---|
| `super-productivity` | MIT | High (TS, Capacitor) | Slot-based mobile bottom nav + keyboard shortcut guide | Concepts / architecture |
| `memos` | MIT | Very High (React/TS/TW) | Unified `FilterChip` bar + search highlight hook | Concepts / pattern |
| `shadcn-ui` | MIT | Exact (React 19/TW v4) | `CommandDialog` (`Ctrl+K`) + `Dialog`↔`Drawer` split | Adaptable MIT pattern |
| `radix-primitives` | MIT | Exact (React/TS) | `FocusScope` + `DismissableLayer` modal accessibility | Dependency candidate |
| `vikunja` | **AGPL-3.0** | Low (Vue) | Saved filters & field autocomplete | **Concept only — zero code reuse** |
