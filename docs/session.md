### Goal: Streamline Co-Pilot workflow to `grill > consult > plan > dev > audit > done`, add token-saving verification/context scripts, and configure `SessionStart` + Git `pre-commit` hooks.

### Status: COMPLETE

### Done:
- Updated `.agent/AGENTS.md` and `.agent/.cursor/rules/copilot-core.mdc` to v4.2 (`grill > consult > plan > dev > audit > done`, `.done docs` / `.done push`).
- Merged root-cause debugging into `.agent/skills/coding/SKILL.md`, removed `debug/SKILL.md`, and updated `handoff/SKILL.md`, `plan/SKILL.md`, `audit/SKILL.md` (mirrored 1:1 to `.agent/.cursor/skills/`).
- Created `scripts/verify.sh` (`--changed` and `--scope`), `scripts/plan-check.mjs`, `scripts/skill-sync-check.sh`, `scripts/context-brief.sh` (`--hook` JSON), and `scripts/install-hooks.sh`.
- Configured `.agent/hooks.json` (`SessionStart`) and installed `.git/hooks/pre-commit` (`tsc --noEmit` + `skill-sync-check.sh`).
- Recorded ADR 013 in `docs/decisions.md` and verified full suite (`verify.sh --scope all`: 35/35 files, 273/273 tests).
- Expanded Pro Games Archive (`/pro-games`) to 50 verified SGFs with Thai move comments, replaced category tabs with a `<select>` dropdown (preserving active game on filter change), matched Play vs AI viewport-fit board + full-height `TimelineTreePanel` layout, and added stone sound toggle in `AppHeader`.
- Fixed territory heatmap (`All | ดำ | ขาว`) in `components/pro-games/ProGamesWorkspace.tsx` by adding an abortable `useEffect` (`maxVisits: 50`) to auto-fetch `ownershipGrid` when `heatmapMode !== 'none'` without blocking the on-demand analysis button.

### Next:
- 1. Run `.done push` to commit and push changes to `origin/main`.
- 2. Continue Match Records Calendar view (answer `.grill` questions on `MAX_SAVED_MATCHES = 50`, local timezone grouping, `/history` route vs modal, and mini dashboard scope -> `.plan`).
- 3. Plan and build Milestone 7 (`/positional`) and Milestone 8 (`/tsumego`).

### Decisions:
- ADR 001–012: Core Next.js App Router, Canvas/SVG GoBoard, KataGo JSON bridge, Gemini Coach proxy, sub-hook decomposition, port 3500, shared SGF core, and Pro Games Archive.
- ADR 013: Workflow v4.2 (merged `.debug` into `.dev`, `.done docs` / `.done push`), scoped `scripts/verify.sh`, `SessionStart` & `pre-commit` hooks.

### Skills:
- [`plan`](.agent/skills/plan/) — Milestone planning and TDD-lite specification (`plan-check.mjs`).
- [`coding`](.agent/skills/coding/) — Feature build, root-cause bug fixing, and scoped verification (`verify.sh --changed`).
- [`audit`](.agent/skills/audit/) — Quality, AppSec, and plan/code gatekeeping.
- [`handoff`](.agent/skills/handoff/) — Two-stage delivery (`.done docs` -> `.done push`).
