# AWS App Runner for Clarity API

Railway (`railway.toml`) is the current hosted path. On AWS, use **App Runner** — one Node process, HTTPS URL, no ECS/ALB.

## Files in repo
- `apprunner.yaml` — GitHub source deploy (Node 22, `node server.js`, port 3000)
- `Dockerfile` — optional ECR image path

## Required secret
- `ANTHROPIC_API_KEY` — set in App Runner runtime env as a secret

## Optional
- `DATABASE_URL` — sync / goals / cron agents (RDS or other Postgres)
- `ANTHROPIC_MODEL` — override default Claude model

## Expo
```js
export const API_URL = 'https://YOUR-ID.REGION.awsapprunner.com'
```

Full console + CLI steps and cost notes: see root `README.md` → **Deploy to AWS (App Runner)**.
