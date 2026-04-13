import express from "express";
import pkg from "pg";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pkg;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use('/audio', express.static(path.join(__dirname, 'public/audio')))
app.use('/video', express.static(path.join(__dirname, 'public/video')))
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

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
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `)
    console.log('DB initialized!')
  } catch(e) {
    console.error('DB init error:', e.message)
  }
}

initDB()

app.post("/api/sync", async (req, res) => {
  try {
    const { userId, name, history, seenMilestones } = req.body
    if(!userId) return res.status(400).json({ error: 'userId required' })
    await pool.query(
      `INSERT INTO users (id, name) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET name = $2`,
      [userId, name || 'User']
    )
    await pool.query(
      `INSERT INTO user_data (user_id, history, seen_milestones, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
       history = $2, seen_milestones = $3, updated_at = NOW()`,
      [userId, JSON.stringify(history || {}), JSON.stringify(seenMilestones || [])]
    )
    res.json({ success: true })
  } catch(e) {
    console.error('sync error:', e.message)
    res.status(500).json({ error: 'sync failed' })
  }
})

app.get("/api/sync/:userId", async (req, res) => {
  try {
    const { userId } = req.params
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [userId])
    const dataResult = await pool.query('SELECT * FROM user_data WHERE user_id = $1', [userId])
    if(userResult.rows.length === 0) {
      return res.json({ exists: false })
    }
    res.json({
      exists: true,
      name: userResult.rows[0].name,
      history: dataResult.rows[0]?.history || {},
      seenMilestones: dataResult.rows[0]?.seen_milestones || [],
    })
  } catch(e) {
    console.error('load error:', e.message)
    res.status(500).json({ error: 'load failed' })
  }
})

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({ error: "GROQ_API_KEY not set" });
    }
    const { system, messages } = req.body;
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1000,
        messages: [
          { role: "system", content: system },
          ...messages
        ],
      }),
    });
    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || ''
    res.json({ content: [{ type: 'text', text }] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "chat failed" });
  }
});

app.listen(PORT, () => console.log(`Clarity running on :${PORT}`));