# Refresh ~/clairtyappv2.0 + diagnose blank Expo Go

## 1) One-line Mac check (must print OK)

```zsh
grep -q CLAIRTYAPP_V2_UI ~/clairtyappv2.0/src/screens/HomeScreen.js && echo OK: glass-fix present || echo MISSING: re-extract tarball
```

If **MISSING**, re-extract below. If **OK** but phone still blank → cache / crash (sections 2–3).

## 2) Force-clear Expo Go + Metro cache

On the Mac (project dir):

```zsh
cd ~/clairtyappv2.0
rm -rf .expo node_modules/.cache
npx expo start --go -c
```

On the phone:

1. Force-quit **Expo Go**
2. Expo Go → profile → clear cache / delete the Clarity project if listed
3. Optional: Settings → Expo Go → Clear cache (iOS) or App info → Clear cache (Android)
4. Rescan the QR from the fresh `expo start --go -c` terminal

## 3) Paste Metro log (open → blank)

In the Mac terminal running Expo, reproduce once (open project in Expo Go until blank), then copy **everything** from the first `› Metro waiting` / bundle line through the blank state — especially any red `ERROR` / `Invariant Violation` / `TurboModule` lines — and paste into chat.

## 4) Re-extract latest tarball (zsh-safe)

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

## What you should see now

A **red strip** at the top of every screen:

- `CLAIRTYAPP_V2_UI · phase=loading|onboarding|login|tabs`
- On Home, a second strip: `CLAIRTYAPP_V2_UI · HOME mounted`

| What you see | Meaning |
|---|---|
| No red strip at all | Old bundle still running — re-extract + `-c` + clear Expo Go |
| Red strip + crash screen (`CLAIRTYAPP_V2 crash`) | Paste that error text |
| Red `phase=login` + no buttons | Paste Metro log |
| Red `HOME mounted` + cards | Fixed |
