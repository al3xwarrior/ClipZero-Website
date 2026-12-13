// All site content that is likely to change lives here: links, comparison data, preview sample data.

export const LINKS = {
  repo: "https://github.com/al3xwarrior/ClipZero",
  download: "https://github.com/al3xwarrior/ClipZero/releases/latest",
};

// ---------------------------------------------------------------------------
// Comparison. CPU and RAM measured while recording the same game, from
// benchmarks/RESULTS.md. FPS is left out: run-to-run drift was too large to rank the apps.
// ---------------------------------------------------------------------------
export const COMPARE = {
  note: "Measured while each app recorded the same game on an Intel Core Ultra 9 285H laptop with Arc graphics. RAM counts all of an app's processes; CPU is the share of the whole processor. More benchmarks, on other PCs and graphics cards, will be added later on.",
  metrics: [
    { id: "ram", label: "Memory use", short: "RAM", unit: " MB", digits: 0, tip: "Memory used by all of the recorder's processes while a game is being recorded." },
    { id: "cpu", label: "CPU use", short: "CPU", unit: "%", digits: 1, tip: "The recorder's share of the whole processor while a game is being recorded." },
  ],
  tools: [
    { id: "clipzero", name: "ClipZero", highlight: true, perf: { ram: 250, cpu: 0.5 } },
    { id: "medal", name: "Medal", logo: "assets/img/brands/medal.webp", perf: { ram: 1600, cpu: 2.2 } },
    { id: "steam", name: "Steam Game Recording", short: "Steam", logo: "assets/img/brands/steam.svg", perf: { ram: 500, cpu: 13.5 } },
    { id: "outplayed", name: "Outplayed", logo: "assets/img/brands/outplayed.svg", perf: { ram: 1490, cpu: 1.8 } },
  ],
  // Values: true (yes), false (no), or a short string for "partly".
  // Checked Dec 2026 against each app's own support pages: Medal (ToS, Premium FAQ, watermark FAQ),
  // Steam (Game Recording FAQ), Outplayed (Overwolf support: account plans, editor, import).
  features: [
    { label: "Free, with no paid tier", values: { clipzero: true, medal: "Paid tier", steam: true, outplayed: "Paid tier" } },
    { label: "Open source", values: { clipzero: true, medal: false, steam: false, outplayed: false } },
    { label: "No account needed", values: { clipzero: true, medal: "For some features", steam: false, outplayed: "For some features" } },
    { label: "No ads", values: { clipzero: true, medal: false, steam: true, outplayed: false } },
    { label: "No watermark on your clips", values: { clipzero: true, medal: "Paid tier", steam: true, outplayed: "Paid tier" } },
    { label: "Import clips from other apps", values: { clipzero: true, medal: true, steam: false, outplayed: true } },
    { label: "Compress to fit Discord", values: { clipzero: true, medal: "Via upload", steam: false, outplayed: false } },
    { label: "Upload to your own storage", values: { clipzero: true, medal: false, steam: false, outplayed: false } },
  ],
};

// ---------------------------------------------------------------------------
// Interactive preview sample data. Labels, options and defaults follow the real
// app (App/ui/*.slint, App/src/ui.rs, App/src/settings.rs).
// ---------------------------------------------------------------------------
const HOUR = 3600e3;
export const NOW = Date.now();
export const VERSION = "0.5.0";

// Untitled clips show the game's name, as in the app. `seed` varies the stand-in thumbnail.
// Real footage: put files in assets/clips/ and add `video: "assets/clips/<file>.mp4"` (set `secs` to
// its length) and optionally `poster: "assets/clips/<file>.webp"` for the card thumbnail.
// `image` marks a screenshot (shown, copied and renamed like a clip, without player or compression).
export const CLIPS = [
  { title: "Funny clip", game: "Minecraft", secs: 6.8, mb: 15.3, at: NOW - 0.7 * HOUR, star: true, video: "assets/clips/funny-clip.mp4", poster: "assets/clips/funny-clip.webp" },
  { title: "Victory", game: "Minecraft", image: "assets/clips/screenshot.webp", mb: 2.4, at: NOW - 0.6 * HOUR },
];

// Game icons, by name (the app shows each game's own icon on cards and the Games page).
export const ICONS = {
  "Minecraft": "assets/img/games/minecraft.svg",
  "Fortnite": "assets/img/games/fortnite.svg",
  "Roblox": "assets/img/games/roblox.svg",
  "Call of Duty": "assets/img/games/call-of-duty.png",
  "Rocket League": "assets/img/games/rocket-league.svg",
};

