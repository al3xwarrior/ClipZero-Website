// Interactive ClipZero preview: a working copy of the real app's UI (App/ui/*.slint) in plain DOM.
import { CLIPS, GAMES, SETTINGS, SETTINGS_TABS, ACCENTS, PROVIDERS, VERSION, ICONS } from "./data.js";
import { thumb } from "./scenes.js";

const pic = (c) => c.image || c.poster || thumb(c.game, c.seed);
// The game's icon, or its first letter when there is none (as in the app).
const gi = (name, lg) => `<span class="gi${lg ? " gi--lg" : ""}" aria-hidden="true">${ICONS[name] ? `<img src="${ICONS[name]}" alt="">` : esc(name[0])}</span>`;
// The preview shows a fixed library: saving new clips and screenshots is off.
const NO_SAVE = "Saving is turned off in this preview. In the app, it's saved to your clips folder.";

const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pad = (n) => String(n).padStart(2, "0");
// The app's time formats: m:ss (h:mm:ss past an hour), and m:ss.t for trimming.
const clock = (secs) => { const s = Math.floor(secs), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`; };
const precise = (secs) => { const t = Math.max(0, Math.round(secs * 10)), s = Math.floor(t / 10); return `${Math.floor(s / 60)}:${pad(s % 60)}.${t % 10}`; };
const size = (mb) => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb.toFixed(1)} MB`);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const date = (t) => { const d = new Date(t); return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
// As Clock.ago in clips.slint.
const ago = (t) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  const unit = (n, name) => `${n} ${name}${n === 1 ? "" : "s"} ago`;
  if (s < 60) return "just now";
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86400) return unit(Math.floor(s / 3600), "hour");
  if (s < 604800) return unit(Math.floor(s / 86400), "day");
  return date(t);
};

const ROWS = Object.fromEntries(SETTINGS.flatMap((c) => c.rows).map((r) => [r.id, r]));
const PRESET_MB = [19.5, 49.5, 9.5];
const MODE_HINTS = ["Hardware encoder at full speed. Done in seconds.", "Good quality, still fast. Recommended.", "Best picture for the size. Slower, may take two passes."];
const DATE_DAYS = [Infinity, 1, 7, 30];
const CLEAN_GB = ["No limit", "10 GB", "25 GB", "50 GB", "100 GB", "250 GB"];
const CLEAN_DAYS = ["Never", "7 days", "14 days", "30 days", "90 days"];
const NAV = [["home", "Home", "home"], ["games", "Games", "gamepad"], ["settings", "Settings", "settings"], ["storage", "Storage", "database"]];
const RUNNING = []; // no other programs open in the preview
const B2 = { name: "Backblaze B2", detail: "Bucket game-clips · S3-compatible", fields: [["Endpoint", "https://s3.us-west-004.backblazeb2.com"], ["Region", "us-west-004"], ["Bucket", "game-clips"], ["Access key ID", "004a1b2c3d4e5f60000000001"], ["Secret access key", "••••••••••••••••••••"]] };
const R2_FIELDS = [["Endpoint", "https://<account-id>.r2.cloudflarestorage.com"], ["Region", "auto"], ["Bucket", "clips"], ["Access key ID", "8f2c0e7b1a9d4c3e"], ["Secret access key", "••••••••••••••••••••"]];

const S = {
  page: "home", stab: 0,
  clips: CLIPS.map((c, i) => ({ ...c, id: i + 1 })),
  sel: new Set(),
  games: GAMES.map((g) => ({ ...g })),
  set: Object.fromEntries(Object.values(ROWS).filter((r) => "value" in r).map((r) => [r.id, r.value])),
  providers: PROVIDERS.map((p) => ({ ...p })),
  uploads: [], nextUp: 1,
  upload: { auto: false, del: false, metered: false },
  clean: { gb: 0, days: 0 },
  paused: false, recGame: "Minecraft", recStart: Date.now() - (12 * 60 + 36) * 1000,
  q: "", fGame: 0, fDate: 0, sort: 0, starOnly: false,
  renaming: null, player: null, theater: false, dialog: null, tray: false, capture: null,
  cust: {}, // typed values of the "Custom…" entries, by setting id
};

// A setting's number: the preset's, or the typed one when "Custom…" is picked.
const isCustom = (id) => ROWS[id].custom && S.set[id] === ROWS[id].options.length - 1;
const val = (id) => (isCustom(id) ? S.cust[id] : ROWS[id].values[S.set[id]]);
// As Settings::sanitized: the buffer stays under 32,000 Mbit (4 GB) and 30 minutes.
const lenSecs = () => Math.min(val("len"), Math.floor(32000 / val("bitrate")), 1800);
const hotkey = () => S.set.hotkey;
const gameNames = () => [...new Set(S.clips.map((c) => c.game))].sort();
const clipById = (id) => S.clips.find((c) => c.id === id);
const totalMb = () => S.clips.reduce((a, c) => a + c.mb, 0);
const quality = () => `${S.set.res === 0 ? "Native" : `${val("res")}p`} / ${val("fps")} FPS`;
const mbps = () => val("bitrate") * (S.set.codec === 0 ? 1 : 0.6);
const sub = (c) => `${ago(c.at)} · ${size(c.mb)}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const libSummary = () => { const shots = S.clips.filter((c) => c.image).length; return `${plural(S.clips.length - shots, "clip")}${shots ? ` · ${plural(shots, "screenshot")}` : ""} · ${size(totalMb())}`; };
const isTrimmed = (P, c) => P.lo > 0.05 || P.hi < c.secs - 0.05;
const activeProviders = () => S.providers.filter((p) => p.on);

function visibleClips() {
  const names = gameNames();
  const q = S.q.trim().toLowerCase();
  const game = S.fGame ? names[S.fGame - 1] : null;
  const days = DATE_DAYS[S.fDate];
  return S.clips
    .filter((c) => (!q || `${c.title} ${c.game}`.toLowerCase().includes(q)) && (!game || c.game === game)
      && Date.now() - c.at <= days * 864e5 && (!S.starOnly || c.star))
    .sort([(a, b) => b.at - a.at, (a, b) => a.at - b.at, (a, b) => b.mb - a.mb, (a, b) => (b.secs || 0) - (a.secs || 0)][S.sort]);
}

/* Pieces ---------------------------------------------------------------- */

function dd(key, options, idx, label, { w, off } = {}) {
  return `<div class="dd"${w ? ` style="--w:${w}px"` : ""}><button class="dd__btn" data-act="pop" data-k="dd-${key}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}: ${esc(options[idx])}"${off ? ' aria-disabled="true"' : ""}><span>${esc(options[idx])}</span>${ic("chevron")}</button>
<div class="pop" role="listbox" aria-label="${esc(label)}" hidden>${options.map((o, i) => `<button class="opt" role="option" tabindex="-1" data-act="pick" data-dd="${key}" data-i="${i}" aria-selected="${i === idx}">${esc(o)}</button>`).join("")}</div></div>`;
}

const sw = (act, label, on, extra = "", off = false) =>
  `<input type="checkbox" class="sw" role="switch" data-chg="${act}" ${extra} data-k="sw-${act}-${esc(label)}" aria-label="${esc(label)}"${on ? " checked" : ""}${off ? " disabled" : ""}>`;

const menuItems = (items, id) => items.map(([cmd, label, icon]) =>
  `<button class="opt${cmd === "delete" ? " opt--danger" : ""}" role="menuitem" tabindex="-1" data-act="cmd" data-cmd="${cmd}" data-id="${id}">${ic(icon)}${label}</button>`).join("");

const header = (title, subtitle, right = "") =>
  `<div class="ph"><div class="ph__t"><h3>${title}</h3><p>${subtitle}</p></div>${right ? `<div class="ph__r">${right}</div>` : ""}</div>`;

const row = (label, hint, ctl, cls = "") =>
  `<div class="row${cls}"><div class="row__l"><span>${esc(label)}</span>${hint ? `<small>${esc(hint)}</small>` : ""}</div>${ctl}</div>`;

const empty = (title, text) => `<div class="empty">${ic("film")}<b>${title}</b><span>${text}</span></div>`;

function clipCard(c) {
  const sel = S.sel.has(c.id), shot = !!c.image;
  const menu = shot
    ? [["play", "View", "open"], ["open", "Open in default viewer", "open"], ["star", c.star ? "Remove star" : "Star", "star"], ["copy", "Copy screenshot", "file"],
      ["folder", "Open file location", "folder"], ["rename", "Rename…", "pencil"], ["delete", "Move to Recycle Bin", "trash"]]
    : [["play", "Play", "play"], ["open", "Open in default player", "open"], ["share", "Compress &amp; Share", "share"],
      ["star", c.star ? "Remove star" : "Star", "star"], ["copy", "Copy clip", "file"], ["upload", "Upload", "upload"],
      ["folder", "Open file location", "folder"], ["rename", "Rename…", "pencil"], ["delete", "Move to Recycle Bin", "trash"]];
  const kind = shot ? "screenshot" : clock(c.secs);
  const title = S.renaming === c.id
    ? `<input data-k="ren-${c.id}" data-ren="${c.id}" value="${esc(c.title)}" maxlength="60" aria-label="Clip name">`
    : `<b>${esc(c.title)}</b>`;
  return `<article class="clip${sel ? " is-sel" : ""}${c.fresh ? " is-fresh" : ""}" data-id="${c.id}">
