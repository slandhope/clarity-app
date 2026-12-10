import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsukaLive2D from "./AsukaLive2D";

const wallpaper = require("./assets/wallpaper.png");
const API = process.env.EXPO_PUBLIC_API_URL || "";

const TABS = [
  { name: "Home", icon: "home" },
  { name: "Coach", icon: "message-circle" },
  { name: "Study", icon: "book-open" },
  { name: "Stats", icon: "bar-chart-2" },
  { name: "Premium", icon: "star" },
];

const SCENES = [
  { key: "night", label: "Night", tint: "rgba(10,10,26,0.45)" },
  { key: "sunset", label: "Sunset", tint: "rgba(120,40,60,0.35)" },
  { key: "study", label: "Study", tint: "rgba(20,40,30,0.4)" },
  { key: "clear", label: "Clear", tint: "rgba(0,0,0,0.15)" },
];

const HABITS = [
  { id: "sleep", label: "8 hours of sleep", color: "#a78bfa" },
  { id: "exercise", label: "30 min of movement", color: "#f472b6" },
  { id: "hydration", label: "2L of water", color: "#60a5fa" },
  { id: "meditation", label: "10 min mindfulness", color: "#34d399" },
  { id: "nutrition", label: "Whole foods meal", color: "#fb923c" },
  { id: "breathwork", label: "Stress reset", color: "#22d3ee" },
  { id: "screens", label: "No screens 1hr before bed", color: "#facc15" },
];

const todayKey = () => new Date().toISOString().split("T")[0];

