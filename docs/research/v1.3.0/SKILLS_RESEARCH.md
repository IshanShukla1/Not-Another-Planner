# Skills Research — Project NORTHSTAR (v1.3.0)

No existing Antigravity configuration or installed skills were modified or overwritten. External skill files were downloaded solely as read-only references to `scratch\northstar-research\skills\`.

---

## 1. Installed Local Skills Audit

The Antigravity environment currently includes:
- **Software workflow skills (`superpowers` plugin):** `brainstorming`, `writing-plans`, `executing-plans`, `subagent-driven-development`, `dispatching-parallel-agents`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `requesting-code-review`, `receiving-code-review`, `using-git-worktrees`, `finishing-a-development-branch`, `writing-skills`.
- **Android tooling skills (`android-cli-plugin`):** `android-cli`, `android-device-hub`, `compose-preview` (valuable later for **v2.0.0** Android QA!).
- **UI/Theme skills (builtin):** `generative_ui`, `theme`, `mcp-app-development`, `ui-plugin-navigation`.
- **Gap identified:** No installed skill specifically dedicated to **WCAG 2.2 accessibility auditing**, **UX interface guideline reviews**, or **production React UI composition anti-patterns**.

---

## 2. Evaluated External Open-Source Skills

| Skill | Maintainer / Repo | Source | Size | Purpose | Stack Fit | Recommendation |
|---|---|---|---|---|---|---|
| `web-design-guidelines` | Vercel (`vercel-labs/agent-skills`) | `skills/web-design-guidelines/SKILL.md` (`v1.1.0`) | 2,077 B | Audits UI files against Vercel's pinned Web Interface Guidelines with terse `file:line` output | Exact (React/TS/TW) | **Worth adopting** for v1.3.0 PR reviews *(requires also bundling `references/command.md` before local install)* |
| `accessibility-engineering` | Addy Osmani (`addyosmani/agent-skills`) | `skills/accessibility-engineering/SKILL.md` | 7,846 B | Structured WCAG 2.2 AA audit workflow (`axe-core`/`pa11y`, manual keyboard, screen reader, contrast, 200% zoom, SC 2.5.8 target size) | Exact | **Strongly recommended** for v1.3.0 & v2.0.0 accessibility gates |
| `frontend-ui-engineering` | Addy Osmani (`addyosmani/agent-skills`) | `skills/frontend-ui-engineering/SKILL.md` | 12,806 B | Component composition, separation of data/presentation, state selection ladder, mobile-first breakpoints, anti-"AI slop" table, 200-line split guideline | Exact (React 19/TW) | **Strongly recommended** when refactoring `YearView`, `WeekView`, `MapsView`, and `INSIGHTS` modules |
| `frontend-design` | Anthropic (`anthropics/skills`) | `skills/frontend-design/SKILL.md` | 9,390 B | Visual identity discipline, type scale, active-voice microcopy, restraint & design critique before coding | Exact | **Optional / Useful** for future brand/marketing & v2.0.0 mobile polish *(note: NOT ANOTHER PLANNER already has a locked glossy/glassy dark aesthetic that takes precedence over generic defaults)* |

### Safety & Governance Assessment
- **Inspect-before-install:** All 4 downloaded files are pure instructional Markdown (`SKILL.md`). None contain obfuscated shell commands or untrusted binary downloads.
- **Note on `accessibility-engineering`:** References `scripts/audit-a11y.sh` (runs pinned `npx @axe-core/cli@4.13.0` and `pa11y@9.1.1`) — inspect the script contents separately before ever executing it.
- **Note on `web-design-guidelines`:** Declares a SHA-256 pinned snapshot of `vercel-labs/web-interface-guidelines/command.md` (explicitly tells agents *not* to fetch rules dynamically from the network during review — good supply-chain practice).
- **Additional community candidate discovered (not downloaded):** `jakubkrehel/skills` (`better-interface`, `better-accessibility`, `better-typography`, `better-motion`) — worth reviewing if deeper motion/typography guidelines are needed during v2.0.0.

---

## 3. Recommended Skill Adoption Plan (Requires Separate Approval)
1. **Before v1.3.0 implementation:** Review and optionally install `accessibility-engineering` and `frontend-ui-engineering` (Addy Osmani) + `web-design-guidelines` (with its pinned `command.md` snapshot).
2. **During v2.0.0 Android build:** Combine existing installed `android-cli` / `android-device-hub` skills with `accessibility-engineering` for mobile touch-target & TalkBack checks.
3. **Do NOT install duplicate overlapping frontend-design skills** that conflict with the app's established v1.1.0 Personalization Studio design tokens.
