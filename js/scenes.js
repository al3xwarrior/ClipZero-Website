// Stand-in gameplay frames for the preview's clip thumbnails, drawn in code as small SVGs.
// (The real app shows frames from your own clips.) Each clip's seed varies the scene.

const cache = new Map();

function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const n = (v) => Math.round(v * 10) / 10;
const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const txt = (x, y, s, size, anchor = "middle", fill = "#fff") =>
  `<text x="${x}" y="${y}" font-family="Segoe UI,Arial,sans-serif" font-size="${size}" font-weight="700" fill="${fill}" text-anchor="${anchor}">${s}</text>`;
const vignette = `<defs><radialGradient id="vg" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient></defs><rect width="320" height="180" fill="url(#vg)"/>`;

/* A blocky voxel world: day, dusk or night. */
function voxel(r, v) {
  const f = [1, 0.8, 0.45][v];
  const sky = [["#6f9ef5", "#bcd6ff"], ["#46508f", "#f3a35f"], ["#0b1033", "#28336b"]][v];
  let s = `<defs>${grad("s", ...sky)}</defs><rect width="320" height="180" fill="url(#s)"/>`;
  if (v === 2) for (let i = 0; i < 34; i++) s += `<rect x="${(r() * 320) | 0}" y="${(r() * 90) | 0}" width="2" height="2" fill="#fff" opacity="${n(0.35 + r() * 0.6)}"/>`;
  s += `<rect x="${(40 + r() * 220) | 0}" y="${(16 + r() * 22) | 0}" width="22" height="22" fill="${["#fff6c4", "#ffd27a", "#e8ecf5"][v]}"/>`;
  if (v < 2) for (let i = 0; i < 3; i++) {
    const x = (r() * 300) | 0, y = (20 + r() * 40) | 0, w = (36 + r() * 40) | 0;
    s += `<rect x="${x}" y="${y}" width="${w}" height="8" fill="#fff" opacity=".8"/><rect x="${x + 8}" y="${y - 6}" width="${w - 20}" height="6" fill="#fff" opacity=".8"/>`;
  }
  let h = 70 + r() * 20;
  const far = ["#8fb3cf", "#7a6b8f", "#1d2a4a"][v];
  for (let x = 0; x < 320; x += 10) {
    h = Math.max(55, Math.min(100, h + (r() - 0.5) * 14));
    s += `<rect x="${x}" y="${n(h)}" width="10" height="${n(180 - h)}" fill="${far}"/>`;
  }
  const B = 16, grass = shade("#62a83a", f), top = shade("#7cc24a", f), dirt = shade("#86603a", f), stone = shade("#7b7b7b", f);
  let hb = 4 + ((r() * 2) | 0);
  const heights = [];
  for (let c = 0; c < 20; c++) {
    if (r() < 0.35) hb = Math.max(3, Math.min(6, hb + (r() < 0.5 ? -1 : 1)));
    heights.push(hb);
    const y0 = 180 - hb * B;
    s += `<rect x="${c * B}" y="${y0}" width="${B}" height="${B}" fill="${grass}" stroke="#000" stroke-opacity=".14"/><rect x="${c * B}" y="${y0}" width="${B}" height="4" fill="${top}"/>`;
    for (let k = 1; k <= hb; k++) {
      const base = k <= 2 ? dirt : stone;
      s += `<rect x="${c * B}" y="${y0 + k * B}" width="${B}" height="${B}" fill="${shade(base, 0.9 + r() * 0.2)}" stroke="#000" stroke-opacity=".14"/>`;
    }
  }
  const tc = 3 + ((r() * 14) | 0), ty = 180 - heights[tc] * B;
  const trunk = shade("#6b4a2b", f), leaf = shade("#3f8a2e", f);
  for (let k = 1; k <= 3; k++) s += `<rect x="${tc * B}" y="${ty - k * B}" width="${B}" height="${B}" fill="${trunk}" stroke="#000" stroke-opacity=".14"/>`;
  for (let dx = -1; dx <= 1; dx++) for (let dy = 4; dy <= 5; dy++) s += `<rect x="${(tc + dx) * B}" y="${ty - dy * B}" width="${B}" height="${B}" fill="${shade(leaf, 0.9 + r() * 0.2)}" stroke="#000" stroke-opacity=".14"/>`;
  // HUD: crosshair, hearts and hotbar.
  s += `<rect x="159" y="84" width="2" height="12" fill="#fff" opacity=".9"/><rect x="154" y="89" width="12" height="2" fill="#fff" opacity=".9"/>`;
  const x0 = 97, sel = (r() * 9) | 0;
  for (let i = 0; i < 10; i++) s += `<rect x="${x0 + i * 7}" y="150" width="5" height="5" fill="#e23b3b"/>`;
  for (let i = 0; i < 9; i++) {
    s += `<rect x="${x0 + i * 14}" y="160" width="14" height="14" fill="#000" fill-opacity=".45" stroke="${i === sel ? "#fff" : "#9a9a9a"}" stroke-width="${i === sel ? 2 : 1}"/>`;
    if (i < 5) s += `<rect x="${x0 + i * 14 + 3}" y="163" width="8" height="8" fill="${["#9c9c9c", "#6b4a2b", "#62a83a", "#c9c9d6", "#d8b04a"][i]}"/>`;
  }
  return s;
}

