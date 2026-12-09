import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { StatusBar } from "expo-status-bar";
import { useVideoPlayer, VideoView } from "expo-video";
import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import {
  computeStreak,
  encouragement,
  formatClock,
  greeting,
  habitRates,
  lastNDays,
  localDateKey,
  nextMilestone,
  parseLesson,
  sanitizeHistory,
  scoreForIds,
} from "../src/lib/clarity.js";
import { COACH_PROMPTS, HABITS, MILESTONES, MOODS, TIMER_PRESETS } from "../src/lib/content.js";

const STORAGE_KEY = "clarity-app-v1";
const API = process.env.EXPO_PUBLIC_API_URL || "";
const HABIT_IDS = HABITS.map((habit) => habit.id);

const CLIPS = {
  bloom: {
    label: "Bloom",
    blurb: "Soft light. A slower breath.",
    track: "Valley Sunset",
    video: require("../public/video/ocean.mp4"),
    audio: require("../public/audio/valley-sunset.mp3"),
  },
  forest: {
    label: "Forest",
    blurb: "A creek under the trees.",
    track: "Forest Walk",
    video: require("../public/video/forest.mp4"),
    audio: require("../public/audio/forest-walk.mp3"),
  },
  shore: {
    label: "Shore",
    blurb: "Tide coming in. Room to think.",
    track: "Relax Beat",
    video: require("../public/video/rain.mp4"),
    audio: require("../public/audio/relax-beat.mp3"),
  },
  rain: {
    label: "Rain",
    blurb: "Weather on the glass.",
    track: "Spirit in the Wood",
    video: require("../public/video/waterfall.mp4"),
    audio: require("../public/audio/spirit-in-the-wood.mp3"),
  },
};

const ICONS = {
  sleep: "moon",
  exercise: "barbell",
  hydration: "water",
  meditation: "leaf",
  nutrition: "nutrition",
  breathwork: "cloud",
  screens: "phone-portrait",
};

const TABS = [
  { id: "today", label: "Today", icon: "sunny" },
  { id: "studio", label: "Studio", icon: "book" },
  { id: "insights", label: "Insights", icon: "stats-chart" },
  { id: "coach", label: "Coach", icon: "chatbubble" },
];

function ScoreRing({ score }) {
  const size = 116;
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.max(0, Math.min(100, score)) / 100) * circ;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(246,241,231,0.12)" strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={score >= 100 ? "#9dccb0" : "#e6c27a"}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${circ} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={styles.scoreNum}>{score}</Text>
    </View>
  );
}

