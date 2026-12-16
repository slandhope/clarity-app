# Push clairtyappv2.0 (agent cannot push — 403)

Run this on your Mac after creating https://github.com/slandhope/clairtyappv2.0:

```bash
BASE=https://raw.githubusercontent.com/slandhope/clarity-app/cursor/clairtyapp-v2-9d11
curl -fsSL -o /tmp/clairtyappv2.0.tgz "$BASE/clairtyappv2.0.tgz"
rm -rf /tmp/clairtyappv2-work && mkdir /tmp/clairtyappv2-work && tar -xzf /tmp/clairtyappv2.0.tgz -C /tmp/clairtyappv2-work
cd /tmp/clairtyappv2-work
grep -q CLAIRTYAPP_V2 App.js && echo "OK: CLAIRTYAPP_V2 marker found"
git clone https://github.com/slandhope/clairtyappv2.0.git ~/clairtyappv2.0
cd ~/clairtyappv2.0
# copy project files into the empty clone (keep .git)
shopt -s dotglob
cp -a /tmp/clairtyappv2-work/* .
test -f src/secrets.js || printf "export const GROQ_API_KEY='';\nexport const ELEVENLABS_API_KEY='';\nexport const VOICE_ID='';\n" > src/secrets.js
git add .
git commit -m "Initial commit: Clarity pre-Asuka (Expo SDK 58)"
git push -u origin main
npm install
npx expo start --go -c
```
