# Clarity — Mental Clarity Coach

React + Vite web UI and Express API. Chat and agents use **Claude (Anthropic) only** — no Groq.

The Expo phone app (**ClairtyApp V2** at `~/clairtyappv2.0`, or [clarity-fresh](https://github.com/slandhope/clarity-fresh)) talks to this server via `API_URL`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | **Yes** for chat / agents | Anthropic API key (`sk-ant-...`) from https://console.anthropic.com |
| `ANTHROPIC_MODEL` | No | Default `claude-sonnet-4-20250514` |
| `DATABASE_URL` | No for chat-only; **yes** for sync / goals / cron | Postgres connection string |
| `DATABASE_SSL` | No | Set `false` for local Postgres (auto-disabled for `localhost`) |
| `PORT` | No | Default `3000` |
| `HOST` | No | Default `0.0.0.0` (reachable from Expo on a device) |

Copy `.env.example` → `.env` (gitignored) or export vars in your shell. Do **not** put the server key in the Expo `src/secrets.js` for chat — the app calls `/api/chat` on this server; the key stays on the server.

## Mac: run the API for Expo

```bash
# 1) Clone / enter this repo
cd ~/clarity-app   # or wherever you cloned slandhope/clarity-app
git pull
npm install

# 2) Set the Anthropic key (pick one)
cp .env.example .env
# edit .env and set ANTHROPIC_API_KEY=sk-ant-...

# or:
export ANTHROPIC_API_KEY=sk-ant-...

# 3) Start API only (no Vite build needed for Expo)
npm start
# → Clarity API on http://0.0.0.0:3000
```

Smoke-check:

```bash
curl -s http://127.0.0.1:3000/api/health
# {"ok":true,"anthropic":true,"database":false,"model":"claude-sonnet-4-20250514"}
```

Optional Postgres (sync / goals / morning–evening–weekly agents):

```bash
export DATABASE_URL=postgres://USER:PASS@localhost:5432/clarity
export DATABASE_SSL=false
npm start
```

### Point Expo `API_URL` at this Mac

In **ClairtyApp V2** (`~/clairtyappv2.0`), edit `src/constants/index.js` (or `src/constants.js`):

```js
// Simulator / Expo web on the same Mac:
export const API_URL = 'http://127.0.0.1:3000';

// Physical iPhone on the same Wi‑Fi (use your Mac's LAN IP):
// export const API_URL = 'http://192.168.x.x:3000';
```

Find your Mac LAN IP:

```bash
ipconfig getifaddr en0
# or: ipconfig getifaddr en1
```

Then restart Metro (`npx expo start`) so the constant reloads. Chat hits `POST {API_URL}/api/chat`.

**Notes**
- iOS Simulator: `http://127.0.0.1:3000` works.
- Physical device: use the Mac LAN IP, keep phone + Mac on the same Wi‑Fi, and allow Node through the Mac firewall if prompted.
- Android emulator: use `http://10.0.2.2:3000` instead of localhost.
- Server listens on `0.0.0.0` and sends CORS `*` so Expo can call it.

## Local: web UI (optional)

```bash
npm install
npm run dev          # Vite UI on :3000 (see vite.config.js)
# or production static + API:
npm run build && ANTHROPIC_API_KEY=sk-ant-... npm start
```

## Deploy to Railway

1. Deploy this GitHub repo on https://railway.app/new  
2. Variables: `ANTHROPIC_API_KEY` (required), `DATABASE_URL` (Postgres plugin)  
3. Generate a public domain → set Expo `API_URL` to that HTTPS URL  

## Stack

- React 18 + Vite + Tailwind (web)
- Express (`/api/chat` → Anthropic Messages API, sync, goals, agents)
- Postgres (optional locally)
- `expo-server-sdk` (server-side push only — this repo is not an Expo app)