// As the app's Games page: its built-in list (App/src/games.json).
export const GAMES = [
  { name: "Call of Duty", exe: "cod.exe", on: true },
  { name: "Fortnite", exe: "FortniteClient-Win64-Shipping.exe", on: true },
  { name: "Minecraft", exe: 'javaw.exe (window title contains "Minecraft")', on: true },
  { name: "Roblox", exe: "RobloxPlayerBeta.exe", on: true },
  { name: "Rocket League", exe: "RocketLeague.exe", on: true },
];

// Settings cards. Row types: select (with `w`, the dropdown width), switch, accent, hotkey,
// folder, button. `needs` disables a row while that switch is off. `value` is the default.
// `custom` (the unit) adds a last "Custom…" option with a box for typing the value; `values` are the presets' numbers.
// Settings categories, as the app's tabs (App/ui/main.slint SettingsTab): [label, hint, icon]. Each card's `tab` picks one.
export const SETTINGS_TABS = [
  ["Recording & Audio", "Quality, encoder, sound", "video"], ["Sharing", "Compress & Share", "share"], ["Keybinds", "Clip and screenshot keys", "keyboard"],
  ["General", "Startup, folder, look", "layers"], ["Transfer clips", "From Medal, NVIDIA, ...", "download"], ["About", "Updates, logs", "info"],
];

