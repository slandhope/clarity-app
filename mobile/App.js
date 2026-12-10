import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";
import StudyScreen from "./src/StudyScreen";
import WaifuStage from "./src/WaifuStage";

const localWallpaper = require("./assets/wallpaper.png");
const API = process.env.EXPO_PUBLIC_API_URL || "";
const { width } = Dimensions.get("window");

const TABS = [
  { name: "Home", icon: "home" },
  { name: "Coach", icon: "message-circle" },
  { name: "Study", icon: "book-open" },
  { name: "Stats", icon: "bar-chart-2" },
  { name: "Premium", icon: "star" },
];

const WALLPAPERS = [
  { id: "none", name: "None", source: null },
  { id: "default", name: "Clarity", source: localWallpaper },
  { id: "mountain", name: "Mountain", source: { uri: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800" }, thumb: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=200" },
  { id: "ocean", name: "Ocean", source: { uri: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=800" }, thumb: "https://images.unsplash.com/photo-1505118380757-91f5f5632de0?w=200" },
  { id: "forest", name: "Forest", pro: true, source: { uri: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800" }, thumb: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=200" },
  { id: "aurora", name: "Aurora", pro: true, source: { uri: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=800" }, thumb: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=200" },
  { id: "desert", name: "Desert", pro: true, source: { uri: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=800" }, thumb: "https://images.unsplash.com/photo-1509316785289-025f5b846b35?w=200" },
];

const QUICK_PROMPTS = [
  "Why is sleep so important for focus?",
  "I'm feeling foggy — what should I do?",
  "Explain the science behind my streak",
];

const PLANS = [
  { id: "annual", name: "Annual", price: "$69.99/yr", sub: "$5.83/month — best value", badge: "Save 40%" },
  { id: "monthly", name: "Monthly", price: "$9.99/mo", sub: "Billed monthly", badge: null },
];

const FEATURES = [
  { icon: "chart-line", text: "Deep Dive Analytics & Progress Dashboard", desc: "Compare metrics across days, weeks, and months." },
  { icon: "robot", text: "Unlimited AI Coach Messages & Weekly Insights", desc: null },
  { icon: "snowflake", text: "Unlimited Streak Freezes", desc: "Never lose your streak again." },
  { icon: "brain", text: "9 Additional Science-Backed Habits", desc: null },
  { icon: "file-export", text: "Export Data as CSV / JSON", desc: null },
  { icon: "headset", text: "Priority Support", desc: null },
];

const SLIDES = [
  { emoji: "🧠", title: "Welcome to Clarity", subtitle: "Your daily mental clarity coach.", desc: "Track 7 science-backed habits every day and see your clarity score improve over time." },
  { emoji: "🔥", title: "Build your streak", subtitle: "Consistency is everything.", desc: "Check in daily to build your streak. Miss a day and your logo gets sad. Hit milestones and celebrate." },
  { emoji: "✨", title: "Meet your AI coach", subtitle: "Science-grounded, never preachy.", desc: "Complete your habits to unlock your personal AI coach. Ask it anything about your mental clarity." },
];

function Glass({ children, style, borderRadius = 20 }) {
  return (
    <View style={[{ borderRadius, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.15)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" }, style]}>
      {children}
    </View>
  );
}

function dayKey(offset = 0) {
  const date = new Date();
  date.setDate(date.getDate() - offset);
  return date.toISOString().split("T")[0];
}

function scoreOf(ids) {
  return Math.round(((ids || []).length / 7) * 100);
}

function streakOf(history) {
  let streak = 0;
  for (let i = 0; i < 365; i += 1) {
    if ((history[dayKey(i)] || []).length >= 4) streak += 1;
    else break;
  }
  return streak;
}

function WellnessWave({ data, color, height = 120 }) {
  const chartWidth = width - 80;
  const max = Math.max(...data, 100);
  if (!data || data.length < 2) return null;
  const points = data.map((value, index) => ({
    x: (index / (data.length - 1)) * chartWidth,
    y: height - (value / max) * height + 10,
  }));
  let d = `M 0,${height + 20} L 0,${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    d += ` Q ${(curr.x + next.x) / 2},${curr.y} ${next.x},${next.y}`;
  }
  d += ` L ${chartWidth},${height + 20} L 0,${height + 20} Z`;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg height={height + 40} width={chartWidth}>
        <Defs>
          <SvgGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0.4" />
            <Stop offset="100%" stopColor={color} stopOpacity="0" />
          </SvgGradient>
        </Defs>
        <Path d={d} fill={`url(#grad-${color})`} stroke={color} strokeWidth="3" strokeLinecap="round" />
      </Svg>
    </View>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [slide, setSlide] = useState(0);
  const [tab, setTab] = useState("Home");
  const [settings, setSettings] = useState(false);
  const [wallpaperId, setWallpaperId] = useState("default");
  const [history, setHistory] = useState({});
  const [name, setName] = useState("there");

  useEffect(() => {
    (async () => {
      const [done, wall, raw, storedName] = await Promise.all([
        AsyncStorage.getItem("onboarding-done"),
        AsyncStorage.getItem("wallpaper-id"),
        AsyncStorage.getItem("clarity-data"),
        AsyncStorage.getItem("user-name"),
      ]);
      setOnboarded(done === "yes");
      if (wall) setWallpaperId(wall);
      if (raw) {
        try { setHistory(JSON.parse(raw).history || {}); } catch {}
      }
      if (storedName) setName(storedName);
      setReady(true);
    })();
  }, []);

  const wallpaper = WALLPAPERS.find((item) => item.id === wallpaperId) || WALLPAPERS[1];

  if (!ready) return <View style={{ flex: 1, backgroundColor: "#0a0a1a" }} />;

  if (!onboarded) {
    const current = SLIDES[slide];
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SafeAreaView style={styles.onboard}>
          <View style={styles.slide}>
            <Text style={styles.slideEmoji}>{current.emoji}</Text>
            <Text style={styles.slideTitle}>{current.title}</Text>
            <Text style={styles.slideSub}>{current.subtitle}</Text>
            <Text style={styles.slideDesc}>{current.desc}</Text>
          </View>
          <View style={styles.dots}>
            {SLIDES.map((_, index) => <View key={index} style={index === slide ? styles.dotActive : styles.dot} />)}
          </View>
          <View style={styles.bottomBtns}>
            <Pressable
              onPress={async () => {
                if (slide < SLIDES.length - 1) setSlide(slide + 1);
                else {
                  await AsyncStorage.setItem("onboarding-done", "yes");
                  setOnboarded(true);
                }
              }}
              style={styles.nextBtn}
            >
              <LinearGradient colors={["#6c5ce7", "#f472b6"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.nextBtnGradient}>
                <Text style={styles.nextBtnText}>{slide < SLIDES.length - 1 ? "Next →" : "Get started →"}</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>
        {wallpaper.source ? <Image source={wallpaper.source} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)" }]} pointerEvents="none" />
        {tab === "Home" && !settings && (
          <WaifuStage wallpaperSource={wallpaper.source} onSettingsPress={() => setSettings(true)} />
        )}
        {tab === "Coach" && !settings && <CoachScreen name={name} history={history} />}
        {tab === "Study" && !settings && <StudyScreen />}
        {tab === "Stats" && !settings && <StatsScreen history={history} />}
        {tab === "Premium" && !settings && <PremiumScreen />}
        {settings && (
          <SettingsScreen
            name={name}
            wallpaperId={wallpaperId}
            onBack={() => setSettings(false)}
            onName={async (next) => {
              setName(next);
              await AsyncStorage.setItem("user-name", next);
            }}
            onWallpaper={async (id) => {
              setWallpaperId(id);
              await AsyncStorage.setItem("wallpaper-id", id);
            }}
          />
        )}
        {!settings && (
          <View style={styles.tabContainer}>
            <View style={styles.tabWrap}>
              <View style={styles.tabInner}>
                {TABS.map((item) => {
                  const focused = tab === item.name;
                  return (
                    <TouchableOpacity key={item.name} style={styles.ftab} activeOpacity={1} onPress={() => setTab(item.name)}>
                      {focused && <View style={styles.activeBlob} />}
                      <Feather name={item.icon} size={20} color={focused ? "#fff" : "rgba(0,0,0,0.55)"} />
                      <Text style={[styles.ftabLabel, { color: focused ? "#fff" : "rgba(0,0,0,0.5)", fontWeight: focused ? "600" : "400" }]}>{item.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </View>
    </SafeAreaProvider>
  );
}

function CoachScreen({ name, history }) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const scrollRef = useRef(null);
  const todayScore = scoreOf(history[dayKey()] || []);
  const streak = streakOf(history);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardWillShow", () => setKeyboard(true));
    const hide = Keyboard.addListener("keyboardWillHide", () => setKeyboard(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const date = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  async function sendMessage(text) {
    const msg = (text || input).trim();
    if (!msg || loading) return;
    setInput("");
    const next = [...messages, { role: "user", content: msg }];
    setMessages(next);
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    try {
      if (!API) throw new Error("offline");
      const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system: `You are Clarity Coach. Science-grounded, never preachy, max 150 words. Streak ${streak} days. Today's score ${todayScore}/100.`,
          messages: next.slice(-6),
        }),
      });
      const json = await res.json();
      const reply = json.content?.[0]?.text || "I'm here to help with your mental clarity journey!";
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I'm having trouble connecting. Try again!" }]);
    }
    setLoading(false);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }

  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={coach.header}>
            <View>
              <Text style={coach.dateText}>{date}</Text>
              <Text style={coach.greeting}>{greeting}, ✨</Text>
            </View>
            <Glass style={coach.profilePill} borderRadius={30}>
              <View style={coach.profilePillInner}>
                <View style={coach.avatarCircle}><Feather name="user" size={14} color="#fff" /></View>
                <Text style={coach.profileName}>{name}</Text>
                <Feather name="edit-2" size={13} color="rgba(255,255,255,0.7)" />
              </View>
            </Glass>
          </View>
          <View style={coach.divider} />
          <ScrollView ref={scrollRef} style={{ flex: 1 }} contentContainerStyle={coach.messagesContent} keyboardShouldPersistTaps="handled">
            <View style={coach.coachRow}>
              <LinearGradient colors={["#7c3aed", "#a855f7"]} style={coach.coachAvatar}><Text style={coach.coachAvatarIcon}>✦</Text></LinearGradient>
              <View>
                <Text style={coach.coachName}>Clarity Coach</Text>
                <Text style={coach.coachSub}>Science-grounded, never preachy</Text>
              </View>
            </View>
            <View style={coach.insightWrap}>
              <Glass borderRadius={16}>
                <TouchableOpacity onPress={() => sendMessage("Analyze my habit data and give me a personalized weekly insight.")} style={coach.insightInner}>
                  <Text style={coach.insightLabel}>✦  WEEKLY INSIGHT</Text>
                  <Text style={coach.insightCta}>Generate my insight →</Text>
                </TouchableOpacity>
              </Glass>
              <Glass borderRadius={16} style={{ marginTop: 10 }}>
                <TouchableOpacity onPress={() => sendMessage("Analyze my data and generate my personalized daily goals for today.")} style={coach.insightInner}>
                  <Text style={coach.insightLabel}>🎯  DAILY AI GOALS</Text>
                  <Text style={coach.insightCta}>Generate my goals for today →</Text>
                </TouchableOpacity>
              </Glass>
            </View>
            {messages.length === 0 && (
              <View style={coach.emptyState}>
                <Text style={coach.emptyText}>Ask me anything about your mental clarity.</Text>
                <View style={coach.quickPrompts}>
                  {QUICK_PROMPTS.map((prompt) => (
                    <TouchableOpacity key={prompt} onPress={() => sendMessage(prompt)}>
                      <Glass borderRadius={30}><Text style={coach.promptText}>{prompt}</Text></Glass>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
            <View style={coach.messages}>
              {messages.map((message, index) => (
                <View key={index} style={[coach.msgRow, message.role === "user" ? coach.msgRowUser : coach.msgRowAssistant]}>
                  {message.role === "assistant" && (
                    <LinearGradient colors={["#7c3aed", "#a855f7"]} style={coach.msgAvatar}><Text style={{ fontSize: 10, color: "#fff" }}>✦</Text></LinearGradient>
                  )}
                  <Glass style={coach.msgBubble} borderRadius={18}><Text style={coach.msgText}>{message.content}</Text></Glass>
                </View>
              ))}
              {loading && (
                <View style={[coach.msgRow, coach.msgRowAssistant]}>
                  <LinearGradient colors={["#7c3aed", "#a855f7"]} style={coach.msgAvatar}><Text style={{ fontSize: 10, color: "#fff" }}>✦</Text></LinearGradient>
                  <Glass style={coach.msgBubble} borderRadius={18}><ActivityIndicator color="#fff" size="small" /></Glass>
                </View>
              )}
            </View>
          </ScrollView>
          <View style={[coach.inputContainer, { paddingBottom: keyboard ? 12 : 65 + insets.bottom }]}>
            <Glass style={coach.inputBox} borderRadius={30}>
              <TextInput style={coach.input} placeholder="Ask your coach..." placeholderTextColor="rgba(255,255,255,0.4)" value={input} onChangeText={setInput} onSubmitEditing={() => sendMessage()} returnKeyType="send" />
              <TouchableOpacity onPress={() => sendMessage()} style={[coach.sendBtn, { backgroundColor: "#7f5af0" }]}>
                <Feather name="send" size={16} color="#fff" />
              </TouchableOpacity>
            </Glass>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function StatsScreen({ history }) {
  const streak = streakOf(history);
  const chartData = Array.from({ length: 7 }, (_, index) => scoreOf(history[dayKey(6 - index)] || []));
  const thisWeek = Array.from({ length: 7 }, (_, index) => (history[dayKey(index)] || []).length).reduce((a, b) => a + b, 0);
  const lastWeek = Array.from({ length: 7 }, (_, index) => (history[dayKey(index + 7)] || []).length).reduce((a, b) => a + b, 0);
  const weekChange = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : 0;
  const date = new Date().toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long" });
  const statList = [
    { label: "Current Streak", val: String(streak), unit: "DAYS", tw: thisWeek + "/49", lw: lastWeek + "/49" },
    { label: "Steps Today", val: "0", unit: "STEPS", tw: "—", lw: "—" },
    { label: "Sleep Last Night", val: "0.0", unit: "HRS", tw: "—", lw: "—" },
    { label: "Habits This Week", val: String(thisWeek), unit: "/ 49", tw: (weekChange >= 0 ? "+" : "") + weekChange + "%", lw: lastWeek + "/49" },
    { label: "Today Completion", val: String((history[dayKey()] || []).length), unit: "DONE", tw: (history[dayKey()] || []).length ? "Active" : "—", lw: "—" },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView contentContainerStyle={stats.content} showsVerticalScrollIndicator={false}>
          <View style={stats.header}>
            <Text style={stats.dateText}>{date}</Text>
            <Text style={stats.pageTitle}>CLARITY STATS</Text>
          </View>
          <Glass style={stats.trendsCard} borderRadius={35}>
            <View style={stats.cardHeader}>
              <Text style={stats.cardLabel}>Wellness Trends</Text>
              <Feather name="chevron-right" size={18} color="rgba(255,255,255,0.4)" />
            </View>
            <View style={stats.chartArea}>
              <WellnessWave data={chartData} color="#f6ad55" />
              <WellnessWave data={chartData.map((value) => value * 50)} color="#f687b3" />
            </View>
            <View style={stats.daysRow}>
              {["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((day) => <Text key={day} style={stats.dayText}>{day}</Text>)}
            </View>
          </Glass>
          <View style={stats.sectionHeader}><Text style={stats.sectionTitle}>Awards</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={stats.awardsScroll}>
            <View style={stats.awardItem}><MaterialCommunityIcons name="medal" size={32} color={streak >= 7 ? "#FFD700" : "rgba(255,255,255,0.2)"} /><Text style={stats.awardLabel}>7-Day Streak</Text></View>
            <View style={stats.awardItem}><MaterialCommunityIcons name="fire" size={32} color={streak >= 30 ? "#ff3b30" : "rgba(255,255,255,0.2)"} /><Text style={stats.awardLabel}>30-Day Streak</Text></View>
            <View style={stats.awardItem}><MaterialCommunityIcons name="weather-sunset" size={32} color="rgba(255,255,255,0.2)" /><Text style={stats.awardLabel}>5K Steps</Text></View>
          </ScrollView>
          <Glass style={stats.statsContainer} borderRadius={30}>
            <View style={stats.tableHeader}>
              <Text style={[stats.headerText, { flex: 2 }]}>STATS</Text>
              <Text style={[stats.headerText, { flex: 1, textAlign: "right" }]}>THIS WEEK</Text>
              <Text style={[stats.headerText, { flex: 1, textAlign: "right" }]}>LAST WEEK</Text>
            </View>
            <View style={stats.divider} />
            {statList.map((item, index) => (
              <View key={item.label}>
                <View style={stats.statRow}>
                  <View style={{ flex: 2 }}>
                    <Text style={stats.statLabel}>{item.label}</Text>
                    <View style={stats.valGroup}><Text style={stats.statVal}>{item.val}</Text><Text style={stats.statUnit}>{item.unit}</Text></View>
                  </View>
                  <Text style={stats.trendText}>{item.tw}</Text>
                  <Text style={stats.trendText}>{item.lw}</Text>
                </View>
                {index < statList.length - 1 && <View style={stats.divider} />}
              </View>
            ))}
          </Glass>
          <View style={{ height: 120 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function PremiumScreen() {
  const [selectedPlan, setSelectedPlan] = useState("annual");
  return (
    <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.5)" }}>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView contentContainerStyle={premium.content} showsVerticalScrollIndicator={false}>
          <View style={premium.hero}>
            <LinearGradient colors={["#f6ad55", "#ed8936"]} style={premium.crownCircle}>
              <MaterialCommunityIcons name="crown" size={36} color="#fff" />
            </LinearGradient>
            <Text style={premium.heroTitle}>Clarity Pro</Text>
            <Text style={premium.heroSub}>Unlock your full mental clarity potential</Text>
            <View style={premium.trialBadge}><Text style={premium.trialText}>✦ 7-day free trial</Text></View>
          </View>
          <Text style={premium.sectionTitle}>EVERYTHING IN PRO</Text>
          <Glass borderRadius={28}>
            {FEATURES.map((feature, index) => (
              <View key={feature.text}>
                <View style={premium.featureRow}>
                  <View style={premium.featureIcon}><MaterialCommunityIcons name={feature.icon} size={20} color="#f6ad55" /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={premium.featureText}>{feature.text}</Text>
                    {feature.desc ? <Text style={premium.featureDesc}>{feature.desc}</Text> : null}
                  </View>
                  <MaterialCommunityIcons name="check-circle" size={20} color="#48bb78" />
                </View>
                {index < FEATURES.length - 1 && <View style={premium.divider} />}
              </View>
            ))}
          </Glass>
          <Text style={premium.sectionTitle}>CHOOSE YOUR PLAN</Text>
          {PLANS.map((plan) => (
            <TouchableOpacity key={plan.id} onPress={() => setSelectedPlan(plan.id)} activeOpacity={0.9}>
              <Glass style={[premium.planCard, selectedPlan === plan.id && premium.selectedPlan]} borderRadius={24}>
                <View style={premium.planInfo}>
                  <Text style={premium.planName}>{plan.name}</Text>
                  <Text style={premium.planSub}>{plan.sub}</Text>
                </View>
                <View style={premium.planPriceGroup}>
                  <Text style={premium.planPrice}>{plan.price}</Text>
                  {plan.badge ? <View style={premium.saveBadge}><Text style={premium.saveBadgeText}>{plan.badge}</Text></View> : null}
                </View>
                {selectedPlan === plan.id && <View style={premium.selectedDot} />}
              </Glass>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={premium.ctaWrapper}
            activeOpacity={0.8}
            onPress={() => Alert.alert("👑 Clarity Pro", "In-app purchases are coming soon! You'll be able to subscribe to Clarity Pro directly in the app.\n\nStay tuned!", [{ text: "Got it!" }])}
          >
            <LinearGradient colors={["#f6ad55", "#ed8936"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={premium.ctaBtn}>
              <Text style={premium.ctaText}>Start 7-Day Free Trial 👑</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={premium.restoreBtn} onPress={() => Alert.alert("Restore Purchases", "No previous purchases found.")}>
            <Text style={premium.restoreText}>Restore purchases</Text>
          </TouchableOpacity>
          <Text style={premium.legalText}>Payment will be charged to your Apple ID account. Subscription automatically renews unless cancelled at least 24 hours before the end of the current period.</Text>
          <View style={{ height: 120 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SettingsScreen({ name, wallpaperId, onBack, onName, onWallpaper }) {
  const [editName, setEditName] = useState(name);
  const [darkMode, setDarkMode] = useState(true);
  const [autoMode, setAutoMode] = useState(false);
  const [reminderHour, setReminderHour] = useState("20");
  return (
    <SafeAreaView style={settingsStyles.safe} edges={["top"]}>
      <View style={settingsStyles.header}>
        <TouchableOpacity onPress={onBack} style={settingsStyles.backBtnWrapper}>
          <Feather name="chevron-left" size={28} color="#9F7AEA" />
          <Text style={settingsStyles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={settingsStyles.headerTitle}>Settings</Text>
        <View style={{ width: 80 }} />
      </View>
      <ScrollView contentContainerStyle={settingsStyles.content}>
        <View style={settingsStyles.profileCard}>
          <View style={settingsStyles.avatarWrapper}><Text style={{ fontSize: 28 }}>🦊</Text></View>
          <View style={settingsStyles.profileText}>
            <TextInput value={editName} onChangeText={setEditName} onEndEditing={() => onName(editName)} style={settingsStyles.username} placeholderTextColor="rgba(255,255,255,0.4)" />
            <Text style={settingsStyles.tapToEdit}>Tap to edit profile</Text>
          </View>
        </View>
        <Text style={settingsStyles.sectionLabel}>WALLPAPER</Text>
        <View style={settingsStyles.cardGroup}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={settingsStyles.wpScroll}>
            {WALLPAPERS.map((item) => (
              <TouchableOpacity key={item.id} style={settingsStyles.wpItem} onPress={() => {
                if (item.pro) {
                  Alert.alert("Pro Wallpaper", "Upgrade to Clarity Pro to unlock!", [{ text: "Maybe later", style: "cancel" }]);
                  return;
                }
                onWallpaper(item.id);
              }}>
                <View style={settingsStyles.wpThumb}>
                  {item.source ? <Image source={item.thumb ? { uri: item.thumb } : item.source} style={settingsStyles.wpImage} /> : <View style={[settingsStyles.wpImage, { backgroundColor: "#1a1a2e", alignItems: "center", justifyContent: "center" }]}><Feather name="slash" size={20} color="rgba(255,255,255,0.3)" /></View>}
                  {wallpaperId === item.id && <View style={settingsStyles.checkOverlay}><MaterialCommunityIcons name="check" size={18} color="white" /></View>}
                  {item.pro && <View style={settingsStyles.crownBadge}><MaterialCommunityIcons name="crown" size={14} color="#f6ad55" /></View>}
                </View>
                <Text style={[settingsStyles.wpTitle, wallpaperId === item.id && { color: "#fff" }]}>{item.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <Text style={settingsStyles.sectionLabel}>DISPLAY</Text>
        <View style={settingsStyles.cardGroup}>
          <View style={[settingsStyles.row, { borderBottomWidth: 1, borderBottomColor: "#27272a" }]}>
            <View style={settingsStyles.rowLeft}><Feather name="moon" size={18} color="#9F7AEA" style={{ marginRight: 12 }} /><Text style={settingsStyles.rowLabel}>Dark Mode</Text></View>
            <Switch value={darkMode} onValueChange={setDarkMode} trackColor={{ false: "#27272a", true: "#7F5AF0" }} thumbColor="#fff" />
          </View>
          <View style={settingsStyles.row}>
            <View style={settingsStyles.rowLeft}><Feather name="clock" size={18} color="#9F7AEA" style={{ marginRight: 12 }} /><View><Text style={settingsStyles.rowLabel}>Auto Day/Night</Text><Text style={{ color: "rgba(255,255,255,0.4)", fontSize: 12, marginTop: 2 }}>6AM light · 8PM dark</Text></View></View>
            <Switch value={autoMode} onValueChange={setAutoMode} trackColor={{ false: "#27272a", true: "#7F5AF0" }} thumbColor="#fff" />
          </View>
        </View>
        <Text style={settingsStyles.sectionLabel}>NOTIFICATIONS</Text>
        <View style={settingsStyles.cardGroup}>
          <View style={settingsStyles.row}>
            <View style={settingsStyles.rowLeft}><Feather name="bell" size={18} color="#9F7AEA" style={{ marginRight: 12 }} /><Text style={settingsStyles.rowLabel}>Daily reminder</Text></View>
            <TextInput value={reminderHour} onChangeText={setReminderHour} keyboardType="number-pad" maxLength={2} style={settingsStyles.timeText} />
          </View>
        </View>
        <Text style={settingsStyles.sectionLabel}>ACCOUNT</Text>
        <View style={settingsStyles.cardGroup}>
          <View style={settingsStyles.row}>
            <View style={settingsStyles.rowLeft}><Feather name="star" size={18} color="#f6ad55" style={{ marginRight: 12 }} /><Text style={settingsStyles.rowLabel}>Clarity Pro</Text></View>
            <View style={settingsStyles.badge}><Text style={settingsStyles.badgeText}>FREE</Text></View>
          </View>
        </View>
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a1a" },
  tabContainer: { position: "absolute", bottom: 30, left: "5%", right: "5%" },
  tabWrap: { width: "100%", borderRadius: 50, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.55)" },
  tabInner: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 4 },
  ftab: { flex: 1, alignItems: "center", paddingVertical: 7, borderRadius: 40, gap: 2, position: "relative" },
  activeBlob: { position: "absolute", top: 0, left: 4, right: 4, bottom: 0, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.25)", borderWidth: 0.5, borderColor: "rgba(255,255,255,0.6)" },
  ftabLabel: { fontSize: 10, letterSpacing: 0.2, zIndex: 1 },
  onboard: { flex: 1, backgroundColor: "#0a0a0f" },
  slide: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingBottom: 120 },
  slideEmoji: { fontSize: 80, marginBottom: 32 },
  slideTitle: { fontSize: 28, fontWeight: "600", color: "#fff", textAlign: "center", marginBottom: 10 },
  slideSub: { fontSize: 16, color: "#a89ef0", textAlign: "center", marginBottom: 16, fontWeight: "500" },
  slideDesc: { fontSize: 14, color: "rgba(255,255,255,0.5)", textAlign: "center", lineHeight: 22 },
  dots: { flexDirection: "row", justifyContent: "center", marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#333", margin: 4 },
  dotActive: { width: 20, height: 8, borderRadius: 4, backgroundColor: "#a78bfa", margin: 4 },
  bottomBtns: { paddingHorizontal: 28, paddingBottom: 50 },
  nextBtn: { borderRadius: 14, overflow: "hidden" },
  nextBtnGradient: { paddingVertical: 16, alignItems: "center" },
  nextBtnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
});

const coach = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", paddingHorizontal: 20, paddingTop: 12, marginBottom: 12 },
  dateText: { fontSize: 13, color: "rgba(255,255,255,0.7)", marginBottom: 2 },
  greeting: { fontSize: 24, fontWeight: "700", color: "#fff" },
  profilePill: { overflow: "hidden" },
  profilePillInner: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  avatarCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  profileName: { fontSize: 13, color: "#fff", fontWeight: "500" },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.15)", marginHorizontal: 20, marginBottom: 16 },
  coachRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 16 },
  coachAvatar: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  coachAvatarIcon: { fontSize: 20, color: "#fff" },
  coachName: { fontSize: 18, fontWeight: "700", color: "#fff" },
  coachSub: { fontSize: 13, color: "rgba(255,255,255,0.6)", marginTop: 2 },
  insightWrap: { marginBottom: 16 },
  insightInner: { padding: 16 },
  insightLabel: { fontSize: 11, letterSpacing: 1.5, color: "rgba(255,255,255,0.6)", marginBottom: 6 },
  insightCta: { fontSize: 16, fontWeight: "600", color: "#fff" },
  messagesContent: { paddingHorizontal: 20, paddingBottom: 20 },
  emptyState: { alignItems: "center", paddingTop: 20 },
  emptyText: { fontSize: 15, color: "rgba(255,255,255,0.7)", textAlign: "center", marginBottom: 24 },
  quickPrompts: { width: "100%", gap: 12 },
  promptText: { fontSize: 14, color: "#fff", padding: 16, textAlign: "center" },
  messages: { gap: 12 },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  msgRowUser: { justifyContent: "flex-end" },
  msgRowAssistant: { justifyContent: "flex-start" },
  msgAvatar: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  msgBubble: { maxWidth: "80%", padding: 12 },
  msgText: { fontSize: 14, color: "#fff", lineHeight: 20 },
  inputContainer: { paddingHorizontal: 16, paddingTop: 8 },
  inputBox: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8, gap: 8 },
  input: { flex: 1, fontSize: 15, color: "#fff", height: 40 },
  sendBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});

const stats = StyleSheet.create({
  content: { padding: 20 },
  header: { marginBottom: 25 },
  dateText: { fontSize: 14, color: "rgba(255,255,255,0.5)", fontWeight: "600" },
  pageTitle: { fontSize: 32, fontWeight: "900", color: "#fff", letterSpacing: -0.8 },
  trendsCard: { padding: 20, marginBottom: 25, height: 240 },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardLabel: { color: "#fff", fontSize: 19, fontWeight: "700" },
  chartArea: { height: 140, marginTop: 10 },
  daysRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  dayText: { fontSize: 10, color: "rgba(255,255,255,0.3)", fontWeight: "700" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 15 },
  sectionTitle: { color: "#fff", fontSize: 22, fontWeight: "700" },
  awardsScroll: { marginBottom: 30, paddingLeft: 10 },
  awardItem: { alignItems: "center", marginRight: 30, gap: 8 },
  awardLabel: { color: "#fff", fontSize: 12, fontWeight: "600" },
  statsContainer: { padding: 20 },
  tableHeader: { flexDirection: "row", marginBottom: 10, paddingHorizontal: 5 },
  headerText: { color: "rgba(255,255,255,0.3)", fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  statRow: { flexDirection: "row", alignItems: "center", paddingVertical: 18 },
  statLabel: { color: "rgba(255,255,255,0.6)", fontSize: 15, fontWeight: "500", marginBottom: 2 },
  valGroup: { flexDirection: "row", alignItems: "baseline", gap: 4 },
  statVal: { color: "#fff", fontSize: 20, fontWeight: "800" },
  statUnit: { color: "rgba(255,255,255,0.3)", fontSize: 10, fontWeight: "800" },
  trendText: { flex: 1, color: "#4ADE80", fontSize: 13, fontWeight: "700", textAlign: "right" },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
});

const premium = StyleSheet.create({
  content: { padding: 20 },
  hero: { alignItems: "center", marginVertical: 30 },
  crownCircle: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  heroTitle: { fontSize: 36, fontWeight: "900", color: "#f6ad55", textAlign: "center", marginBottom: 8 },
  heroSub: { color: "rgba(255,255,255,0.7)", fontSize: 16, textAlign: "center", marginBottom: 16 },
  trialBadge: { backgroundColor: "rgba(246,173,85,0.15)", borderWidth: 1, borderColor: "rgba(246,173,85,0.3)", paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20 },
  trialText: { color: "#f6ad55", fontSize: 14, fontWeight: "700" },
  sectionTitle: { color: "rgba(255,255,255,0.5)", fontSize: 12, fontWeight: "800", letterSpacing: 1.5, marginBottom: 15, marginTop: 25 },
  featureRow: { flexDirection: "row", alignItems: "center", padding: 18, gap: 14 },
  featureIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(246,173,85,0.1)", alignItems: "center", justifyContent: "center" },
  featureText: { color: "#fff", fontSize: 15, fontWeight: "600" },
  featureDesc: { color: "rgba(255,255,255,0.4)", fontSize: 12, marginTop: 3 },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginLeft: 68 },
  planCard: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 22, marginBottom: 12 },
  selectedPlan: { borderWidth: 2, borderColor: "#f6ad55" },
  planInfo: { flex: 1 },
  planName: { color: "#fff", fontSize: 20, fontWeight: "800" },
  planSub: { color: "rgba(255,255,255,0.5)", fontSize: 13, marginTop: 4 },
  planPriceGroup: { alignItems: "flex-end" },
  planPrice: { color: "#fff", fontSize: 20, fontWeight: "800" },
  saveBadge: { backgroundColor: "rgba(72,187,120,0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginTop: 6 },
  saveBadgeText: { color: "#48bb78", fontSize: 12, fontWeight: "900" },
  selectedDot: { position: "absolute", top: 12, right: 12, width: 10, height: 10, borderRadius: 5, backgroundColor: "#f6ad55" },
  ctaWrapper: { marginTop: 10, borderRadius: 25, overflow: "hidden" },
  ctaBtn: { paddingVertical: 20, alignItems: "center" },
  ctaText: { color: "#fff", fontSize: 19, fontWeight: "900" },
  restoreBtn: { alignItems: "center", marginTop: 16 },
  restoreText: { color: "rgba(255,255,255,0.4)", fontSize: 14 },
  legalText: { color: "rgba(255,255,255,0.25)", fontSize: 11, textAlign: "center", lineHeight: 16, marginTop: 20 },
});

const settingsStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#09090b" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 15, paddingBottom: 10 },
  backBtnWrapper: { flexDirection: "row", alignItems: "center" },
  backText: { color: "#9F7AEA", fontSize: 17, marginLeft: -4 },
  headerTitle: { color: "#fff", fontSize: 18, fontWeight: "700" },
  content: { paddingHorizontal: 20 },
  profileCard: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 24, backgroundColor: "#18181b", marginBottom: 25, marginTop: 10, borderWidth: 1, borderColor: "#27272a" },
  avatarWrapper: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#1e1a3a", justifyContent: "center", alignItems: "center", borderWidth: 2, borderColor: "#7F5AF0" },
  profileText: { flex: 1, marginLeft: 15 },
  username: { color: "#fff", fontSize: 20, fontWeight: "700" },
  tapToEdit: { color: "rgba(255,255,255,0.4)", fontSize: 13, marginTop: 2 },
  sectionLabel: { color: "rgba(255,255,255,0.3)", fontSize: 11, fontWeight: "700", letterSpacing: 1.2, marginBottom: 10, marginLeft: 5 },
  cardGroup: { borderRadius: 20, overflow: "hidden", backgroundColor: "#18181b", marginBottom: 25, borderWidth: 1, borderColor: "#27272a" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 18, paddingHorizontal: 20 },
  rowLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  rowLabel: { color: "#fff", fontSize: 16, fontWeight: "500" },
  badge: { backgroundColor: "rgba(159,122,234,0.15)", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeText: { color: "#9F7AEA", fontSize: 11, fontWeight: "800" },
  wpScroll: { paddingHorizontal: 15, paddingVertical: 20, gap: 14 },
  wpItem: { alignItems: "center" },
  wpThumb: { width: 160, height: 280, borderRadius: 24, overflow: "hidden", backgroundColor: "#09090b" },
  wpImage: { width: "100%", height: "100%" },
  checkOverlay: { position: "absolute", top: 12, left: 12, width: 28, height: 28, borderRadius: 14, backgroundColor: "#7F5AF0", justifyContent: "center", alignItems: "center" },
  crownBadge: { position: "absolute", top: 12, right: 12, width: 28, height: 28, borderRadius: 14, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", alignItems: "center" },
  wpTitle: { color: "rgba(255,255,255,0.55)", fontSize: 14, fontWeight: "600", marginTop: 12 },
  timeText: { color: "rgba(255,255,255,0.4)", fontSize: 15, width: 40, textAlign: "right" },
});
