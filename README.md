# Clarity

A daily mental clarity practice: seven scored habits, a nature studio with focus timer and study notes, a week view, and a coach.

## Expo Go

The website does not open in Expo Go. The phone app is in `mobile/` and uses Expo SDK 58, which matches Expo Go from the App Store and Play Store.

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go on Android, or with the Camera app on iPhone. The phone and computer need to be on the same Wi-Fi. If they are not, use `npx expo start --tunnel`.

Habits, scenes, sound, and the timer work with no server. Coach, study, and the weekly note need the API on a URL the phone can reach:

```bash
GROQ_API_KEY=your-key npm start
```

In `mobile/.env`:

```bash
EXPO_PUBLIC_API_URL=http://YOUR_COMPUTER_LAN_IP:3000
```

Restart Expo after changing that file. `localhost` points at the phone, not your computer.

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
