# Clarity — Mental Clarity Coach

A habit-forming mental clarity **web** app with an AI coach, plus the Express API that backs the mobile client.

## Which repo should I use?

| Goal | Repo / branch |
| --- | --- |
| Web UI + API server (this repo, `main`) | **clarity-app** — React 18 + Vite + Express |
| Native Expo / React Native phone app | **[clarity-fresh](https://github.com/slandhope/clarity-fresh)** — Expo ~54, talks to this API (default Railway URL) |
| Optional Expo Go “v1 practice” companion | Branch `cursor/clarity-appv1-design-7f22` → `mobile/` (added Dec 2026; not on `main`) |

**This repo’s `main` branch is not an Expo project.** Do not run `npx expo start` or `npm install expo` here. The `expo-server-sdk` dependency is only used by Express to send Expo push notifications.

`clarity-app` was **not** converted from Expo to web: the first commit (Apr 2026) was already Vite + React. The Expo phone app has lived in **clarity-fresh** as a separate repo; it points at this server’s Railway deployment.

## Deploy to Railway (API + web)

1. **Push this folder to a GitHub repo** (or use this one), then deploy from GitHub on https://railway.app/new  
2. Railway runs `npm install && npm run build`, then `npm start`
3. **Variables:** `GROQ_API_KEY` (https://console.groq.com), `DATABASE_URL` (Postgres)
4. **Generate a domain** under Settings → Networking

## Local: web + server (clarity-app)

```bash
npm install
npm run dev          # Vite UI at http://localhost:3000
```

Full API locally:

```bash
npm run build
GROQ_API_KEY=your_key DATABASE_URL=postgres://... npm start
```

## Local: Expo phone app (clarity-fresh)

On your Mac:

```bash
git clone https://github.com/slandhope/clarity-fresh.git
cd clarity-fresh
npm install
npx expo start
```

Then open in Expo Go / a simulator / a dev client. Verified here: `npm install` and Metro (`expo start` on :8081) succeed.

Notes:
- Default API is `https://clarity-app-production-e136.up.railway.app` (`src/constants/index.js`). Point that at a local `clarity-app` server if you need a local backend.
- `src/secrets.js` is gitignored (used by waifu/voice helpers). Create it locally if those features are needed.
- Native modules (HealthKit, Google Sign-In, etc.) may require a **dev client** / EAS build, not stock Expo Go, for full functionality.

## Stack (this repo)

- React 18 + Vite (web)
- Tailwind CSS, Recharts, Lucide
- Express (static + `/api/*`, Groq chat proxy)
- `expo-server-sdk` (server-side push only)
- Postgres for user data
