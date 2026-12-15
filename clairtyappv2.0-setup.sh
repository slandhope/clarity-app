#!/usr/bin/env bash
# Creates local folder clairtyappv2.0 from the published snapshot, ready for Expo Go.
# Optional: push to a new GitHub repo named clairtyappv2.0 after you create it on github.com/new.
set -euo pipefail
BASE="https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11"
TGZ_URL="$BASE/clairtyappv2.0.tgz"
DIR="${1:-clairtyappv2.0}"

echo "Downloading snapshot…"
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$TGZ_URL"
rm -rf "$DIR"
mkdir -p "$DIR"
tar -xzf /tmp/clairtyappv2.0.tgz -C "$DIR"
cd "$DIR"

# Confirm marker
grep -q 'CLAIRTYAPP_V2' App.js && echo "OK: CLAIRTYAPP_V2 marker found"

# secrets stub if missing
if [ ! -f src/secrets.js ]; then
  if [ -f src/secrets.js.example ]; then cp src/secrets.js.example src/secrets.js
  else printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
  fi
fi

npm install
echo ""
echo "Starting Expo Go…"
echo "On login: use Apple or Continue as guest."
npx expo start --go -c
