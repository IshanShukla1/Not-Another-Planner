# NOT ANOTHER PLANNER — v1.3.1 Design & Motion Spec (`PROJECT EXPRESSION`)

## 1. Art Direction
- **Expressive, editorial, atmospheric, and handcrafted** — preserving the existing glossy, dark frosted-glass identity across all 7 curated themes and 4 offline font packs.
- **No unnecessary complexity:** One centralized motion language (`src/lib/motionPresets.ts`), one simple wallpaper visibility control (`Subtle` / `Balanced` / `Visible`), and one true parent→child branching model in `MAPS`.

## 2. MAPS Node Creation Fix
- Root cause identified in `src/features/maps/MapsView.tsx`: when `currentMap.isHub === true`, clicking `+` on any node triggered `isFromHub` logic that created a **new MindMap** and a `hub` node instead of adding a child node to that parent.
- Fix:
  - Creating a **new map** (`+ New Map`) still creates the initial central root node (and optional template branches).
  - Clicking **`+`** on **any existing node** (hub or child map) always creates a normal connected child node (`parentId: parent.id`) inside the **current map**, draws a curved parent→child edge, positions it cleanly without overlapping existing siblings, opens inline title editing immediately, and animates in with a crisp spring entrance.
  - Added pure helper `computeChildNodePosition` (`src/lib/mapsLayout.ts`) so branching placement is deterministic and unit-tested.

## 3. Centralized Expressive Motion System (`src/lib/motionPresets.ts`)
- Built on the single existing `motion` (`^15.0.3`, MIT) library wrapped in `<MotionConfig reducedMotion="user">`.
- Shared presets:
  - `NAP_SPRING`: snappy spring (`stiffness: 420, damping: 28, mass: 0.85`) for interactive nodes, tabs, checkboxes, and dialogs.
  - `NAP_SPRING_SOFT`: atmospheric spring (`stiffness: 260, damping: 26, mass: 0.9`) for view entrances and staggered section choreography.
  - `NAP_EASE_EXPRESSIVE`: `[0.16, 1, 0.3, 1]` for smooth reveals and card depth transitions.
  - `NAP_PAGE_VARIANTS`, `NAP_CARD_VARIANTS`, `NAP_MODAL_BACKDROP`, `NAP_MODAL_PANEL`, `NAP_NODE_SPRING`, `NAP_CHECK_SPRING`.
- Active across:
  - `TopNav`: animated `layoutId="nap-active-nav-pill"` sliding glass indicator.
  - `App`: expressive view entrance (`scale` + `y` + `opacity`) between tabs.
  - `ModalDialog`: crisp spring-pop entrance + exit.
  - `ToastProvider`: animated slide-in/scale toast stack with `AnimatePresence`.
  - `TodayView`: staggered card choreography + spring-pop task/habit completion checkmarks (`Today's Plan`, `The List`, `Habits`).
  - `MapsView`: spring-in child nodes + selection emphasis.
  - `InsightsView` & `Illustrations`: subtle entrance reveals on tabs/sections and delicate ambient motif cues respecting reduced motion.
- Zero continuous distracting background loops; GPU-composited `transform` and `opacity` only.

## 4. Custom Local Wallpaper Architecture (`src/lib/wallpaper.ts`)
- **Storage:** Dedicated additive Dexie v4 `wallpapers` table storing `{ id: 'active' | string, blob: Blob, mimeType, fileName, width, height, sizeBytes, updatedAt }` — **zero base64 bloat** inside `AppSettings`, **zero external servers**, **zero broad Tauri filesystem permissions**.
- **Validation & Optimization:**
  - Accepts static `image/jpeg`, `image/png`, `image/webp` only (explicitly rejects SVG, GIF, non-images, corrupted payloads).
  - Enforces max raw file size (`15 MB`), decodes via `createImageBitmap` / `HTMLImageElement`, validates dimensions (`>= 64px`), and resizes oversized images down to max `2560px` edge as optimized WebP/JPEG blob to keep memory & WebView2 GPU performance sharp.
- **Layering & Contrast Preservation:**
  1. Wallpaper `<img>` layer (`object-cover`, fixed behind everything, `z-0`, controlled opacity + gentle blur per visibility preset).
  2. Dark atmospheric scrim gradient (`bg-black/..` calibrated for `Subtle` / `Balanced` / `Visible`).
  3. Palette-aware theme tint & radial glow (`--nap-tod-overlay`, `--nap-glow-tl/br/c`).
  4. Existing translucent frosted-glass cards (`.nap-card`, `.nap-header`, `.nap-modal`) with `backdrop-filter: blur(var(--nap-glass-blur))`.
  5. Crisp icons, typography, and controls untouched.
- **Personalization Studio Integration:**
  - Live preview across the entire app via temporary Object URL (`URL.createObjectURL`), properly revoked on cleanup.
  - **Apply** commits the blob to Dexie `wallpapers` + saves `wallpaperEnabled` / `wallpaperVisibility` in `AppSettings.appearance`.
  - **Cancel** discards pending preview blob and restores saved wallpaper.
  - **Reset to Default** clears custom wallpaper & restores original canvas without touching any tasks, goals, notes, books, or maps.
- **Backup & Restore:**
  - Existing JSON backups stay 100% compatible. When exporting, wallpaper metadata (`wallpaperIncluded: false`) is noted cleanly so backups remain lightweight and fast, and importing never crashes if a wallpaper asset is absent (graceful fallback to default background).

## 5. Dependencies & Licenses
- No new runtime dependencies added in v1.3.1 — reuses `motion` (`^15.0.3`, MIT), `@radix-ui/react-dialog` (`^1.3.8`, MIT), `dexie` (`^4.4.7`, Apache-2.0), `@xyflow/react` (`^13.1.0`, MIT), and `lucide-react` (`^1.96.0`, ISC).
- Evaluated references: Motion for React docs (gestures, springs, `layoutId`), CSS GPU compositing best practices, and Rive (deferred — native SVG + Motion delivers crisper theme-token harmony with zero WASM bundle cost).
