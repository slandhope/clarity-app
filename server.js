import express from "express";
import pkg from "pg";
import path from "path";
import { existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";
import cron from "node-cron";
import { Expo } from "expo-server-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadEnv() {
  const file = path.join(__dirname, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const splitAt = trimmed.indexOf("=");
    if (splitAt < 1) continue;
    const key = trimmed.slice(0, splitAt).trim();
    let value = trimmed.slice(splitAt + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[key] == null || process.env[key] === "") process.env[key] = value;
  }
}

loadEnv();
const { Pool } = pkg;

const app = express();
const PORT = process.env.PORT || 3000;
const expo = new Expo();

app.use(express.json({ limit: "1mb" }));
app.use('/audio', express.static(path.join(__dirname, 'public/audio')))
app.use('/video', express.static(path.join(__dirname, 'public/video')))

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: false },
    })
  : null;

function requireDb(res) {
  if (pool) return true;
  res.status(503).json({ error: "DATABASE_URL is not configured" });
  return false;
}

// ─── DB INIT ──────────────────────────────────────────────
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        name VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      );
      CREATE TABLE IF NOT EXISTS user_data (
        user_id VARCHAR(255) PRIMARY KEY,
        history JSONB DEFAULT '{}',
        streak INTEGER DEFAULT 0,
        seen_milestones JSONB DEFAULT '[]',
        steps INTEGER DEFAULT 0,
        sleep_hours FLOAT DEFAULT 0,
        push_token TEXT,
        ai_goals JSONB DEFAULT '[]',
        ai_goals_date TEXT,
        ai_new_habit JSONB,
        weekly_report TEXT,
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `)
    console.log('DB initialized!')
  } catch(e) {
    console.error('DB init error:', e.message)
  }
}

if (pool) initDB();
else console.log("DATABASE_URL not set — habits stay on the device, chat still works");

// ─── GROQ HELPER ──────────────────────────────────────────
async function callGroq(systemPrompt, userMessage, maxTokens = 1000) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": 'Bearer ' + process.env.GROQ_API_KEY,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage }
      ],
    }),
  })
  const data = await response.json()
  return data.choices?.[0]?.message?.content || ''
}

// ─── PUSH NOTIFICATION HELPER ─────────────────────────────
async function sendPushNotification(pushToken, title, body, data = {}) {
  if(!pushToken || !Expo.isExpoPushToken(pushToken)) return
  try {
    await expo.sendPushNotificationsAsync([{
      to: pushToken,
      sound: 'default',
      title,
      body,
      data,
    }])
    console.log("Push sent");
  } catch(e) {
    console.error('Push error:', e.message)
  }
}

// ─── ANALYZE USER DATA HELPER ─────────────────────────────
function analyzeUserData(history, steps, sleepHours) {
  const today = new Date().toISOString().split('T')[0]
  const isWeekend = [0, 6].includes(new Date().getDay())

  const last7 = []
  for(let i = 0; i < 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().split('T')[0]
    last7.push({ date: key, habits: history[key] || [] })
  }

  const habitIds = ['sleep', 'exercise', 'hydration', 'meditation', 'nutrition', 'breathwork', 'screens']
  const habitFrequency = {}
  habitIds.forEach(h => {
    habitFrequency[h] = last7.filter(d => d.habits.includes(h)).length
  })

  const weakHabits = Object.entries(habitFrequency)
    .filter(([_, c]) => c <= 2).map(([h]) => h)
  const strongHabits = Object.entries(habitFrequency)
    .filter(([_, c]) => c >= 5).map(([h]) => h)

  const todayHabits = history[today] || []
  const yesterdayKey = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  const yesterdayHabits = history[yesterdayKey] || []

  return {
    today,
    isWeekend,
    last7,
    habitFrequency,
    weakHabits,
    strongHabits,
    todayHabits,
    yesterdayHabits,
    steps: steps || 0,
    sleepHours: sleepHours || 0,
    completionRate: Math.round((todayHabits.length / 7) * 100)
  }
}

// ─── MORNING AGENT ────────────────────────────────────────
async function runMorningAgent(userId) {
  try {
    const result = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId])
    if(result.rows.length === 0) return

    const userData = result.rows[0]
    const userName = userResult.rows[0]?.name || 'there'
    const analysis = analyzeUserData(
      userData.history || {},
      userData.steps,
      userData.sleep_hours
    )

    const systemPrompt = analysis.isWeekend
      ? `You are Clarity Coach. It's the weekend. Focus on recovery, relaxation and light activity. Be gentle and encouraging. Return ONLY raw JSON goals, no markdown, no backticks.`
      : `You are Clarity Coach. It's a weekday. Focus on productivity, energy and consistency. Be motivating. Return ONLY raw JSON goals, no markdown, no backticks.`

    const userMessage = `
Analyze this user's data and generate personalized goals for today.
User: ${userName}
Steps yesterday: ${analysis.steps}
Sleep last night: ${analysis.sleepHours} hours
Habits completed yesterday: ${analysis.yesterdayHabits.join(', ') || 'none'}
Weak habits (last 7 days): ${analysis.weakHabits.join(', ') || 'none'}
Strong habits (last 7 days): ${analysis.strongHabits.join(', ') || 'none'}
Is weekend: ${analysis.isWeekend}

Return ONLY this JSON format, use ONLY these habitIds: sleep, exercise, hydration, meditation, nutrition, breathwork, screens:
{"notification":"short friendly morning message","goals":[{"habitId":"sleep","target":"8 hours","tip":"tip here"},{"habitId":"hydration","target":"2.5L","tip":"tip here"}],"newHabit":{"id":"gratitude","label":"5 min gratitude","emoji":"🙏","tip":"tip here"}}
`

    const reply = await callGroq(systemPrompt, userMessage)

    try {
      const jsonMatch = reply.match(/\{[\s\S]*\}/)
      if(jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0])

        // save goals to DB
        await pool.query(
          'UPDATE user_data SET ai_goals = $1, ai_goals_date = $2, ai_new_habit = $3 WHERE user_id = $4',
          [
            JSON.stringify(parsed.goals || []),
            analysis.today,
            JSON.stringify(parsed.newHabit || null),
            userId
          ]
        )

        // send push notification
        if(userData.push_token && parsed.notification) {
          await sendPushNotification(
            userData.push_token,
            'Good morning! ✨',
            parsed.notification,
            { type: 'morning_goals' }
          )
        }

        console.log('Morning agent done for:', userId)
      }
    } catch(e) {
      console.error('Morning agent parse error:', e.message)
    }
  } catch(e) {
    console.error('Morning agent error for', userId, ':', e.message)
  }
}

