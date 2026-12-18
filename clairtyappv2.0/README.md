# clairtyappv2.0 — Clarity (pre-Asuka)

Mental clarity coach for iOS/Android via **Expo Go (SDK 58)**.

This is the Clarity app **before** Asuka / Live2D / WaifuStage (`clarity-fresh` commit `e7cc610`), upgraded to Expo SDK 58 and made Expo Go–safe.

## Run on Mac (only from ~/clairtyappv2.0)

Do **not** start Expo from `clarity-fresh` / Asuka. This project is **ClairtyApp V2** (slug `clairtyapp-v2`) so Expo Go does not reuse the Asuka cache. Prefer the full re-extract block in `PUSH-TO-CLAIRTYAPP-V2.md`.

```zsh
pkill -f 'expo start' 2>/dev/null || true
cd ~/clairtyappv2.0 && pwd
grep -q CLAIRTYAPP_V2_UI src/screens/HomeScreen.js && echo OK: v2 || echo FAIL
! grep -qE 'WaifuStage|AsukaLive2D' src/screens/HomeScreen.js App.js && echo OK: no Asuka || echo FAIL
npm install
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
rm -rf .expo node_modules/.cache
npx expo start --go -c
```

Delete old **Clarity** in Expo Go, open **ClairtyApp V2** QR, guest login.

Metro must show `[CLAIRTYAPP_V2] Home solid-dashboard mounted (not WaifuStage)`. Phone: red strip + solid cards (not wallpaper+gear).

## What you should see when it works

1. A **red debug strip** at the top (`CLAIRTYAPP_V2_UI · phase=…`) on every screen  
2. Brief **CLAIRTYAPP_V2 loading…** then onboarding → **Get started**  
3. Login → **Continue as guest** (or Apple)  
4. **Home** with a second red strip `HOME mounted`, then:
   - **CLARITY** header + date + purple **CLAIRTYAPP_V2_UI** label  
   - Greeting, streak / freezes pills  
   - Solid dark cards: activity rings, steps, Clarity Pulse, Today’s Habits  
   - Bottom tabs: **Home · Coach · Stats · Premium**

If wallpaper only and **no red strip** → old bundle (see `PUSH-TO-CLAIRTYAPP-V2.md`). If red strip + crash UI → paste the error.

## What changed vs original `e7cc610`

- Expo **SDK 58** (`expo@^58`) for current App Store Expo Go
- `expo-av` → `expo-audio` / `expo-video`
- HealthKit + Google Sign-In lazy-loaded / guarded (not available in Expo Go)
- **No GlassView** — `GlassCard` / tab bar / Coach / Stats / Premium use solid surfaces (`CLAIRTYAPP_V2_UI`). GlassView can report available in Expo Go while rendering children invisible (blank wallpaper).
- `react-native-gesture-handler` root import + `GestureHandlerRootView`
- Guest login supported

## Marker

Search the project for `CLAIRTYAPP_V2` / `CLAIRTYAPP_V2_UI` to confirm you have this snapshot.
