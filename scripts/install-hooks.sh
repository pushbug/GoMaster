#!/usr/bin/env bash
set -euo pipefail

HOOK_PATH=".git/hooks/pre-commit"

cat > "$HOOK_PATH" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

echo "[pre-commit] Running tsc --noEmit..."
npx tsc --noEmit

if git diff --cached --name-only | grep -q '^\.agent/'; then
  echo "[pre-commit] .agent/ changes detected; checking skill sync..."
  bash scripts/skill-sync-check.sh
fi
EOF

chmod +x "$HOOK_PATH"
echo "[hooks] Installed $HOOK_PATH"