// ─── WEEKLY AGENT ─────────────────────────────────────────
async function runWeeklyAgent(userId) {
  try {
    const result = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId])
    if(result.rows.length === 0) return

    const userData = result.rows[0]
    const userName = userResult.rows[0]?.name || 'there'
    const analysis = analyzeUserData(userData.history || {}, userData.steps, userData.sleep_hours)

    const report = await callGroq(
      'You are Clarity Coach. Generate a personalized weekly wellness report. Be encouraging, specific and science-backed. Max 200 words.',
      `
User: ${userName}
Last 7 days habit data: ${JSON.stringify(analysis.last7)}
Habit frequency: ${JSON.stringify(analysis.habitFrequency)}
Weak habits: ${analysis.weakHabits.join(', ') || 'none'}
Strong habits: ${analysis.strongHabits.join(', ') || 'none'}
Average steps: ${analysis.steps}
Generate a weekly report with: best day, worst day, what to focus on next week, one science tip.
      `,
      500
    )

    // save weekly report
    await pool.query(
      'UPDATE user_data SET weekly_report = $1 WHERE user_id = $2',
      [report, userId]
    )

    // send push notification
    if(userData.push_token) {
      await sendPushNotification(
        userData.push_token,
        'Your Weekly Clarity Report 📊',
        'Your weekly analysis is ready. Tap to see your insights!',
        { type: 'weekly_report' }
      )
    }

    console.log('Weekly agent done for:', userId)
  } catch(e) {
    console.error('Weekly agent error for', userId, ':', e.message)
  }
}

