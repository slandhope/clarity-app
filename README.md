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

## Deploy to Railway (existing)

`railway.toml` still builds with Nixpacks (`npm install && npm run build` → `npm start`).

1. Deploy this GitHub repo on https://railway.app/new  
2. Variables: `ANTHROPIC_API_KEY` (required), `DATABASE_URL` (Postgres plugin, optional for chat-only)  
3. Generate a public domain → set Expo `API_URL` to that HTTPS URL  

## Deploy to AWS (App Runner) — recommended AWS path

Today the app is a single Node/Express process (same shape as Railway). **AWS App Runner** is the lightest AWS match: HTTPS URL, no ALB/ECS/VPC to design. Skip Elastic Beanstalk and ECS/Fargate unless you already run them.

This repo includes:
- `apprunner.yaml` — source deploy from GitHub (Node 22)
- `Dockerfile` — optional image deploy via ECR

### Secrets / env (App Runner)

| Name | Where | Notes |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | App Runner **runtime** env (mark secret) | Required. Never commit. |
| `ANTHROPIC_MODEL` | Optional runtime env | Default in code: `claude-sonnet-4-20250514` |
| `DATABASE_URL` | Optional runtime env | Needed for sync / goals / cron agents. Use RDS Postgres or keep unset for chat-only. |
| `PORT` | Set by App Runner | Do not hardcode; server reads `process.env.PORT` |

### A) Console (simplest)

1. Push/merge this branch so GitHub has `apprunner.yaml` (and optionally `Dockerfile`).
2. AWS Console → **App Runner** → **Create service**.
3. Source: **Source code repository** → connect GitHub → `slandhope/clarity-app` → branch with these files.
4. Deployment settings: **Use a configuration file** → `apprunner.yaml`  
   (Or “Use a Dockerfile” if you prefer the container path.)
5. Service: name e.g. `clarity-api`, CPU/memory **0.25 vCPU / 0.5 GB** is enough to start.
6. **Environment variables** → add `ANTHROPIC_API_KEY` as a secret. Optionally `DATABASE_URL`.
7. Health check path: `/api/health` (HTTP).
8. Create service → wait for **Running** → copy the default `https://….awsapprunner.com` URL.

### B) CLI (Mac — you create the AWS resources)

Prereqs: [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), `aws configure`. Connect GitHub to App Runner **once** in the console (App Runner → GitHub connections), then:

```bash
export AWS_REGION=us-east-1

# List the GitHub connection ARN created in the console
aws apprunner list-connections --region "$AWS_REGION"

# Create service from this repo (uses apprunner.yaml). Replace CONNECTION_ARN + branch if needed.
aws apprunner create-service --region "$AWS_REGION" --cli-input-json "{
  \"ServiceName\": \"clarity-api\",
  \"SourceConfiguration\": {
    \"AuthenticationConfiguration\": {
      \"ConnectionArn\": \"CONNECTION_ARN\"
    },
    \"AutoDeploymentsEnabled\": true,
    \"CodeRepository\": {
      \"RepositoryUrl\": \"https://github.com/slandhope/clarity-app\",
      \"SourceCodeVersion\": { \"Type\": \"BRANCH\", \"Value\": \"main\" },
      \"CodeConfiguration\": { \"ConfigurationSource\": \"REPOSITORY\" }
    }
  },
  \"InstanceConfiguration\": { \"Cpu\": \"0.25 vCPU\", \"Memory\": \"0.5 GB\" },
  \"HealthCheckConfiguration\": {
    \"Protocol\": \"HTTP\",
    \"Path\": \"/api/health\",
    \"Interval\": 10,
    \"Timeout\": 5,
    \"HealthyThreshold\": 1,
    \"UnhealthyThreshold\": 5
  }
}"

# Copy ServiceUrl from:
aws apprunner list-services --region "$AWS_REGION"
```

**Secrets:** after create, open the service in the console → **Configuration** → **Environment variables** → add `ANTHROPIC_API_KEY` as a **Secret** (and `DATABASE_URL` if you use Postgres). That is the simplest path; do not put the key on the CLI argv in shell history if you can avoid it.

Optional SSM parameter (then reference it from the console as a secret from SSM/Secrets Manager):

```bash
aws ssm put-parameter --region "$AWS_REGION" \
  --name /clarity/ANTHROPIC_API_KEY \
  --type SecureString \
  --value 'sk-ant-...'   # paste locally; do not commit
```

### Optional: Dockerfile → ECR → App Runner

```bash
export AWS_REGION=us-east-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REPO=clarity-api

aws ecr create-repository --repository-name "$REPO" --region "$AWS_REGION" || true
aws ecr get-login-password --region "$AWS_REGION" \
  | docker login --username AWS --password-stdin "$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com"

docker build -t "$REPO" .
docker tag "$REPO:latest" "$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO:latest"
docker push "$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com/$REPO:latest"
```

Then create an App Runner service with **Container registry** → that ECR image, port `3000`, health `/api/health`, env `ANTHROPIC_API_KEY`.

### Point Expo `API_URL` at AWS

In `~/clairtyappv2.0/src/constants/index.js`:

```js
export const API_URL = 'https://YOUR-ID.REGION.awsapprunner.com';
// or your Railway URL if you stay on Railway
```

Restart Metro. Smoke-test:

```bash
curl -s https://YOUR-ID.REGION.awsapprunner.com/api/health
```

### Cost caveats (ballpark)

- **App Runner**: provisioned instance time (even idle) + requests. Smallest size is often on the order of **a few–tens of USD/month** if left running; scale-to-zero is limited compared to pure serverless. Delete the service when unused.
- **Anthropic API**: billed separately per token (usually the dominant chat cost).
- **Postgres / RDS**: only if you set `DATABASE_URL` — smallest RDS adds its own monthly floor; chat-only can omit it.
- Avoid ECS/Fargate + ALB for this app unless you need that stack — more moving parts and usually higher fixed cost for one Express process.

## Stack

- React 18 + Vite + Tailwind (web)
- Express (`/api/chat` → Anthropic Messages API, sync, goals, agents)
- Postgres (optional locally / on AWS)
- AWS App Runner (`apprunner.yaml` + optional `Dockerfile`) or Railway
- `expo-server-sdk` (server-side push only — this repo is not an Expo app)
