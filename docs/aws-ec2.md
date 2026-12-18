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

## Env
| Variable | Required |
| --- | --- |
| `ANTHROPIC_API_KEY` | Yes |
| `DATABASE_URL` | No (chat-only) |
| `ANTHROPIC_MODEL` | No (default `claude-sonnet-5-5`; older IDs like `claude-sonnet-4-20250514` are retired) |

## Coach shows the same generic reply?

Expo `CoachScreen` does `json.content?.[0]?.text || "I'm here to help with your mental clarity journey!"`.  
If `/api/chat` returns `{ "error": "..." }` (e.g. retired model), every prompt gets that fallback.

```bash
# From Mac — should return content[0].text, not error:
curl -sS -X POST http://PUBLIC_IP:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"system":"You are Clarity. Reply in one short sentence.","messages":[{"role":"user","content":"Say hello"}]}'
```

On EC2, set a current model and restart:

```bash
cd ~/clarity-app
grep -q '^ANTHROPIC_MODEL=' .env \
  && sed -i 's/^ANTHROPIC_MODEL=.*/ANTHROPIC_MODEL=claude-sonnet-5-5/' .env \
  || echo 'ANTHROPIC_MODEL=claude-sonnet-5-5' >> .env
pm2 restart clarity-api || (pkill -f 'node server.js'; npm start)
```

## Cost caveats
- EC2 instance hours (stop/terminate when unused)
- Elastic IP optional (charges if allocated but unattached)
- Anthropic tokens billed separately
- Skip RDS unless you need sync/goals