// ─── EVENING CHECK-IN AGENT ───────────────────────────────
async function runEveningAgent(userId) {
  try {
    const result = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
    if(result.rows.length === 0) return

    const userData = result.rows[0]
    const analysis = analyzeUserData(userData.history || {}, userData.steps, userData.sleep_hours)
    const missedHabits = ['sleep','exercise','hydration','meditation','nutrition','breathwork','screens']
      .filter(h => !analysis.todayHabits.includes(h))

    if(missedHabits.length === 0) {
      // all habits done!
      if(userData.push_token) {
        await sendPushNotification(
          userData.push_token,
          'Perfect day! 🌟',
          'You completed all your habits today. Amazing work!',
          { type: 'evening_checkin' }
        )
      }
      return
    }

    const message = await callGroq(
      'You are Clarity Coach. Write a short gentle evening reminder. Max 50 words. Be encouraging not preachy.',
      'User missed these habits today: ' + missedHabits.join(', ') + '. Steps today: ' + analysis.steps + '. Write a gentle nudge.'
    )

    if(userData.push_token) {
      await sendPushNotification(
        userData.push_token,
        'Evening check-in 🌙',
        message.substring(0, 150),
        { type: 'evening_checkin' }
      )
    }

    console.log('Evening agent done for:', userId)
  } catch(e) {
    console.error('Evening agent error for', userId, ':', e.message)
  }
}

// ─── CRON JOBS ────────────────────────────────────────────
// Morning agent - 7am every day
if (pool) cron.schedule('0 7 * * *', async () => {
  console.log('Running morning agent...')
  const users = await pool.query('SELECT user_id FROM user_data')
  for(const user of users.rows) {
    await runMorningAgent(user.user_id)
  }
})

// Evening check-in - 8pm every day
if (pool) cron.schedule('0 20 * * *', async () => {
  console.log('Running evening agent...')
  const users = await pool.query('SELECT user_id FROM user_data')
  for(const user of users.rows) {
    await runEveningAgent(user.user_id)
  }
})

// Weekly report - Sunday 9am
if (pool) cron.schedule('0 9 * * 0', async () => {
  console.log('Running weekly agent...')
  const users = await pool.query('SELECT user_id FROM user_data')
  for(const user of users.rows) {
    await runWeeklyAgent(user.user_id)
  }
})

// ─── API ROUTES ───────────────────────────────────────────

// sync user data + steps + sleep + push token
app.post("/api/sync", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    const { userId, name, history, seenMilestones, steps, sleepHours, pushToken } = req.body
    if(!userId) return res.status(400).json({ error: 'userId required' })

    await pool.query(
      `INSERT INTO users (id, name) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET name = $2`,
      [userId, name || 'User']
    )

    await pool.query(
      `INSERT INTO user_data (user_id, history, seen_milestones, steps, sleep_hours, push_token, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
       history = $2, seen_milestones = $3, steps = COALESCE($4, user_data.steps),
       sleep_hours = COALESCE($5, user_data.sleep_hours),
       push_token = COALESCE($6, user_data.push_token),
       updated_at = NOW()`,
      [
        userId,
        JSON.stringify(history || {}),
        JSON.stringify(seenMilestones || []),
        steps || null,
        sleepHours || null,
        pushToken || null
      ]
    )
    res.json({ success: true })
  } catch(e) {
    console.error('sync error:', e.message)
    res.status(500).json({ error: 'sync failed' })
  }
})

