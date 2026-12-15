#!/usr/bin/env bash
# Run from inside a clarity-fresh repo checkout.
set -euo pipefail
BASE="https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch"
test -d src/hooks && test -d src/screens
curl -fsSL -o src/hooks/useFitnessData.js "$BASE/useFitnessData.js"
curl -fsSL -o src/screens/LoginScreen.js "$BASE/LoginScreen.js"
echo "Patched. Next: npx expo start --go -c"
