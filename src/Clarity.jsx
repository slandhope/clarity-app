import React, { useState, useEffect, useRef } from "react";
import { Flame, Check, Sparkles, TrendingUp, MessageCircle, Share2, X, Send, Moon, Droplets, Dumbbell, Brain, Apple, Wind, Smartphone, ChevronRight } from "lucide-react";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

const HABITS = [
  { id: "sleep", label: "8 hours of sleep", icon: Moon, color: "#a78bfa", science: "Sleep consolidates memory and clears metabolic waste from the brain via the glymphatic system." },
  { id: "exercise", label: "30 min of movement", icon: Dumbbell, color: "#f472b6", science: "Exercise boosts BDNF, a protein that supports neuron growth and cognitive function." },
  { id: "hydration", label: "2L of water", icon: Droplets, color: "#60a5fa", science: "Even mild dehydration (1-2%) impairs attention, memory, and mood." },
  { id: "meditation", label: "10 min mindfulness", icon: Brain, color: "#34d399", science: "Just 10 minutes daily strengthens prefrontal cortex activity linked to focus." },
  { id: "nutrition", label: "Whole foods meal", icon: Apple, color: "#fb923c", science: "Omega-3s, leafy greens, and berries measurably support cognitive performance." },
  { id: "breathwork", label: "Stress reset (breathwork)", icon: Wind, color: "#22d3ee", science: "Slow breathing activates the vagus nerve, downregulating cortisol in minutes." },
  { id: "screens", label: "No screens 1hr before bed", icon: Smartphone, color: "#facc15", science: "Blue light suppresses melatonin by up to 50%, delaying sleep onset." },
];

const todayKey = () => new Date().toISOString().split("T")[0];
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

