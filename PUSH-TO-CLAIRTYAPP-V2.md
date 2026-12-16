# Refresh ~/clairtyappv2.0 from the tarball (zsh-safe)

Blank wallpaper with almost no UI usually means the old **GlassView** build. Re-extract this fixed snapshot:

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
# reinstall if package.json or lockfile changed
npm install
npx expo start --go -c
```

Then open Expo Go → guest login → Home should show **CLARITY**, **CLAIRTYAPP_V2_UI**, solid cards, and bottom tabs.

## Optional: push to slandhope/clairtyappv2.0

```zsh
BASE='https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11'
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$BASE/clairtyappv2.0.tgz"
rm -rf /tmp/clairtyappv2-work && mkdir /tmp/clairtyappv2-work
tar -xzf /tmp/clairtyappv2.0.tgz -C /tmp/clairtyappv2-work
git clone https://github.com/slandhope/clairtyappv2.0.git ~/clairtyappv2.0
cd ~/clairtyappv2.0
cp -a /tmp/clairtyappv2-work/. .
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
git add .
git commit -m "Clarity pre-Asuka Expo SDK 58 (solid UI / Expo Go)"
git push -u origin main
npm install
npx expo start --go -c
```
