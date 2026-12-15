# clarity-fresh Expo Go (SDK 58) patches

| File | Destination | Why |
| --- | --- | --- |
| `useFitnessData.js` | `src/hooks/useFitnessData.js` | HealthKit/Nitro not in Expo Go |
| `LoginScreen.js` | `src/screens/LoginScreen.js` | Google Sign-In not in Expo Go (+ guest) |
| `AudioPlayer.js` | `src/components/AudioPlayer.js` | `expo-av` → `expo-audio` |
| `LiveWallpaper.js` | `src/components/LiveWallpaper.js` | `expo-av` → `expo-video` |
| `WaifuStage.js` | `src/components/WaifuStage.js` | UI above Live2D WebView (zIndex) |
| `AsukaLive2D.js` | `src/components/AsukaLive2D.js` | Keep WebView under siblings |
| `App.js` | `App.js` | Persist guest login; visible tab bar |

## Mac (from clarity-fresh root)

```bash
BASE=https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clarity-fresh-expo-go-guard-9d11/clarity-fresh-patch
npx expo install expo-audio expo-video
curl -fsSL -o src/hooks/useFitnessData.js "$BASE/useFitnessData.js"
curl -fsSL -o src/screens/LoginScreen.js "$BASE/LoginScreen.js"
curl -fsSL -o src/components/AudioPlayer.js "$BASE/AudioPlayer.js"
curl -fsSL -o src/components/LiveWallpaper.js "$BASE/LiveWallpaper.js"
curl -fsSL -o src/components/WaifuStage.js "$BASE/WaifuStage.js"
curl -fsSL -o src/components/AsukaLive2D.js "$BASE/AsukaLive2D.js"
curl -fsSL -o App.js "$BASE/App.js"
npx expo start --go -c
```
