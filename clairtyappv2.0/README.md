# clairtyappv2.0 — Clarity (pre-Asuka)

Mental clarity coach for iOS/Android via **Expo Go (SDK 58)**.

This is the Clarity app **before** Asuka / Live2D / WaifuStage (`clarity-fresh` commit `e7cc610`), upgraded to Expo SDK 58 and made Expo Go–safe.

## Run on Mac

```bash
npm install
# optional secrets (gitignored):
cp src/secrets.js.example src/secrets.js   # if present; otherwise create empty exports
npx expo start --go -c
```

Open in **Expo Go** on your phone (same Wi‑Fi, or use `--tunnel`).

On the login screen use **Continue with Apple** or **Continue as guest** (Google Sign-In needs a custom native build).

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
