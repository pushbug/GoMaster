### Goal: Remove `Layer 2 — [for AI]` output blocks across `.agent/AGENTS.md`, phase skills, and `.agent/.cursor/` mirrors (Option B) for concise single-layer Thai responses.

### Status: COMPLETE

### Done:
- Removed `Two-layer output` / `Layer 2 — [for AI]` from `.agent/AGENTS.md` and `.agent/.cursor/rules/copilot-core.mdc`, enforcing single-layer Thai output.
- Removed `Layer 2 — [for AI]` sections from `.agent/skills/{consult,grill,coding,debug,audit}/SKILL.md` and mirrored all 5 files to `.agent/.cursor/skills/`.
- Verified zero remaining `Layer 2` / `for AI` output instructions in `.agent/skills/` and `.agent/.cursor/skills/` and passed `.audit`.

### Next:
- 1. Continue Match Records Calendar view (`.plan` or answer `.grill` questions on `MAX_SAVED_MATCHES = 50`, local timezone grouping, `/history` route vs modal, and mini dashboard scope).
- 2. Plan and build Milestone 7 (`/positional` Positional Advantage & Pressure Drills).
- 3. Plan and build Milestone 8 (`/tsumego` 1,000-Puzzle Tsumego Trainer).

### Decisions:
- ADR 001–012: Core Next.js App Router, Canvas/SVG GoBoard, KataGo JSON bridge, Gemini Coach proxy, sub-hook decomposition, port 3500, shared SGF tree/setup/markers core, and Pro Games Archive.
- Agent Workflow: Single-layer Thai chat output (relying on `docs/INDEX.md` and `docs/current_plan.md` for AI context).

### Skills:
- [`plan`](.agent/skills/plan/) — Milestone planning and TDD-lite specification.
- [`coding`](.agent/skills/coding/) — Surgical implementation and self-healing validation.
- [`audit`](.agent/skills/audit/) — Quality, AppSec, and plan/code gatekeeping.
- [`handoff`](.agent/skills/handoff/) — Session closure and persistent state transfer.
