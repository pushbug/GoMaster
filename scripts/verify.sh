#!/usr/bin/env bash
set -euo pipefail

MODE="changed"
SCOPE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --changed)
      MODE="changed"
      shift
      ;;
    --scope)
      MODE="scope"
      SCOPE="${2:-}"
      if [[ -z "$SCOPE" ]]; then
        echo "Usage: bash scripts/verify.sh [--changed | --scope <go|engine|ui|pro-games|hooks|storage|coach|api|scripts|all>]" >&2
        exit 2
      fi
      shift 2
      ;;
    *)
      echo "Unknown arg: $1" >&2
      exit 2
      ;;
  esac
done

echo "[verify] Running tsc --noEmit..."
if ! npx tsc --noEmit; then
  echo "[verify] FAIL: TypeScript errors found." >&2
  exit 1
fi

TARGETS=()

add_target() {
  local t="$1"
  [[ -e "$t" ]] || return 0
  for existing in "${TARGETS[@]+"${TARGETS[@]}"}"; do
    [[ "$existing" == "$t" ]] && return 0
  done
  TARGETS+=("$t")
}

if [[ "$MODE" == "scope" ]]; then
  case "$SCOPE" in
    all)
      echo "[verify] Running full Vitest suite..."
      npx vitest run --reporter=dot
      exit $?
      ;;
    go) add_target "tests/go" ;;
    engine) add_target "tests/engine"; add_target "tests/api" ;;
    api) add_target "tests/api" ;;
    ui|components) add_target "tests/components" ;;
    pro-games) add_target "tests/pro-games"; add_target "tests/components/pro-games.test.ts" ;;
    hooks) add_target "tests/hooks" ;;
    storage) add_target "tests/storage" ;;
    coach) add_target "tests/coach" ;;
    scripts) add_target "tests/scripts" ;;
    *)
      echo "Unknown scope: $SCOPE" >&2
      exit 2
      ;;
  esac
else
  CHANGED_FILES="$(git status --porcelain | awk '{print $NF}')"
  if [[ -z "$CHANGED_FILES" ]]; then
    echo "[verify] tsc OK. Working tree clean (0 test targets)."
    exit 0
  fi

  RUN_ALL=0
  while IFS= read -r f; do
    case "$f" in
      package.json|tsconfig.json|vitest.config.*) RUN_ALL=1 ;;
      lib/go/*|tests/go/*) add_target "tests/go" ;;
      lib/engine/*|tests/engine/*) add_target "tests/engine" ;;
      app/api/*|tests/api/*) add_target "tests/api" ;;
      lib/coach/*|tests/coach/*) add_target "tests/coach" ;;
      lib/storage/*|tests/storage/*) add_target "tests/storage" ;;
      lib/hooks/*|tests/hooks/*) add_target "tests/hooks" ;;
      lib/pro-games/*|data/pro-games/*|components/pro-games/*|app/pro-games/*|tests/pro-games/*)
        add_target "tests/pro-games"
        add_target "tests/components/pro-games.test.ts"
        ;;
      components/*|app/*|tests/components/*) add_target "tests/components" ;;
      scripts/*|tests/scripts/*) add_target "tests/scripts" ;;
    esac
  done <<< "$CHANGED_FILES"

  if [[ "$RUN_ALL" -eq 1 ]]; then
    echo "[verify] Core config changed; running full Vitest suite..."
    npx vitest run --reporter=dot
    exit $?
  fi
fi

if [[ ${#TARGETS[@]} -eq 0 ]]; then
  echo "[verify] tsc OK. No runtime test targets affected."
  exit 0
fi

echo "[verify] Running scoped tests: ${TARGETS[*]}"
npx vitest run --reporter=dot "${TARGETS[@]}"
