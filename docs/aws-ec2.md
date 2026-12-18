# AWS EC2 for Clarity API

App Runner is not used (new-user signup unavailable). Host the Express API on a plain **EC2** instance.

## Launch (console — you do this)

1. EC2 → **Launch instance**
2. AMI: **Amazon Linux 2023** or **Ubuntu 22.04/24.04**
3. Type: `t3.micro` (or `t3.small`) — Free Tier eligible where available
4. Key pair: create/download `.pem`
5. Security group inbound:
   - **SSH** `22` from your IP
   - **Custom TCP** `3000` from `0.0.0.0/0` (quick test), **or** `80`/`443` if you put nginx in front
6. Note the **Public IPv4** after launch

## SSH + install (Amazon Linux 2023)

From your Mac (replace key path + host):

```bash
chmod 400 ~/Downloads/clarity-ec2.pem
ssh -i ~/Downloads/clarity-ec2.pem ec2-user@PUBLIC_IP
```

On the instance:

```bash
sudo dnf update -y
sudo dnf install -y git
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo dnf install -y nodejs
node -v   # v20.x

git clone https://github.com/slandhope/clarity-app.git
cd clarity-app
# Prefer the Claude branch until merged:
# git checkout cursor/claude-api-server-7334

cp .env.example .env
nano .env   # set ANTHROPIC_API_KEY=sk-ant-...  (never commit)

npm install
# API only — no Vite build required for Expo
npm start
# leave this terminal open for a quick test, or use pm2 below
```

Smoke-test from your Mac:

```bash
curl -s http://PUBLIC_IP:3000/api/health
```

## Keep it running (pm2)

```bash
sudo npm install -g pm2
cd ~/clarity-app
pm2 start server.js --name clarity-api
pm2 save
pm2 startup
# run the command pm2 prints (sudo env PATH=...)
```

## Optional: nginx on 80/443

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
```

HTTPS (certbot) once you have a domain pointed at the instance:

```bash
sudo dnf install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.YOURDOMAIN.com
```

Open SG **80/443**; you can close public **3000** after nginx works.

## Ubuntu variant (SSH user `ubuntu`)

```bash
ssh -i ~/Downloads/clarity-ec2.pem ubuntu@PUBLIC_IP

sudo apt-get update -y
sudo apt-get install -y git curl
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
# then same clone / .env / npm / pm2 steps as above
```

## Expo `API_URL`

```js
// Port 3000 open on the instance:
export const API_URL = 'http://PUBLIC_IP:3000'

// Or after nginx + HTTPS:
export const API_URL = 'https://api.YOURDOMAIN.com'
```

## Coach Metro: `timeout /api/chat 8000ms`

Claude often needs >8s. Raise the Expo client timeout (chat only → 60s):

```bash
# Mac one-liner
perl -i -0pe 's/const t = withTimeout\(8000, endpoint\)/const timeoutMs = String(endpoint).includes("\/api\/chat") ? 60000 : 8000\n  const t = withTimeout(timeoutMs, endpoint)/s' ~/clairtyappv2.0/src/utils/api.js

# or curl the same patch from this branch
curl -fsSL https://raw.githubusercontent.com/slandhope/clarity-app/cursor/claude-api-server-7334/patches/raise-chat-timeout.sh | bash
```

Also landed on branch `cursor/clairtyapp-v2-9d11` (`clairtyappv2.0/src/utils/api.js`). Restart Metro after patching.

## Habits: `JSON Parse error Unexpected character: <`

That `<` is **HTML** from Express (`Cannot GET /api/daily-habits/...`). Habit sync routes are not required for Coach chat. **`DATABASE_URL` is optional** for `/api/chat`; habits/sync need Postgres + those endpoints (or ignore until a fuller API is deployed).

## Env
| Variable | Required |
| --- | --- |
| `ANTHROPIC_API_KEY` | Yes |
| `DATABASE_URL` | No (chat-only) |
| `ANTHROPIC_MODEL` | No (default `claude-sonnet-5-5`; older IDs like `claude-sonnet-4-20250514` are retired) |

## Coach shows the same generic reply?

Expo `CoachScreen` does `json.content?.[0]?.text || "I'm here to help with your mental clarity journey!"`.

Two failures look identical in the app:
1. `{ "error": "model … retired" }` — no `content`
2. Claude returns `content[0]` as a **thinking** block (no `.text`) — Expo only reads index `0`

Valid model id: **`claude-sonnet-5-5`**. Server must return `{ "content": [{ "type": "text", "text": "..." }] }` with text in `[0]`.

### On the EC2 box (SSH)

```bash
cd ~/clarity-app
echo "=== .env model ==="
grep -E '^(ANTHROPIC_MODEL|ANTHROPIC_API_KEY)=' .env | sed 's/=sk-ant-.*/=sk-ant-***/'

# Ensure current model
grep -q '^ANTHROPIC_MODEL=' .env \
  && sed -i 's/^ANTHROPIC_MODEL=.*/ANTHROPIC_MODEL=claude-sonnet-5-5/' .env \
  || echo 'ANTHROPIC_MODEL=claude-sonnet-5-5' >> .env

# Pull fix that strips thinking blocks (or redeploy this branch)
git fetch origin cursor/claude-api-server-7334 && git checkout cursor/claude-api-server-7334 && git pull

pm2 restart clarity-api 2>/dev/null || (pkill -f 'node server.js'; nohup npm start >/tmp/clarity.log 2>&1 &)
sleep 1
curl -sS http://127.0.0.1:3000/api/health; echo

# Body shape matches CoachScreen (system + messages[-6])
curl -sS -X POST http://127.0.0.1:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"system":"You are Clarity, a warm mental clarity coach. Be concise.","messages":[{"role":"user","content":"What should I focus on today?"}]}'
echo
# EXPECT exactly: {"content":[{"type":"text","text":"...actual reply..."}]}
# FAIL if content[0].type is "thinking" or if you see {"error":...}
```

### On your Mac

```bash
# Must be the EC2 host (not Railway)
rg -n "API_URL" ~/clairtyappv2.0/src/constants/index.js
# → export const API_URL = 'http://3.106.204.252:3000'

curl -sS -X POST http://3.106.204.252:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"system":"You are Clarity, a warm mental clarity coach. Be concise.","messages":[{"role":"user","content":"What should I focus on today?"}]}'
echo
# EXPECT: {"content":[{"type":"text","text":"..."}]}
# Then restart Expo Metro so the app reloads API_URL if you changed it.
```

## Cost caveats
- EC2 instance hours (stop/terminate when unused)
- Elastic IP optional (charges if allocated but unattached)
- Anthropic tokens billed separately
- Skip RDS unless you need sync/goals