<div class="clip__thumb"><button class="clip__open" data-act="play" data-id="${c.id}" data-k="play-${c.id}" aria-label="${shot ? "View" : "Play"} ${esc(c.title)}, ${kind}, ${sub(c)}${c.star ? ", starred" : ""}"><img src="${pic(c)}" alt="" width="320" height="180" decoding="async"></button>
<span class="clip__play" aria-hidden="true">${ic(shot ? "open" : "play-solid")}</span><span class="clip__dur" aria-hidden="true">${shot ? `${ic("camera")}Screenshot` : clock(c.secs)}</span>
<button class="clip__check" data-act="select" data-id="${c.id}" data-k="sel-${c.id}" aria-pressed="${sel}" aria-label="Select ${esc(c.title)}">${ic("check")}</button>
<button class="clip__star" data-act="star" data-id="${c.id}" data-k="star-${c.id}" aria-pressed="${!!c.star}" aria-label="Star ${esc(c.title)}" data-tip="${c.star ? "Remove star" : "Star"}" data-tip-pos="left">${ic("star")}</button></div>
<div class="clip__meta">${gi(c.game)}<div class="clip__txt">${title}<small>${sub(c)}</small></div>
${shot ? "" : `<button class="ib" data-act="share" data-id="${c.id}" data-k="share-${c.id}" aria-label="Compress and share ${esc(c.title)}" data-tip="Compress &amp; Share: make a copy small enough for Discord and copy it" data-tip-pos="up">${ic("share")}</button>`}
<div class="dd"><button class="ib" data-act="pop" data-k="more-${c.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(c.title)}" data-tip="More actions (or right-click the clip)" data-tip-pos="left">${ic("more")}</button>
<div class="pop pop--menu" role="menu" hidden>${menuItems(menu, c.id)}</div></div></div></article>`;
}

/* Pages ----------------------------------------------------------------- */

const PAGES = {
  home() {
    const p = S.paused, hk = esc(hotkey());
    const controls = `${p ? `<div class="pill is-paused" role="status"><i aria-hidden="true"></i><span><b>Paused</b></span></div>`
      : `<button class="pill is-rec" data-act="switchgame" data-k="switchgame" aria-label="Recording ${esc(S.recGame)}. Record another program" data-tip="Recording the wrong program? Pick another one" data-tip-pos="up"><i aria-hidden="true"></i><span><b>Recording · ${esc(S.recGame)}</b><small data-rec-time>${clock((Date.now() - S.recStart) / 1000)}</small></span>${ic("chevron")}</button>`}
