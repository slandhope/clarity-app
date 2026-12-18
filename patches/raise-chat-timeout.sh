#!/usr/bin/env bash
# Raise ClairtyApp V2 Coach /api/chat AbortController timeout to 60s (Claude is slow).
# Usage (Mac):
#   curl -fsSL https://raw.githubusercontent.com/slandhope/clarity-app/cursor/claude-api-server-7334/patches/raise-chat-timeout.sh | bash
set -euo pipefail
APP="${CLAIRTYAPP_DIR:-$HOME/clairtyappv2.0}"
FILE="$APP/src/utils/api.js"
if [[ ! -f "$FILE" ]]; then
  echo "Missing $FILE — set CLAIRTYAPP_DIR=... or clone ClairtyApp V2 to ~/clairtyappv2.0" >&2
  exit 1
fi
if grep -q 'timeoutMs.*60000' "$FILE"; then
  echo "Already patched: $FILE"
  exit 0
fi
perl -i -0pe 's/const t = withTimeout\(8000, endpoint\)/const timeoutMs = String(endpoint).includes("\/api\/chat") ? 60000 : 8000\n  const t = withTimeout(timeoutMs, endpoint)/s' "$FILE"
echo "Patched $FILE (/api/chat → 60s). Restart Metro."
grep -n 'timeoutMs\|withTimeout' "$FILE" | head -10
