export const STREAK_MINIMUM = 4;

export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDate(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function scoreForIds(ids, habits) {
  const selected = new Set(ids || []);
  const total = habits.reduce((sum, habit) => sum + habit.pts, 0);
  if (!total) return 0;
  const done = habits.reduce((sum, habit) => sum + (selected.has(habit.id) ? habit.pts : 0), 0);
  return Math.round((done / total) * 100);
}

export function sanitizeHistory(history, habitIds) {
  const allowed = new Set(habitIds);
  const clean = {};
  for (const [key, list] of Object.entries(history || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !Array.isArray(list)) continue;
    clean[key] = [...new Set(list.filter((id) => allowed.has(id)))];
  }
  return clean;
}

function meetsStreak(history, date, minimum) {
  return (history[localDateKey(date)] || []).length >= minimum;
}

export function computeStreak(history, now = new Date(), minimum = STREAK_MINIMUM) {
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!meetsStreak(history, cursor, minimum)) cursor = shiftDate(cursor, -1);
  let streak = 0;
  for (let i = 0; i < 4000; i += 1) {
    if (!meetsStreak(history, cursor, minimum)) break;
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

export function lastNDays(history, habits, count, now = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const date = shiftDate(now, -(count - 1 - index));
    const ids = history[localDateKey(date)] || [];
    return {
      key: localDateKey(date),
      label: date.toLocaleDateString("en", { weekday: "short" }),
      score: scoreForIds(ids, habits),
      count: ids.length,
    };
  });
}

export function habitRates(habits, history, days, now = new Date()) {
  return habits.map((habit) => {
    let done = 0;
    for (let i = 0; i < days; i += 1) {
      const key = localDateKey(shiftDate(now, -i));
      if ((history[key] || []).includes(habit.id)) done += 1;
    }
    return {
      id: habit.id,
      label: habit.label,
      short: habit.short,
      value: Math.round((done / days) * 100),
    };
  });
}

export function mergeHistory(local = {}, remote = {}) {
  const merged = {};
  const keys = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  for (const key of keys) {
    const ids = [...(local[key] || []), ...(remote[key] || [])].filter((id) => typeof id === "string");
    merged[key] = [...new Set(ids)];
  }
  return merged;
}

export function asObject(value) {
  if (!value) return {};
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof value === "object" ? value : {};
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function encouragement(score) {
  if (score >= 100) return "All seven are done. Protect the rest of the day.";
  if (score >= 70) return "The day already has a shape. One more, if you want it.";
  if (score >= 40) return "A real start. The next habit is the one that counts.";
  return "Pick one habit. Clarity is built that way.";
}

export function nextMilestone(streak, milestones) {
  return milestones.find((item) => item > streak) ?? null;
}

export function parseLesson(text) {
  const fallback = { title: "Notes", steps: [{ board: String(text || "").trim(), say: "" }] };
  if (!text || !String(text).trim()) return null;
  const match = String(text).match(/\{[\s\S]*\}/);
  if (!match) return fallback;
  try {
    const data = JSON.parse(match[0]);
    const steps = Array.isArray(data.steps)
      ? data.steps.filter((step) => step && (step.board || step.say))
      : [];
    if (!steps.length) return { title: data.title || "Notes", steps: fallback.steps };
    return {
      title: String(data.title || "Lesson"),
      steps: steps.map((step) => ({ board: String(step.board || ""), say: String(step.say || "") })),
    };
  } catch {
    return fallback;
  }
}

export function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
