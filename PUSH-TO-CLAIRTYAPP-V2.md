# clairtyappv2.0 — must run THIS tree (not clarity-fresh / Asuka)

Wallpaper + blue settings gear only = **Asuka `WaifuStage` Home** (`clarity-fresh`).  
That Home still logs `Loading habits` / `synced to server!` — those logs do **not** prove you are on v2.

v2 Home has **solid cards + red DebugStrip + `CLAIRTYAPP_V2_UI`**. No `WaifuStage`.

## Foolproof Mac check (run before every start)

```zsh
cd ~/clairtyappv2.0 || { echo 'FAIL: ~/clairtyappv2.0 missing — re-extract tarball'; exit 1; }
pwd
# must print OK twice; FAIL means wrong tree
grep -q CLAIRTYAPP_V2_UI src/screens/HomeScreen.js && echo OK: CLAIRTYAPP_V2_UI || echo FAIL: not v2 HomeScreen
! grep -qE 'WaifuStage|AsukaLive2D' src/screens/HomeScreen.js App.js && echo OK: no WaifuStage/Asuka || echo FAIL: Asuka tree
# start ONLY from this directory
rm -rf .expo node_modules/.cache
npx expo start --go -c
```

In Metro after open you must see:  
`[CLAIRTYAPP_V2] Home solid-dashboard mounted (not WaifuStage)`  

If you see wallpaper+gear and that log is **missing**, you started the wrong project (e.g. `~/clarity-fresh`).

## Re-extract latest tarball (zsh-safe)

```zsh
BASE='https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11'
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$BASE/clairtyappv2.0.tgz"
rm -rf /tmp/clairtyappv2-work && mkdir /tmp/clairtyappv2-work
tar -xzf /tmp/clairtyappv2.0.tgz -C /tmp/clairtyappv2-work
grep -q CLAIRTYAPP_V2_UI /tmp/clairtyappv2-work/src/screens/HomeScreen.js && echo 'OK: glass-fix marker'
mkdir -p ~/clairtyappv2.0
cd ~/clairtyappv2.0
cp -a /tmp/clairtyappv2-work/. .
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
npm install
rm -rf .expo node_modules/.cache
npx expo start --go -c
```

## Phone

Force-quit Expo Go → clear its cache / remove old Clarity project → rescan QR from the terminal that ran inside `~/clairtyappv2.0`.

## What success looks like

Red strip `CLAIRTYAPP_V2_UI · …`, then Home with `HOME mounted`, CLARITY header, solid cards, bottom tabs — **not** empty wallpaper + gear.
