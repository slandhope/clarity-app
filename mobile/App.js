import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { Fraunces_300Light } from "@expo-google-fonts/fraunces";
import { Inter_300Light, Inter_400Regular, Inter_500Medium } from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Polyline } from "react-native-svg";

const HABITS = [
  { id: "sleep", label: "8 hours of sleep", short: "Sleep", icon: "moon", color: "#a78bfa" },
  { id: "exercise", label: "30 min of movement", short: "Exercise", icon: "barbell", color: "#f472b6" },
  { id: "hydration", label: "2L of water", short: "Hydration", icon: "water", color: "#60a5fa" },
  { id: "meditation", label: "10 min mindfulness", short: "Mindfulness", icon: "leaf", color: "#34d399" },
  { id: "nutrition", label: "Whole foods meal", short: "Nutrition", icon: "nutrition", color: "#fb923c" },
  { id: "breathwork", label: "Stress reset (breathwork)", short: "Breathwork", icon: "cloud", color: "#22d3ee" },
  { id: "screens", label: "No screens 1hr before bed", short: "Screens", icon: "phone-portrait", color: "#facc15" },
];

const PROMPTS = [
  "Why is sleep so important for focus?",
  "I'm feeling foggy — what should I do?",
  "Explain the science behind my streak",
];

const API = process.env.EXPO_PUBLIC_API_URL || "";
const todayKey = () => new Date().toISOString().split("T")[0];

function scoreLine(score) {
  if (score === 100) return "Perfect day. Your brain thanks you.";
  if (score >= 70) return "Strong day. Keep the momentum.";
  if (score >= 40) return "Making progress. One more habit?";
  return "Start small. Pick one thing.";
}

