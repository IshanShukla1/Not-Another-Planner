# Research Sources — Project NORTHSTAR (v1.3.0)

**Access Date:** 2026-12-29  
**Baseline Application Commit:** `d32d8ed` (`v1.2.0`, branch `main`)

This file records every verified external article, specification, repository, commit hash, license, and skill document consulted during Project NORTHSTAR. Findings derived directly from the codebase or cloned sources are marked **Verified**; synthesis and design interpretations belong in [V1.3.0_UX_Enhancement_Report.md](./V1.3.0_UX_Enhancement_Report.md).

---

## 1. Usability, Accessibility & Interaction Standards

| Resource | Maintainer | URL | Purpose | Verification |
|---|---|---|---|---|
| 10 Usability Heuristics for User Interface Design | Nielsen Norman Group (Jakob Nielsen) | https://www.nngroup.com/articles/ten-usability-heuristics/ | Core heuristic evaluation rubric | Verified (web search) |
| Understanding SC 2.5.8: Target Size (Minimum) | W3C WAI (WCAG 2.2) | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html | 24×24 CSS px Level AA target size / spacing standard; 44×44 AAA touch guidance | Verified (web search) |
| WCAG 2.2 Contrast & Dark-Mode Glassmorphism Guidance | HumblDesign / W3C WCAG 2.2 AA | https://humbldesign.io | 4.5:1 normal text, 3:1 large text & UI component contrast over translucent glass | Verified (web search) |
| WAI-ARIA Authoring Practices Guide (APG) | W3C WAI | https://www.w3.org/WAI/ARIA/apg/patterns/ | Dialog, Tabs, Listbox, Combobox focus & keyboard contracts | Cited via Addy Osmani skill |

---

## 2. Competitive Product Research Sources

| Category | Products Studied | Reference Sources | Access Date |
|---|---|---|---|
| Personal productivity & quick capture | Todoist, TickTick, Things 3, Sunsama | https://www.pcmag.com / https://flozic.ai / https://dupple.com / https://choosemystack.com / https://settl.work | 2026-12-29 |
| Reading & personal knowledge management | Goodreads, The StoryGraph, Readwise, Obsidian, Anytype | https://whichapp.report / https://reedsy.com / https://nousreading.app / https://capacities.io / https://chapterly.ai | 2026-12-29 |
| Habit, mood & non-punitive wellbeing tracking | Daylio, Streaks, HabitKit, Finch, Bearable | https://intuitionlabs.ai / https://bearable.app / https://naavik.co / https://gratitudegenie.com | 2026-12-29 |
| Mobile packaging (React/Vite → Android) | Tauri 2 Mobile vs Capacitor + IndexedDB vs SQLite | https://capawesome.io / https://gitconnected.com / https://dev.to | 2026-12-29 |

*Note:* Web search summaries were retrieved via Google Search grounding redirects on `2026-12-29`. No proprietary product screenshots or copyrighted UI assets were copied into the repository.

---

## 3. Open-Source GitHub Repositories (Shallow Clones)

All clones reside strictly in the isolated scratch workspace outside the production repository (`C:\Users\ISHAN\.gemini\antigravity\brain\94879313-8b98-415a-855c-7e2ab5a611e7\scratch\northstar-research\repos\`). No installation, build, or third-party scripts were executed.

| Repository | Owner | URL | Commit | Commit Date | License | Reuse Policy |
|---|---|---|---|---|---|---|
| `super-productivity` | Johannes Millan | https://github.com/johannesjo/super-productivity | `5a2fae8` | 2026-12-29 | MIT | Pattern study & adapted concepts permitted with attribution |
| `memos` | usememos | https://github.com/usememos/memos | `953676f` | 2026-12-29 | MIT | Pattern study & adapted concepts permitted with attribution |
| `ui` (`shadcn/ui`) | shadcn | https://github.com/shadcn-ui/ui | `00d00f6` | 2026-12-29 | MIT | Component pattern & registry study; MIT compatible |
| `primitives` (`Radix UI`) | WorkOS | https://github.com/radix-ui/primitives | `c86dc05` | 2026-12-28 | MIT | Safe runtime dependency candidate (`@radix-ui/react-dialog`, etc.) |
| `vikunja` | go-vikunja | https://github.com/go-vikunja/vikunja | `cbf1908` | 2026-12-27 | **AGPL-3.0** | **Concept/pattern study ONLY — DO NOT copy source code** into MIT project |

---

## 4. Open-Source Agent Skills Evaluated

Downloaded strictly as read-only Markdown references into the isolated scratch workspace (`scratch\northstar-research\skills\`). Nothing was installed into Antigravity configuration.

| Skill | Maintainer | Raw Source URL | Bytes |
|---|---|---|---|
| `web-design-guidelines` | Vercel (`vercel-labs/agent-skills`) | https://raw.githubusercontent.com/vercel-labs/agent-skills/main/skills/web-design-guidelines/SKILL.md | 2,077 |
| `frontend-design` | Anthropic (`anthropics/skills`) | https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md | 9,390 |
| `accessibility-engineering` | Addy Osmani (`addyosmani/agent-skills`) | https://raw.githubusercontent.com/addyosmani/agent-skills/main/skills/accessibility-engineering/SKILL.md | 7,846 |
| `frontend-ui-engineering` | Addy Osmani (`addyosmani/agent-skills`) | https://raw.githubusercontent.com/addyosmani/agent-skills/main/skills/frontend-ui-engineering/SKILL.md | 12,806 |

---

## 5. Limitations & Evidence Labels
- **No moderated human usability testing** was conducted during this research cycle; evaluations combine direct codebase inspection, live browser expert walkthroughs (`1440×900` & `390×844`), and external documented research.
- **No automated `axe-core` / `pa11y` CLI** was executed against the running app in this cycle (documented as an explicit recommended step for v1.3.0 implementation).
- Every finding in the main report is tagged **Observed**, **Research-backed**, **Inferred**, or **Recommended**.