export default function App() {
  const [tab, setTab] = useState("Home");
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState(null);
  const [tint, setTint] = useState(SCENES[0].tint);
  const [care, setCare] = useState({ energy: 70, happy: 80 });
  const [history, setHistory] = useState({});
  const [messages, setMessages] = useState([]);
  const [coachInput, setCoachInput] = useState("");
  const [studyTopic, setStudyTopic] = useState("");
  const [board, setBoard] = useState("Type a topic and I'll teach it on the board, step by step.");

  useEffect(() => {
    AsyncStorage.getItem("clarity-data")
      .then((raw) => {
        if (!raw) return;
        const data = JSON.parse(raw);
        setHistory(data.history || {});
        setMessages(data.messages || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.setItem("clarity-data", JSON.stringify({ history, messages })).catch(() => {});
  }, [history, messages]);

  const today = todayKey();
  const todayHabits = history[today] || [];
  const score = Math.round((todayHabits.length / HABITS.length) * 100);

  const sendHome = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || busy) return;
    setInput("");
    setBusy(true);
    setReply("…");
    try {
      if (!API) throw new Error("offline");
      const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: "You are Asuka, Clarity's companion. One or two warm sentences. Never preachy.",
          messages: [{ role: "user", content: msg }],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("chat failed");
      setReply(data.content?.map((part) => part.text || "").join("\n") || "I'm here.");
    } catch {
      setReply("I'm here. Type to me, or open Room to change the light.");
    }
    setBusy(false);
  };

  const sendCoach = async () => {
    const msg = coachInput.trim();
    if (!msg || busy) return;
    const next = [...messages, { role: "user", content: msg }];
    setMessages(next);
    setCoachInput("");
    setBusy(true);
    try {
      if (!API) throw new Error("offline");
      const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: `You are Clarity, a warm science-grounded coach. 2-4 sentences. Score today: ${score}/100.`,
          messages: next.slice(-8),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error("chat failed");
      const text = data.content?.map((part) => part.text || "").join("\n") || "Try that again in a moment.";
      setMessages((current) => [...current, { role: "assistant", content: text }]);
    } catch {
      setMessages((current) => [...current, { role: "assistant", content: "I'm having trouble connecting right now. Try again in a moment?" }]);
    }
    setBusy(false);
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>
        <Image source={wallpaper} style={StyleSheet.absoluteFill} resizeMode="cover" />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.28)" }]} pointerEvents="none" />

        {tab === "Home" && (
          <View style={styles.fill}>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} pointerEvents="none" />
            <AsukaLive2D />
            <SafeAreaView style={styles.fill} edges={["top"]} pointerEvents="box-none">
              <Pressable style={styles.gear} onPress={() => setPanel("settings")}>
                <Feather name="settings" size={18} color="#fff" />
              </Pressable>
              <View style={styles.side} pointerEvents="box-none">
                {[
                  ["talk", "mic", "Talk"],
                  ["room", "image", "Room"],
                  ["care", "heart", "Care"],
                  ["shop", "shopping-bag", "Shop"],
                ].map(([key, icon, label]) => (
                  <Pressable key={key} style={styles.chip} onPress={() => setPanel(key)}>
                    <Feather name={icon} size={18} color="#fff" />
                    <Text style={styles.chipLabel}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </SafeAreaView>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.bottom} pointerEvents="box-none">
              {!!reply && (
                <View style={styles.bubble}>
                  <Text style={styles.bubbleText}>{reply}</Text>
                </View>
              )}
              <View style={styles.inputRow}>
                <TextInput
                  style={styles.input}
                  value={input}
                  onChangeText={setInput}
                  placeholder="talk, or try: tutor mode on"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  onSubmitEditing={() => sendHome()}
                />
                <Pressable style={styles.sendBtn} onPress={() => sendHome()}>
                  <Feather name="arrow-up" size={20} color="#fff" />
                </Pressable>
              </View>
            </KeyboardAvoidingView>
          </View>
        )}

        {tab !== "Home" && (
          <SafeAreaView style={styles.page} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 130 }}>
              {tab === "Coach" && (
                <View>
                  <Text style={styles.screenTitle}>Coach</Text>
                  <Text style={styles.screenSub}>Science-grounded, never preachy</Text>
                  {messages.length === 0 && <Text style={styles.screenSub}>Ask me anything about your mental clarity.</Text>}
                  {messages.map((message, index) => (
                    <View key={index} style={[styles.msg, message.role === "user" ? styles.msgUser : styles.msgBot]}>
                      <Text style={message.role === "user" ? styles.msgUserText : styles.msgBotText}>{message.content}</Text>
                    </View>
                  ))}
                  <View style={styles.inputRow}>
                    <TextInput style={styles.input} value={coachInput} onChangeText={setCoachInput} placeholder="Ask your coach..." placeholderTextColor="rgba(255,255,255,0.4)" onSubmitEditing={sendCoach} />
                    <Pressable style={styles.sendBtn} onPress={sendCoach}><Feather name="arrow-up" size={20} color="#fff" /></Pressable>
                  </View>
                </View>
              )}
              {tab === "Study" && (
                <View>
                  <Text style={styles.kicker}>STUDY WITH ASUKA</Text>
                  <View style={styles.board}>
                    <Text style={styles.boardText}>{board}</Text>
                  </View>
                  <View style={styles.inputRow}>
                    <TextInput style={styles.input} value={studyTopic} onChangeText={setStudyTopic} placeholder="teach me…" placeholderTextColor="rgba(255,255,255,0.4)" />
                    <Pressable style={styles.sendBtn} onPress={() => setBoard(studyTopic.trim() ? `Lesson: ${studyTopic.trim()}\n\nWe'll take this one step at a time.` : board)}>
                      <Feather name="arrow-up" size={20} color="#fff" />
                    </Pressable>
                  </View>
                </View>
              )}
              {tab === "Stats" && (
                <View>
                  <Text style={styles.kicker}>TODAY'S SCORE</Text>
                  <Text style={styles.score}>{score}</Text>
                  {HABITS.map((habit) => {
                    const done = todayHabits.includes(habit.id);
                    return (
                      <Pressable
                        key={habit.id}
                        onPress={() => {
                          const current = history[today] || [];
                          const next = current.includes(habit.id) ? current.filter((id) => id !== habit.id) : [...current, habit.id];
                          setHistory({ ...history, [today]: next });
                        }}
                        style={[styles.habit, done && { borderColor: "rgba(255,255,255,0.35)" }]}
                      >
                        <Text style={{ color: done ? "#fff" : "rgba(255,255,255,0.75)", flex: 1 }}>{habit.label}</Text>
                        <View style={[styles.dot, { backgroundColor: done ? habit.color : "transparent" }]} />
                      </Pressable>
                    );
                  })}
                </View>
              )}
              {tab === "Premium" && (
                <View style={styles.board}>
                  <Text style={styles.screenTitle}>Clarity Pro</Text>
                  <Text style={styles.boardText}>Unlimited streak freezes, every scene, and the full coach. This is the same Premium tab as before.</Text>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        )}

        <View style={styles.tabContainer}>
          <BlurView intensity={40} tint="light" style={styles.tabWrap}>
            <View style={styles.tabInner}>
              {TABS.map((item) => {
                const focused = tab === item.name;
                return (
                  <Pressable key={item.name} style={styles.ftab} onPress={() => setTab(item.name)}>
                    {focused && <View style={styles.activeBlob} />}
                    <Feather name={item.icon} size={20} color={focused ? "#fff" : "rgba(0,0,0,0.55)"} />
                    <Text style={[styles.ftabLabel, { color: focused ? "#fff" : "rgba(0,0,0,0.5)", fontWeight: focused ? "600" : "400" }]}>{item.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          </BlurView>
        </View>

        <Modal visible={!!panel} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
          <View style={styles.sheetWrap}>
            <View style={styles.sheet}>
              <View style={styles.sheetHead}>
                <Text style={styles.sheetTitle}>{panel === "talk" ? "Talk" : panel === "room" ? "Room & Scenes" : panel === "care" ? "Care" : panel === "settings" ? "Settings" : "Shop"}</Text>
                <Pressable onPress={() => setPanel(null)}><Feather name="x" size={22} color="#aaa" /></Pressable>
              </View>
              {panel === "talk" && <Text style={styles.sheetText}>Type to her in the bar below. She answers in the bubble.</Text>}
              {panel === "room" && (
                <View style={styles.sceneRow}>
                  {SCENES.map((scene) => (
                    <Pressable key={scene.key} style={[styles.scene, tint === scene.tint && styles.sceneOn]} onPress={() => setTint(scene.tint)}>
                      <Text style={styles.sceneText}>{scene.label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
              {panel === "care" && (
                <View>
                  <Text style={styles.sheetText}>Energy · {care.energy}%</Text>
                  <View style={styles.barTrack}><View style={[styles.barFill, { width: `${care.energy}%` }]} /></View>
                  <Text style={[styles.sheetText, { marginTop: 12 }]}>Happiness · {care.happy}%</Text>
                  <View style={styles.barTrack}><View style={[styles.barFill, { width: `${care.happy}%` }]} /></View>
                  <View style={styles.careBtns}>
                    <Pressable style={styles.careBtn} onPress={() => setCare((c) => ({ ...c, energy: Math.min(100, c.energy + 15) }))}><Text style={styles.careBtnText}>Feed</Text></Pressable>
                    <Pressable style={styles.careBtn} onPress={() => setCare((c) => ({ ...c, happy: Math.min(100, c.happy + 15) }))}><Text style={styles.careBtnText}>Pet</Text></Pressable>
                  </View>
                </View>
              )}
              {panel === "shop" && <Text style={styles.sheetText}>Outfits, room items, and voice packs will live here.</Text>}
              {panel === "settings" && <Text style={styles.sheetText}>The companion, wallpaper, and tabs stay on this device. Coach replies need the API.</Text>}
            </View>
          </View>
        </Modal>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a1a" },
  fill: { flex: 1 },
  page: { flex: 1 },
  gear: { position: "absolute", top: 8, right: 16, width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.4)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  side: { position: "absolute", left: 12, top: 90, gap: 12 },
  chip: { width: 54, alignItems: "center", backgroundColor: "rgba(0,0,0,0.4)", borderRadius: 14, paddingVertical: 9, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  chipLabel: { color: "#fff", fontSize: 10, marginTop: 3 },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0, paddingBottom: 110, paddingHorizontal: 16 },
  bubble: { backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 10 },
  bubbleText: { color: "#fff", fontSize: 15, lineHeight: 22 },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(20,20,30,0.85)", borderRadius: 26, paddingLeft: 18, paddingRight: 6, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", marginTop: 12 },
  input: { flex: 1, color: "#fff", fontSize: 15, paddingVertical: 8 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: "#7f5af0", alignItems: "center", justifyContent: "center", marginLeft: 6 },
  tabContainer: { position: "absolute", bottom: 30, left: "5%", right: "5%" },
  tabWrap: { borderRadius: 50, overflow: "hidden" },
  tabInner: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 4, backgroundColor: "rgba(255,255,255,0.55)" },
  ftab: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 40, gap: 2 },
  activeBlob: { position: "absolute", top: 0, left: 4, right: 4, bottom: 0, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.25)", borderWidth: 0.5, borderColor: "rgba(255,255,255,0.6)" },
  ftabLabel: { fontSize: 10, letterSpacing: 0.2 },
  screenTitle: { color: "#fff", fontSize: 28, fontWeight: "700" },
  screenSub: { color: "rgba(255,255,255,0.7)", marginTop: 6, marginBottom: 12 },
  kicker: { color: "rgba(255,255,255,0.7)", letterSpacing: 2, fontSize: 12, marginBottom: 8 },
  score: { color: "#fff", fontSize: 72, fontWeight: "200", marginBottom: 12 },
  habit: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(0,0,0,0.35)", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", padding: 14, marginBottom: 8 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.4)" },
  board: { backgroundColor: "rgba(20,52,43,0.88)", borderWidth: 8, borderColor: "#6b4b2f", borderRadius: 8, padding: 18, minHeight: 180 },
  boardText: { color: "#eafff5", fontSize: 16, lineHeight: 24 },
  msg: { maxWidth: "86%", borderRadius: 16, padding: 12, marginBottom: 8 },
  msgUser: { alignSelf: "flex-end", backgroundColor: "#fff" },
  msgBot: { alignSelf: "flex-start", backgroundColor: "rgba(0,0,0,0.45)" },
  msgUserText: { color: "#000" },
  msgBotText: { color: "#fff" },
  sheetWrap: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  sheet: { backgroundColor: "#16161f", borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 22, paddingBottom: 40 },
  sheetHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sheetTitle: { color: "#fff", fontSize: 20, fontWeight: "800" },
  sheetText: { color: "#b8b8c8", fontSize: 14, lineHeight: 21 },
  sceneRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  scene: { paddingHorizontal: 18, paddingVertical: 12, borderRadius: 12, backgroundColor: "#22222e" },
  sceneOn: { borderColor: "#7f5af0", borderWidth: 1, backgroundColor: "rgba(127,90,240,0.2)" },
  sceneText: { color: "#fff", fontWeight: "600" },
  barTrack: { height: 10, backgroundColor: "#22222e", borderRadius: 6, overflow: "hidden", marginTop: 6 },
  barFill: { height: "100%", backgroundColor: "#7f5af0" },
  careBtns: { flexDirection: "row", gap: 12, marginTop: 16 },
  careBtn: { flex: 1, backgroundColor: "#22222e", borderRadius: 14, paddingVertical: 14, alignItems: "center" },
  careBtnText: { color: "#fff", fontWeight: "700" },
});
