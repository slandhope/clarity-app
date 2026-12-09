import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Apple,
  BarChart3,
  BookOpen,
  Brain,
  Check,
  Droplets,
  Dumbbell,
  Flame,
  MessageCircle,
  Moon,
  Pause,
  Play,
  Send,
  Share2,
  Smartphone,
  Sparkles,
  SunMedium,
  Wind,
  X,
} from "lucide-react";
import {
  asObject,
  computeStreak,
  encouragement,
  formatClock,
  greeting,
  habitRates,
  lastNDays,
  localDateKey,
  mergeHistory,
  nextMilestone,
  parseLesson,
  sanitizeHistory,
  scoreForIds,
} from "./lib/clarity.js";
import { COACH_PROMPTS, HABITS, MILESTONES, MOODS, SCENES, TIMER_PRESETS, VIEWS } from "./lib/content.js";

const STORAGE_KEY = "clarity-app-v1";
const USER_KEY = "clarity-user-id";
const ICONS = { sleep: Moon, exercise: Dumbbell, hydration: Droplets, meditation: Brain, nutrition: Apple, breathwork: Wind, screens: Smartphone };
const HABIT_IDS = HABITS.map((habit) => habit.id);

function emptyState() {
  return {
    history: {},
    moods: {},
    messages: [],
    insight: null,
    profile: { name: "", onboarded: false },
    sceneId: "bloom",
    volume: 0.7,
    focusSessions: {},
    lesson: null,
  };
}

function readStorage() {
  const base = emptyState();
  let userId = "local";
  try {
    userId = localStorage.getItem(USER_KEY) || crypto.randomUUID();
    localStorage.setItem(USER_KEY, userId);
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("clarity-data");
    if (!raw) return { ...base, userId };
    const data = JSON.parse(raw);
    return {
      history: sanitizeHistory(data.history, HABIT_IDS),
      moods: asObject(data.moods),
      messages: Array.isArray(data.messages)
      ? data.messages.filter((item) => item && item.content).map((item, index) => ({
          id: item.id || `legacy-${index}`,
          role: item.role === "assistant" ? "assistant" : "user",
          content: String(item.content),
        }))
      : [],
      insight: data.insight || data.weeklyInsight || null,
      profile: {
        name: data.profile?.name || "",
        onboarded: typeof data.profile?.onboarded === "boolean"
          ? data.profile.onboarded
          : Object.keys(data.history || {}).length > 0,
      },
      sceneId: SCENES.some((scene) => scene.id === data.sceneId) ? data.sceneId : "bloom",
      volume: typeof data.volume === "number" ? data.volume : 0.7,
      focusSessions: asObject(data.focusSessions),
      lesson: data.lesson || null,
      userId,
    };
  } catch {
    return { ...base, userId };
  }
}

function ScoreRing({ score }) {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.max(0, Math.min(100, score)) / 100) * circ;
  return (
    <div className="score-lockup" aria-hidden="true">
      <svg viewBox="0 0 132 132">
        <circle cx="66" cy="66" r={radius} fill="none" stroke="rgba(246,241,231,0.12)" strokeWidth="8" />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke={score >= 100 ? "#9dccb0" : "#e6c27a"}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 66 66)"
        />
      </svg>
      <div className="score-num">{score}</div>
    </div>
  );
}