/* A tactical shooter corridor with HUD. Two palettes per game. */
const SHOOTER = {
  Valorant: [
    { sky: ["#8ec5e6", "#f0e2c8"], a: "#d9b48a", b: "#c49a6c", far: "#e8cfa8", floor: "#a88d70", accent: "#4fb3a9", xh: "#5ef2d6", t1: "#3fb8a5", t2: "#ff4655" },
    { sky: ["#a7c7e8", "#ece6dc"], a: "#cfc6b5", b: "#b3a993", far: "#ddd5c4", floor: "#9c9384", accent: "#d65a4a", xh: "#5ef2d6", t1: "#3fb8a5", t2: "#ff4655" },
  ],
  "Counter-Strike 2": [
    { sky: ["#7fb0e0", "#e6d9b8"], a: "#d6b679", b: "#bf9d5f", far: "#e3c88e", floor: "#b89a68", crate: "#8b6a3e", xh: "#4cff4c", t1: "#5d79ae", t2: "#c69c3c" },
    { sky: ["#9fbbd6", "#efe3cc"], a: "#c9a27e", b: "#a9825f", far: "#d8b896", floor: "#9a8a72", crate: "#6f5636", xh: "#4cff4c", t1: "#5d79ae", t2: "#c69c3c" },
  ],
};
function shooter(r, v, game) {
  const p = SHOOTER[game][v % 2];
  const vx = 150 + (r() - 0.5) * 60, vy = 84 + (r() - 0.5) * 14, fw = 70 + r() * 30, fh = 46 + r() * 14;
  const L = vx - fw / 2, R = vx + fw / 2, T = vy - fh / 2, Bm = vy + fh / 2;
  const lt = 24 + r() * 30, rt = 24 + r() * 30;
  let s = `<defs>${grad("s", ...p.sky)}</defs><rect width="320" height="180" fill="url(#s)"/>`;
  s += `<rect x="${n(L)}" y="${n(T)}" width="${n(fw)}" height="${n(fh)}" fill="${p.far}"/><rect x="${n(vx - 11)}" y="${n(Bm - 30)}" width="22" height="30" fill="#2b2622" opacity=".85"/>`;
  s += `<polygon points="0,${n(lt)} ${n(L)},${n(T)} ${n(L)},${n(Bm)} 0,180" fill="${p.a}"/>`;
  s += `<polygon points="320,${n(rt)} ${n(R)},${n(T)} ${n(R)},${n(Bm)} 320,180" fill="${p.b}"/>`;
  s += `<polygon points="0,180 ${n(L)},${n(Bm)} ${n(R)},${n(Bm)} 320,180" fill="${p.floor}"/>`;
  for (let k = 1; k < 5; k++) {
    const t = k / 5;
    s += `<line x1="0" y1="${n(lt + (180 - lt) * t)}" x2="${n(L)}" y2="${n(T + (Bm - T) * t)}" stroke="${shade(p.a, 0.82)}" stroke-width="1" opacity=".7"/>`;
    s += `<line x1="320" y1="${n(rt + (180 - rt) * t)}" x2="${n(R)}" y2="${n(T + (Bm - T) * t)}" stroke="${shade(p.b, 0.82)}" stroke-width="1" opacity=".7"/>`;
  }
  for (let k = -3; k <= 3; k++) s += `<line x1="${n(vx + (k * fw) / 7)}" y1="${n(Bm)}" x2="${160 + k * 84}" y2="180" stroke="${shade(p.floor, 0.84)}" stroke-width="1"/>`;
  if (p.accent) {
    const at = (x, y0, y1) => y0 + ((y1 - y0) * (x - R)) / (320 - R);
    const x1 = R + (320 - R) * 0.22, x2 = R + (320 - R) * 0.5;
    const pt = (x, q) => { const a = at(x, T, rt), b = at(x, Bm, 180); return n(a + (b - a) * q); };
    s += `<polygon points="${n(x1)},${pt(x1, 0.3)} ${n(x2)},${pt(x2, 0.3)} ${n(x2)},${pt(x2, 0.72)} ${n(x1)},${pt(x1, 0.72)}" fill="${p.accent}" opacity=".9"/>`;
  }
  if (p.crate) {
    const cx = 18 + r() * 40, w = 46;
    s += `<polygon points="${n(cx)},126 ${n(cx + w)},126 ${n(cx + w + 10)},118 ${n(cx + 10)},118" fill="${shade(p.crate, 1.2)}"/>`;
    s += `<rect x="${n(cx)}" y="126" width="${w}" height="${w}" fill="${p.crate}"/><path d="M${n(cx)} 126L${n(cx + w)} 172M${n(cx + w)} 126L${n(cx)} 172" stroke="${shade(p.crate, 0.7)}" stroke-width="3"/><rect x="${n(cx)}" y="126" width="${w}" height="${w}" fill="none" stroke="${shade(p.crate, 0.6)}" stroke-width="3"/>`;
  }
  // Weapon, crosshair, HUD.
  s += `<polygon points="226,180 244,150 284,136 320,132 320,180" fill="#26282c"/><polygon points="246,150 284,138 320,134 320,141 286,145 251,157" fill="#3c3f46"/>`;
  if (p.accent) s += `<polygon points="262,160 300,148 300,152 263,165" fill="${p.accent}"/>`;
  s += [[156, 89, 3, 2], [161, 89, 3, 2], [159, 86, 2, 3], [159, 91, 2, 3]].map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.xh}"/>`).join("");
  s += `<rect x="128" y="6" width="22" height="14" rx="2" fill="${p.t1}" opacity=".85"/>${txt(139, 16.5, (3 + r() * 9) | 0, 9)}<rect x="170" y="6" width="22" height="14" rx="2" fill="${p.t2}" opacity=".85"/>${txt(181, 16.5, (2 + r() * 9) | 0, 9)}${txt(160, 17, `1:${String((10 + r() * 49) | 0)}`, 9)}`;
  s += `<rect x="8" y="8" width="54" height="54" rx="4" fill="#000" opacity=".35"/><path d="M16 20h20v14h14v20M22 50h12v-8" stroke="#fff" stroke-opacity=".4" fill="none" stroke-width="2"/><polygon points="35,33 39,41 31,41" fill="${p.xh}"/>`;
  s += `<rect x="236" y="8" width="76" height="11" rx="2" fill="#000" opacity=".4"/><rect x="241" y="12" width="26" height="3" fill="#fff" opacity=".8"/><rect x="281" y="12" width="26" height="3" fill="${p.t2}"/>`;
  s += `${txt(14, 168, (25 + r() * 75) | 0, 15, "start")}<rect x="14" y="172" width="56" height="3" fill="#fff" opacity=".85"/>${txt(306, 124, `${(5 + r() * 20) | 0} / 60`, 11, "end")}`;
  return s;
}