<button class="b b--tall" data-act="pause" data-k="pause" data-tip="${p ? "Start recording games again" : "Stop recording for now (nothing is kept until you resume)"}" data-tip-pos="up">${ic(p ? "play" : "pause")}${p ? "Resume" : "Pause"}</button>
<button class="b b--tall" data-act="shot" data-k="shot" aria-disabled="${p}" data-tip="${p ? "Start a game first: screenshots are taken of the game being recorded" : `Save a picture of your game (or press ${esc(S.set.shot)} in game)`}" data-tip-pos="up">${ic("camera")}Screenshot<span class="badge">${esc(S.set.shot)}</span></button>
<button class="b b--p b--tall" data-act="quick" data-k="quick" aria-disabled="${p}" data-tip="${p ? "Start a game first: clips are saved from the game being recorded" : `Save the last moments of your game as a clip (or press ${hk} in game)`}" data-tip-pos="left">${ic("film")}Clip<span class="badge">${hk}</span></button>`;
    const secs = S.clips.reduce((a, c) => a + (c.secs || 0), 0), mins = Math.round(secs / 60);
    const stats = [["film", S.clips.filter((c) => !c.image).length, "Total clips"], ["database", size(totalMb()), "Local storage"],
      ["clock", mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min` : mins ? `${mins} min` : `${Math.round(secs)} s`, "Total length"], ["video", quality(), "Recording quality"]];
    const names = gameNames();
    const bar = S.sel.size
      ? `<div class="selbar"><b>${S.sel.size} selected</b>
<button class="b" data-act="sel-star" data-k="sel-star" data-tip="Star or unstar the selected clips" data-tip-pos="up">${ic("star")}Star</button>
<button class="b" data-act="sel-copy" data-k="sel-copy" data-tip="Copy the selected clips, ready to paste anywhere (Ctrl+C)" data-tip-pos="up">${ic("file")}Copy</button>
<button class="b" data-act="sel-del" data-k="sel-del" data-tip="Move the selected clips to the Recycle Bin (Delete)" data-tip-pos="up">${ic("trash")}Delete</button>
<button class="b" data-act="sel-clear" data-k="sel-clear" data-tip="Clear the selection (Esc)" data-tip-pos="left">Clear</button></div>`
      : `<div class="tools" role="search">
<label class="search">${ic("search")}<input type="search" placeholder="Search your clips…" value="${esc(S.q)}" data-k="search" data-search aria-label="Search your clips"></label>
${dd("fGame", ["All games", ...names], S.fGame, "Game", { w: 180 })}
${dd("fDate", ["Any time", "Today", "Last 7 days", "Last 30 days"], S.fDate, "Date", { w: 150 })}
${dd("sort", ["Newest first", "Oldest first", "Largest first", "Longest first"], S.sort, "Sort", { w: 150 })}
<button class="tgl" data-act="staronly" data-k="staronly" aria-pressed="${S.starOnly}" aria-label="Show starred clips only" data-tip="${S.starOnly ? "Show all clips" : "Show starred clips only"}" data-tip-pos="left">${ic("star")}</button></div>`;
    const list = visibleClips();
    return header("Home", libSummary(), controls) + `
<div class="stats">${stats.map(([i, v, l]) => `<div class="stat" role="group" aria-label="${l}: ${esc(v)}">${ic(i)}<b>${esc(v)}</b><small>${l}</small></div>`).join("")}</div>
${bar}
${list.length ? `<div class="grid">${list.map(clipCard).join("")}</div>`
    : S.clips.length ? empty("No matching clips", "Try a different search or filter.")
      : empty("No clips yet", `Start a game and press ${esc(hotkey())} to save the last moments. Clips appear here.`)}`;
  },

  games() {
    return header("Games", "Recorded automatically: any game Windows or a launcher knows, plus these.",
      `<button class="b b--p b--tall" data-act="addgame" data-k="addgame" data-tip="Pick a running game (or browse for its .exe) to record it automatically" data-tip-pos="left">${ic("plus")}Add game…</button>`) + `
<div class="card list">${S.games.map((g, i) => `<div class="grow${g.on ? "" : " is-off"}">${gi(g.name, true)}
<div class="row__l"><b>${esc(g.name)}${g.custom ? `<span class="tag">Added by you</span>` : ""}</b><small>${esc(g.exe)}</small></div>
${g.custom ? `<button class="ib" data-act="rmgame" data-i="${i}" data-k="rm-${i}" aria-label="Remove ${esc(g.name)}" data-tip="Remove from the list" data-tip-pos="left">${ic("trash")}</button>` : ""}
${sw("game", `Record ${g.name}`, g.on, `data-i="${i}"`)}</div>`).join("")}</div>`;
  },

  settings() {
    const line = (r) => {
      const off = r.needs && !S.set[r.needs];
      let ctl, hint = r.hint;
      if (r.type === "select" && isCustom(r.id)) ctl = `<div class="cdd">${dd(r.id, r.options, S.set[r.id], r.label, { w: 200, off })}<input class="cbox" type="number" inputmode="numeric" data-custom="${r.id}" data-k="cust-${r.id}" value="${S.cust[r.id]}" placeholder="${r.custom}" aria-label="${esc(r.label)} in ${r.custom}"></div>`;
      else if (r.type === "select") ctl = dd(r.id, r.options, S.set[r.id], r.label, { w: r.w || 300, off });
      else if (r.type === "switch") ctl = sw("set", r.label, S.set[r.id], `data-id="${r.id}"`, off);
      else if (r.type === "hotkey") {
        const on = S.capture === r.id;
        if (on) hint = "Press the new key combination, or Esc to cancel.";
        ctl = `<button class="hk" data-act="hotkey" data-id="${r.id}" data-k="hk-${r.id}" aria-pressed="${on}" aria-label="${esc(r.label)} hotkey: ${esc(S.set[r.id])}. Press to change">${on ? "Press keys…" : esc(S.set[r.id])}</button>`;
      } else if (r.type === "accent") {
        hint = ACCENTS[S.set.accent][0];
        ctl = `<div class="swatches" role="radiogroup" aria-label="Accent color">${ACCENTS.map(([name, c], i) => `<button class="swatch" role="radio" style="--c:${c}" data-act="accent" data-i="${i}" data-k="acc-${i}" aria-checked="${S.set.accent === i}" aria-label="${name}" data-tip="${name}" data-tip-pos="up"></button>`).join("")}</div>`;
      } else if (r.type === "folder") {
        ctl = `<div class="btns"><button class="b" data-act="folder" data-k="f-open" data-tip="Open the clips folder in Explorer" data-tip-pos="up">${ic("folder")}Open</button><button class="b" data-act="chfolder" data-k="f-change" data-tip="Choose another folder for new clips" data-tip-pos="left">Change…</button></div>`;
      } else {
        const b = `<div class="btns"><button class="b" data-act="rowbtn" data-id="${r.id}" data-k="btn-${r.id}" data-tip="${esc(r.tip)}" data-tip-pos="up">${r.icon ? ic(r.icon) : ""}${esc(r.text)}</button></div>`;
        if (!r.label) return b;
        ctl = b;
      }
      if (r.id === "len") hint = `Kept in memory while a game runs: about ${Math.round((mbps() * (lenSecs() + 1)) / 8)} MB (at most 4 GB: longer custom lengths are shortened).`;
      return row(r.label, hint, ctl, off ? " is-off" : "");
    };
    const tab = ([label, hint, icon], i) => `<button class="stab" role="tab" data-act="stab" data-i="${i}" data-k="stab-${i}" aria-selected="${S.stab === i}" aria-description="${esc(hint)}">${ic(icon)}<span><b>${esc(label)}</b><small>${esc(hint)}</small></span></button>`;
    return header("Settings", "Configure recording, performance, and app behavior.") +
      `<div class="stabs" role="tablist" aria-label="Settings categories">${SETTINGS_TABS.map(tab).join("")}</div>` +
      SETTINGS.filter((c) => c.tab === S.stab).map((c) => `<section class="card card--pad" aria-label="${c.title}"><h4 class="ct">${ic(c.icon)}${c.title}</h4>${c.note ? `<p class="note">${esc(c.note)}</p>` : ""}${c.text ? `<p class="text">${esc(c.text)}</p>` : ""}${c.rows.map(line).join("")}</section>`).join("");
  },

  storage() {
    const used = totalMb();
    const byGame = gameNames().map((g) => { const cs = S.clips.filter((c) => c.game === g); return [g, cs.reduce((a, c) => a + c.mb, 0), cs.length]; }).sort((a, b) => b[1] - a[1]);
    const max = Math.max(1, ...byGame.map((g) => g[1]));
    const up = (u) => `<div class="up" data-up="${u.id}"><div class="up__row"><div class="row__l"><span>${esc(u.title)}</span><small data-up-detail>${esc(u.detail)}</small></div>
${u.state === 2 ? `<button class="b" data-act="uplink" data-i="${u.id}" data-k="ul-${u.id}">${ic("open")}Copy link</button>` : `<button class="b" data-act="upcancel" data-i="${u.id}" data-k="uc-${u.id}">Cancel</button>`}</div>
${u.state === 1 ? `<div class="bar bar--thin"><i style="--w:${(u.progress * 100).toFixed(1)}%"></i></div>` : ""}</div>`;
    return `<div class="ph"><div class="ph__t"><h3>Storage &amp; Upload</h3><p>Manage local storage and cloud uploads for your clips.</p></div></div>
<section class="card card--pad" aria-label="Local Storage"><div class="ct-row"><h4 class="ct">${ic("database")}Local Storage</h4><b>${size(used)} in ${S.clips.length} clip${S.clips.length === 1 ? "" : "s"}</b></div>
<div class="bar"><i style="--w:61.2%"></i></div>
<p class="muted">361.4 GB free of 931.9 GB on C:  ·  folder: C:\\Users\\You\\Videos\\ClipZero</p>
<div class="btns"><button class="b" data-act="folder" data-k="s-open">${ic("folder")}Open clips folder</button><button class="b" data-act="chfolder" data-k="s-change">Change folder…</button></div>
${row("Keep the clips folder under", "Past this size, the oldest clips ClipZero saved go to the Recycle Bin. Starred clips, renamed clips, your newest clip and other videos are always kept.", dd("cgb", CLEAN_GB, S.clean.gb, "Keep the clips folder under", { w: 160 }))}
${row("Remove clips older than", "Applies to clips ClipZero saved, except starred and renamed ones. They go to the Recycle Bin, so they can be restored (only on a local drive; cleanup is off on network and removable drives).", dd("cdays", CLEAN_DAYS, S.clean.days, "Remove clips older than", { w: 160 }))}</section>
<section class="card card--pad" aria-label="Connected Storage Providers"><div class="ct-row"><h4 class="ct">${ic("cloud")}Connected Storage Providers</h4><div class="btns"><button class="b" data-act="addprov" data-i="0" data-k="ap-0" data-tip="Amazon S3, Cloudflare R2, Backblaze B2 or any S3-compatible storage" data-tip-pos="up">${ic("plus")}S3 / R2 / B2</button><button class="b" data-act="addprov" data-i="1" data-k="ap-1" data-tip="Upload to a ClipZero folder in your Google Drive" data-tip-pos="left">${ic("plus")}Google Drive</button></div></div>
${S.providers.length ? S.providers.map((p, i) => `<div class="prov"><span class="prov__ic">${ic(p.drive ? "layers" : "cloud")}</span><div class="row__l"><b>${esc(p.name)}</b><small>${esc(p.detail)}</small></div>
${sw("prov", `Upload to ${p.name}`, p.on, `data-i="${i}"`)}<button class="ib" data-act="editprov" data-i="${i}" data-k="ep-${i}" aria-label="Edit ${esc(p.name)}" data-tip="Edit" data-tip-pos="up">${ic("pencil")}</button><button class="ib" data-act="rmprov" data-i="${i}" data-k="rp-${i}" aria-label="Remove ${esc(p.name)}" data-tip="Remove" data-tip-pos="left">${ic("trash")}</button></div>`).join("")
    : `<p class="muted">No providers yet, so clips stay on this PC. Add Cloudflare R2, Backblaze B2, Amazon S3 (or any S3-compatible storage) or Google Drive to upload clips.</p>`}</section>
<section class="card card--pad" aria-label="Uploads"><div class="ct-row"><h4 class="ct">${ic("layers")}Uploads</h4>${S.uploads.some((u) => u.state === 2) ? `<button class="b" data-act="upclear" data-k="upclear">Clear finished</button>` : ""}</div>
${S.uploads.length ? S.uploads.map(up).join("") : `<p class="muted">Nothing uploaded yet. Use Upload in a clip's menu, or turn on automatic uploads.</p>`}</section>
<section class="card card--pad" aria-label="Upload Settings"><h4 class="ct">${ic("video")}Upload Settings</h4>
${row("Automatically upload new clips", "To every enabled provider, right after a clip is saved.", sw("up", "Automatically upload new clips", S.upload.auto, 'data-id="auto"'))}
${row("Auto-delete local copy after successful upload", "Moves the clip to the Recycle Bin once every enabled provider has it.", sw("up", "Auto-delete local copy after successful upload", S.upload.del, 'data-id="del"'))}
${row("Upload when on metered connection", "", sw("up", "Upload when on metered connection", S.upload.metered, 'data-id="metered"'))}</section>
<section class="card card--pad" aria-label="Space by game"><h4 class="ct">${ic("gamepad")}Space by game</h4>
${byGame.length ? byGame.map(([g, mb, n]) => `<div class="usage"><div><span>${esc(g)}</span><small>${n} clip${n === 1 ? "" : "s"} · ${size(mb)}</small></div><div class="bar bar--thin"><i style="--w:${((mb / max) * 100).toFixed(1)}%"></i></div></div>`).join("") : `<p class="muted">No clips yet.</p>`}</section>`;
  },

  player() {
    const P = S.player, c = clipById(P.id);
    if (c.image) return viewer(c);
    const trimmed = isTrimmed(P, c);
    const img = pic(c);
    const pct = (t) => `${((t / c.secs) * 100).toFixed(3)}%`;
    const menu = [["share", "Compress &amp; Share", "share"], ["copy", "Copy clip", "file"], ["open", "Open in default player", "open"], ["folder", "Open file location", "folder"], ["delete", "Move to Recycle Bin", "trash"]];
    const tf = (label, key, v) => `<div class="tf"><span>${label}</span><div class="tf__box" role="spinbox" tabindex="0" data-tf="${key}" data-k="tf-${key}" aria-label="${label}" aria-valuenow="${v.toFixed(1)}" aria-valuetext="${precise(v)}"><b>${precise(v)}</b><span class="tf__st"><button tabindex="-1" data-act="step" data-tf="${key}" data-d="0.1" aria-label="Later">${ic("up")}</button><button tabindex="-1" data-act="step" data-tf="${key}" data-d="-0.1" aria-label="Earlier">${ic("chevron")}</button></span></div></div>`;
    const handle = (h, t, label) => `<button class="strip__h strip__h--${h}" role="slider" data-h="${h}" data-k="h-${h}" aria-label="${label}" aria-valuemin="0" aria-valuemax="${c.secs}" aria-valuenow="${t.toFixed(1)}" aria-valuetext="${precise(t)}"></button>`;
    const details = [["Game", c.game], ["Length", clock(c.secs)], ["Size", size(c.mb)], ["Video", `${Math.round((val("res") * 16) / 9)} × ${val("res")} · ${val("fps")} FPS`],
      ["Format", `${["H.264", "HEVC", "AV1"][S.set.codec]} · ${Math.round(mbps())} Mbps`], ["Audio", S.set.mic ? "Game, Microphone" : "Game"], ["Saved", date(c.at)]];
    return `${S.theater ? "" : `<div class="ph ph--player"><button class="ib" data-act="back" data-k="back" aria-label="Back" data-tip="Back to your clips (Esc)">${ic("back")}</button><div class="ph__t"><h3>${esc(c.title)}</h3><p>${esc(c.game)} · ${sub(c)}</p></div>
<div class="dd"><button class="ib" data-act="pop" data-k="pmore" aria-haspopup="menu" aria-expanded="false" aria-label="More actions" data-tip="More actions" data-tip-pos="left">${ic("more")}</button><div class="pop pop--menu pop--end" role="menu" hidden>${menuItems(menu, c.id)}</div></div></div>`}
<div class="player"><div class="player__main">
<div class="vid${P.playing ? " is-playing" : ""}"><div class="vid__frame" data-act="toggle">${c.video ? "<span data-video></span>" : `<img src="${img}" alt="${esc(c.game)} gameplay (stand-in frame)">`}<span class="vid__big" aria-hidden="true">${ic("play-solid")}</span></div>
<div class="vid__ctrl"><input class="seek" type="range" min="0" max="${c.secs}" step="0.1" value="${P.pos}" data-k="seek" data-seek aria-label="Position" aria-valuetext="${clock(P.pos)} of ${clock(c.secs)}" style="--p:${pct(P.pos)}">
<div class="vid__row"><button class="ib ib--tx" data-act="toggle" data-k="pp" aria-label="${P.playing ? "Pause" : "Play"}" data-tip="${P.playing ? "Pause" : "Play"} (Space)" data-tip-pos="up">${ic(P.playing ? "pause" : "play")}</button><time data-ptime>${clock(P.pos)} / ${clock(c.secs)}</time><span class="spacer"></span>
<button class="ib ib--tx" data-act="mute" data-k="mute" aria-pressed="${P.muted}" aria-label="Mute" data-tip="${P.muted ? "Unmute" : "Mute"} (M)" data-tip-pos="up">${ic(P.muted ? "close" : "speaker")}</button><button class="ib ib--tx" data-act="theater" data-k="theater" aria-pressed="${S.theater}" aria-label="Full screen" data-tip="${S.theater ? "Exit full screen (F or Esc)" : "Full screen (F)"}" data-tip-pos="left">${ic("open")}</button></div></div></div>
${S.theater ? "" : `<div class="strip" data-strip style="--lo:${pct(P.lo)};--hi:${pct(P.hi)};--pos:${pct(P.pos)}"><div class="strip__frames">${Array.from({ length: 8 }, (_, i) => `<img src="${img}" alt="" style="object-position:${i * 14}% 50%">`).join("")}</div><span class="strip__dim strip__dim--l"></span><span class="strip__dim strip__dim--r"></span>
<div class="strip__range">${handle("lo", P.lo, "Start of the part to keep")}${handle("hi", P.hi, "End of the part to keep")}</div><span class="strip__head"></span></div>
<div class="tfs">${tf("Start", "lo", P.lo)}${tf("Length", "len", P.hi - P.lo)}${tf("End", "hi", P.hi)}</div>
<div class="pacts"><button class="b b--p b--tall" data-act="trim" data-k="trim" aria-disabled="${!trimmed}" data-tip="Replace this clip with the selected part (the original goes to the Recycle Bin)" data-tip-pos="up">${ic("scissors")}Trim &amp; Save</button>
<button class="b b--tall" data-act="dup" data-k="dup" data-tip="${trimmed ? "Keep this clip as it is and save the selected part as a separate clip" : "Save a second copy of this clip"}" data-tip-pos="up">${ic("file")}<span data-dup>${trimmed ? "Save as New Clip" : "Duplicate Clip"}</span></button>
<button class="b b--tall" data-act="share-open" data-k="share-open" data-tip="Compress the selected part so it fits Discord, then copy it to paste anywhere" data-tip-pos="up">${ic("share")}Share</button>
<button class="b b--tall" data-act="upload-p" data-k="upload-p" data-tip="Upload this clip to your cloud storage (set it up on the Storage page)" data-tip-pos="left">${ic("upload")}Upload</button></div>`}
</div>${S.theater ? "" : `<aside class="card card--pad details" aria-label="Details"><h4 class="ct">${ic("info")}Details</h4><dl>${details.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
<p class="details__help">Drag the handles (or press I and O) to choose the part to keep. Trimming copies it without re-encoding. Trim &amp; Save moves the original to the Recycle Bin.</p></aside>`}</div>`;
  },
};

// A screenshot: shown full size with its details, without playback, trimming or compression (player.slint `image`).
function viewer(c) {
  const menu = [["copy", "Copy screenshot", "file"], ["open", "Open in default viewer", "open"], ["folder", "Open file location", "folder"], ["delete", "Move to Recycle Bin", "trash"]];
  const details = [["Game", c.game], ["Size", size(c.mb)], ["Image", "4106 × 2160 · PNG"], ["Saved", date(c.at)]];
  return `${S.theater ? "" : `<div class="ph ph--player"><button class="ib" data-act="back" data-k="back" aria-label="Back" data-tip="Back to your clips and screenshots (Esc)">${ic("back")}</button><div class="ph__t"><h3>${esc(c.title)}</h3><p>${esc(c.game)} · ${sub(c)}</p></div>
<div class="dd"><button class="ib" data-act="pop" data-k="pmore" aria-haspopup="menu" aria-expanded="false" aria-label="More actions" data-tip="More actions (or right-click the screenshot)" data-tip-pos="left">${ic("more")}</button><div class="pop pop--menu pop--end" role="menu" hidden>${menuItems(menu, c.id)}</div></div></div>`}
<div class="player"><div class="player__main">
<div class="vid"><div class="vid__frame vid__frame--img"><img src="${c.image}" alt="${esc(c.title)}, ${esc(c.game)} screenshot"></div>
${S.theater ? `<div class="vid__ctrl"><div class="vid__row"><span class="spacer"></span><button class="ib ib--tx" data-act="theater" data-k="theater" aria-pressed="true" aria-label="Exit full screen" data-tip="Exit full screen (F or Esc)" data-tip-pos="left">${ic("open")}</button></div></div>` : ""}</div>
${S.theater ? "" : `<div class="pacts"><button class="b b--p b--tall" data-act="cmd" data-cmd="copy" data-id="${c.id}" data-k="img-copy" data-tip="Copy the screenshot, to paste it into Discord or a chat with Ctrl+V" data-tip-pos="up">${ic("file")}Copy</button>
<button class="b b--tall" data-act="theater" data-k="theater" data-tip="Show the screenshot full screen (F)" data-tip-pos="up">${ic("open")}Full Screen</button>
<button class="b b--tall" data-act="cmd" data-cmd="folder" data-id="${c.id}" data-k="img-folder" data-tip="Open the folder with this screenshot in Explorer" data-tip-pos="left">${ic("folder")}Show in Folder</button></div>`}
</div>${S.theater ? "" : `<aside class="card card--pad details" aria-label="Details"><h4 class="ct">${ic("info")}Details</h4><dl>${details.map(([l, v]) => `<div><dt>${l}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></aside>`}</div>`;
}

/* Overlays (dialogs, tray) ------------------------------------------------ */

function overlay() {
  if (S.tray) {
    return `<div class="tray" role="status"><span class="logo"></span><b>ClipZero is still running in the tray</b><p>It keeps recording and saves clips on ${esc(hotkey())}. Double-click the tray icon to open it again.</p><button class="b b--p b--tall" data-act="untray" data-k="untray">Open ClipZero</button></div>`;
  }
  const d = S.dialog;
  if (!d) return "";
  const shell = (title, icon, body, foot, wide) => `<div class="scrim" data-act="scrim"><div class="dlg${wide ? " dlg--wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="dlg-t">
<div class="dlg__head">${ic(icon)}<h4 id="dlg-t">${title}</h4><button class="ib" data-act="dlg-close" data-k="dlg-x" aria-label="Close" data-tip="Close (Esc)" data-tip-pos="left">${ic("close")}</button></div>${body}<div class="dlg__foot">${foot}</div></div></div>`;
  if (d.type === "share") {
    const c = clipById(d.id), P = S.player?.id === d.id ? S.player : null;
    const secs = P ? P.hi - P.lo : c.secs;
    const src = (c.mb * secs) / c.secs, target = PRESET_MB[d.preset], out = Math.min(src, target * 0.96);
    const res = secs <= 35 ? "1080p 60 FPS" : secs <= 70 ? "720p 60 FPS" : "720p 30 FPS";
    const busy = d.state === 1;
    return shell("Compress &amp; Share", "share", `
<div class="dlg__clip"><img src="${pic(c)}" alt="" width="160" height="90"><div><b>${esc(c.title)}</b><small>${clock(secs)} · ${size(src)}</small><em>${src <= target ? `Already fits: copied as it is (${size(src)})` : `About ${out.toFixed(1)} MB at ${res}`}</em></div></div>
${row("Target size", "Chat apps refuse files above their limit.", dd("preset", ROWS.preset.options, d.preset, "Target size", { w: 210, off: busy }))}
${row("Mode", MODE_HINTS[d.mode], dd("smode", ROWS.mode.options, d.mode, "Compression mode", { w: 210, off: busy }))}
${busy ? `<div class="prog"><div class="bar" role="progressbar" aria-label="Compressing" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(d.progress)}"><i style="--w:${d.progress}%"></i></div><small class="muted" data-dprog>Compressing… ${Math.round(d.progress)}%</small></div>` : ""}
${d.state === 3 ? `<div class="result" role="status"><b>${out.toFixed(1)} MB</b><span class="okbadge">${ic("check")}${d.preset < 2 ? "Discord Ready" : `Fits ${target} MB`}</span><span class="muted">${d.copy ? "Copied. Paste it into Discord with Ctrl+V." : "Saved next to your clips."}</span></div>` : ""}`,
    busy ? `<button class="b" data-act="share-cancel" data-k="share-cancel">Cancel</button>`
      : `<button class="b" data-act="compress" data-copy="0" data-k="compress-0">${ic("download")}Compress &amp; Save</button><button class="b b--p" data-act="compress" data-copy="1" data-k="compress-1">${ic("share")}Compress &amp; Copy</button>`, true);
  }
  if (d.type === "addgame") {
    return shell(d.sw ? "Record another program" : "Add a game", "gamepad", `<p class="dlg__sub">${d.sw ? "Pick the program to record instead. It is added to your games, so it is recorded whenever it is in front." : "Start the game, then pick it here. ClipZero records it whenever it is in front."}</p>
${RUNNING.length ? "" : `<p class="muted">${d.sw ? "No other programs are open right now." : "No games are running right now."}</p>`}
${RUNNING.map(([name, exe], i) => `<button class="proc" data-act="pickgame" data-i="${i}" data-k="proc-${i}" aria-label="${d.sw ? "Record" : "Add"} ${name}"><span class="gi gi--lg" aria-hidden="true">${name[0]}</span><span><b>${name}</b><small>${exe}</small></span></button>`).join("")}`,
    `${d.sw ? "" : `<button class="b" data-act="browse" data-k="browse">${ic("folder")}Browse for .exe…</button>`}<button class="b" data-act="dlg-close" data-k="dlg-close">Cancel</button>`);
  }
  if (d.type === "prov") {
    const editing = d.index != null, p = editing ? S.providers[d.index] : B2;
    const fields = editing ? R2_FIELDS : B2.fields;
    return shell(`${editing ? "Edit" : "Add"} S3-compatible storage`, "cloud", `<p class="dlg__sub">Sample values in this preview. In the app, the secret is kept in Windows Credential Manager.</p>
<div class="fields">${fields.map(([l, v]) => `<label class="fld"><span>${l}</span><input value="${esc(v)}" readonly></label>`).join("")}</div>`,
    `<button class="b" data-act="provtest" data-k="provtest">Test connection</button><button class="b" data-act="dlg-close" data-k="dlg-close">Cancel</button><button class="b b--p" data-act="provsave" data-k="provsave">Save</button>`);
  }
  return "";
}

/* Shell, render, focus -------------------------------------------------- */

let root, app, sideEl, mainEl, ovEl, toastEl, openPop = null, lastPage = null, visible = true, opener = null;

function side() {
  const cur = S.page === "player" ? "home" : S.page;
  const [kind, text, detail] = S.paused ? ["paused", "Paused", "Resume from Home or the tray"] : ["ok", `Recording ${S.recGame}`, `Press ${hotkey()} to clip`];
  return `<div class="side__logo"><span class="logo" aria-hidden="true"></span><b>ClipZero</b></div>
${NAV.map(([id, label, icon]) => `<button class="navi" data-act="nav" data-page="${id}" data-k="nav-${id}" aria-label="${label}"${cur === id ? ' aria-current="page"' : ""}>${ic(icon)}<span>${label}</span></button>`).join("")}
<div class="side__status" role="status"><i class="is-${kind}" aria-hidden="true"></i><div><b>${esc(text)}</b><small>${esc(detail)}</small></div></div>
<div class="side__ver">v${VERSION}</div>`;
}

function render() {
  const pageEl = mainEl.querySelector(".page");
  const same = lastPage === S.page;
  const scroll = same && pageEl ? pageEl.scrollTop : 0;
  const a = document.activeElement;
  const key = root.contains(a) ? a.dataset.k : null;
  const caret = key && a.selectionStart != null ? a.selectionStart : null;
  closePop();
  app.dataset.theme = S.set.theme === 1 ? "light" : "dark";
  app.style.setProperty("--a", ACCENTS[S.set.accent][1]);
  app.style.setProperty("--on-a", S.set.accent >= 2 && S.set.accent <= 5 ? "#fff" : "#141414");
  app.classList.toggle("is-theater", S.theater && S.page === "player");
  app.classList.toggle("no-anim", !S.set.anim);
  sideEl.innerHTML = side();
  mainEl.innerHTML = `<div class="page" data-page="${S.page}"${same ? ' style="animation:none"' : ""}>${PAGES[S.page]()}</div>`;
  mainEl.firstChild.scrollTop = scroll;
  ovEl.innerHTML = overlay();
  syncVideo();
  lastPage = S.page;
  const target = key && root.querySelector(`[data-k="${CSS.escape(key)}"]`);
  if (target) {
    target.focus({ preventScroll: true });
    if (caret != null && target.setSelectionRange) target.setSelectionRange(caret, caret);
  }
}

function go(page) {
  if (page !== "player") { S.player = null; S.theater = false; }
  S.page = page;
  S.renaming = null;
  S.sel.clear();
  render();
}

/* Popups: dropdown listboxes and menus share one controller. */
function showPop(btn) {
  closePop();
  const pop = btn.nextElementSibling;
  pop.hidden = false;
  btn.setAttribute("aria-expanded", "true");
  const box = (btn.closest(".page, .dlg") || app).getBoundingClientRect();
  const r = pop.getBoundingClientRect(), b = btn.getBoundingClientRect();
  if (r.bottom > box.bottom - 4 && b.top - box.top > box.bottom - b.bottom) pop.classList.add("up");
  if (r.right > box.right - 4) pop.classList.add("right");
  openPop = { btn, pop };
  (pop.querySelector('[aria-selected="true"]') || pop.querySelector(".opt"))?.focus({ preventScroll: false });
}
function closePop(focusBtn) {
  if (!openPop) return;
  const { btn, pop } = openPop;
  openPop = null;
  pop.hidden = true;
  pop.classList.remove("up", "right");
  btn.setAttribute("aria-expanded", "false");
  if (focusBtn) btn.focus();
}

let toastTimer, toastAction = null;
function toast(msg, icon = "check", action = null, ms) {
  toastAction = action;
  toastEl.innerHTML = `${ic(icon)}<span>${esc(msg)}</span>${action ? `<button class="b" data-act="toast">${esc(action.label)}</button>` : ""}`;
  toastEl.hidden = false;
  toastEl.style.animation = "none";
  void toastEl.offsetWidth;
  toastEl.style.animation = "";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastEl.hidden = true), ms || (action ? 5000 : 3000));
}

/* Actions --------------------------------------------------------------- */

function quickClip() {
  toast(S.paused ? "Nothing to save yet. Recording is paused." : NO_SAVE, "info");
}

function play(id) {
  const c = clipById(id);
  if (!c) return;
  S.player = { id, pos: 0, playing: !c.image, muted: false, lo: 0, hi: c.secs };
  S.page = "player";
  S.sel.clear();
  S.renaming = null;
  render();
  root.querySelector('[data-k="pp"]')?.focus({ preventScroll: true });
}

function removeClips(ids) {
  const removed = ids.map((id) => [S.clips.findIndex((c) => c.id === id), clipById(id)]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]);
  if (!removed.length) return;
  S.clips = S.clips.filter((c) => !ids.includes(c.id));
  ids.forEach((id) => S.sel.delete(id));
  if (S.player && ids.includes(S.player.id)) { S.page = "home"; S.player = null; S.theater = false; }
  render();
  toast(removed.length === 1 ? "Moved to the Recycle Bin" : `${removed.length} clips moved to the Recycle Bin`, "trash",
    { label: "Undo", run: () => { removed.forEach(([i, c]) => S.clips.splice(i, 0, c)); render(); } });
}

function upload(id) {
  const to = activeProviders();
  if (!to.length) return toast("Add or turn on a storage provider first", "cloud", { label: "Storage", run: () => go("storage") });
  const c = clipById(id);
  const names = to.map((p) => p.name).join(" and ");
  const u = { id: S.nextUp++, title: c.title, detail: `To ${names} · 0%`, progress: 0, state: 1 };
  S.uploads.unshift(u);
  if (S.page === "storage") render();
  toast(`Uploading ${c.title}…`, "upload", S.page === "storage" ? null : { label: "View", run: () => go("storage") });
  const tick = () => {
    if (u.state !== 1) return;
    u.progress = Math.min(1, u.progress + 0.05 + Math.random() * 0.08);
    if (u.progress >= 1) {
      u.state = 2;
      u.detail = `Uploaded to ${names} · ${size(c.mb)}`;
      if (S.page === "storage" && !openPop) render();
      return toast(`${c.title} uploaded. Link copied.`, "check");
    }
    u.detail = `To ${names} · ${Math.round(u.progress * 100)}%`;
    const el = root.querySelector(`[data-up="${u.id}"]`);
    if (el) { el.querySelector(".bar i").style.setProperty("--w", `${u.progress * 100}%`); el.querySelector("[data-up-detail]").textContent = u.detail; }
    setTimeout(tick, 220);
  };
  setTimeout(tick, 220);
}

function command(cmd, id) {
  const c = clipById(id);
  if (!c) return;
  if (cmd === "play") play(id);
  else if (cmd === "open") toast(c.image ? "Opens the screenshot in your default image viewer" : "Opens the clip in your default video player", "open");
  else if (cmd === "share") openShare(id);
  else if (cmd === "star") { c.star = !c.star; render(); }
  else if (cmd === "copy") toast(`${c.image ? "Screenshot" : "Clip"} copied. Paste it anywhere with Ctrl+V.`, "file");
  else if (cmd === "upload") upload(id);
  else if (cmd === "folder") toast(`Opens Videos\\ClipZero\\${c.game} in Explorer, with the clip selected`, "folder");
  else if (cmd === "rename") { S.renaming = id; render(); const inp = root.querySelector(`[data-ren="${id}"]`); inp?.focus(); inp?.select(); }
  else if (cmd === "delete") removeClips([id]);
}

function openShare(id) { openDialog({ type: "share", id, preset: S.set.preset, mode: S.set.mode, state: 0, progress: 0, copy: true }); }

function openDialog(d) {
  opener = document.activeElement;
  S.dialog = d;
  render();
  ovEl.querySelector(".dlg__foot .b--p, .dlg__foot button, .dlg button")?.focus();
}
function closeDialog() {
  S.dialog = null;
  render();
  if (opener && root.contains(opener) && opener.isConnected) opener.focus();
  else (root.querySelector('[data-k="share-open"]') || root.querySelector(".navi[aria-current]"))?.focus();
}

function compress(copy) {
  const d = S.dialog;
  if (!d || d.state === 1) return;
  Object.assign(d, { state: 1, progress: 0, copy });
  render();
  ovEl.querySelector('[data-k="share-cancel"]')?.focus();
  const tick = () => {
    if (S.dialog !== d || d.state !== 1) return;
    d.progress = Math.min(100, d.progress + [16, 9, 5][d.mode] + Math.random() * 6);
    if (d.progress >= 100) { d.state = 3; render(); ovEl.querySelector('[data-k="compress-1"]')?.focus(); return; }
    const bar = ovEl.querySelector('[role="progressbar"]');
    if (bar) { bar.firstElementChild.style.setProperty("--w", `${d.progress}%`); bar.setAttribute("aria-valuenow", Math.round(d.progress)); ovEl.querySelector("[data-dprog]").textContent = `Compressing… ${Math.round(d.progress)}%`; }
    setTimeout(tick, 140);
  };
  setTimeout(tick, 140);
}

function setDD(key, i) {
  if (key === "fGame" || key === "fDate" || key === "sort") S[key] = i;
  else if (key === "preset" && S.dialog) { S.dialog.preset = i; S.dialog.state = 0; }
  else if (key === "smode" && S.dialog) { S.dialog.mode = i; S.dialog.state = 0; }
  else if (key === "cgb") S.clean.gb = i;
  else if (key === "cdays") S.clean.days = i;
  else {
    if (ROWS[key]?.custom && i === ROWS[key].options.length - 1 && !isCustom(key)) S.cust[key] = val(key);
    S.set[key] = i;
  }
  render();
}

function toggleSel(id) {
  S.sel.has(id) ? S.sel.delete(id) : S.sel.add(id);
  render();
}

/* Player: trim range, playhead and the controls that show them. */
function setRange(lo, hi) {
  const P = S.player, c = clipById(P.id);
  P.lo = Math.max(0, Math.min(lo, c.secs - 0.5));
  P.hi = Math.min(c.secs, Math.max(hi, P.lo + 0.5));
  if (P.pos < P.lo || P.pos > P.hi) P.pos = P.lo;
  updatePlayer();
}

// Clips with real footage keep one <video>; each render moves it into the new player markup.
let vidEl = null;
function syncVideo() {
  const P = S.player, slot = root.querySelector("[data-video]");
  if (!P) return;
  const c = clipById(P.id);
  if (slot) {
    if (!vidEl || vidEl.dataset.id !== String(c.id)) {
      vidEl = Object.assign(document.createElement("video"), { src: c.video, playsInline: true, preload: "auto" });
      if (c.poster) vidEl.poster = c.poster;
      vidEl.dataset.id = c.id;
      vidEl.setAttribute("aria-label", `${c.title}, ${c.game} gameplay`);
    }
    slot.replaceWith(vidEl);
  }
  if (!vidEl?.isConnected) return;
  vidEl.muted = P.muted;
  if (Math.abs(vidEl.currentTime - P.pos) > 0.3) vidEl.currentTime = P.pos;
  if (P.playing && vidEl.paused) vidEl.play().catch(() => {});
  else if (!P.playing && !vidEl.paused) vidEl.pause();
}

function updatePlayer() {
  const P = S.player;
  if (!P) return;
  syncVideo();
  const c = clipById(P.id);
  const pct = (t) => `${((t / c.secs) * 100).toFixed(3)}%`;
  const range = root.querySelector("[data-seek]");
  if (range) {
    if (document.activeElement !== range) range.value = P.pos;
    range.style.setProperty("--p", pct(P.pos));
    range.setAttribute("aria-valuetext", `${clock(P.pos)} of ${clock(c.secs)}`);
  }
  const time = root.querySelector("[data-ptime]");
  if (time) time.textContent = `${clock(P.pos)} / ${clock(c.secs)}`;
  const strip = root.querySelector("[data-strip]");
  if (!strip) return;
  strip.style.setProperty("--lo", pct(P.lo));
  strip.style.setProperty("--hi", pct(P.hi));
  strip.style.setProperty("--pos", pct(P.pos));
  for (const [h, t] of [["lo", P.lo], ["hi", P.hi]]) {
    const el = strip.querySelector(`[data-h="${h}"]`);
    el.setAttribute("aria-valuenow", t.toFixed(1));
    el.setAttribute("aria-valuetext", precise(t));
  }
  for (const [k, v] of [["lo", P.lo], ["len", P.hi - P.lo], ["hi", P.hi]]) {
    const box = root.querySelector(`[data-tf="${k}"][role="spinbox"]`);
    box.firstElementChild.textContent = precise(v);
    box.setAttribute("aria-valuenow", v.toFixed(1));
    box.setAttribute("aria-valuetext", precise(v));
  }
  const trimmed = isTrimmed(P, c);
  root.querySelector('[data-act="trim"]').setAttribute("aria-disabled", !trimmed);
  root.querySelector("[data-dup]").textContent = trimmed ? "Save as New Clip" : "Duplicate Clip";
}

function step(key, d) {
  const P = S.player;
  if (key === "lo") setRange(P.lo + d, P.hi);
  else setRange(P.lo, P.hi + d);
}

function mark(which) {
  const P = S.player;
  if (which === "in") setRange(Math.min(P.pos, P.hi - 0.5), P.hi);
  else setRange(P.lo, Math.max(P.pos, P.lo + 0.5));
  toast(`${which === "in" ? "Start" : "End"} set at ${precise(which === "in" ? P.lo : P.hi)}`, "scissors", null, 1600);
}

function trim() {
  const P = S.player, c = clipById(P.id);
  if (!isTrimmed(P, c)) return toast("Drag the handles or press I and O to choose the part to keep", "info");
  const keep = P.hi - P.lo;
  c.mb = (c.mb * keep) / c.secs;
  c.secs = Math.round(keep * 10) / 10;
  Object.assign(P, { lo: 0, hi: c.secs, pos: 0, playing: false });
  render();
  toast(`Trimmed to ${clock(c.secs)} without re-encoding. The original is in the Recycle Bin.`, "scissors");
}

function duplicate() {
  toast(NO_SAVE, "info");
}

function onClick(e) {
  const el = e.target.closest("[data-act]");
  if (openPop && !(el && openPop.pop.contains(el)) && el !== openPop.btn) closePop();
  const card = e.target.closest(".clip");
  // Ctrl or Shift + click selects, as in the app; a click elsewhere on a card plays it.
  if (card && !e.target.closest("input") && (!el || el.dataset.act === "play")) {
    const id = Number(card.dataset.id);
    if (e.ctrlKey || e.metaKey || e.shiftKey) return toggleSel(id);
    if (!el) return play(id);
  }
  if (!el || !root.contains(el)) return;
  const act = el.dataset.act, id = Number(el.dataset.id), i = Number(el.dataset.i);
  if (el.getAttribute("aria-disabled") === "true" && act !== "quick" && act !== "trim") return;
  switch (act) {
    case "nav": go(el.dataset.page); break;
    case "pop": openPop?.btn === el ? closePop() : showPop(el); break;
    case "pick": { const k = el.dataset.dd; closePop(); setDD(k, i); root.querySelector(`[data-k="dd-${k}"]`)?.focus(); break; }
    case "cmd": closePop(); command(el.dataset.cmd, id); break;
    case "play": play(id); break;
    case "select": toggleSel(id); break;
    case "star": { const c = clipById(id); c.star = !c.star; render(); break; }
    case "share": openShare(id); break;
    case "sel-star": { const cs = [...S.sel].map(clipById); const on = !cs.every((c) => c.star); cs.forEach((c) => (c.star = on)); render(); toast(on ? `Starred ${cs.length} clips` : `Removed the star from ${cs.length} clips`, "star"); break; }
    case "sel-copy": toast(`${S.sel.size} clip${S.sel.size === 1 ? "" : "s"} copied. Paste anywhere with Ctrl+V.`, "file"); break;
    case "sel-del": removeClips([...S.sel]); break;
    case "sel-clear": S.sel.clear(); render(); root.querySelector('[data-k="search"]')?.focus(); break;
    case "pause": S.paused = !S.paused; if (!S.paused) S.recStart = Date.now(); render(); toast(S.paused ? "Recording paused" : `Recording ${S.recGame} again`, S.paused ? "pause" : "play"); break;
    case "quick": quickClip(); break;
    case "shot": quickClip(); break;
    case "staronly": S.starOnly = !S.starOnly; render(); break;
    case "addgame": openDialog({ type: "addgame" }); break;
    case "pickgame": {
      const [name, exe] = RUNNING[i], sw = S.dialog.sw;
      if (!S.games.some((g) => g.exe === exe)) S.games.unshift({ name, exe, on: true, custom: true });
      if (sw) { S.recGame = name; S.recStart = Date.now(); }
      closeDialog();
      toast(sw ? `Recording ${name} now. It was added to your games.` : `${name} added. It is recorded whenever it is in front.`, "gamepad");
      break;
    }
    case "switchgame": openDialog({ type: "addgame", sw: true }); break;
    case "browse": toast("In the app, this opens a file picker for the game's .exe", "folder"); break;
    case "rmgame": { const [g] = S.games.splice(i, 1); render(); toast(`${g.name} removed`, "trash"); break; }
    case "addprov":
      if (i === 0) openDialog({ type: "prov" });
      else if (S.providers.some((p) => p.drive)) toast("Google Drive is already connected", "info");
      else { S.providers.push({ name: "Google Drive", detail: "Folder ClipZero · only files ClipZero creates", drive: true, on: true }); render(); toast("Google Drive added. In the app, you sign in with Google in your browser.", "cloud"); }
      break;
    case "editprov": openDialog({ type: "prov", index: i }); break;
    case "rmprov": { const [p] = S.providers.splice(i, 1); render(); toast(`${p.name} removed. Uploaded clips stay there.`, "trash"); break; }
    case "provtest": toast("Connected. The bucket is writable.", "check"); break;
    case "provsave": {
      const d = S.dialog;
      if (d.index == null && !S.providers.some((p) => p.name === B2.name)) S.providers.push({ name: B2.name, detail: B2.detail, drive: false, on: true });
      closeDialog(); toast(d.index == null ? `${B2.name} added` : "Saved", "cloud"); break;
    }
    case "upcancel": { const u = S.uploads.find((x) => x.id === i); if (u) { u.state = 0; S.uploads = S.uploads.filter((x) => x !== u); render(); toast("Upload canceled", "close"); } break; }
    case "uplink": toast("Link copied", "check"); break;
    case "upclear": S.uploads = S.uploads.filter((u) => u.state !== 2); render(); break;
    case "folder": toast("Opens C:\\Users\\You\\Videos\\ClipZero in Explorer", "folder"); break;
    case "chfolder": toast("In the app, this asks for a new folder. Existing clips stay where they are.", "folder"); break;
    case "rowbtn": toast(ROWS[el.dataset.id].toast, "info"); break;
    case "stab": S.stab = i; render(); break;
    case "accent": S.set.accent = i; render(); break;
    case "hotkey": S.capture = S.capture === el.dataset.id ? null : el.dataset.id; render(); break;
    case "back": go("home"); break;
    case "toggle": { const P = S.player; if (!P.playing && P.pos >= P.hi - 0.05) P.pos = P.lo; P.playing = !P.playing; render(); break; }
    case "mute": S.player.muted = !S.player.muted; render(); break;
    case "theater": S.theater = !S.theater; render(); root.querySelector('[data-k="theater"]')?.focus(); break;
    case "step": step(el.dataset.tf, Number(el.dataset.d)); break;
    case "trim": trim(); break;
    case "dup": duplicate(); break;
    case "share-open": openShare(S.player.id); break;
    case "upload-p": upload(S.player.id); break;
    case "compress": compress(el.dataset.copy === "1"); break;
    case "share-cancel": S.dialog.state = 0; render(); ovEl.querySelector('[data-k="compress-1"]')?.focus(); break;
    case "dlg-close": closeDialog(); break;
    case "scrim": if (e.target === el) closeDialog(); break;
    case "toast": toastEl.hidden = true; toastAction?.run(); break;
    case "min": case "close": S.tray = true; S.dialog = null; render(); root.querySelector('[data-k="untray"]')?.focus(); break;
    case "untray": S.tray = false; render(); root.querySelector(".navi[aria-current]")?.focus(); break;
    case "max": setMax(!root.classList.contains("is-max")); break;
  }
}

// "Custom…" box: applied on Enter or when it loses focus. An unreadable number keeps the value;
// a preset's number selects that preset, as in the app.
function commitCustom(el) {
  const id = el.dataset.custom, r = ROWS[id], n = Math.round(Number(el.value));
  if (el.value.trim() !== "" && Number.isFinite(n) && n > 0) {
    const lim = { res: [240, 4320], fps: [10, 240], bitrate: [1, 150], len: [5, 1800] }[id];
    const v = Math.min(lim[1], Math.max(lim[0], n));
    const preset = r.values.findIndex((x, i) => x === v && !(id === "res" && i === 0));
    if (preset >= 0) S.set[id] = preset;
    else S.cust[id] = v;
  }
  setTimeout(render); // after a blur, let focus reach whatever was clicked first
}

function onChange(e) {
  if (e.target.matches?.("[data-custom]")) return commitCustom(e.target);
  const el = e.target;
  const kind = el.dataset.chg;
  if (!kind) return;
  if (kind === "game") S.games[Number(el.dataset.i)].on = el.checked;
  else if (kind === "set") S.set[el.dataset.id] = el.checked;
  else if (kind === "prov") S.providers[Number(el.dataset.i)].on = el.checked;
  else if (kind === "up") S.upload[el.dataset.id] = el.checked;
  render();
}

function onInput(e) {
  const el = e.target;
  if (el.matches("[data-search]")) { S.q = el.value; render(); }
  else if (el.matches("[data-seek]") && S.player) { S.player.pos = Number(el.value); updatePlayer(); }
}

/* Trim strip: drag a handle to trim, anywhere else to seek. */
let drag = null;
function onPointerDown(e) {
  const strip = e.target.closest("[data-strip]");
  if (!strip || e.button !== 0) return;
  const P = S.player, c = clipById(P.id), r = strip.getBoundingClientRect();
  const at = (x) => Math.max(0, Math.min(1, (x - r.left) / r.width)) * c.secs;
  const toLo = Math.abs(e.clientX - (r.left + (P.lo / c.secs) * r.width)), toHi = Math.abs(e.clientX - (r.left + (P.hi / c.secs) * r.width));
  drag = { at, mode: toLo < 16 && toLo <= toHi ? "lo" : toHi < 16 ? "hi" : "seek" };
  strip.setPointerCapture(e.pointerId);
  e.preventDefault();
  (drag.mode === "seek" ? strip : strip.querySelector(`[data-h="${drag.mode}"]`)).focus?.({ preventScroll: true });
  onPointerMove(e);
}
function onPointerMove(e) {
  if (!drag || !S.player) return;
  const t = drag.at(e.clientX), P = S.player;
  if (drag.mode === "lo") setRange(Math.min(t, P.hi - 0.5), P.hi);
  else if (drag.mode === "hi") setRange(P.lo, Math.max(t, P.lo + 0.5));
  else { P.pos = Math.max(P.lo, Math.min(P.hi, t)); updatePlayer(); }
}

const MODS = ["Control", "Alt", "Shift", "Meta"];
function onKey(e) {
  const t = e.target;
  // Hotkey capture, as in the app's HotkeyBox.
  if (S.capture) {
    e.preventDefault();
    e.stopPropagation(); // the new hotkey must not also fire a Clip
    if (e.key === "Escape") { S.capture = null; render(); return; }
    if (MODS.includes(e.key) || e.key === "Tab") return;
    const k = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key;
    S.set[S.capture] = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", k].filter(Boolean).join("+");
    toast(`${ROWS[S.capture].label.replace(/ \(.*/, "")} is now ${S.set[S.capture]}`, "keyboard");
    S.capture = null;
    render();
    return;
  }
  if (t.matches("[data-ren]")) {
    if (e.key === "Enter") { t.dataset.enter = "1"; t.blur(); }
    else if (e.key === "Escape") { e.stopPropagation(); S.renaming = null; render(); root.querySelector(`[data-k="more-${t.dataset.ren}"]`)?.focus(); }
    return;
  }
  if (openPop) {
    const items = [...openPop.pop.querySelectorAll(".opt")];
    const at = items.indexOf(document.activeElement);
    const move = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }[e.key];
    if (move != null) { e.preventDefault(); items[(move + items.length) % items.length].focus(); return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePop(true); return; }
    if (e.key === "Tab") closePop();
    return;
  }
  if (e.key === "Escape") {
    if (S.dialog) { e.stopPropagation(); return closeDialog(); }
    if (S.page === "player") { e.stopPropagation(); if (S.theater) { S.theater = false; render(); } else go("home"); return; }
    if (S.sel.size && t.type !== "search") { e.stopPropagation(); S.sel.clear(); render(); return; }
  }
  if (S.dialog && e.key === "Tab") {
    const f = [...ovEl.querySelectorAll("button:not([tabindex='-1']), input")];
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    return;
  }
  if (S.page === "home" && !S.dialog && !t.matches("input")) {
    if (e.key === "Delete" && S.sel.size) { e.preventDefault(); return removeClips([...S.sel]); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") { e.preventDefault(); visibleClips().forEach((c) => S.sel.add(c.id)); return render(); }
  }
  if (S.page !== "player" || S.dialog) return;
  const P = S.player;
  if (clipById(P.id).image) { if (e.key.toLowerCase() === "f") root.querySelector('[data-act="theater"]').click(); return; }
  if (t.matches("[data-h]") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
    e.preventDefault();
    const d = (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 1 : 0.1);
    return t.dataset.h === "lo" ? setRange(P.lo + d, P.hi) : setRange(P.lo, P.hi + d);
  }
  if (t.matches('[role="spinbox"]') && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
    e.preventDefault();
    return step(t.dataset.tf, e.key === "ArrowUp" ? 0.1 : -0.1);
  }
  if (t.matches("input[type=search]")) return;
  const k = e.key.toLowerCase();
  if (k === " " && !t.matches("button")) { e.preventDefault(); root.querySelector('[data-k="pp"]').click(); }
  else if (k === "i" && !S.theater) mark("in");
  else if (k === "o" && !S.theater) mark("out");
  else if (k === "m") root.querySelector('[data-act="mute"]').click();
  else if (k === "f") root.querySelector('[data-act="theater"]').click();
}

function onBlur(e) {
  const t = e.target;
  if (!t.matches?.("[data-ren]")) return;
  const c = clipById(Number(t.dataset.ren));
  if (c && S.renaming === c.id) {
    const v = t.value.trim();
    if (v && v !== c.title) c.title = v;
    S.renaming = null;
    const back = t.dataset.enter && `[data-k="more-${c.id}"]`;
    queueMicrotask(() => { render(); if (back) root.querySelector(back)?.focus(); });
  }
}

let backdrop;
function setMax(on) {
  root.classList.toggle("is-max", on);
  if (on) {
    backdrop = document.createElement("div");
    backdrop.className = "preview-backdrop";
    backdrop.addEventListener("click", () => setMax(false));
    root.before(backdrop);
  } else backdrop?.remove();
  const b = root.querySelector('[data-act="max"]');
  b.setAttribute("aria-label", on ? "Restore" : "Maximize");
  b.dataset.tip = on ? "Restore (Esc)" : "Maximize";
  document.body.style.overflow = on ? "hidden" : "";
}

export function initPreview(el) {
  root = el;
  root.innerHTML = `<div class="app" data-theme="dark">
<div class="app__bar"><span class="app__title"><span class="logo" aria-hidden="true"></span>ClipZero</span>
<div class="wbtns"><button class="wbtn" data-act="min" data-k="min" aria-label="Minimize" data-tip="Minimize" data-tip-pos="left">${ic("minus")}</button><button class="wbtn" data-act="max" data-k="max" aria-label="Maximize" data-tip="Maximize" data-tip-pos="left">${ic("square")}</button><button class="wbtn wbtn--close" data-act="close" data-k="close" aria-label="Close to tray" data-tip="Close (keeps running in the tray)" data-tip-pos="left">${ic("x")}</button></div></div>
<div class="app__body"><nav class="side" aria-label="App pages"></nav><div class="main"></div></div>
<div class="ov"></div>
<div class="toast" role="status" aria-live="polite" hidden></div></div>`;
  app = root.firstElementChild;
  sideEl = app.querySelector(".side");
  mainEl = app.querySelector(".main");
  ovEl = app.querySelector(".ov");
  toastEl = app.querySelector(".toast");
  render();

  root.addEventListener("click", onClick);
  root.addEventListener("dblclick", (e) => { if (e.target.closest(".vid__frame")) { S.theater = !S.theater; render(); } });
  root.addEventListener("contextmenu", (e) => {
    const card = e.target.closest(".clip");
    if (!card || e.target.closest("input")) return;
    e.preventDefault();
    showPop(card.querySelector('[aria-haspopup="menu"]'));
  });
  root.addEventListener("change", onChange);
  root.addEventListener("input", onInput);
  root.addEventListener("keydown", onKey);
  root.addEventListener("focusout", onBlur);
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerup", () => (drag = null));
  root.addEventListener("pointercancel", () => (drag = null));
  document.addEventListener("pointerdown", (e) => { if (openPop && !root.contains(e.target)) closePop(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("is-max") && !S.dialog && !openPop && S.page !== "player") setMax(false);
    // The Clip hotkey works while the preview is pointed at or focused, like the app's global hotkey in game.
    const combo = [e.ctrlKey && "Ctrl", e.altKey && "Alt", e.shiftKey && "Shift", e.key.length === 1 ? e.key.toUpperCase() : e.key].filter(Boolean).join("+");
    if (!S.capture && combo === hotkey() && !S.tray && !e.target.matches?.("input, textarea") && (root.matches(":hover") || root.contains(document.activeElement))) {
      e.preventDefault();
      quickClip();
    } else if (!S.capture && combo === S.set.shot && !S.tray && !e.target.matches?.("input, textarea") && (root.matches(":hover") || root.contains(document.activeElement))) {
      e.preventDefault();
      quickClip();
    }
  });

  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(root);
  setInterval(() => {
    if (!visible || S.paused) return;
    const t = root.querySelector("[data-rec-time]");
    if (t) t.textContent = clock((Date.now() - S.recStart) / 1000);
  }, 1000);
  setInterval(() => {
    const P = S.player;
    if (!P || !P.playing || !visible || drag) return;
    const live = vidEl?.isConnected && !vidEl.paused && vidEl.readyState > 1; // real footage sets the clock
    P.pos = Math.min(P.hi, Math.max(P.lo, live ? vidEl.currentTime : P.pos + 0.1));
    if (P.pos >= P.hi) { P.playing = false; render(); }
    else updatePlayer();
  }, 100);
}
