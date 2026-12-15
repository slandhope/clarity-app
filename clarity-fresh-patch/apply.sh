#!/usr/bin/env bash
# Run from inside a clarity-fresh repo checkout (SDK 58).
set -euo pipefail
BASE="https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch"
test -d src/hooks && test -d src/screens && test -d src/components
npx expo install expo-audio expo-video
curl -fsSL -o src/hooks/useFitnessData.js "$BASE/useFitnessData.js"
curl -fsSL -o src/screens/LoginScreen.js "$BASE/LoginScreen.js"
curl -fsSL -o src/components/AudioPlayer.js "$BASE/AudioPlayer.js"
curl -fsSL -o src/components/LiveWallpaper.js "$BASE/LiveWallpaper.js"
curl -fsSL -o src/components/WaifuStage.js "$BASE/WaifuStage.js"
curl -fsSL -o src/components/AsukaLive2D.js "$BASE/AsukaLive2D.js"
curl -fsSL -o App.js "$BASE/App.js"
echo "Patched. Next: npx expo start --go -c"