async function ask(system, content) {
  if (!API) throw new Error("No API");
  const res = await fetch(`${API.replace(/\/$/, "")}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ system, messages: [{ role: "user", content }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "chat failed");
  return data.content?.map((part) => part.text || "").join("\n").trim() || "";
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [history, setHistory] = useState({});
  const [moods, setMoods] = useState({});
  const [messages, setMessages] = useState([]);
  const [insight, setInsight] = useState(null);
  const [profile, setProfile] = useState({ name: "", onboarded: false });
  const [sceneId, setSceneId] = useState("bloom");
  const [volume, setVolume] = useState(0.7);
  const [soundOn, setSoundOn] = useState(false);
  const [view, setView] = useState("today");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [studyInput, setStudyInput] = useState("");
  const [studyBusy, setStudyBusy] = useState(false);
  const [lesson, setLesson] = useState(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [preset, setPreset] = useState(25);
  const [timerLeft, setTimerLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusSessions, setFocusSessions] = useState({});
  const [step, setStep] = useState(0);
  const [nameDraft, setNameDraft] = useState("");
  const scene = CLIPS[sceneId] || CLIPS.bloom;

  const video = useVideoPlayer(CLIPS.bloom.video, (player) => {
    player.loop = true;
    player.muted = true;
    player.play();
  });
  const audio = useAudioPlayer(CLIPS.bloom.audio);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const data = JSON.parse(raw);
        setHistory(sanitizeHistory(data.history, HABIT_IDS));
        setMoods(data.moods || {});
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setInsight(data.insight || null);
        setProfile(data.profile || { name: "", onboarded: false });
        if (CLIPS[data.sceneId]) setSceneId(data.sceneId);
        if (typeof data.volume === "number") setVolume(data.volume);
        setFocusSessions(data.focusSessions || {});
        setLesson(data.lesson || null);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ history, moods, messages, insight, profile, sceneId, volume, focusSessions, lesson })
    ).catch(() => {});
  }, [loaded, history, moods, messages, insight, profile, sceneId, volume, focusSessions, lesson]);

  useEffect(() => {
    video.loop = true;
    video.muted = true;
    video.replace(scene.video);
    video.play();
  }, [scene.video, video]);

  useEffect(() => {
    audio.loop = true;
    audio.volume = volume;
    audio.replace(scene.audio);
    if (soundOn) audio.play();
    else audio.pause();
  }, [scene.audio, soundOn, audio]);

  useEffect(() => {
    audio.volume = volume;
  }, [audio, volume]);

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

  const today = localDateKey();
  const todayHabits = history[today] || [];
  const score = scoreForIds(todayHabits, HABITS);
  const streak = computeStreak(history);
  const week = useMemo(() => lastNDays(history, HABITS, 7), [history]);
  const rates = useMemo(() => habitRates(HABITS, history, 7), [history]);
  const milestone = nextMilestone(streak, MILESTONES);

  const toggleHabit = (id) => {
    const current = history[today] || [];
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    setHistory({ ...history, [today]: next });
  };

  const sendCoach = async (text) => {
    const cleaned = text.trim();
    if (!cleaned || sending) return;
    const nextMessages = [...messages, { id: `${Date.now()}`, role: "user", content: cleaned }];
    setMessages(nextMessages);
    setInput("");
    setSending(true);
    const done = todayHabits.map((id) => HABITS.find((habit) => habit.id === id)?.label).filter(Boolean);
    try {
      const reply = await ask(
        `You are Clarity, a calm coach. Write 2 to 4 sentences. Name: ${profile.name || "unknown"}. Done today: ${done.join(", ") || "nothing"}. Score ${score}. Streak ${streak}.`,
        cleaned
      );
      setMessages((current) => [...current, { id: `${Date.now()}-a`, role: "assistant", content: reply || "I lost that reply. Ask once more." }]);
    } catch {
      setMessages((current) => [
        ...current,
        { id: `${Date.now()}-e`, role: "assistant", content: API ? "The coach did not answer. Check the API address and key." : "The coach needs EXPO_PUBLIC_API_URL pointing at your Clarity server. Habits on this phone are still saved." },
      ]);
    }
    setSending(false);
  };

  const teach = async () => {
    const topic = studyInput.trim();
    if (!topic || studyBusy) return;
    setStudyInput("");
    setStudyBusy(true);
    try {
      const text = await ask(
        'You are a patient tutor. Return only JSON: {"title":"...","steps":[{"board":"short notes","say":"one sentence"}]}. Use 3 steps.',
        topic
      );
      const next = parseLesson(text) || { title: "Notes", steps: [{ board: text, say: "" }] };
      setLesson(next);
      setLessonIndex(0);
    } catch {
      setLesson({ title: "Offline", steps: [{ board: "Study needs the Clarity server. The timer still works.", say: "" }] });
      setLessonIndex(0);
    }
    setStudyBusy(false);
  };

  if (!loaded) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashWord}>Clarity</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.root}>
        <VideoView
          player={video}
          style={profile.onboarded ? styles.videoHeader : styles.videoFull}
          contentFit="cover"
          nativeControls={false}
        />
        {!profile.onboarded && <View pointerEvents="none" style={styles.scrim} />}
        {!profile.onboarded ? (
          <View style={styles.welcome}>
            <Text style={styles.dots}>{[0, 1, 2].map((index) => (index === step ? "●" : "○")).join("  ")}</Text>
            {step === 0 && (
              <>
                <Text style={styles.welcomeTitle}>A quieter way to take care of your mind.</Text>
                <Text style={styles.welcomeBody}>Seven habits, one score, and a place to study.</Text>
              </>
            )}
            {step === 1 && (
              <>
                <Text style={styles.welcomeTitle}>Four habits keep the day alive.</Text>
                <Text style={styles.welcomeBody}>A streak counts a finished day, and it waits while today is still open.</Text>
              </>
            )}
            {step === 2 && (
              <>
                <Text style={styles.welcomeTitle}>What should Clarity call you?</Text>
                <Text style={styles.welcomeBody}>This stays on your phone. You can leave it blank.</Text>
                <TextInput value={nameDraft} onChangeText={setNameDraft} placeholder="Your name" placeholderTextColor="#9a948a" style={styles.input} />
              </>
            )}
            <View style={styles.row}>
              <Pressable
                style={styles.primary}
                onPress={() => (step < 2 ? setStep(step + 1) : setProfile({ name: nameDraft.trim(), onboarded: true }))}
              >
                <Text style={styles.primaryText}>{step < 2 ? "Continue" : "Enter"}</Text>
              </Pressable>
              <Pressable onPress={() => setProfile({ name: nameDraft.trim(), onboarded: true })}>
                <Text style={styles.ghost}>Skip</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <SafeAreaView style={styles.sheet} edges={["bottom"]}>
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
              <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                <Text style={styles.kicker}>{greeting()}</Text>
                <Text style={styles.headline}>{profile.name || "Your day"}</Text>
                <Text style={styles.date}>{new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}</Text>

                <View style={styles.playerRow}>
                  <Pressable style={styles.play} onPress={() => setSoundOn((on) => !on)}>
                    <Ionicons name={soundOn ? "pause" : "play"} size={18} color="#102017" />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trackKicker}>{scene.label}</Text>
                    <Text style={styles.track}>{scene.track}</Text>
                  </View>
                  <Pressable onPress={() => setVolume((value) => (value < 0.4 ? 0.7 : value < 0.9 ? 1 : 0.3))}>
                    <Text style={styles.ghost}>{Math.round(volume * 100)}%</Text>
                  </Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  {Object.entries(CLIPS).map(([id, clip]) => (
                    <Pressable key={id} onPress={() => setSceneId(id)} style={[styles.chip, sceneId === id && styles.chipOn]}>
                      <Text style={[styles.chipText, sceneId === id && styles.chipTextOn]}>{clip.label}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
                <Text style={styles.blurb}>{scene.blurb}</Text>

                {view === "today" && (
                  <View>
                    <View style={styles.scoreRow}>
                      <ScoreRing score={score} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.streak}>{streak} day streak</Text>
                        <Text style={styles.body}>{encouragement(score)}</Text>
                        <Text style={styles.fine}>{todayHabits.length} of 7 · 4 keeps the streak · {score} of 100</Text>
                      </View>
                    </View>
                    {HABITS.map((habit) => {
                      const done = todayHabits.includes(habit.id);
                      return (
                        <Pressable key={habit.id} onPress={() => toggleHabit(habit.id)} style={styles.habit}>
                          <View style={[styles.habitIcon, done && styles.habitIconOn]}>
                            <Ionicons name={ICONS[habit.id]} size={18} color={done ? "#9dccb0" : "#e6c27a"} />
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.habitLabel}>{habit.label}</Text>
                            <Text style={styles.fine}>{habit.science}</Text>
                          </View>
                          <View style={[styles.check, done && styles.checkOn]}>
                            {done && <Ionicons name="checkmark" size={14} color="#102017" />}
                          </View>
                        </Pressable>
                      );
                    })}
                    <Text style={styles.section}>Mood</Text>
                    <View style={styles.rowWrap}>
                      {MOODS.map((mood) => (
                        <Pressable key={mood.value} onPress={() => setMoods({ ...moods, [today]: mood.value })} style={[styles.chip, moods[today] === mood.value && styles.chipOn]}>
                          <Text style={[styles.chipText, moods[today] === mood.value && styles.chipTextOn]}>{mood.label}</Text>
                        </Pressable>
                      ))}
                    </View>
                    <Pressable
                      style={[styles.primary, { marginTop: 18 }]}
                      onPress={() => Share.share({ message: `${profile.name ? `${profile.name}'s` : "My"} Clarity score is ${score}/100, with a ${streak}-day streak.` })}
                    >
                      <Text style={styles.primaryText}>Share score</Text>
                    </Pressable>
                  </View>
                )}

                {view === "studio" && (
                  <View>
                    <Text style={styles.section}>Focus</Text>
                    <Text style={styles.clock}>{formatClock(timerLeft)}</Text>
                    <Text style={styles.fine}>{focusSessions[today] || 0} finished today</Text>
                    <View style={styles.rowWrap}>
                      {TIMER_PRESETS.map((minutes) => (
                        <Pressable key={minutes} onPress={() => { setPreset(minutes); if (!timerRunning) setTimerLeft(minutes * 60); }} style={[styles.chip, preset === minutes && styles.chipOn]}>
                          <Text style={[styles.chipText, preset === minutes && styles.chipTextOn]}>{minutes} min</Text>
                        </Pressable>
                      ))}
                    </View>
                    <View style={styles.row}>
                      <Pressable style={styles.primary} onPress={() => { if (timerLeft === 0) setTimerLeft(preset * 60); setTimerRunning((running) => !running); }}>
                        <Text style={styles.primaryText}>{timerRunning ? "Pause" : "Start"}</Text>
                      </Pressable>
                      <Pressable onPress={() => { setTimerRunning(false); setTimerLeft(preset * 60); }}>
                        <Text style={styles.ghost}>Reset</Text>
                      </Pressable>
                    </View>
                    <Text style={styles.section}>Study</Text>
                    <View style={styles.board}>
                      <Text style={styles.boardTitle}>{lesson?.title || "What do you want to learn?"}</Text>
                      <Text style={styles.body}>{lesson?.steps?.[lessonIndex]?.board || "Ask for a topic. Notes show up here, one step at a time."}</Text>
                      {!!lesson?.steps?.[lessonIndex]?.say && <Text style={styles.fine}>{lesson.steps[lessonIndex].say}</Text>}
                    </View>
                    {lesson?.steps?.length > 1 && (
                      <View style={styles.row}>
                        <Pressable onPress={() => setLessonIndex((index) => Math.max(0, index - 1))}><Text style={styles.ghost}>Back</Text></Pressable>
                        <Pressable onPress={() => setLessonIndex((index) => Math.min(lesson.steps.length - 1, index + 1))}><Text style={styles.ghost}>Next</Text></Pressable>
                      </View>
                    )}
                    <View style={styles.composer}>
                      <TextInput value={studyInput} onChangeText={setStudyInput} placeholder="Teach me how memory works" placeholderTextColor="#9a948a" style={[styles.input, { flex: 1 }]} />
                      <Pressable style={styles.play} onPress={teach}><Ionicons name="book" size={16} color="#102017" /></Pressable>
                    </View>
                  </View>
                )}

                {view === "insights" && (
                  <View>
                    <Text style={styles.section}>Last 7 days</Text>
                    <View style={styles.week}>
                      {week.map((day) => (
                        <View key={day.key} style={styles.barCol}>
                          <View style={styles.barGrow}>
                            <View style={[styles.bar, day.key === today && styles.barToday, { height: day.score === 0 ? 2 : `${day.score}%` }]} />
                          </View>
                          <Text style={styles.fine}>{day.label}</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.section}>Consistency</Text>
                    {rates.map((habit) => (
                      <View key={habit.id} style={{ marginBottom: 10 }}>
                        <View style={styles.rateTop}>
                          <Text style={styles.body}>{habit.label}</Text>
                          <Text style={styles.fine}>{habit.value}%</Text>
                        </View>
                        <View style={styles.track}><View style={[styles.fill, { width: `${habit.value}%` }]} /></View>
                      </View>
                    ))}
                    <Text style={styles.section}>Milestones</Text>
                    <View style={styles.rowWrap}>
                      {MILESTONES.map((item) => (
                        <View key={item} style={[styles.mile, streak >= item && styles.mileOn]}>
                          <Text style={styles.mileNum}>{item}</Text>
                          <Text style={styles.fine}>{streak >= item ? "Reached" : "Days"}</Text>
                        </View>
                      ))}
                    </View>
                    <Text style={styles.fine}>{milestone ? `${milestone - streak} days to the next one.` : "Every milestone is yours."}</Text>
                    <Text style={styles.section}>Weekly note</Text>
                    <Text style={styles.body}>{insight?.text || "A short read of your week will land here."}</Text>
                    <Pressable
                      style={[styles.primary, { marginTop: 12 }]}
                      onPress={async () => {
                        setSending(true);
                        try {
                          const text = await ask(
                            "You are Clarity. Write 3 sentences: one pattern, one win, one suggestion.",
                            week.map((day) => `${day.label} ${day.score}`).join(", ")
                          );
                          setInsight({ text, date: today });
                        } catch {
                          setInsight({ text: "The weekly note needs the Clarity server.", date: today });
                        }
                        setSending(false);
                      }}
                    >
                      <Text style={styles.primaryText}>{sending ? "Writing…" : "Write my note"}</Text>
                    </Pressable>
                  </View>
                )}

                {view === "coach" && (
                  <View>
                    {messages.length === 0 && COACH_PROMPTS.map((prompt) => (
                      <Pressable key={prompt} onPress={() => sendCoach(prompt)} style={styles.prompt}>
                        <Text style={styles.body}>{prompt}</Text>
                      </Pressable>
                    ))}
                    {messages.map((message) => (
                      <View key={message.id} style={[styles.bubble, message.role === "user" ? styles.userBubble : styles.assistantBubble]}>
                        <Text style={message.role === "user" ? styles.userText : styles.body}>{message.content}</Text>
                      </View>
                    ))}
                    <View style={styles.composer}>
                      <TextInput value={input} onChangeText={setInput} placeholder="Ask your coach" placeholderTextColor="#9a948a" style={[styles.input, { flex: 1 }]} />
                      <Pressable style={styles.play} onPress={() => sendCoach(input)}><Ionicons name="send" size={16} color="#102017" /></Pressable>
                    </View>
                  </View>
                )}
              </ScrollView>
              <View style={styles.dock}>
                {TABS.map((tab) => {
                  const on = view === tab.id;
                  return (
                    <Pressable key={tab.id} onPress={() => setView(tab.id)} style={[styles.dockBtn, on && styles.dockOn]}>
                      <Ionicons name={tab.icon} size={16} color={on ? "#102017" : "#c9c2b6"} />
                      <Text style={[styles.dockLabel, on && styles.dockLabelOn]}>{tab.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </KeyboardAvoidingView>
          </SafeAreaView>
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0e1210" },
  splash: { flex: 1, backgroundColor: "#0e1210", alignItems: "center", justifyContent: "center" },
  splashWord: { color: "#f6f1e7", fontSize: 42, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  videoFull: { ...StyleSheet.absoluteFillObject },
  videoHeader: { position: "absolute", top: 0, left: 0, right: 0, height: 210 },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0, height: "58%", backgroundColor: "rgba(14,18,16,0.88)" },
  welcome: { flex: 1, justifyContent: "flex-end", padding: 24, paddingBottom: 48 },
  dots: { color: "#e6c27a", marginBottom: 12, letterSpacing: 4 },
  welcomeTitle: { color: "#f6f1e7", fontSize: 40, lineHeight: 44, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  welcomeBody: { color: "#c9c2b6", fontSize: 16, lineHeight: 22, marginTop: 12, marginBottom: 16 },
  sheet: { flex: 1, marginTop: 210, backgroundColor: "#0e1210" },
  scroll: { padding: 20, paddingBottom: 28 },
  kicker: { color: "#9a948a", letterSpacing: 2, fontSize: 12, textTransform: "uppercase" },
  headline: { color: "#f6f1e7", fontSize: 40, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", marginTop: 4 },
  date: { color: "#c9c2b6", marginTop: 4, marginBottom: 12 },
  playerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  play: { width: 42, height: 42, borderRadius: 21, backgroundColor: "#f6f1e7", alignItems: "center", justifyContent: "center" },
  trackKicker: { color: "#9a948a", fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" },
  track: { color: "#f6f1e7", fontSize: 15 },
  chips: { gap: 8, paddingVertical: 12 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: "rgba(246,241,231,0.14)", paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "rgba(14,18,16,0.72)" },
  chipOn: { backgroundColor: "#e6c27a", borderColor: "#e6c27a" },
  chipText: { color: "#c9c2b6" },
  chipTextOn: { color: "#102017", fontWeight: "600" },
  blurb: { color: "#c9c2b6", marginBottom: 8 },
  scoreRow: { flexDirection: "row", gap: 14, alignItems: "center", marginVertical: 8 },
  scoreNum: { color: "#f6f1e7", fontSize: 36, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  streak: { color: "#e6c27a", marginBottom: 6 },
  body: { color: "#f6f1e7", lineHeight: 22 },
  fine: { color: "#9a948a", marginTop: 4, lineHeight: 18 },
  section: { color: "#9a948a", letterSpacing: 1.5, fontSize: 12, textTransform: "uppercase", marginTop: 18, marginBottom: 8 },
  habit: { flexDirection: "row", gap: 12, alignItems: "center", paddingVertical: 12, borderTopWidth: 1, borderTopColor: "rgba(246,241,231,0.12)" },
  habitIcon: { width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(230,194,122,0.12)" },
  habitIconOn: { backgroundColor: "rgba(157,204,176,0.16)" },
  habitLabel: { color: "#f6f1e7", fontSize: 16 },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: "rgba(246,241,231,0.35)", alignItems: "center", justifyContent: "center" },
  checkOn: { backgroundColor: "#9dccb0", borderColor: "#9dccb0" },
  row: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 8 },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  primary: { backgroundColor: "#e6c27a", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 12 },
  primaryText: { color: "#102017", fontWeight: "600" },
  ghost: { color: "#c9c2b6", paddingVertical: 8 },
  clock: { color: "#f6f1e7", fontSize: 72, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  board: { borderWidth: 1, borderColor: "rgba(246,241,231,0.12)", borderRadius: 18, padding: 16, backgroundColor: "#171d1a" },
  boardTitle: { color: "#f6f1e7", fontSize: 26, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif", marginBottom: 8 },
  input: { borderWidth: 1, borderColor: "rgba(246,241,231,0.14)", borderRadius: 16, color: "#f6f1e7", paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  composer: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 12 },
  week: { height: 120, flexDirection: "row", alignItems: "flex-end", gap: 6 },
  barCol: { flex: 1, height: "100%", alignItems: "center" },
  barGrow: { flex: 1, width: "100%", justifyContent: "flex-end", alignItems: "center" },
  bar: { width: 14, backgroundColor: "rgba(230,194,122,0.28)", borderRadius: 8 },
  barToday: { backgroundColor: "#e6c27a" },
  track: { height: 6, borderRadius: 99, backgroundColor: "rgba(246,241,231,0.08)", overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#e6c27a" },
  rateTop: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  mile: { minWidth: 64, borderWidth: 1, borderColor: "rgba(246,241,231,0.12)", borderRadius: 14, padding: 10 },
  mileOn: { borderColor: "rgba(157,204,176,0.5)", backgroundColor: "rgba(157,204,176,0.08)" },
  mileNum: { color: "#f6f1e7", fontSize: 22, fontFamily: Platform.OS === "ios" ? "Georgia" : "serif" },
  prompt: { borderWidth: 1, borderColor: "rgba(246,241,231,0.12)", borderRadius: 14, padding: 12, marginBottom: 8 },
  bubble: { maxWidth: "88%", borderRadius: 16, padding: 12, marginBottom: 8 },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#f6f1e7" },
  assistantBubble: { alignSelf: "flex-start", backgroundColor: "#171d1a", borderWidth: 1, borderColor: "rgba(246,241,231,0.12)" },
  userText: { color: "#102017", lineHeight: 22 },
  dock: { flexDirection: "row", margin: 10, padding: 6, borderRadius: 22, backgroundColor: "#171d1a", borderWidth: 1, borderColor: "rgba(246,241,231,0.12)" },
  dockBtn: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 16, gap: 2 },
  dockOn: { backgroundColor: "#e6c27a" },
  dockLabel: { color: "#c9c2b6", fontSize: 11 },
  dockLabelOn: { color: "#102017", fontWeight: "600" },
});
