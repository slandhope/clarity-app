# clarity-fresh Expo Go (SDK 58) compatibility patches

| File | Destination in clarity-fresh | Why |
| --- | --- | --- |
| `useFitnessData.js` | `src/hooks/useFitnessData.js` | HealthKit/Nitro not in Expo Go |
| `LoginScreen.js` | `src/screens/LoginScreen.js` | Google Sign-In TurboModule not in Expo Go (+ guest login) |
| `AudioPlayer.js` | `src/components/AudioPlayer.js` | `expo-av` removed from Expo Go → `expo-audio` |
| `LiveWallpaper.js` | `src/components/LiveWallpaper.js` | `expo-av` Video → `expo-video` |

Already safe in SDK 58 Expo Go (no patch): `expo-notifications`, `expo-glass-effect`, `expo-apple-authentication`, `expo-haptics`, webview TTS in waifu. Unused in src: `react-native-google-fit`.

## Mac (from clarity-fresh root)

```bash
BASE=https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch
npx expo install expo-audio expo-video
curl -fsSL -o src/hooks/useFitnessData.js "$BASE/useFitnessData.js"
curl -fsSL -o src/screens/LoginScreen.js "$BASE/LoginScreen.js"
curl -fsSL -o src/components/AudioPlayer.js "$BASE/AudioPlayer.js"
curl -fsSL -o src/components/LiveWallpaper.js "$BASE/LiveWallpaper.js"
npx expo start --go -c
```