// load user data
app.get("/api/sync/:userId", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    const { userId } = req.params
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId])
    const dataResult = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
    if(userResult.rows.length === 0) return res.json({ exists: false })

    res.json({
      exists: true,
      name: userResult.rows[0].name,
      history: dataResult.rows[0]?.history || {},
      seenMilestones: dataResult.rows[0]?.seen_milestones || [],
      steps: dataResult.rows[0]?.steps || 0,
      sleepHours: dataResult.rows[0]?.sleep_hours || 0,
    })
  } catch(e) {
    console.error('load error:', e.message)
    res.status(500).json({ error: 'load failed' })
  }
})

// get AI goals for today
app.get("/api/goals/:userId", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    const { userId } = req.params
    const result = await pool.query(
      'SELECT ai_goals, ai_goals_date, ai_new_habit, weekly_report FROM user_data WHERE user_id = $1',
      [userId]
    )
    if(result.rows.length === 0) return res.json({ goals: [], newHabit: null, weeklyReport: null })

    const today = new Date().toISOString().split('T')[0]
    const row = result.rows[0]

    res.json({
      goals: row.ai_goals_date === today ? (row.ai_goals || []) : [],
      newHabit: row.ai_goals_date === today ? row.ai_new_habit : null,
      weeklyReport: row.weekly_report || null,
      date: row.ai_goals_date
    })
  } catch(e) {
    console.error('goals error:', e.message)
    res.status(500).json({ error: 'goals failed' })
  }
})

// chat with coach - now pulls user data from DB
app.post("/api/chat", async (req, res) => {
  try {
    if(!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY not set" })
    }

    const { system, messages, userId } = req.body
    const incoming = Array.isArray(messages) ? messages : []

    let enrichedSystem = system || "You are Clarity, a calm mental-clarity coach."

    // if userId provided, enrich with DB data
    if(userId && pool) {
      const result = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
      if(result.rows.length > 0) {
        const userData = result.rows[0]
        const analysis = analyzeUserData(
          userData.history || {},
          userData.steps,
          userData.sleep_hours
        )
        enrichedSystem = system + `

LIVE DATA FROM SERVER:
- Steps today: ${analysis.steps}
- Sleep last night: ${analysis.sleepHours} hours
- Today's habits done: ${analysis.todayHabits.join(', ') || 'none'}
- Habit completion: ${analysis.completionRate}%
- Weak habits: ${analysis.weakHabits.join(', ') || 'none'}
- Strong habits: ${analysis.strongHabits.join(', ') || 'none'}
- Is weekend: ${analysis.isWeekend}`
      }
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": 'Bearer ' + process.env.GROQ_API_KEY,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1000,
        messages: [
          { role: "system", content: enrichedSystem },
          ...incoming
        ],
      }),
    })

    const data = await response.json()
    const text = data.choices?.[0]?.message?.content || ''
    res.json({ content: [{ type: 'text', text }] })
  } catch(e) {
    console.error(e)
    res.status(500).json({ error: "chat failed" })
  }
})

// get weekly report
app.get("/api/report/:userId", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    const { userId } = req.params
    const result = await pool.query(
      'SELECT weekly_report FROM user_data WHERE user_id = $1',
      [userId]
    )
    if(result.rows.length === 0) return res.json({ report: null })
    res.json({ report: result.rows[0].weekly_report || null })
  } catch(e) {
    res.status(500).json({ error: 'report failed' })
  }
})

// manually trigger morning agent (for testing)
app.post("/api/agent/morning/:userId", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    await runMorningAgent(req.params.userId)
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

// manually trigger weekly agent (for testing)
app.post("/api/agent/weekly/:userId", async (req, res) => {
  try {
    if (!requireDb(res)) return;
    await runWeeklyAgent(req.params.userId)
    res.json({ success: true })
  } catch(e) {
    res.status(500).json({ error: e.message })
  }
})

const distPath = path.join(__dirname, "dist");
app.use(express.static(distPath, { index: false }));
app.get(/^(?!\/api).*/, (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"), (error) => {
    if (error) {
      res.status(200).type("html").send("<!doctype html><meta charset='utf-8'><title>Clarity</title><p>Run npm run build, then start the server again.</p>");
    }
  });
});

app.listen(PORT, () => console.log('Clarity running on :' + PORT))