/* A car-soccer arena seen from behind the car. */
function arena(r, v) {
  const bg = [["#0d1430", "#1b2b5c"], ["#24112f", "#5a2d4f"]][v % 2];
  let s = `<defs>${grad("s", ...bg)}${grad("f", "#2c7a33", "#40a44b")}<clipPath id="fc"><polygon points="-60,180 70,80 250,80 380,180"/></clipPath><radialGradient id="ball" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#f1f1f4"/><stop offset="1" stop-color="#8d8d96"/></radialGradient></defs><rect width="320" height="180" fill="url(#s)"/>`;
  for (let i = 0; i < 3; i++) s += `<ellipse cx="${60 + i * 100}" cy="14" rx="40" ry="10" fill="#fff" opacity=".12"/>`;
  for (let i = 0; i < 90; i++) s += `<rect x="${(r() * 320) | 0}" y="${(34 + r() * 30) | 0}" width="2" height="2" fill="${["#7a86b8", "#b07a9a", "#9aa4c4", "#c9b28a"][(r() * 4) | 0]}" opacity=".55"/>`;
  s += `<rect y="64" width="320" height="16" fill="#0f1836"/><rect y="76" width="160" height="4" fill="#2f6bff"/><rect x="160" y="76" width="160" height="4" fill="#ff8a1f"/>`;
  s += `<polygon points="-60,180 70,80 250,80 380,180" fill="url(#f)"/><g clip-path="url(#fc)">`;
  for (let i = 0; i < 6; i++) { const y = 80 + i * i * 3.2; s += `<rect y="${n(y)}" width="320" height="${n(1.6 + i * 2.6)}" fill="#fff" opacity=".05"/>`; }
  s += `<line x1="0" y1="112" x2="320" y2="112" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/><ellipse cx="160" cy="112" rx="42" ry="9" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.5"/></g>`;
  s += `<rect x="138" y="60" width="44" height="20" fill="#ff8a1f" fill-opacity=".18" stroke="#ff8a1f" stroke-width="2"/><path d="M149 60v20M160 60v20M171 60v20M138 70h44" stroke="#ff8a1f" stroke-opacity=".5"/>`;
  s += `<ellipse cx="88" cy="142" rx="7" ry="2.4" fill="#ffd23f" opacity=".8"/><ellipse cx="232" cy="142" rx="7" ry="2.4" fill="#ffd23f" opacity=".8"/>`;
  const bx = 110 + r() * 100, by = 86 + r() * 20, br = 6 + (by - 80) / 7;
  s += `<ellipse cx="${n(bx)}" cy="${n(by + 18)}" rx="${n(br)}" ry="${n(br / 3)}" fill="#000" opacity=".28"/><circle cx="${n(bx)}" cy="${n(by)}" r="${n(br)}" fill="url(#ball)"/><path d="M${n(bx - br * 0.6)} ${n(by)}h${n(br * 1.2)}M${n(bx)} ${n(by - br * 0.6)}v${n(br * 1.2)}" stroke="#6d6d76" stroke-opacity=".6"/>`;
  const car = v % 2 ? "#ff8a1f" : "#2a5bd7";
  s += `<polygon points="150,168 160,${178 + r() * 6} 170,168" fill="#ff9a2e"/><polygon points="155,168 160,174 165,168" fill="#ffe27a"/>`;
  s += `<polygon points="124,162 133,142 187,142 196,162 196,170 124,170" fill="${car}"/><polygon points="138,144 182,144 186,152 134,152" fill="#0c1730" opacity=".9"/><rect x="120" y="160" width="15" height="13" rx="3" fill="#111"/><rect x="185" y="160" width="15" height="13" rx="3" fill="#111"/><rect x="128" y="158" width="10" height="3" fill="#ff3b3b"/><rect x="182" y="158" width="10" height="3" fill="#ff3b3b"/>`;
  const boost = (20 + r() * 80) | 0, a = (boost / 100) * Math.PI * 2;
  s += `<rect x="128" y="6" width="22" height="14" rx="2" fill="#2f6bff"/>${txt(139, 16.5, (r() * 4) | 0, 9)}<rect x="150" y="6" width="30" height="14" fill="#000" opacity=".6"/>${txt(165, 16.5, `${(1 + r() * 4) | 0}:${String((10 + r() * 49) | 0)}`, 9)}<rect x="180" y="6" width="22" height="14" rx="2" fill="#ff8a1f"/>${txt(191, 16.5, (r() * 4) | 0, 9)}`;
  s += `<circle cx="290" cy="150" r="19" fill="#000" fill-opacity=".4" stroke="#fff" stroke-opacity=".15" stroke-width="4"/><path d="M290 131A19 19 0 ${a > Math.PI ? 1 : 0} 1 ${n(290 + 19 * Math.sin(a))} ${n(150 - 19 * Math.cos(a))}" fill="none" stroke="#ff9a2e" stroke-width="4"/>${txt(290, 154, boost, 11)}`;
  return s;
}

/** A data: URL of a 16:9 gameplay-style frame for `game`, varied by `seed`. */
export function thumb(game, seed) {
  const key = `${game}:${seed}`;
  if (!cache.has(key)) {
    const r = rng(seed * 7919 + game.length);
    const v = seed % 3;
    const body = game === "Minecraft" ? voxel(r, v) : game === "Rocket League" ? arena(r, v) : shooter(r, v, SHOOTER[game] ? game : "Valorant");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" width="320" height="180">${body}${vignette}</svg>`;
    cache.set(key, `data:image/svg+xml,${encodeURIComponent(svg)}`);
  }
  return cache.get(key);
}
