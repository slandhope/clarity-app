# clarity-fresh Expo Go guards

Patched copies of:

- `src/hooks/useFitnessData.js` — lazy-load HealthKit (avoids NitroModules crash in Expo Go)
- `src/screens/LoginScreen.js` — lazy-load Google Sign-In + Continue as guest

## Apply from inside a clarity-fresh checkout

```bash
curl -fsSL -o src/hooks/useFitnessData.js \
  https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch/useFitnessData.js
curl -fsSL -o src/screens/LoginScreen.js \
  https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch/LoginScreen.js
npx expo start --go -c
```

Or: `bash apply.sh` (same curls).