export default function Clarity() {
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState({}); // { "2026-04-09": ["sleep", "exercise"] }
  const [view, setView] = useState("today"); // today | dashboard | chat
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [weeklyInsight, setWeeklyInsight] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const chatEndRef = useRef(null);

  // Load persisted data
  useEffect(() => {
    try {
      const raw = localStorage.getItem("clarity-data");
      if (raw) {
        const data = JSON.parse(raw);
        setHistory(data.history || {});
        setMessages(data.messages || []);
        setWeeklyInsight(data.weeklyInsight || null);
      }
    } catch (e) {}
    setLoaded(true);
  }, []);

  // Persist data
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("clarity-data", JSON.stringify({ history, messages, weeklyInsight }));
    } catch (e) {}
  }, [history, messages, weeklyInsight, loaded]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen]);

  const today = todayKey();
  const todayHabits = history[today] || [];
  const score = Math.round((todayHabits.length / HABITS.length) * 100);

  // Calculate streak
  const streak = (() => {
    let s = 0;
    const d = new Date();
    while (true) {
      const key = d.toISOString().split("T")[0];
      if ((history[key] || []).length >= Math.ceil(HABITS.length / 2)) {
        s++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return s;
  })();

  const toggleHabit = (id) => {
    const current = history[today] || [];
    const next = current.includes(id) ? current.filter((h) => h !== id) : [...current, id];
    setHistory({ ...history, [today]: next });
    if (!current.includes(id) && next.length === HABITS.length) {
      setCelebrating(true);
      setTimeout(() => setCelebrating(false), 2500);
    }
  };

  // Last 7 days data
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().split("T")[0];
    const done = (history[key] || []).length;
    return {
      day: d.toLocaleDateString("en", { weekday: "short" }),
      score: Math.round((done / HABITS.length) * 100),
    };
  });

  // Per-habit completion last 7 days
  const habitStats = HABITS.map((h) => {
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      if ((history[key] || []).includes(h.id)) done++;
    }
    return { name: h.label.split(" ")[0], value: Math.round((done / 7) * 100), color: h.color };
  });

  const callClaude = async (userMsg, systemContext) => {
    const recentHistory = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system: systemContext,
        messages: [...recentHistory, { role: "user", content: userMsg }],
      }),
    });
    const data = await res.json();
    return data.content?.map((c) => c.text || "").join("\n") || "";
  };

  const sendMessage = async () => {
    if (!input.trim() || sending) return;
    const userMsg = input.trim();
    setInput("");
    setMessages((m) => [...m, { role: "user", content: userMsg }]);
    setSending(true);
    try {
      const completedToday = todayHabits.map((id) => HABITS.find((h) => h.id === id)?.label).join(", ") || "none yet";
      const system = `You are Clarity, a warm, science-grounded mental clarity coach. You're the knowledgeable friend who happens to know neuroscience — never preachy, never generic wellness fluff. Be concise (2-4 sentences usually), specific, and cite mechanisms when relevant (BDNF, cortisol, glymphatic system, etc.) but in plain language. Today the user has completed: ${completedToday}. Their current streak is ${streak} days. Their score today is ${score}/100. Be encouraging but honest.`;
      const reply = await callClaude(userMsg, system);
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", content: "I'm having trouble connecting right now. Try again in a moment?" }]);
    }
    setSending(false);
  };

  const generateWeeklyInsight = async () => {
    setSending(true);
    try {
      const weekData = last7.map((d) => `${d.day}: ${d.score}/100`).join(", ");
      const topHabits = habitStats.sort((a, b) => b.value - a.value);
      const system = "You are Clarity, a warm, science-grounded mental clarity coach. Give a 3-4 sentence personalized insight based on the user's week. Highlight one pattern, one win, one suggestion. Reference the science briefly. No bullet points, flowing prose.";
      const prompt = `My last 7 days: ${weekData}. Strongest habit: ${topHabits[0].name} (${topHabits[0].value}%). Weakest: ${topHabits[topHabits.length - 1].name} (${topHabits[topHabits.length - 1].value}%). Current streak: ${streak} days.`;
      const reply = await callClaude(prompt, system);
      setWeeklyInsight({ text: reply, date: today });
    } catch (e) {
      setWeeklyInsight({ text: "Couldn't generate insight right now. Try again later.", date: today });
    }
    setSending(false);
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-white/40 text-sm tracking-widest">CLARITY</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-sans relative overflow-hidden" style={{ fontFamily: "'Inter', -apple-system, sans-serif" }}>
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 w-[400px] h-[400px] bg-emerald-500/5 rounded-full blur-[100px]" />
      </div>

      {/* Celebration overlay */}
      {celebrating && (
        <div className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center">
          <div className="animate-ping absolute w-96 h-96 rounded-full bg-emerald-400/20" />
          <div className="text-6xl animate-bounce">✨</div>
        </div>
      )}

      <div className="relative max-w-md mx-auto px-6 py-8 pb-32">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <div className="text-[10px] tracking-[0.3em] text-white/40 font-light">MENTAL CLARITY</div>
            <h1 className="text-2xl font-light tracking-tight mt-1" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>Clarity</h1>
          </div>
          <button onClick={() => setShareOpen(true)} className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 transition">
            <Share2 size={16} className="text-white/60" />
          </button>
        </header>

        {/* Score + Streak hero */}
        <div className="relative mb-8">
          <div className="relative rounded-3xl bg-gradient-to-br from-white/5 to-white/[0.02] border border-white/10 p-8 backdrop-blur-sm overflow-hidden">
            <div className="absolute -top-20 -right-20 w-60 h-60 rounded-full bg-gradient-to-br from-purple-500/20 to-transparent blur-2xl" />
            <div className="relative">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <div className="text-[10px] tracking-[0.25em] text-white/40 mb-2">TODAY'S SCORE</div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-7xl font-extralight tabular-nums" style={{ fontFamily: "'Fraunces', serif" }}>{score}</span>
                    <span className="text-xl text-white/30 font-light">/100</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 rounded-full px-3 py-1.5">
                  <Flame size={14} className="text-orange-400" />
                  <span className="text-sm font-medium text-orange-300 tabular-nums">{streak}</span>
                </div>
              </div>
              {/* Score bar */}
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-400 via-pink-400 to-emerald-400 transition-all duration-700 ease-out"
                  style={{ width: `${score}%` }}
                />
              </div>
              <div className="mt-3 text-xs text-white/40">
                {score === 100 ? "Perfect day. Your brain thanks you." : score >= 70 ? "Strong day. Keep the momentum." : score >= 40 ? "Making progress. One more habit?" : "Start small. Pick one thing."}
              </div>
            </div>
          </div>
        </div>

        {/* View tabs */}
        <div className="flex gap-1 p-1 bg-white/5 rounded-full mb-6 border border-white/5">
          {[
            { id: "today", label: "Today" },
            { id: "dashboard", label: "Progress" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`flex-1 py-2 rounded-full text-xs tracking-wide transition-all ${view === t.id ? "bg-white text-black font-medium" : "text-white/50"}`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {view === "today" && (
          <div className="space-y-2 animate-in fade-in duration-500">
            {HABITS.map((h, i) => {
              const done = todayHabits.includes(h.id);
              const Icon = h.icon;
              return (
                <button
                  key={h.id}
                  onClick={() => toggleHabit(h.id)}
                  className={`w-full group relative rounded-2xl border p-4 flex items-center gap-4 transition-all duration-300 ${
                    done ? "bg-white/[0.06] border-white/20" : "bg-white/[0.02] border-white/5 hover:border-white/10"
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all"
                    style={{ backgroundColor: done ? h.color + "25" : "rgba(255,255,255,0.03)" }}
                  >
                    <Icon size={18} style={{ color: done ? h.color : "rgba(255,255,255,0.4)" }} />
                  </div>
                  <div className="flex-1 text-left">
                    <div className={`text-sm transition-all ${done ? "text-white" : "text-white/70"}`}>{h.label}</div>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                      done ? "border-transparent scale-100" : "border-white/20 scale-90"
                    }`}
                    style={{ backgroundColor: done ? h.color : "transparent" }}
                  >
                    {done && <Check size={14} className="text-black" strokeWidth={3} />}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {view === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-500">
            {/* 7-day trend */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-[10px] tracking-[0.25em] text-white/40">LAST 7 DAYS</div>
                  <div className="text-lg font-light mt-1" style={{ fontFamily: "'Fraunces', serif" }}>Clarity trend</div>
                </div>
                <TrendingUp size={16} className="text-white/30" />
              </div>
              <div className="h-32">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={last7}>
                    <XAxis dataKey="day" stroke="rgba(255,255,255,0.3)" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis hide domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ background: "#18181b", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, fontSize: 12 }}
                      labelStyle={{ color: "rgba(255,255,255,0.6)" }}
                    />
                    <Line type="monotone" dataKey="score" stroke="url(#grad)" strokeWidth={2.5} dot={{ fill: "#a78bfa", r: 3 }} />
                    <defs>
                      <linearGradient id="grad" x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#a78bfa" />
                        <stop offset="50%" stopColor="#f472b6" />
                        <stop offset="100%" stopColor="#34d399" />
                      </linearGradient>
                    </defs>
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Per-habit */}
            <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-5">
              <div className="text-[10px] tracking-[0.25em] text-white/40 mb-4">HABIT CONSISTENCY</div>
              <div className="space-y-3">
                {habitStats.map((h) => (
                  <div key={h.name}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-white/70 capitalize">{h.name}</span>
                      <span className="text-white/40 tabular-nums">{h.value}%</span>
                    </div>
                    <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${h.value}%`, backgroundColor: h.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Weekly insight */}
            <div className="rounded-2xl bg-gradient-to-br from-purple-500/10 to-pink-500/5 border border-purple-500/20 p-5">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-purple-300" />
                <div className="text-[10px] tracking-[0.25em] text-purple-200/80">WEEKLY INSIGHT</div>
              </div>
              {weeklyInsight ? (
                <p className="text-sm text-white/80 leading-relaxed font-light">{weeklyInsight.text}</p>
              ) : (
                <button
                  onClick={generateWeeklyInsight}
                  disabled={sending}
                  className="text-sm text-purple-200 hover:text-white flex items-center gap-1.5 transition"
                >
                  {sending ? "Analyzing your week..." : "Generate my insight"}
                  {!sending && <ChevronRight size={14} />}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Chat FAB */}
      <button
        onClick={() => setChatOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-2xl shadow-purple-500/30 hover:scale-105 transition z-30"
      >
        <MessageCircle size={22} className="text-white" />
      </button>

      {/* Chat overlay */}
      {chatOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center animate-in fade-in duration-200">
          <div className="w-full max-w-md h-[85vh] sm:h-[600px] sm:rounded-3xl rounded-t-3xl bg-[#111118] border-t sm:border border-white/10 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-white/5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                  <Sparkles size={14} className="text-white" />
                </div>
                <div>
                  <div className="text-sm font-medium">Clarity Coach</div>
                  <div className="text-[10px] text-white/40">Science-grounded, never preachy</div>
                </div>
              </div>
              <button onClick={() => setChatOpen(false)} className="w-8 h-8 rounded-full hover:bg-white/5 flex items-center justify-center">
                <X size={16} className="text-white/60" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-8">
                  <div className="text-sm text-white/50 mb-4">Ask me anything about your mental clarity.</div>
                  <div className="flex flex-col gap-2">
                    {["Why is sleep so important for focus?", "I'm feeling foggy — what should I do?", "Explain the science behind my streak"].map((q) => (
                      <button
                        key={q}
                        onClick={() => setInput(q)}
                        className="text-xs text-left px-3 py-2 rounded-xl bg-white/5 border border-white/5 text-white/70 hover:bg-white/10 transition"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === "user" ? "bg-white text-black" : "bg-white/5 border border-white/5 text-white/90"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {sending && (
                <div className="flex justify-start">
                  <div className="bg-white/5 border border-white/5 rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="w-1.5 h-1.5 rounded-full bg-white/40 animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <div className="p-4 border-t border-white/5 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask your coach..."
                className="flex-1 bg-white/5 border border-white/10 rounded-full px-4 py-2.5 text-sm placeholder-white/30 focus:outline-none focus:border-white/20"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || sending}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center disabled:opacity-30 transition"
              >
                <Send size={15} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share overlay */}
      {shareOpen && (
        <div className="fixed inset-0 z-40 bg-black/70 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in duration-200" onClick={() => setShareOpen(false)}>
          <div className="w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
            <div className="relative rounded-3xl bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 p-8 text-center overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.2),transparent_50%)]" />
              <div className="relative">
                <div className="text-[10px] tracking-[0.3em] text-white/80 mb-2">CLARITY</div>
                <div className="text-7xl font-extralight text-white mb-1" style={{ fontFamily: "'Fraunces', serif" }}>{score}</div>
                <div className="text-sm text-white/80 mb-6">mental clarity score</div>
                <div className="flex items-center justify-center gap-2 bg-black/20 rounded-full py-2 px-4 inline-flex">
                  <Flame size={16} className="text-white" />
                  <span className="text-white font-medium">{streak} day streak</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                const text = `My Clarity score today: ${score}/100 🧠 ${streak} day streak 🔥`;
                if (navigator.share) navigator.share({ text }).catch(() => {});
                else navigator.clipboard?.writeText(text);
                setShareOpen(false);
              }}
              className="w-full mt-4 py-3 rounded-full bg-white text-black font-medium text-sm"
            >
              Share my score
            </button>
            <button onClick={() => setShareOpen(false)} className="w-full mt-2 py-3 text-white/60 text-sm">Close</button>
          </div>
        </div>
      )}

      <link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@300;400&family=Inter:wght@300;400;500&display=swap" rel="stylesheet" />
    </div>
  );
}