function Trend({ data }) {
  const w = 280;
  const h = 110;
  const max = 100;
  const points = data.map((item, index) => {
    const x = data.length === 1 ? w / 2 : (index / (data.length - 1)) * w;
    const y = h - (item.score / max) * (h - 16) - 8;
    return `${x},${y}`;
  }).join(" ");
  return (
    <View>
      <Svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`}>
        <Polyline points={points} fill="none" stroke="#a78bfa" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((item, index) => {
          const x = data.length === 1 ? w / 2 : (index / (data.length - 1)) * w;
          const y = h - (item.score / max) * (h - 16) - 8;
          return <Circle key={item.day + index} cx={x} cy={y} r="3" fill="#a78bfa" />;
        })}
      </Svg>
      <View style={styles.trendDays}>
        {data.map((item) => <Text key={item.day + item.score} style={styles.trendDay}>{item.day}</Text>)}
      </View>
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({ Fraunces_300Light, Inter_300Light, Inter_400Regular, Inter_500Medium });
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState({});
  const [view, setView] = useState("today");
  const [chatOpen, setChatOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [weeklyInsight, setWeeklyInsight] = useState(null);
  const [celebrating, setCelebrating] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem("clarity-data")
      .then((raw) => {
        if (!raw) return;
        const data = JSON.parse(raw);
        setHistory(data.history || {});
        setMessages(data.messages || []);
        setWeeklyInsight(data.weeklyInsight || null);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem("clarity-data", JSON.stringify({ history, messages, weeklyInsight })).catch(() => {});
  }, [history, messages, weeklyInsight, loaded]);

  const today = todayKey();
  const todayHabits = history[today] || [];
  const score = Math.round((todayHabits.length / HABITS.length) * 100);
  const streak = (() => {
    let count = 0;
    const cursor = new Date();
    while (count < 4000) {
      const key = cursor.toISOString().split("T")[0];
      if ((history[key] || []).length >= Math.ceil(HABITS.length / 2)) {
        count += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else break;
    }
    return count;
  })();

  const last7 = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    const key = date.toISOString().split("T")[0];
    const done = (history[key] || []).length;
    return { day: date.toLocaleDateString("en", { weekday: "short" }), score: Math.round((done / HABITS.length) * 100) };
  });

  const habitStats = HABITS.map((habit) => {
    let done = 0;
    for (let i = 0; i < 7; i += 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const key = date.toISOString().split("T")[0];
      if ((history[key] || []).includes(habit.id)) done += 1;
    }
    return { name: habit.short, value: Math.round((done / 7) * 100), color: habit.color };
  });

  const toggleHabit = (id) => {
    const current = history[today] || [];
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    setHistory({ ...history, [today]: next });
    if (!current.includes(id) && next.length === HABITS.length) {
      setCelebrating(true);
      setTimeout(() => setCelebrating(false), 2500);
    }
  };

  const sendMessage = async (text) => {
    const userMsg = (text ?? input).trim();
    if (!userMsg || sending) return;
    const nextMessages = [...messages, { role: "user", content: userMsg }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    const completed = todayHabits.map((id) => HABITS.find((habit) => habit.id === id)?.label).join(", ") || "none yet";
    try {
      if (!API) throw new Error("no api");
      const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: `You are Clarity, a warm, science-grounded mental clarity coach. Be concise (2-4 sentences). Today the user has completed: ${completed}. Their current streak is ${streak} days. Their score today is ${score}/100.`,
          messages: nextMessages.slice(-8),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("chat failed");
      const reply = data.content?.map((part) => part.text || "").join("\n") || "";
      setMessages((current) => [...current, { role: "assistant", content: reply || "I'm having trouble connecting right now. Try again in a moment?" }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", content: "I'm having trouble connecting right now. Try again in a moment?" }]);
    }
    setSending(false);
  };

  const generateWeeklyInsight = async () => {
    setSending(true);
    try {
      if (!API) throw new Error("no api");
      const ranked = [...habitStats].sort((a, b) => b.value - a.value);
      const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: "You are Clarity, a warm, science-grounded mental clarity coach. Give a 3-4 sentence personalized insight. No bullet points.",
          messages: [{ role: "user", content: `My last 7 days: ${last7.map((day) => `${day.day}: ${day.score}/100`).join(", ")}. Strongest habit: ${ranked[0].name} (${ranked[0].value}%). Weakest: ${ranked.at(-1).name} (${ranked.at(-1).value}%). Current streak: ${streak} days.` }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("insight failed");
      const reply = data.content?.map((part) => part.text || "").join("\n") || "Couldn't generate insight right now. Try again later.";
      setWeeklyInsight({ text: reply, date: today });
    } catch {
      setWeeklyInsight({ text: "Couldn't generate insight right now. Try again later.", date: today });
    }
    setSending(false);
  };

  if (!loaded || !fontsLoaded) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashWord}>CLARITY</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.root}>
        <View style={styles.glowPurple} />
        <View style={styles.glowBlue} />
        <ScrollView contentContainerStyle={styles.page}>
          <View style={styles.header}>
            <View>
              <Text style={styles.kicker}>MENTAL CLARITY</Text>
              <Text style={styles.title}>Clarity</Text>
            </View>
            <Pressable style={styles.iconBtn} onPress={() => setShareOpen(true)}>
              <Ionicons name="share-outline" size={16} color="rgba(255,255,255,0.6)" />
            </Pressable>
          </View>

          <View style={styles.hero}>
            <View style={styles.heroGlow} />
            <View style={styles.heroTop}>
              <View>
                <Text style={styles.kicker}>TODAY'S SCORE</Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.score}>{score}</Text>
                  <Text style={styles.scoreOf}>/100</Text>
                </View>
              </View>
              <View style={styles.streak}>
                <Ionicons name="flame" size={14} color="#fb923c" />
                <Text style={styles.streakText}>{streak}</Text>
              </View>
            </View>
            <View style={styles.track}>
              <LinearGradient colors={["#c084fc", "#f472b6", "#34d399"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.fill, { width: `${score}%` }]} />
            </View>
            <Text style={styles.hint}>{scoreLine(score)}</Text>
          </View>

          <View style={styles.tabs}>
            {[{ id: "today", label: "Today" }, { id: "dashboard", label: "Progress" }].map((tab) => (
              <Pressable key={tab.id} onPress={() => setView(tab.id)} style={[styles.tab, view === tab.id && styles.tabOn]}>
                <Text style={[styles.tabText, view === tab.id && styles.tabTextOn]}>{tab.label}</Text>
              </Pressable>
            ))}
          </View>

          {view === "today" && HABITS.map((habit) => {
            const done = todayHabits.includes(habit.id);
            return (
              <Pressable key={habit.id} onPress={() => toggleHabit(habit.id)} style={[styles.habit, done ? styles.habitOn : styles.habitOff]}>
                <View style={[styles.habitIcon, { backgroundColor: done ? habit.color + "40" : "rgba(255,255,255,0.03)" }]}>
                  <Ionicons name={habit.icon} size={18} color={done ? habit.color : "rgba(255,255,255,0.4)"} />
                </View>
                <Text style={[styles.habitLabel, { color: done ? "#fff" : "rgba(255,255,255,0.7)" }]}>{habit.label}</Text>
                <View style={[styles.check, { backgroundColor: done ? habit.color : "transparent", borderColor: done ? "transparent" : "rgba(255,255,255,0.2)" }]}>
                  {done && <Ionicons name="checkmark" size={14} color="#000" />}
                </View>
              </Pressable>
            );
          })}

          {view === "dashboard" && (
            <View style={{ gap: 16 }}>
              <View style={styles.panel}>
                <View style={styles.panelHead}>
                  <View>
                    <Text style={styles.kicker}>LAST 7 DAYS</Text>
                    <Text style={styles.panelTitle}>Clarity trend</Text>
                  </View>
                  <Ionicons name="trending-up" size={16} color="rgba(255,255,255,0.3)" />
                </View>
                <Trend data={last7} />
              </View>
              <View style={styles.panel}>
                <Text style={[styles.kicker, { marginBottom: 14 }]}>HABIT CONSISTENCY</Text>
                {habitStats.map((habit) => (
                  <View key={habit.name} style={{ marginBottom: 12 }}>
                    <View style={styles.rateTop}>
                      <Text style={styles.rateName}>{habit.name}</Text>
                      <Text style={styles.rateValue}>{habit.value}%</Text>
                    </View>
                    <View style={styles.miniTrack}>
                      <View style={[styles.miniFill, { width: `${habit.value}%`, backgroundColor: habit.color }]} />
                    </View>
                  </View>
                ))}
              </View>
              <View style={styles.insight}>
                <View style={styles.insightHead}>
                  <Ionicons name="sparkles" size={14} color="#d8b4fe" />
                  <Text style={styles.insightKicker}>WEEKLY INSIGHT</Text>
                </View>
                {weeklyInsight ? <Text style={styles.insightText}>{weeklyInsight.text}</Text> : (
                  <Pressable onPress={generateWeeklyInsight} disabled={sending}>
                    <Text style={styles.insightBtn}>{sending ? "Analyzing your week..." : "Generate my insight  ›"}</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}
        </ScrollView>

        {celebrating && (
          <View pointerEvents="none" style={styles.celebrate}>
            <Text style={{ fontSize: 64 }}>✨</Text>
          </View>
        )}

        <Pressable style={styles.fab} onPress={() => setChatOpen(true)}>
          <LinearGradient colors={["#a855f7", "#ec4899"]} style={styles.fabFill}>
            <Ionicons name="chatbubble" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>

        <Modal visible={chatOpen} animationType="slide" transparent onRequestClose={() => setChatOpen(false)}>
          <View style={styles.modalBg}>
            <View style={styles.sheet}>
              <View style={styles.sheetHead}>
                <View style={styles.coachRow}>
                  <LinearGradient colors={["#a855f7", "#ec4899"]} style={styles.coachMark}>
                    <Ionicons name="sparkles" size={14} color="#fff" />
                  </LinearGradient>
                  <View>
                    <Text style={styles.coachName}>Clarity Coach</Text>
                    <Text style={styles.coachSub}>Science-grounded, never preachy</Text>
                  </View>
                </View>
                <Pressable onPress={() => setChatOpen(false)} style={styles.iconBtn}>
                  <Ionicons name="close" size={16} color="rgba(255,255,255,0.6)" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={{ padding: 16, gap: 10 }}>
                {messages.length === 0 && (
                  <View>
                    <Text style={styles.emptyChat}>Ask me anything about your mental clarity.</Text>
                    {PROMPTS.map((prompt) => (
                      <Pressable key={prompt} onPress={() => sendMessage(prompt)} style={styles.prompt}>
                        <Text style={styles.promptText}>{prompt}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
                {messages.map((message, index) => (
                  <View key={`${message.role}-${index}`} style={[styles.bubble, message.role === "user" ? styles.userBubble : styles.botBubble]}>
                    <Text style={message.role === "user" ? styles.userText : styles.botText}>{message.content}</Text>
                  </View>
                ))}
              </ScrollView>
              <View style={styles.composer}>
                <TextInput value={input} onChangeText={setInput} placeholder="Ask your coach..." placeholderTextColor="rgba(255,255,255,0.3)" style={styles.chatInput} onSubmitEditing={() => sendMessage()} />
                <Pressable onPress={() => sendMessage()} disabled={!input.trim() || sending}>
                  <LinearGradient colors={["#a855f7", "#ec4899"]} style={[styles.send, (!input.trim() || sending) && { opacity: 0.3 }]}>
                    <Ionicons name="send" size={15} color="#fff" />
                  </LinearGradient>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={shareOpen} transparent animationType="fade" onRequestClose={() => setShareOpen(false)}>
          <Pressable style={styles.shareBg} onPress={() => setShareOpen(false)}>
            <Pressable style={{ width: "100%" }} onPress={() => {}}>
              <LinearGradient colors={["#9333ea", "#ec4899", "#fb923c"]} style={styles.shareCard}>
                <Text style={styles.shareKicker}>CLARITY</Text>
                <Text style={styles.shareScore}>{score}</Text>
                <Text style={styles.shareLabel}>mental clarity score</Text>
                <View style={styles.shareStreak}>
                  <Ionicons name="flame" size={16} color="#fff" />
                  <Text style={styles.shareStreakText}>{streak} day streak</Text>
                </View>
              </LinearGradient>
              <Pressable
                style={styles.shareBtn}
                onPress={() => {
                  Share.share({ message: `My Clarity score today: ${score}/100 🧠 ${streak} day streak 🔥` });
                  setShareOpen(false);
                }}
              >
                <Text style={styles.shareBtnText}>Share my score</Text>
              </Pressable>
              <Pressable onPress={() => setShareOpen(false)}><Text style={styles.close}>Close</Text></Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a0f" },
  splash: { flex: 1, backgroundColor: "#0a0a0f", alignItems: "center", justifyContent: "center" },
  splashWord: { color: "rgba(255,255,255,0.4)", letterSpacing: 6, fontSize: 13 },
  glowPurple: { position: "absolute", top: -80, left: 40, width: 280, height: 280, borderRadius: 140, backgroundColor: "rgba(168,85,247,0.16)" },
  glowBlue: { position: "absolute", bottom: 40, right: -20, width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(59,130,246,0.14)" },
  page: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 120 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 28 },
  kicker: { color: "rgba(255,255,255,0.4)", fontSize: 10, letterSpacing: 3, fontFamily: "Inter_300Light" },
  title: { color: "#fff", fontSize: 28, marginTop: 4, fontFamily: "Fraunces_300Light" },
  iconBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  hero: { borderRadius: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", backgroundColor: "rgba(255,255,255,0.04)", padding: 28, marginBottom: 22, overflow: "hidden" },
  heroGlow: { position: "absolute", top: -70, right: -70, width: 180, height: 180, borderRadius: 90, backgroundColor: "rgba(168,85,247,0.22)" },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 },
  scoreRow: { flexDirection: "row", alignItems: "flex-end" },
  score: { color: "#fff", fontSize: 72, lineHeight: 76, fontFamily: "Fraunces_300Light" },
  scoreOf: { color: "rgba(255,255,255,0.3)", fontSize: 20, marginBottom: 10, fontFamily: "Inter_300Light" },
  streak: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(249,115,22,0.1)", borderWidth: 1, borderColor: "rgba(249,115,22,0.2)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  streakText: { color: "#fdba74", fontFamily: "Inter_500Medium" },
  track: { height: 4, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.05)", overflow: "hidden" },
  fill: { height: "100%" },
  hint: { color: "rgba(255,255,255,0.4)", fontSize: 12, marginTop: 12, fontFamily: "Inter_300Light" },
  tabs: { flexDirection: "row", padding: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", marginBottom: 14 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 999, alignItems: "center" },
  tabOn: { backgroundColor: "#fff" },
  tabText: { color: "rgba(255,255,255,0.5)", fontSize: 12, letterSpacing: 0.4, fontFamily: "Inter_400Regular" },
  tabTextOn: { color: "#000", fontFamily: "Inter_500Medium" },
  habit: { borderRadius: 18, borderWidth: 1, padding: 16, flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 8 },
  habitOn: { backgroundColor: "rgba(255,255,255,0.06)", borderColor: "rgba(255,255,255,0.2)" },
  habitOff: { backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.05)" },
  habitIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  habitLabel: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  panel: { borderRadius: 18, backgroundColor: "rgba(255,255,255,0.03)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", padding: 18 },
  panelHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  panelTitle: { color: "#fff", fontSize: 20, marginTop: 4, fontFamily: "Fraunces_300Light" },
  trendDays: { flexDirection: "row", justifyContent: "space-between" },
  trendDay: { color: "rgba(255,255,255,0.3)", fontSize: 10, fontFamily: "Inter_400Regular" },
  rateTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  rateName: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Inter_400Regular" },
  rateValue: { color: "rgba(255,255,255,0.4)", fontSize: 12, fontFamily: "Inter_400Regular" },
  miniTrack: { height: 6, borderRadius: 99, backgroundColor: "rgba(255,255,255,0.05)", overflow: "hidden" },
  miniFill: { height: "100%", borderRadius: 99 },
  insight: { borderRadius: 18, padding: 18, backgroundColor: "rgba(168,85,247,0.12)", borderWidth: 1, borderColor: "rgba(168,85,247,0.28)" },
  insightHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  insightKicker: { color: "rgba(233,213,255,0.8)", fontSize: 10, letterSpacing: 2, fontFamily: "Inter_400Regular" },
  insightText: { color: "rgba(255,255,255,0.8)", fontSize: 14, lineHeight: 22, fontFamily: "Inter_300Light" },
  insightBtn: { color: "#e9d5ff", fontSize: 14, fontFamily: "Inter_400Regular" },
  celebrate: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  fab: { position: "absolute", right: 24, bottom: 28, width: 56, height: 56, borderRadius: 28, overflow: "hidden" },
  fabFill: { flex: 1, alignItems: "center", justifyContent: "center" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  sheet: { height: "85%", backgroundColor: "#111118", borderTopLeftRadius: 28, borderTopRightRadius: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  sheetHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.05)" },
  coachRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  coachMark: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  coachName: { color: "#fff", fontSize: 14, fontFamily: "Inter_500Medium" },
  coachSub: { color: "rgba(255,255,255,0.4)", fontSize: 10, fontFamily: "Inter_400Regular" },
  emptyChat: { color: "rgba(255,255,255,0.5)", textAlign: "center", marginVertical: 16, fontFamily: "Inter_400Regular" },
  prompt: { backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)", borderRadius: 14, padding: 12, marginBottom: 8 },
  promptText: { color: "rgba(255,255,255,0.7)", fontSize: 12, fontFamily: "Inter_400Regular" },
  bubble: { maxWidth: "85%", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#fff" },
  botBubble: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.05)" },
  userText: { color: "#000", fontSize: 14, lineHeight: 20, fontFamily: "Inter_400Regular" },
  botText: { color: "rgba(255,255,255,0.9)", fontSize: 14, lineHeight: 20, fontFamily: "Inter_400Regular" },
  composer: { flexDirection: "row", gap: 8, padding: 16, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)" },
  chatInput: { flex: 1, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, color: "#fff", fontFamily: "Inter_400Regular" },
  send: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  shareBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", padding: 24 },
  shareCard: { borderRadius: 28, padding: 32, alignItems: "center" },
  shareKicker: { color: "rgba(255,255,255,0.8)", letterSpacing: 3, fontSize: 10, fontFamily: "Inter_400Regular" },
  shareScore: { color: "#fff", fontSize: 84, lineHeight: 90, fontFamily: "Fraunces_300Light" },
  shareLabel: { color: "rgba(255,255,255,0.8)", marginBottom: 18, fontFamily: "Inter_400Regular" },
  shareStreak: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(0,0,0,0.2)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  shareStreakText: { color: "#fff", fontFamily: "Inter_500Medium" },
  shareBtn: { marginTop: 16, backgroundColor: "#fff", borderRadius: 999, paddingVertical: 14, alignItems: "center" },
  shareBtnText: { color: "#000", fontFamily: "Inter_500Medium" },
  close: { color: "rgba(255,255,255,0.6)", textAlign: "center", paddingVertical: 14, fontFamily: "Inter_400Regular" },
});
