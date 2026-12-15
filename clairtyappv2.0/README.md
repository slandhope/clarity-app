# clairtyappv2.0 — Clarity (pre-Asuka)

Mental clarity coach for iOS/Android via **Expo Go (SDK 58)**.

This is the Clarity app **before** Asuka / Live2D / WaifuStage (`clarity-fresh` commit `e7cc610`), upgraded to Expo SDK 58 and made Expo Go–safe.

## Run on Mac

```bash
npm install
# optional secrets (gitignored):
cp src/secrets.js.example src/secrets.js   # if present; otherwise create empty exports
npx expo start --go
```

Open in **Expo Go** on your phone (same Wi‑Fi, or use `--tunnel`).

On the login screen use **Continue with Apple** or **Continue as guest** (Google Sign-In needs a custom native build).

## What changed vs original `e7cc610`

- Expo **SDK 58** (`expo@^58`) for current App Store Expo Go
- `expo-av` → `expo-audio` / `expo-video`
- HealthKit + Google Sign-In lazy-loaded / guarded (not available in Expo Go)
- Solid tab bar (no glass shell that can go blank in Expo Go)
- `react-native-gesture-handler` root import + `GestureHandlerRootView`
- Guest login supported

## Marker

Search the project for `CLAIRTYAPP_V2` to confirm you have this snapshot.
