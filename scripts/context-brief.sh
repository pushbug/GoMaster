#!/usr/bin/env bash
set -euo pipefail

HOOK_MODE=0
if [[ "${1:-}" == "--hook" ]]; then
  HOOK_MODE=1
fi

BRANCH="$(git branch --show-current 2>/dev/null || echo unknown)"
DIRTY_COUNT="$(git status --porcelain 2>/dev/null | wc -l | tr -d ' ')"
RECENT_COMMITS="$(git log -n 3 --oneline 2>/dev/null || echo 'none')"

GOAL="(no docs/session.md)"
STATUS="UNKNOWN"
if [[ -f "docs/session.md" ]]; then
  GOAL="$(grep -m1 '^### Goal:' docs/session.md || echo '### Goal: (unset)')"
  STATUS="$(grep -m1 '^### Status:' docs/session.md || echo '### Status: (unset)')"
fi

PLAN_LINE="No active docs/current_plan.md"
if [[ -f "docs/current_plan.md" ]]; then
  PLAN_STATUS="$(grep -m1 '^Status:' docs/current_plan.md || echo 'Status: UNKNOWN')"
  PLAN_LINE="docs/current_plan.md -> $PLAN_STATUS"
fi

BRIEF=$(cat <<EOF
[GoMaster Context Brief]
Branch: $BRANCH | Dirty files: $DIRTY_COUNT
$GOAL
$STATUS
Plan: $PLAN_LINE
Recent commits:
$RECENT_COMMITS
EOF
)

if [[ "$HOOK_MODE" -eq 1 ]]; then
  node -e '
    const text = process.argv[1];
    console.log(JSON.stringify({
      injectSteps: [
        { systemMessage: { systemMessage: text } }
      ]
    }));
  ' "$BRIEF"
else
  printf '%s\n' "$BRIEF"
fi
