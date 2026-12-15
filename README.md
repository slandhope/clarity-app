# Clarity — Mental Clarity Coach

A habit-forming mental clarity web app with an AI coach.

**This is a React + Vite web app, not an Expo / React Native project.** Do not run `npx expo start` or `npm install expo`. The `expo-server-sdk` dependency is only used by the Express server to send Expo push notifications; it is not the Expo app framework.

## Deploy to Railway

1. **Push this folder to a GitHub repo:**
   ```bash
   git init
   git add .
   git commit -m "Initial Clarity app"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/clarity.git
   git push -u origin main
   ```

2. **Create a Railway project:**
   - Go to https://railway.app/new
   - Click **Deploy from GitHub repo**
   - Select your `clarity` repo
   - Railway auto-detects Node.js and runs `npm install && npm run build`, then `npm start`

3. **Add environment variables:**
   - In your Railway project → **Variables** tab
   - Add: `GROQ_API_KEY` = your key from https://console.groq.com
   - Add: `DATABASE_URL` = your Postgres connection string (Railway Postgres plugin works)

4. **Generate a public domain:**
   - Project → **Settings** → **Networking** → **Generate Domain**
   - Your app is live at `https://clarity-production-xxxx.up.railway.app`

## Local dev

```bash
npm install
npm run dev
```

That starts the Vite frontend at **http://localhost:3000**.

UI-only local work needs no API keys. Chat and other `/api/*` routes are served by Express (`npm start`), not by Vite, so for the full app locally:

```bash
npm run build
GROQ_API_KEY=your_key DATABASE_URL=postgres://... npm start
```

Then open **http://localhost:3000**.

## Stack

- React 18 + Vite (web)
- Tailwind CSS
- Recharts (dashboard)
- Lucide (icons)
- Express (static hosting + `/api/*`, including Groq chat proxy)
- `expo-server-sdk` (server-side push notifications only)
- Postgres for user data; localStorage also used in the client
