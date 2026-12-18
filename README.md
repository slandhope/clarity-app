# Clarity — Mental Clarity Coach

React + Vite web UI and Express API. Chat and agents use **Claude (Anthropic) only** — no Groq.

The Expo phone app (**ClairtyApp V2** at `~/clairtyappv2.0`, or [clarity-fresh](https://github.com/slandhope/clarity-fresh)) talks to this server via `API_URL`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | **Yes** for chat / agents | Anthropic API key (`sk-ant-...`) from https://console.anthropic.com |
| `ANTHROPIC_MODEL` | No | Default `claude-sonnet-5-5` |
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
# {"ok":true,"anthropic":true,"database":false,"model":"claude-sonnet-5-5"}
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

## Deploy to Railway (existing)

`railway.toml` still builds with Nixpacks (`npm install && npm run build` → `npm start`).

1. Deploy this GitHub repo on https://railway.app/new  
2. Variables: `ANTHROPIC_API_KEY` (required), `DATABASE_URL` (Postgres plugin, optional for chat-only)  
3. Generate a public domain → set Expo `API_URL` to that HTTPS URL  

## Deploy to AWS EC2 (recommended AWS path)

App Runner is **not** accepting new users, so use a plain **EC2** VM: Node 20 + git clone + `.env` + `npm start` (or pm2). Railway remains an alternative via `railway.toml`. Full copy-paste guide: [`docs/aws-ec2.md`](docs/aws-ec2.md).

### 1) Launch instance (console)

1. EC2 → **Launch instance**
2. AMI: **Amazon Linux 2023** (or Ubuntu 22.04/24.04)
3. Type: `t3.micro` / `t3.small`
4. Key pair: create/download `.pem`
5. Security group inbound: **22** (your IP), plus **3000** (quick), or **80/443** if using nginx
6. Copy the instance **Public IPv4**

### 2) SSH + run API (Amazon Linux 2023)

From your **Mac**:

```bash
chmod 400 ~/Downloads/clarity-ec2.pem
ssh -i ~/Downloads/clarity-ec2.pem ec2-user@PUBLIC_IP
```

On the **instance** (copy-paste):

```bash
sudo dnf update -y
sudo dnf install -y git
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs
node -v

git clone https://github.com/slandhope/clarity-app.git
cd clarity-app
# Until merged: git checkout cursor/claude-api-server-7334

cp .env.example .env
nano .env    # ANTHROPIC_API_KEY=sk-ant-...   (never commit this file)

npm install
npm start    # listens on 0.0.0.0:3000
```

From your Mac:

```bash
curl -s http://PUBLIC_IP:3000/api/health
```

### 3) Stay up with pm2

```bash
sudo npm install -g pm2
cd ~/clarity-app
pm2 start server.js --name clarity-api
pm2 save && pm2 startup
# run the sudo command pm2 prints
```

### 4) Optional nginx → HTTPS

```bash
sudo dnf install -y nginx
sudo tee /etc/nginx/conf.d/clarity.conf >/dev/null <<'EOF'
server {
  listen 80;
  server_name _;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
EOF
sudo systemctl enable --now nginx
# With a domain: sudo dnf install -y certbot python3-certbot-nginx
# sudo certbot --nginx -d api.YOURDOMAIN.com
```

Open SG **80/443**; you can remove public **3000** after nginx works.

**Ubuntu:** SSH as `ubuntu@PUBLIC_IP`, then `apt-get` + [NodeSource 20.x](https://github.com/nodesource/distributions) — same clone / `.env` / npm / pm2 steps. See [`docs/aws-ec2.md`](docs/aws-ec2.md).

### Secrets / env on the instance

| Name | Where | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | `/home/ec2-user/clarity-app/.env` | Required. Never commit. |
| `ANTHROPIC_MODEL` | optional in `.env` | Default `claude-sonnet-5-5` |
| `DATABASE_URL` | optional in `.env` | Sync / goals / cron; omit for chat-only |
| `PORT` / `HOST` | optional | Defaults `3000` / `0.0.0.0` |

### Point Expo `API_URL` at EC2

In `~/clairtyappv2.0/src/constants/index.js`:

```js
export const API_URL = 'http://PUBLIC_IP:3000';
// after nginx + TLS:
// export const API_URL = 'https://api.YOURDOMAIN.com';
```

Restart Metro. Prefer HTTPS for physical devices / production.

**Coach always says “I'm here to help with your mental clarity journey!”**  
That string is a client fallback in ClairtyApp V2 `src/screens/CoachScreen.js` when `json.content?.[0]?.text` is missing (e.g. API returned `{ "error": "model … retired" }`). Health can still be `ok` while chat fails. Fix the model / pull this branch, then:

```bash
curl -sS -X POST http://PUBLIC_IP:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"system":"You are Clarity.","messages":[{"role":"user","content":"Say hello in 5 words"}]}'
# expect: {"content":[{"type":"text","text":"..."}]}
```

### Cost caveats (ballpark)

- **EC2**: instance hours (stop or terminate when unused). Elastic IP costs if allocated but unused.
- **Anthropic API**: per-token (usually the dominant chat cost).
- **Postgres / RDS**: only if you set `DATABASE_URL`.
- No App Runner / ECS required for this single Express process.

## Stack

- React 18 + Vite + Tailwind (web)
- Express (`/api/chat` → Anthropic Messages API, sync, goals, agents)
- Postgres (optional locally / on AWS)
- AWS **EC2** (Node 20 + pm2; optional nginx) or Railway
- `expo-server-sdk` (server-side push only — this repo is not an Expo app)
