# Clarity

A daily mental clarity practice: seven scored habits, a nature studio with focus timer and study notes, a week view, and a coach.

## Local

```bash
npm install
npm test
npm run dev
```

The dev server runs at http://localhost:5173 and proxies `/api` to the Express server on port 3000.

```bash
npm run build
npm start
```

## Environment

- `GROQ_API_KEY` — coach, weekly notes, and study lessons
- `DATABASE_URL` — optional sync and scheduled morning, evening, and weekly agents
- `DATABASE_SSL=disable` — local Postgres without SSL
- `PORT` — server port, default 3000

Habits, mood, and lessons stay in the browser when the database is not configured.
