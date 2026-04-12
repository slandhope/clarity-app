# Clarity — Mental Clarity Coach

A beautiful, habit-forming mental clarity app with an AI coach powered by Claude.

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

3. **Add your Anthropic API key:**
   - In your Railway project → **Variables** tab
   - Add: `ANTHROPIC_API_KEY` = `sk-ant-...` (get one at https://console.anthropic.com)

4. **Generate a public domain:**
   - Project → **Settings** → **Networking** → **Generate Domain**
   - Your app is live at `https://clarity-production-xxxx.up.railway.app`

## Local dev

```bash
npm install
npm run dev          # vite dev server on :5173
# or full build + server:
npm run build && ANTHROPIC_API_KEY=sk-ant-... npm start
```

## Stack

- React 18 + Vite
- Tailwind CSS
- Recharts (dashboard)
- Lucide (icons)
- Express (static + /api/chat proxy to Anthropic)
- localStorage for persistence
