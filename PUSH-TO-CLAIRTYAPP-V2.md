# clairtyappv2.0 — unique Expo project (not Asuka cache)

Wallpaper + blue **settings gear** = Asuka `WaifuStage`. That Home still logs `Loading habits` / `synced to server!` **without** any `[CLAIRTYAPP_V2]` line.

Older tarballs shared Expo slug/`projectId` with Clarity Asuka, so Expo Go could keep showing the cached WaifuStage UI even when `~/clairtyappv2.0` files were correct.

This snapshot is **`ClairtyApp V2` / slug `clairtyapp-v2`**, updates **disabled**, opaque Home + red strip.

## Re-extract + start (zsh-safe)

```zsh
# kill every Expo/Metro so you cannot accidentally stay on clarity-fresh
pkill -f 'expo start' 2>/dev/null || true
pkill -f metro 2>/dev/null || true

BASE='https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11'
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$BASE/clairtyappv2.0.tgz"
rm -rf /tmp/clairtyappv2-work && mkdir /tmp/clairtyappv2-work
tar -xzf /tmp/clairtyappv2.0.tgz -C /tmp/clairtyappv2-work
grep -q 'Home solid-dashboard mounted' /tmp/clairtyappv2-work/src/screens/HomeScreen.js && echo OK: v2 Home log
grep -q 'clairtyapp-v2' /tmp/clairtyappv2-work/app.json && echo OK: unique slug
mkdir -p ~/clairtyappv2.0
cd ~/clairtyappv2.0
cp -a /tmp/clairtyappv2-work/. .
pwd
grep -q CLAIRTYAPP_V2_UI src/screens/HomeScreen.js && echo OK: CLAIRTYAPP_V2_UI
! grep -qE 'WaifuStage|AsukaLive2D' src/screens/HomeScreen.js App.js && echo OK: no WaifuStage
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
npm install
rm -rf .expo node_modules/.cache
npx expo start --go -c
```

## Phone

1. Force-quit Expo Go  
2. Delete any old **Clarity** project in Expo Go (Asuka cache)  
3. Open the new QR — project name should be **ClairtyApp V2**  
4. Continue as guest  

## Expected Metro lines (must appear)

```
[CLAIRTYAPP_V2] App.js module evaluated — expect solid Home, not WaifuStage
[CLAIRTYAPP_V2] phase=login — rendering InlineLoginGate only
[CLAIRTYAPP_V2] InlineLoginGate mounted (opaque, no wallpaper)
```

Then either tap guest or wait 2s:

```
[CLAIRTYAPP_V2] auto guest escape after 2s
[CLAIRTYAPP_V2] guest login written — entering tabs
[CLAIRTYAPP_V2] Home solid-dashboard mounted (not WaifuStage)
```

**Paste Metro lines containing `LoginScreen` or `InlineLoginGate`.**  
If you see `phase=login` on the red strip but **no** `InlineLoginGate mounted` in Metro → wrong/cached bundle.

## Expected phone UI

1. Red strip `phase=login INLINE` + purple **Continue as guest** on solid dark (auto-enters in 2s)  
2. Then `phase=tabs` / Home solid cards — **never** wallpaper + gear at login
