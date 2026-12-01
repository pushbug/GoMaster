#!/usr/bin/env bash
set -euo pipefail

AGENT_SKILLS=".agent/skills"
CURSOR_SKILLS=".agent/.cursor/skills"
FAILED=0

if [[ ! -d "$AGENT_SKILLS" || ! -d "$CURSOR_SKILLS" ]]; then
  echo "[skill-sync] FAIL: Missing $AGENT_SKILLS or $CURSOR_SKILLS" >&2
  exit 1
fi

for dir in "$AGENT_SKILLS"/*/; do
  name="$(basename "$dir")"
  if [[ ! -d "$CURSOR_SKILLS/$name" ]]; then
    echo "[skill-sync] FAIL: Missing mirror in $CURSOR_SKILLS/$name" >&2
    FAILED=1
  elif ! diff -rq -x ".DS_Store" "$AGENT_SKILLS/$name" "$CURSOR_SKILLS/$name" >/dev/null; then
    echo "[skill-sync] FAIL: Out of sync -> $name" >&2
    diff -rq -x ".DS_Store" "$AGENT_SKILLS/$name" "$CURSOR_SKILLS/$name" >&2 || true
    FAILED=1
  fi
done

for dir in "$CURSOR_SKILLS"/*/; do
  name="$(basename "$dir")"
  if [[ ! -d "$AGENT_SKILLS/$name" ]]; then
    echo "[skill-sync] FAIL: Extra mirror in $CURSOR_SKILLS/$name (not in $AGENT_SKILLS)" >&2
    FAILED=1
  fi
done

if ! grep -q "Single-layer output" .agent/AGENTS.md || ! grep -q "Single-layer output" .agent/.cursor/rules/copilot-core.mdc; then
  echo "[skill-sync] FAIL: AGENTS.md and copilot-core.mdc out of parity." >&2
  FAILED=1
fi

if [[ "$FAILED" -ne 0 ]]; then
  exit 1
fi

echo "[skill-sync] OK (.agent/skills and .agent/.cursor/skills are 1:1 synced)."
