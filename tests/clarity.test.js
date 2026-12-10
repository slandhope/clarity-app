import assert from "node:assert/strict";
import test from "node:test";
import { HABITS } from "../src/lib/content.js";
import {
  computeStreak,
  formatClock,
  habitRates,
  lastNDays,
  localDateKey,
  mergeHistory,
  parseLesson,
  sanitizeHistory,
  scoreForIds,
} from "../src/lib/clarity.js";

const now = new Date(2026, 11, 10, 21, 30, 0);

test("local dates stay on the calendar day, not UTC", () => {
  assert.equal(localDateKey(now), "2026-12-10");
});

test("habit points add up to a 100-point day", () => {
  assert.equal(HABITS.reduce((sum, habit) => sum + habit.pts, 0), 100);
  assert.equal(scoreForIds(HABITS.map((habit) => habit.id), HABITS), 100);
  assert.equal(scoreForIds(["sleep", "exercise"], HABITS), 40);
});

test("an unfinished today does not wipe a real streak", () => {
  const history = {
    "2026-12-10": ["sleep"],
    "2026-12-09": ["sleep", "exercise", "hydration", "meditation"],
    "2026-12-08": ["sleep", "exercise", "hydration", "nutrition"],
    "2026-12-07": ["sleep"],
  };
  assert.equal(computeStreak(history, now), 2);
  history["2026-12-10"] = ["sleep", "exercise", "hydration", "meditation"];
  assert.equal(computeStreak(history, now), 3);
});

test("week stats use full habit names and local days", () => {
  const history = { "2026-12-10": ["sleep", "exercise"] };
  const week = lastNDays(history, HABITS, 7, now);
  assert.equal(week.at(-1).key, "2026-12-10");
  assert.equal(week.at(-1).score, 40);
  const rates = habitRates(HABITS, history, 7, now);
  assert.equal(rates[0].label, "8 hours of sleep");
  assert.equal(rates[0].value, 14);
});

test("histories merge without dropping either side", () => {
  const merged = mergeHistory({ "2026-12-10": ["sleep"] }, { "2026-12-10": ["exercise"], "2026-12-09": ["hydration"] });
  assert.deepEqual(merged["2026-12-10"].sort(), ["exercise", "sleep"]);
  assert.deepEqual(merged["2026-12-09"], ["hydration"]);
});

test("unknown habit ids are dropped", () => {
  const clean = sanitizeHistory({ "2026-12-10": ["sleep", "nope"], bad: ["sleep"] }, HABITS.map((habit) => habit.id));
  assert.deepEqual(clean, { "2026-12-10": ["sleep"] });
});

test("lesson text falls back when it is not JSON", () => {
  const lesson = parseLesson("Just breathe and start with one page.");
  assert.equal(lesson.steps[0].board, "Just breathe and start with one page.");
  const parsed = parseLesson('Sure {"title":"Cells","steps":[{"board":"Mitochondria","say":"Power plants."}]}');
  assert.equal(parsed.title, "Cells");
  assert.equal(parsed.steps[0].say, "Power plants.");
});

test("clock format stays at two digits", () => {
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(25 * 60), "25:00");
  assert.equal(formatClock(65), "01:05");
});
