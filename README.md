# Clarity

A mental clarity coach: today's score, seven habits, progress, and a chat coach.

## Expo Go

The website does not open in Expo Go. The phone app is in `mobile/` and uses Expo SDK 58, which matches Expo Go from the App Store and Play Store.

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go on Android, or with the Camera app on iPhone. The phone and computer need to be on the same Wi-Fi. If they are not, use `npx expo start --tunnel`.

The phone app opens the way it did before: welcome slides, then the lake wallpaper, Talk / Room / Care / Shop, and the glass tabs Home, Coach, Study, Stats, and Premium. The coach needs the API on a URL the phone can reach:

```bash
npm start
```

Put the coach key in `.env` in this folder. That file stays on your computer and is not committed:

```bash
GROQ_API_KEY=your-key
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
