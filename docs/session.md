### Goal: Expand match history to 100 games, build the `/history` Match Calendar & Review workspace, link "ประวัติแข่ง & SGF" directly to `/history`, and enable stone sound toggle in the Play header menu.

### Status: COMPLETE

### Done:
- Increased `MAX_SAVED_MATCHES` from 50 to 100 in `lib/storage/match-history.ts` and created `lib/storage/match-calendar.ts` (local-timezone `YYYY-MM-DD` grouping, monthly winrate, `maxWinStreak`, day color tiers, and `downloadMatchSgf`).
- Built `/history` route (`app/history/page.tsx`, `components/history/HistoryWorkspace.tsx`, `components/history/HistoryCalendar.tsx`, `components/history/MatchReviewView.tsx`) with monthly calendar, summary stats, Pro-style match list, SGF download, and interactive `GoBoard` + `TimelineTreePanel` review.
- Updated `components/go/AppHeader.tsx` (`menu-item-history`) to link directly to `/history` and `history-back-btn` to return directly to `/`.
- Wired `soundEnabled` and `onToggleSound` in `app/page.tsx` so the stone sound toggle appears in the Play `⋮` menu.
- Registered `HIST-CAP-01`, `HIST-CAL-01`, `HIST-UI-01` in `docs/tests/CATALOG.md` and selectors in `docs/tests/SELECTORS.md`; verified full suite (`bash scripts/verify.sh --scope all`: 37/37 files, 282/282 tests).

### Next:
- 1. Plan and build Milestone 7 (`/positional`) and Milestone 8 (`/tsumego`).
- 2. Optional: Deploy to Netlify with `GEMINI_API_KEY` configured in environment variables.

### Decisions:
- ADR 001–013: Core Next.js App Router, Canvas/SVG GoBoard, KataGo JSON bridge, Gemini Coach proxy, sub-hook decomposition, port 3500, shared SGF core, Pro Games Archive, and Workflow v4.2.
- Match History Calendar: Direct `/history` navigation from `AppHeader`, 100-game `localStorage` FIFO cap, and local-timezone grouping.

### Skills:
- [`plan`](.agent/skills/plan/) — Milestone planning and TDD-lite specification (`plan-check.mjs`).
- [`coding`](.agent/skills/coding/) — Feature build, root-cause bug fixing, and scoped verification (`verify.sh --changed`).
- [`audit`](.agent/skills/audit/) — Quality, AppSec, and plan/code gatekeeping.
- [`handoff`](.agent/skills/handoff/) — Two-stage delivery (`.done docs` -> `.done push`).
