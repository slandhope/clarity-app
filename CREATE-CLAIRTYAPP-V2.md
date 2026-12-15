# clairtyappv2.0

Could not create `slandhope/clairtyappv2.0` from this agent (GitHub token lacks `createRepository`).

## 1) Create the empty repo

1. Open https://github.com/new
2. Owner: **slandhope**
3. Repository name: **clairtyappv2.0** (exact spelling)
4. Public → Create repository (do **not** add README)

## 2) One-block Mac script (download + run in Expo Go)

```bash
BASE=https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$BASE/clairtyappv2.0.tgz"
rm -rf clairtyappv2.0 && mkdir clairtyappv2.0 && tar -xzf /tmp/clairtyappv2.0.tgz -C clairtyappv2.0
cd clairtyappv2.0
grep -q CLAIRTYAPP_V2 App.js && echo "OK: patch marker found"
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
npm install
npx expo start --go -c
```

## 3) Optional: push into your new GitHub repo

```bash
cd clairtyappv2.0
git init
git add .
git commit -m "Initial commit: Clarity pre-Asuka, Expo SDK 58"
git branch -M main
git remote add origin https://github.com/slandhope/clairtyappv2.0.git
git push -u origin main
```

Based on clarity-fresh `e7cc610` (2026-05-22 Asia/Tokyo) — last commit before Asuka/Live2D.
