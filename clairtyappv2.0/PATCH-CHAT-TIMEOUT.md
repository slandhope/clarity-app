# Raise Coach `/api/chat` timeout to 60s

Metro may log `[CLAIRTYAPP_V2] timeout /api/chat 8000ms` while Claude is still thinking.

Already fixed in-repo in `src/utils/api.js` (60s for `/api/chat` only).

## Mac one-liner (local `~/clairtyappv2.0`)

```bash
perl -i -0pe 's/const t = withTimeout\(8000, endpoint\)/const timeoutMs = String(endpoint).includes("\/api\/chat") ? 60000 : 8000\n  const t = withTimeout(timeoutMs, endpoint)/s' ~/clairtyappv2.0/src/utils/api.js && rg -n 'timeoutMs|/api/chat' ~/clairtyappv2.0/src/utils/api.js
```

Then restart Metro (`npx expo start -c` if needed).

## Note: habits / sync HTML parse errors

`JSON Parse error Unexpected character: <` means the server returned **HTML** (Express default 404), not JSON. Routes like `/api/daily-habits/:id` are not on the Claude EC2 API yet. Chat works without Postgres; habit sync needs `DATABASE_URL` + those routes (or ignore habits until then).