export const SETTINGS = [
  {
    tab: 0, title: "Recording", icon: "video", note: "Changes apply when the next game starts recording.",
    rows: [
      { id: "res", label: "Resolution", type: "select", custom: "height px", values: [1440, 2160, 1440, 1080, 900, 720], options: ["Native (monitor)", "2160p (4K)", "1440p (2K)", "1080p", "900p", "720p", "Custom…"], value: 0 },
      { id: "fps", label: "Frame rate", type: "select", custom: "FPS", values: [30, 60, 120, 144], options: ["30 FPS", "60 FPS", "120 FPS", "144 FPS", "Custom…"], value: 1 },
      { id: "len", label: "Clip length", type: "select", custom: "seconds", values: [15, 30, 45, 60, 90, 120, 180, 300], options: ["15 seconds", "30 seconds", "45 seconds", "1 minute", "90 seconds", "2 minutes", "3 minutes", "5 minutes", "Custom…"], value: 1 },
      { id: "bitrate", label: "Bitrate", type: "select", custom: "Mbps", values: [6, 10, 15, 20, 30, 40, 50, 80], hint: "Higher looks better and makes bigger files. Custom: 1 to 150 Mbps.", options: ["6 Mbps", "10 Mbps", "15 Mbps", "20 Mbps", "30 Mbps", "40 Mbps", "50 Mbps", "80 Mbps", "Custom…"], value: 3 },
      { id: "encoder", label: "Encoder", type: "select", hint: "Hardware video encoders found on this PC.", options: ["Automatic (recommended)", "NVIDIA NVENC", "Intel Quick Sync"], value: 0 },
      { id: "codec", label: "Video format", type: "select", hint: "HEVC and AV1 keep the same quality in about 40% smaller files, but some apps and sites can't play them. Compress & Share always makes H.264.", options: ["H.264 (plays everywhere)", "HEVC", "AV1"], value: 0 },
      { id: "capture", label: "Capture", type: "select", hint: "Window capture keeps other windows out of your clips.", options: ["Game window only", "Entire monitor"], value: 0 },
    ],
  },
  {
    tab: 0, title: "Audio", icon: "speaker",
    rows: [
      { id: "sys", label: "Record game audio", type: "switch", hint: "Everything playing on the output device, on its own track.", value: true },
      { id: "gameonly", label: "Game sounds only", type: "switch", needs: "sys", hint: "Leaves voice chat, music and other apps out of the game track. If Windows can't separate them, everything is recorded.", value: false },
      { id: "out", label: "Output device", type: "select", needs: "sys", options: ["Windows default", "Speakers (Realtek Audio)", "Headphones (USB Audio)"], value: 0 },
      { id: "mic", label: "Record microphone", type: "switch", hint: "On a separate track, so it can be muted later.", value: false },
      { id: "micdev", label: "Microphone", type: "select", needs: "mic", options: ["Windows default", "Microphone (USB Audio)", "Headset Microphone"], value: 0 },
    ],
  },
  {
    tab: 1, title: "Sharing", icon: "share", note: "Compress & Share makes a copy that fits an upload limit and copies the file, ready to paste into Discord with Ctrl+V. Your clips are never changed.",
    rows: [
      { id: "preset", label: "Default size", type: "select", w: 210, options: ["Discord Free (19.5 MB)", "Discord Nitro Basic (49.5 MB)", "Lightweight (9.5 MB)"], value: 0 },
      { id: "mode", label: "Default mode", type: "select", w: 210, options: ["Fast", "Balanced", "Maximum Quality"], value: 1 },
      { id: "prep", label: "Prepare new clips for Discord", type: "switch", hint: "Compresses every saved clip in the background, so sharing it is instant.", value: false },
      { id: "defer", label: "Wait while gaming", type: "switch", hint: "Automatic compression waits until no game is being recorded.", value: true },
      { id: "keep", label: "Keep compressed copies", type: "select", w: 160, hint: "After they were last shared. Copies are kept outside your clips folder.", options: ["1 day", "3 days", "7 days", "30 days"], value: 2 },
    ],
  },
  {
    tab: 3, title: "Appearance", icon: "palette",
    rows: [
      { id: "theme", label: "Theme", type: "select", w: 160, options: ["Dark", "Light"], value: 0 },
      { id: "accent", label: "Accent color", type: "accent", value: 0 },
      { id: "anim", label: "Animations", type: "switch", hint: "Transitions, hover effects and popups. Turn off to keep things still.", value: true },
    ],
  },
  {
    tab: 2, title: "Keybinds", icon: "keyboard",
    rows: [
      { id: "hotkey", label: "Clip (save the last moments)", type: "hotkey", hint: "Works everywhere, also inside games.", value: "F8" },
      { id: "shot", label: "Screenshot", type: "hotkey", hint: "Saves a PNG of the game being recorded, next to its clips.", value: "F7" },
    ],
  },
  {
    tab: 3, title: "App Behavior", icon: "layers",
    rows: [
      { id: "startup", label: "Launch on Windows startup", type: "switch", hint: "Starts in the tray, ready to record.", value: true },
      { id: "notify", label: "Notifications", type: "switch", hint: "Errors are always shown.", value: true },
      { id: "chime", label: "Sound when a clip is saved", type: "switch", hint: "A short chime, so you know the clip was saved while you play.", value: true },
      { id: "folder", label: "Clips folder", type: "folder", hint: "C:\\Users\\You\\Videos\\ClipZero" },
    ],
  },
  {
    tab: 4, title: "Transfer clips", icon: "download", text: "Move clips you saved with another app into ClipZero, sorted by game. They are moved, not copied, so you keep one copy of each.",
    rows: [
      { id: "import", label: "Find automatically", type: "button", icon: "search", text: "Look for clips", hint: "Looks in the folders of Medal, NVIDIA, Xbox Game Bar, Outplayed, Insights Capture, AMD ReLive and SteelSeries Moments.", tip: "Find clips saved by other clipping apps on this PC", toast: "No clips from other apps found on this PC" },
      { id: "importdir", label: "Choose a folder", type: "button", icon: "folder", text: "Choose folder…", hint: "Any other app or folder: every .mp4 in it (and up to 3 folders deep) can be moved. Clips in a folder named after a game keep that game.", tip: "Pick a folder of clips to move into ClipZero", toast: "In the app, this asks for a folder of clips to move" },
    ],
  },
  {
    tab: 5, title: "About", icon: "info", text: `ClipZero ${VERSION} · free and open source (MIT). No account needed, and your clips stay on this PC.`,
    rows: [
      { id: "updates", label: "Check for updates automatically", type: "switch", hint: "Checks GitHub once a day. Nothing about you or your clips is sent with it. Updates install only when you click Update.", value: true },
      { id: "dev", label: "Developer mode", type: "switch", hint: "Writes more detail to the log: game detection, recording settings and stats every 10 s, playback. Useful when reporting a problem.", value: false },
      { id: "check", label: "", type: "button", text: "Check for updates", tip: "Look for a newer ClipZero now", toast: `ClipZero ${VERSION} is up to date` },
      { id: "logs", label: "", type: "button", icon: "open", text: "Open log folder", tip: "Open the folder with ClipZero's log, useful when reporting a problem", toast: "Opens %APPDATA%\\ClipZero in Explorer" },
    ],
  },
];

// The app's accent palette (App/src/app.rs ACCENTS) and names (widgets.slint).
export const ACCENTS = [
  ["Yellow", "#fbb80b"], ["Orange", "#ff7a1a"], ["Red", "#ef4444"], ["Pink", "#ec4899"],
  ["Purple", "#8b5cf6"], ["Blue", "#3b82f6"], ["Teal", "#14b8a6"], ["Green", "#22c55e"],
];

export const PROVIDERS = [
  { name: "Cloudflare R2", detail: "Bucket clips · S3-compatible", drive: false, on: true },
];
