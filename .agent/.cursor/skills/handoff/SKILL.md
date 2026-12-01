---
name: handoff
description: Trigger when the user runs the .done command. Enforces session wrap-up, scoped documentation updates, and git safety.
invocation_type: user-invoked
---

# SKILL: Task Delivery Handoff (v4.2 - GoMaster Web)

> Triggers: `.done docs` (docs & session wrap-up) | `.done push` (commit & push immediately to `origin/main`) | bare `.done` (runs `.done docs`).

## Mode A: `.done docs` (Documentation & State Transfer)

1. Read `docs/INDEX.md`, `docs/session.md`, and `docs/current_plan.md` (if present). Verify all tasks in `current_plan.md` are checked `[x]`.
2. Overwrite `docs/session.md` entirely with schema below (English, workspace-relative paths).
3. Delete `docs/current_plan.md` (State Cache Eviction).
4. Run `bash scripts/skill-sync-check.sh` if any `.agent/` file changed.
5. Stop and inform the user that docs are ready and they can run `.done push`.

## Mode B: `.done push` (Auto-Commit & Immediate Push)

1. Check `git status --short`. If nothing to commit, report clean working tree and stop.
2. Warn (do not block unless `docs/current_plan.md` still has unchecked `[ ]` items) if `.done docs` hasn't closed an active plan.
3. Run `git add -A && git commit -m "<concise-english-summary>" && git push origin main` immediately without asking for confirmation.
4. Report commit hash and push result concisely in Thai.

## Guard

- BLOCKED if: the last `.audit` (or `.scrutinize`) verdict was not `Ship`, the test suite is currently failing, or any task in `docs/current_plan.md` is incomplete.
- **VERIFICATION GATE:** Confirm `.audit` actually ran against the current changes. If the flow skipped it (e.g. `.dev` → `.done` directly), WARN the user and recommend running `.audit` first. Never close silently claiming a pass that was never verified.
- **DOC UPDATE CHECKLIST:** Evaluate which scoped docs changed during work. Update ONLY affected files:
  - Board & Go rules → matching `docs/features/go-board.md` or `docs/core/go-rules.md`
  - KataGo engine bridge → `docs/features/katago-bridge.md`
  - AI Sensei & prompts → `docs/features/coach-sensei.md`
  - New test IDs → `docs/tests/CATALOG.md` + `docs/tests/SELECTORS.md` if new selectors
  - Milestones completed → update `docs/roadmap.md` (`[x] Completed (YYYY-MM-DD)`)
- **DECISION LOG:** Append any new architectural/design decision to `docs/decisions.md`.
- **SKILL SYNC CHECK:** If any skill or rule file was modified this session (`.agent/skills/`, `.agent/AGENTS.md`, `.agent/.cursor/skills/`, `.agent/.cursor/rules/`) → **WARN the user:** "อย่าลืม mirror การเปลี่ยนแปลงนี้ไปยัง [.cursor/ | .agent/] ด้วย ก่อนปิด session"

## Output Schema (Strict — English only)

### Goal: [1 sentence]

### Status: [COMPLETE | IN PROGRESS | BLOCKED — state blocker if blocked]

### Done:

- [Max 7 bullets. Ref paths/URLs only.]

### Next:

- [1. Immediate action first]
- [2. Subsequent steps]

### Decisions:

- [Constraints and key design choices only.]

### Skills:

- [`skill-name`](.agent/skills/) — [one-line reason]

## Prohibitions

- No conversation history, failed attempts, or chatter.
- Redact all PII/keys/passwords (`GEMINI_API_KEY`).
- Output MUST be a single code block for `docs/session.md` only.
- NO absolute paths. Workspace-relative paths only.
- **State Cache Eviction:** Delete `docs/current_plan.md` during this phase.
