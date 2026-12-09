export const HABITS = [
  { id: "sleep", label: "8 hours of sleep", short: "Sleep", pts: 20, science: "Sleep consolidates memory and clears metabolic waste through the glymphatic system." },
  { id: "exercise", label: "30 min of movement", short: "Exercise", pts: 20, science: "Movement raises BDNF, a protein that supports neuron growth and attention." },
  { id: "hydration", label: "2L of water", short: "Hydration", pts: 15, science: "Losing even 1–2% of body water dulls attention, memory, and mood." },
  { id: "meditation", label: "10 min mindfulness", short: "Mindfulness", pts: 15, science: "Ten quiet minutes a day strengthens the prefrontal circuits used for focus." },
  { id: "nutrition", label: "Whole foods meal", short: "Nutrition", pts: 15, science: "Omega-3s, greens, and berries show measurable effects on cognitive performance." },
  { id: "breathwork", label: "Stress reset", short: "Breathwork", pts: 10, science: "Slow breathing stimulates the vagus nerve and brings cortisol down within minutes." },
  { id: "screens", label: "No screens before bed", short: "Screens", pts: 5, science: "Blue light can suppress melatonin by about half and push sleep later." },
];

export const MILESTONES = [3, 7, 14, 30, 50, 100];

export const SCENES = [
  { id: "bloom", label: "Bloom", blurb: "Soft light. A slower breath.", video: "/video/ocean.mp4", audio: "/audio/valley-sunset.mp3", track: "Valley Sunset", wash: "linear-gradient(165deg, #3a332c 0%, #0e1210 70%)" },
  { id: "forest", label: "Forest", blurb: "A creek under the trees.", video: "/video/forest.mp4", audio: "/audio/forest-walk.mp3", track: "Forest Walk", wash: "linear-gradient(165deg, #1a3324 0%, #0e1210 70%)" },
  { id: "shore", label: "Shore", blurb: "Tide coming in. Room to think.", video: "/video/rain.mp4", audio: "/audio/relax-beat.mp3", track: "Relax Beat", wash: "linear-gradient(165deg, #2a3036 0%, #0e1210 70%)" },
  { id: "rain", label: "Rain", blurb: "Weather on the glass.", video: "/video/waterfall.mp4", audio: "/audio/spirit-in-the-wood.mp3", track: "Spirit in the Wood", wash: "linear-gradient(165deg, #1c2833 0%, #0e1210 70%)" },
];

export const MOODS = [
  { value: 1, label: "Heavy" },
  { value: 2, label: "Low" },
  { value: 3, label: "Even" },
  { value: 4, label: "Clear" },
  { value: 5, label: "Bright" },
];

export const COACH_PROMPTS = [
  "Why does sleep change focus so much?",
  "I'm foggy. What should I do in the next hour?",
  "Look at my streak and tell me the truth.",
];

export const TIMER_PRESETS = [5, 25, 50];

export const VIEWS = [
  { id: "today", label: "Today" },
  { id: "studio", label: "Studio" },
  { id: "insights", label: "Insights" },
  { id: "coach", label: "Coach" },
];