export default function Clarity() {
  const [loaded, setLoaded] = useState(false);
  const [userId, setUserId] = useState("local");
  const [history, setHistory] = useState({});
  const [moods, setMoods] = useState({});
  const [messages, setMessages] = useState([]);
  const [insight, setInsight] = useState(null);
  const [profile, setProfile] = useState({ name: "", onboarded: false });
  const [sceneId, setSceneId] = useState("bloom");
  const [volume, setVolume] = useState(0.7);
  const [soundOn, setSoundOn] = useState(false);
  const [view, setView] = useState("today");
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [goals, setGoals] = useState([]);
  const [weeklyReport, setWeeklyReport] = useState("");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [insightBusy, setInsightBusy] = useState(false);
  const [lesson, setLesson] = useState(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [studyInput, setStudyInput] = useState("");
  const [studyBusy, setStudyBusy] = useState(false);
  const [focusSessions, setFocusSessions] = useState({});
  const [preset, setPreset] = useState(25);
  const [timerLeft, setTimerLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [step, setStep] = useState(0);
  const [nameDraft, setNameDraft] = useState("");
  const audioRef = useRef(null);
  const threadRef = useRef(null);
  const reduceMotion = useMemo(() => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches, []);

  useEffect(() => {
    let cancel = false;
    (async () => {
      const stored = readStorage();
      let next = stored;
      try {
        const res = await fetch(`/api/sync/${stored.userId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.exists) {
            next = {
              ...stored,
              history: sanitizeHistory(mergeHistory(stored.history, asObject(data.history)), HABIT_IDS),
              profile: {
                ...stored.profile,
                name: stored.profile.name || (data.name && data.name !== "User" ? data.name : ""),
              },
            };
          }
        }
      } catch {
        /* The app stays local when the server is offline. */
      }
      if (cancel) return;
      setUserId(next.userId);
      setHistory(next.history);
      setMoods(next.moods);
      setMessages(next.messages);
      setInsight(next.insight);
      setProfile(next.profile);
      setSceneId(next.sceneId);
      setVolume(next.volume);
      setFocusSessions(next.focusSessions);
      setLesson(next.lesson);
      setLoaded(true);
    })();
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const payload = { history, moods, messages, insight, profile, sceneId, volume, focusSessions, lesson };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* Ignore private-mode storage failures. */
    }
  }, [loaded, history, moods, messages, insight, profile, sceneId, volume, focusSessions, lesson]);

  useEffect(() => {
    if (!loaded) return undefined;
    const timer = setTimeout(() => {
      fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, name: profile.name || "User", history, seenMilestones: [] }),
      }).catch(() => {});
    }, 700);
    return () => clearTimeout(timer);
  }, [loaded, userId, profile.name, history]);

  useEffect(() => {
    if (!loaded) return;
    fetch(`/api/goals/${userId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setGoals(Array.isArray(data.goals) ? data.goals : []);
        if (data.weeklyReport) setWeeklyReport(data.weeklyReport);
      })
      .catch(() => {});
  }, [loaded, userId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = volume;
  }, [volume, sceneId]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !soundOn) return;
    audio.play().catch(() => setSoundOn(false));
  }, [sceneId, soundOn]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const id = setInterval(() => {
      setTimerLeft((value) => {
        if (value <= 1) {
          setTimerRunning(false);
          const key = localDateKey();
          setFocusSessions((sessions) => ({ ...sessions, [key]: (sessions[key] || 0) + 1 }));
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (view !== "coach") return;
    threadRef.current?.scrollIntoView({ block: "end" });
  }, [messages, sending, view]);

  useEffect(() => {
    document.querySelector(".sheet")?.scrollTo?.(0, 0);
    window.scrollTo(0, 0);
  }, [view]);

  useEffect(() => {
    if (!shareOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setShareOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shareOpen]);

  const today = localDateKey();
  const scene = SCENES.find((item) => item.id === sceneId) || SCENES[0];
  const todayHabits = history[today] || [];
  const score = scoreForIds(todayHabits, HABITS);
  const streak = computeStreak(history);
  const week = lastNDays(history, HABITS, 7);
  const rates = habitRates(HABITS, history, 7);
  const milestone = nextMilestone(streak, MILESTONES);
  const sessionsToday = focusSessions[today] || 0;

  const toggleHabit = (id) => {
    const current = history[today] || [];
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    setHistory({ ...history, [today]: next });
    if (!current.includes(id) && next.length === HABITS.length) {
      setCelebrate(true);
      window.setTimeout(() => setCelebrate(false), 3200);
    }
  };

  const toggleSound = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (soundOn) {
      audio.pause();
      setSoundOn(false);
      return;
    }
    try {
      await audio.play();
      setSoundOn(true);
    } catch {
      setSoundOn(false);
    }
  };

  const askCoach = async (text) => {
    const userMsg = text.trim();
    if (!userMsg || sending) return;
    const nextMessages = [...messages, { id: crypto.randomUUID(), role: "user", content: userMsg }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    const done = todayHabits.map((id) => HABITS.find((habit) => habit.id === id)?.label).filter(Boolean);
    const system = `You are Clarity, a calm mental-clarity coach. Sound like a knowledgeable friend, not a brand. Write 2 to 4 sentences. Use plain language for any mechanism you mention. The person's name is ${profile.name || "unknown"}. Today they finished: ${done.join(", ") || "nothing yet"}. Score: ${score}/100. Streak: ${streak} days. Mood today: ${moods[today] || "not logged"}.`;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system,
          userId,
          messages: nextMessages.slice(-8).map((item) => ({ role: item.role, content: item.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "chat failed");
      const reply = data.content?.map((part) => part.text || "").join("\n").trim();
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: reply || "I lost that reply. Ask me once more." }]);
    } catch {
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: "I can't reach the coach right now. Your habits are still saved on this device." }]);
    }
    setSending(false);
  };

  const generateInsight = async () => {
    setInsightBusy(true);
    const ranked = [...rates].sort((a, b) => b.value - a.value);
    const system = "You are Clarity, a calm coach. Write 3 sentences of prose: one pattern, one win, one specific suggestion. No bullets.";
    const prompt = `Last 7 days: ${week.map((day) => `${day.label} ${day.score}`).join(", ")}. Strongest: ${ranked[0].short} ${ranked[0].value}%. Quietest: ${ranked.at(-1).short} ${ranked.at(-1).value}%. Streak: ${streak}.`;
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system, userId, messages: [{ role: "user", content: prompt }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("insight failed");
      const text = data.content?.map((part) => part.text || "").join("\n").trim();
      setInsight({ text: text || "Not enough signal yet. Check in for a few more days.", date: today });
    } catch {
      setInsight({ text: "The weekly note needs the coach connection. Your chart is still here.", date: today });
    }
    setInsightBusy(false);
  };

  const teach = async (topic) => {
    const cleaned = topic.trim();
    if (!cleaned || studyBusy) return;
    setStudyInput("");
    setStudyBusy(true);
    const system = 'You are a patient tutor. Return only JSON: {"title":"...","steps":[{"board":"short notes","say":"one spoken sentence"}]}. Use 3 or 4 steps. No markdown fences.';
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ system, userId, messages: [{ role: "user", content: cleaned }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("study failed");
      const text = data.content?.map((part) => part.text || "").join("\n");
      const nextLesson = parseLesson(text) || { title: "Notes", steps: [{ board: "The tutor didn't answer. Try a smaller topic.", say: "" }] };
      setLesson(nextLesson);
      setLessonIndex(0);
    } catch {
      setLesson({ title: "Offline", steps: [{ board: "The tutor needs the coach connection. You can still use the timer.", say: "" }] });
      setLessonIndex(0);
    }
    setStudyBusy(false);
  };

  const choosePreset = (minutes) => {
    setPreset(minutes);
    if (!timerRunning) setTimerLeft(minutes * 60);
  };

  const share = async () => {
    const text = `${profile.name ? `${profile.name}'s` : "My"} Clarity score is ${score}/100, with a ${streak}-day streak.`;
    try {
      if (navigator.share) await navigator.share({ title: "Clarity", text });
      else await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
  };

  if (!loaded) return <div className="splash">Clarity</div>;

  if (!profile.onboarded) {
    return (
      <div className="welcome">
        <div className="stage-wash" style={{ background: SCENES[0].wash }} />
        {!reduceMotion && <video className="stage-video" autoPlay muted loop playsInline src={SCENES[0].video} />}
        <div className="welcome-scrim" />
        <div className="welcome-card">
          <div className="dots" aria-hidden="true">{[0, 1, 2].map((index) => <i key={index} className={index === step ? "on" : ""} />)}</div>
          {step === 0 && (
            <>
              <h1>A quieter way to take care of your mind.</h1>
              <p>Seven habits, one score, and a place to study.</p>
            </>
          )}
          {step === 1 && (
            <>
              <h1>Four habits keep the day alive.</h1>
              <p>A streak counts a finished day, and it waits while today is still open.</p>
            </>
          )}
          {step === 2 && (
            <>
              <h1>What should Clarity call you?</h1>
              <p>This stays on your device. You can leave it blank.</p>
              <input className="name-field" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} placeholder="Your name" aria-label="Your name" />
            </>
          )}
          <div className="row-actions" style={{ marginTop: 18 }}>
            {step < 2 ? (
              <button className="primary" onClick={() => setStep((value) => value + 1)}>Continue</button>
            ) : (
              <button className="primary" onClick={() => setProfile({ name: nameDraft.trim(), onboarded: true })}>Enter</button>
            )}
            <button className="ghost" onClick={() => setProfile({ name: nameDraft.trim(), onboarded: true })}>Skip</button>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = lesson?.steps?.[lessonIndex];

  return (
    <div className="app">
      <a className="skip" href="#content">Skip to content</a>
      <section className="stage" aria-label={`${scene.label} scene`}>
        <div className="stage-wash" style={{ background: scene.wash }} />
        {!reduceMotion && (
          <video className="stage-video" key={scene.id} autoPlay muted loop playsInline src={scene.video} />
        )}
        <div className="stage-scrim" />
        <div className="stage-copy">
          <div>
            <div className="wordmark">Clarity</div>
            <p className="scene-blurb">{scene.blurb}</p>
          </div>
          <div className="scenes" role="radiogroup" aria-label="Scenes">
            {SCENES.map((item) => (
              <button key={item.id} className="scene-chip" role="radio" aria-checked={item.id === scene.id} onClick={() => setSceneId(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="player">
            <button className="play" onClick={toggleSound} aria-label={soundOn ? "Pause sound" : "Play sound"}>
              {soundOn ? <Pause size={18} /> : <Play size={18} />}
            </button>
            <div>
              <div className="track-kicker">{scene.label}</div>
              <div className="track-title">{scene.track}</div>
            </div>
            <input className="volume" aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => setVolume(Number(event.target.value))} />
          </div>
        </div>
        <audio ref={audioRef} src={scene.audio} loop preload="none" />
      </section>

      <main className="sheet" id="content">
        <header className="sheet-head">
          <div>
            <div className="eyebrow">{greeting()}</div>
            <h1 className="headline">{profile.name || "Your day"}</h1>
            <p className="date-line">{new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</p>
          </div>
          <button className="icon-btn" onClick={() => { setCopied(false); setShareOpen(true); }} aria-label="Share score">
            <Share2 size={18} />
          </button>
        </header>

        <nav className="tabs" aria-label="Sections">
          {VIEWS.map((item) => (
            <button key={item.id} className="tab" aria-selected={view === item.id} onClick={() => setView(item.id)}>{item.label}</button>
          ))}
        </nav>

        {view === "today" && (
          <section>
            <div className="score-row">
              <ScoreRing score={score} />
              <div className="score-copy">
                <div className="streak"><Flame size={14} /> {streak} day streak</div>
                <p className="encourage">{encouragement(score)}</p>
                <p className="fine">{todayHabits.length} of 7 habits · 4 keeps the streak · {score} of 100</p>
              </div>
            </div>
            {celebrate && <div className="banner" role="status">All seven. That's a clear day.</div>}
            <h2 className="section-title">Today</h2>
            {HABITS.map((habit) => {
              const Icon = ICONS[habit.id] || Sparkles;
              const done = todayHabits.includes(habit.id);
              return (
                <button key={habit.id} className="habit" aria-pressed={done} onClick={() => toggleHabit(habit.id)}>
                  <span className="habit-icon"><Icon size={18} /></span>
                  <span>
                    <span className="habit-label">{habit.label}</span>
                    <span className="habit-science">{habit.science}</span>
                  </span>
                  <span className="check">{done && <Check size={14} strokeWidth={3} />}</span>
                </button>
              );
            })}

            <h2 className="section-title">Mood</h2>
            <div className="moods" role="group" aria-label="Mood">
              {MOODS.map((mood) => (
                <button key={mood.value} className="mood" aria-pressed={moods[today] === mood.value} onClick={() => setMoods({ ...moods, [today]: mood.value })}>
                  {mood.label}
                </button>
              ))}
            </div>

            {goals.length > 0 && (
              <>
                <h2 className="section-title">Coach's focus</h2>
                {goals.map((goal) => {
                  const habit = HABITS.find((item) => item.id === goal.habitId);
                  return (
                    <article key={goal.habitId} className="goal">
                      <strong>{habit?.label || goal.habitId}</strong>
                      <p>{goal.target}{goal.tip ? ` — ${goal.tip}` : ""}</p>
                    </article>
                  );
                })}
              </>
            )}
          </section>
        )}

        {view === "studio" && (
          <section className="studio-grid">
            <div>
              <h2 className="section-title">Focus</h2>
              <div className="clock" aria-live="polite">{formatClock(timerLeft)}</div>
              <p className="fine">{sessionsToday} finished {sessionsToday === 1 ? "session" : "sessions"} today</p>
              <div className="presets" aria-label="Timer length">
                {TIMER_PRESETS.map((minutes) => (
                  <button key={minutes} className="preset" aria-pressed={preset === minutes} onClick={() => choosePreset(minutes)}>{minutes} min</button>
                ))}
              </div>
              <div className="row-actions" style={{ marginTop: 14 }}>
                <button className="primary" onClick={() => { if (timerLeft === 0) setTimerLeft(preset * 60); setTimerRunning((running) => !running); }}>
                  {timerRunning ? "Pause" : timerLeft === 0 ? "Restart" : "Start"}
                </button>
                <button className="ghost" onClick={() => { setTimerRunning(false); setTimerLeft(preset * 60); }}>Reset</button>
              </div>
            </div>
            <div>
              <h2 className="section-title">Study</h2>
              <article className="board">
                <h3>{lesson?.title || "What do you want to learn?"}</h3>
                <pre>{currentStep?.board || "Ask for a topic. The notes will show up here, one step at a time."}</pre>
                {currentStep?.say && <p className="say">{currentStep.say}</p>}
              </article>
              {lesson?.steps?.length > 1 && (
                <div className="row-actions">
                  <button className="ghost" disabled={lessonIndex === 0} onClick={() => setLessonIndex((index) => Math.max(0, index - 1))}>Back</button>
                  <button className="ghost" disabled={lessonIndex >= lesson.steps.length - 1} onClick={() => setLessonIndex((index) => Math.min(lesson.steps.length - 1, index + 1))}>Next</button>
                  <span className="fine">Step {lessonIndex + 1} of {lesson.steps.length}</span>
                </div>
              )}
              <form className="study-ask" onSubmit={(event) => { event.preventDefault(); teach(studyInput); }}>
                <input value={studyInput} onChange={(event) => setStudyInput(event.target.value)} placeholder="Teach me how memory works" aria-label="Study topic" />
                <button className="send" type="submit" disabled={studyBusy || !studyInput.trim()} aria-label="Start lesson"><BookOpen size={18} /></button>
              </form>
            </div>
          </section>
        )}

        {view === "insights" && (
          <section>
            <h2 className="section-title">Milestones</h2>
            <div className="miles">
              {MILESTONES.map((item) => (
                <div key={item} className={streak >= item ? "mile earned" : "mile"}>
                  <strong>{item}</strong>
                  {streak >= item ? "Reached" : "Days"}
                </div>
              ))}
            </div>
            <p className="fine">{milestone ? `${milestone - streak} days to the next milestone.` : "Every milestone on the board is yours."}</p>
            <h2 className="section-title">Last 7 days</h2>
            <div className="week" role="img" aria-label={week.map((day) => `${day.label} ${day.score}`).join(", ")}>
              {week.map((day) => (
                <div key={day.key} className="bar-col">
                  <div className="bar-grow">
                    <div className={day.key === today ? "bar today" : "bar"} style={{ height: day.score === 0 ? "2px" : `${day.score}%` }} />
                  </div>
                  <div className="bar-label">{day.label}</div>
                </div>
              ))}
            </div>
            <h2 className="section-title">Habit consistency</h2>
            {rates.map((habit) => (
              <div key={habit.id} className="rate">
                <div className="rate-top"><span>{habit.label}</span><span>{habit.value}%</span></div>
                <div className="track"><div className="fill" style={{ width: `${habit.value}%` }} /></div>
              </div>
            ))}
            <h2 className="section-title">Weekly note</h2>
            <article className="panel">
              <p className="report">{insight?.text || weeklyReport || "A short read of your week will land here."}</p>
              <button className="primary" style={{ marginTop: 14 }} onClick={generateInsight} disabled={insightBusy}>
                {insightBusy ? "Writing…" : insight ? "Refresh note" : "Write my note"}
              </button>
            </article>
          </section>
        )}

        {view === "coach" && (
          <section>
            <div className="thread">
              {messages.length === 0 && (
                <div className="empty-coach">
                  <p className="encourage">Ask about sleep, focus, or the week you actually had.</p>
                  {COACH_PROMPTS.map((prompt) => (
                    <button key={prompt} className="prompt" onClick={() => askCoach(prompt)}>{prompt}</button>
                  ))}
                </div>
              )}
              {messages.map((message) => (
                <div key={message.id} className={`bubble ${message.role === "user" ? "user" : "assistant"}`}>{message.content}</div>
              ))}
              {sending && <div className="bubble assistant" aria-label="Coach is writing"><span className="typing"><i /><i /><i /></span></div>}
              <div ref={threadRef} />
            </div>
            <form className="composer" onSubmit={(event) => { event.preventDefault(); askCoach(input); }}>
              <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ask your coach" aria-label="Message" />
              <button className="send" type="submit" disabled={sending || !input.trim()} aria-label="Send"><Send size={16} /></button>
            </form>
          </section>
        )}
      </main>

      <nav className="dock" aria-label="Sections">
        {VIEWS.map((item) => {
          const Icon = item.id === "today" ? SunMedium : item.id === "studio" ? BookOpen : item.id === "insights" ? BarChart3 : MessageCircle;
          return (
            <button key={item.id} className="dock-btn" aria-current={view === item.id ? "page" : undefined} onClick={() => setView(item.id)}>
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {shareOpen && (
        <div className="overlay" onClick={() => setShareOpen(false)}>
          <div className="dialog-card" role="dialog" aria-labelledby="share-title" onClick={(event) => event.stopPropagation()}>
            <div className="eyebrow" id="share-title">Clarity · {scene.label}</div>
            <div className="share-score">{score}</div>
            <p className="encourage">{streak} day streak · {profile.name || "Today"}</p>
            <div className="row-actions" style={{ marginTop: 16 }}>
              <button className="primary" onClick={share}>{copied ? "Copied" : "Share score"}</button>
              <button className="ghost" onClick={() => setShareOpen(false)}><X size={16} /> Close</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
