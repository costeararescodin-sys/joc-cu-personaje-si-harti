// Logica jocului: hărți generate, luptă, căpetenii, magazin, salvare.
const $ = i => document.getElementById(i), T = 48, W = 64, H = 48;
const FLOOR = 0, PATH = 1, SOLID = 2, LIQ = 3, BRIDGE = 4, GATE = 5;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pick = a => a[Math.random() * a.length | 0];

const DIFF = [['Easy', .75, .55], ['Normal', 1, 1], ['Hard', 1.3, 1.45]];
const UPS = [['dmg', 'Sharp edge', '+15% attack'], ['hp', 'Armor', '+20 health'], ['spd', 'Swift boots', '+3% speed'], ['cd', 'Charm', 'power recharges 10% faster']];
let save = { coins: 0, up: { dmg: 0, hp: 0, spd: 0, cd: 0 }, open: 0, done: {}, hero: 0, hero2: 1, duo: false, map: 0, diff: 1, mute: false, music: true, bags: {} };
const load = d => { if (d && d.up) { save = { ...save, ...d, up: { ...save.up, ...d.up } }; for (const k in save.done) save.open = Math.max(save.open, Math.min(MAPS.length - 1, +k + 1)); } };
try { load(JSON.parse(localStorage.getItem('taramul-zmeilor'))); } catch { }
const store = () => { const s = JSON.stringify(save); try { localStorage.setItem('taramul-zmeilor', s); } catch { } window.onSave?.(s); }; // onSave: aplicația de iPhone

/* ---------- sunet ---------- */
let AC;
const wake = () => { try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume().catch(() => { }); } catch { } };
function tone(f, d, type = 'triangle', v = .12, to = f, at = 0) {
  if (!AC || save.mute || AC.state !== 'running') return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
const SFX = {
  swing: () => tone(420, .1, 'sawtooth', .04, 150), shoot: () => tone(620, .1, 'triangle', .08, 300), hit: () => tone(190, .09, 'square', .06, 80), kill: () => tone(260, .22, 'square', .06, 50),
  hurt: () => tone(150, .25, 'sawtooth', .13, 60), coin: () => { tone(988, .07, 'square', .035); tone(1318, .14, 'square', .035, 1318, .06); }, dash: () => tone(260, .16, 'sine', .12, 700),
  zip: () => { tone(160, .34, 'sawtooth', .03, 900); tone(240, .2, 'triangle', .05, 120, .34); },
  apple: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .12, f, i * .09)), power: () => tone(140, .5, 'sawtooth', .1, 720), boom: () => tone(110, .35, 'square', .12, 30), gate: () => tone(70, .9, 'sawtooth', .14, 45), heal: () => tone(520, .3, 'sine', .12, 880)
};

/* ---------- harta ---------- */
function noise(r, s) {
  const g = Array.from({ length: 20 * 20 }, r), f = (x, y) => g[(y % 20) * 20 + x % 20];
  return (x, y) => { x /= s; y /= s; const i = x | 0, j = y | 0, e = v => v * v * (3 - 2 * v), u = e(x - i), v = e(y - j); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; };
}
function makeMap(m) {
  const r = rng(m.seed), a = noise(r, 3.4), b = noise(r, 5.5), g = new Uint8Array(W * H), I = (x, y) => y * W + x;
  const arena = { x: W - 10, y: 9 }, gate = { x: W - 10, y: 18 }, start = { x: 5, y: H - 6 }, fort = m.kind === 'fort';
  const spots = [[{ x: 8, y: 9 }, { x: 29, y: 21 }, { x: W - 9, y: H - 7 }], [{ x: 9, y: 16 }, { x: 26, y: 8 }, { x: W - 8, y: H - 13 }], [{ x: 7, y: 7 }, { x: 32, y: 31 }, { x: W - 8, y: 33 }]][m.set || 0];
  const dA = (x, y) => fort ? Math.max(Math.abs(x - arena.x), Math.abs(y - arena.y)) : Math.hypot(x - arena.x, y - arena.y);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let t = b(x + 9, y + 3) < m.liq ? LIQ : a(x, y) > m.solid ? SOLID : FLOOR;
    if (fort) { const vx = x % 9 === 1, hy = y % 8 === 1; if (vx || hy) t = (vx && y % 8 > 3 && y % 8 < 7) || (hy && x % 9 > 4 && x % 9 < 8) ? FLOOR : SOLID; else if (x % 9 === 5 && y % 8 === 5 && r() < .5) t = SOLID; }
    if (x < 2 || y < 2 || x > W - 3 || y > H - 3) t = SOLID; g[I(x, y)] = t;
  }
  const clear = (p, R) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x - p.x, y - p.y) < R && x > 1 && y > 1 && x < W - 2 && y < H - 2) g[I(x, y)] = FLOOR; };
  clear(start, 3.5); spots.forEach(p => clear(p, 3.6)); clear(gate, 2.6);
  // drumuri: cel mai ieftin traseu între puncte, ocolind arena
  const cost = Array.from({ length: W * H }, (_, i) => { const x = i % W, y = i / W | 0; return x < 2 || y < 2 || x > W - 4 || y > H - 4 || dA(x, y) < 8 ? 1e6 : (g[i] === SOLID ? 7 : g[i] === LIQ ? 6 : 1) + r() * 3; });
  const road = (p, q) => {
    const D = new Float64Array(W * H).fill(1e9), P = new Int32Array(W * H).fill(-1), open = new Set([I(p.x, p.y)]); D[I(p.x, p.y)] = 0; const end = I(q.x, q.y);
    while (open.size) { let c = -1; for (const o of open) if (c < 0 || D[o] < D[c]) c = o; open.delete(c); if (c === end) break; for (const d of [1, -1, W, -W]) { const n = c + d; if (n < 0 || n >= W * H) continue; const v = D[c] + cost[n]; if (v < D[n]) { D[n] = v; P[n] = c; open.add(n); } } }
    for (let c = end; c >= 0; c = P[c]) for (const d of [0, 1, W, W + 1]) { const n = c + d; if (g[n] === LIQ) g[n] = BRIDGE; else if (g[n] !== BRIDGE) g[n] = PATH; }
  };
  road(start, spots[1]); road(spots[1], spots[0]); road(start, spots[2]); road(spots[1], gate); road(spots[2], gate);
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) { const d = dA(x, y); if (d <= 5.6) g[I(x, y)] = FLOOR; else if (d <= 7.2) g[I(x, y)] = SOLID; if (Math.abs(x - arena.x) < 2 && y > arena.y + 4 && y < gate.y) g[I(x, y)] = d > 5.6 && d <= 7.2 ? GATE : PATH; }
  const [fx, fy] = m.flip || [0, 0], at = p => { if (fx) p.x = W - 1 - p.x; if (fy) p.y = H - 1 - p.y; return p; }, door = { x: arena.x, y: arena.y + 6.5 }; // oglindire
  if (fx || fy) { const o = g.slice(); o.forEach((t, i) => { g[I(fx ? W - 1 - i % W : i % W, fy ? H - 1 - (i / W | 0) : i / W | 0)] = t; }); [start, arena, door, ...spots].forEach(at); }
  const px = p => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });
  const reach = flow(g, start.x, start.y);
  return { g, arena: px(arena), side: fy ? -1 : 1, gate: px(door), start: px(start), spots: spots.map(px), reach };
}
function flow(g, x, y, more = []) { const D = new Int16Array(W * H).fill(-1), q = [y * W + x]; for (const p of more) q.push((p.y / T | 0) * W + (p.x / T | 0)); for (const i of q) D[i] = 0; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const n = q[i] + d; if (D[n] === -1 && walk(g[n])) { D[n] = D[q[i]] + 1; q.push(n); } } return D; }
const walk = t => t === FLOOR || t === PATH || t === BRIDGE;

function paintGround(mi, M) {
  const m = MAPS[mi], bio = m.b, S = 1.3, cv = document.createElement('canvas'); cv.width = W * T * S; cv.height = H * T * S;
  const c = cv.getContext('2d'), r = rng(m.seed + 5), fort = m.kind === 'fort', is = (x, y, ...k) => k.includes(M.g[y * W + x]); c.scale(S, S);
  c.fillStyle = m.g[0]; c.fillRect(0, 0, W * T, H * T);
  if (fort) for (let y = 0; y < H * 2; y++) for (let x = 0; x < W; x++) box(c, x * T + (y % 2) * 24 + 1, y * 24 + 1, 46, 22, 3, pick(m.g));
  else for (let i = 0; i < 1400; i++) ell(c, r() * W * T, r() * H * T, 20 + r() * 50, 12 + r() * 30, m.g[1 + (r() * 2 | 0)] + '88');
  const blob = (k, col, R, dy = 0) => { c.fillStyle = col; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y, ...k)) { c.beginPath(); if (fort) c.roundRect(x * T + 24 - R, y * T + 24 - R + dy, R * 2, R * 2, 8); else c.arc(x * T + 24, y * T + 24 + dy, R, 0, TAU); c.fill(); if (!fort) { if (is(x + 1, y, ...k)) c.fillRect(x * T + 24, y * T + 25 - R + dy, T, R * 2 - 2); if (is(x, y + 1, ...k)) c.fillRect(x * T + 25 - R, y * T + 24 + dy, R * 2 - 2, T); } } };
  blob([PATH, GATE], m.path, 29); blob([PATH, GATE], m.path2, 23);
  blob([LIQ, BRIDGE], m.shore, 34); blob([LIQ, BRIDGE], 'rgba(10,5,20,.35)', 27); blob([LIQ, BRIDGE], m.liqc, 26, 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T, t = M.g[y * W + x];
    if (t === LIQ) { for (let i = 0; i < 2; i++) { const a = X + 6 + r() * 24, d = Y + 10 + r() * 32; curve(c, [a, d, a + 7, d - 4, a + 15, d], m.liq2, m.lava ? 4 : 2); } if (m.lava && r() < .4) ell(c, X + r() * 40, Y + 24, 8, 5, '#4a1a1c'); if (bio === 4 && r() < .35) { const a = X + 12 + r() * 20, b = Y + 26; ell(c, a, b, 10, 6.5, '#5f8a3c'); poly(c, [[a, b], [a + 11, b - 4], [a + 11, b + 3]], m.liqc); if (r() < .6) { for (let i = 0; i < 5; i++) ell(c, a - 2 + Math.cos(i * 1.256) * 3.4, b - 3 + Math.sin(i * 1.256) * 2.6, 2.6, 2.2, '#f7b8c8'); ell(c, a - 2, b - 3, 1.8, 1.6, '#ffe08a'); } } }
    if (t === BRIDGE) { box(c, X - 1, Y + 1, T + 2, T - 2, 2, '#4f3020'); for (let i = 0; i < 4; i++) box(c, X + i * 12 + .5, Y + 2, 11, T - 5, 2, i % 2 ? '#a0703f' : '#8d6036'); }
    if (t === PATH && r() < .5) for (let i = 0; i < 3; i++) ell(c, X + r() * T, Y + r() * T, 2 + r() * 3, 1.5 + r() * 1.6, 'rgba(40,20,20,.18)');
    if (t === FLOOR) { const a = X + 8 + r() * 30, b = Y + 14 + r() * 26, k = r();
      if (bio === 0) { if (k < .55) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 5, b - 8 - (i ? 0 : 3)]], '#74a558', 2); else if (k < .7) { for (let i = 0; i < 5; i++) ell(c, a + Math.cos(i * 1.256) * 3, b + Math.sin(i * 1.256) * 3, 2.3, 2.3, r() < .5 ? '#fff6e6' : '#ef6a5a'); ell(c, a, b, 1.8, 1.8, '#ffcf4a'); } }
      if (bio === 1 && k < .2) line(c, [[a, b], [a + 7, b + 6], [a + 5, b + 14]], '#46373f', 1.6); if (bio === 1 && k > .93) { ell(c, a, b, 6, 5, '#d8cbb4'); ell(c, a - 2, b, 1.3, 1.6, '#3a2a32'); ell(c, a + 2.5, b, 1.3, 1.6, '#3a2a32'); line(c, [[a + 9, b + 4], [a + 20, b + 8]], '#d8cbb4', 3); }
      if (bio === 2) { if (k < .25) curve(c, [a, b, a + 10, b - 5, a + 20, b], '#bcd2dc', 2); else if (k < .32) { ell(c, a, b, 8, 5, '#93aebb'); ell(c, a - 1, b - 2, 6, 3, '#fff'); } }
      if (bio === 6) { if (k < .3) curve(c, [a - 8, b, a + 5, b - 7, a + 18, b], '#c9a262', 2.2); else if (k < .35) { ell(c, a, b, 6, 5, '#f2e6cc'); ell(c, a - 2, b, 1.3, 1.6, '#5a3a2a'); ell(c, a + 2.5, b, 1.3, 1.6, '#5a3a2a'); } else if (k < .42) for (let i = -1; i < 2; i++) line(c, [[a, b], [a + i * 6, b - 9]], '#9a8a4a', 2); }
      if (bio === 7) { if (k < .5) for (let i = 0; i < 4; i++) { const q = r() * 6; line(c, [[a + i * 7 - 10, b + r() * 16 - 8], [a + i * 7 - 6, b + r() * 16 - 8]], ['#5ad0d8', '#ffe04a', '#ffffff', '#e2507a'][i], 3); } else if (k < .57) { ell(c, a, b, 9, 7, '#c98a52'); [[-3, -2], [3, 1], [-1, 3]].forEach(q => ell(c, a + q[0], b + q[1], 1.6, 1.4, '#5a2a1c')); } }
      if (bio === 8) { if (k < .3) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 5, b - 9]], '#6f8a94', 2); else if (k < .5) [[0, 0, 5], [8, 3, 3.5]].forEach(q => { box(c, a + q[0] - 1.5, b + q[1] - 5, 3, 7, 1, '#e8d8c0'); ell(c, a + q[0], b + q[1] - 6, q[2], q[2] * .7, k < .4 ? '#8ae0f0' : '#e8677a'); }); }
      if (bio === 9) { if (k < .3) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 5, b - 8]], '#7a8266', 2); else if (k < .38) line(c, [[a, b], [a + 13, b + 4]], '#d8cbb4', 3.4); else if (k < .44) { ell(c, a - 3, b, 5, 5.5, '#d86a1c'); ell(c, a + 3, b, 5, 5.5, '#f08a2c'); line(c, [[a, b - 5], [a + 2, b - 9]], '#4f7a34', 2.4); } }
      if (bio === 10) { if (k < .2) curve(c, [a - 6, b, a + 5, b - 5, a + 16, b], '#d8bf84', 2); else if (k < .28) { const Q = []; for (let i = 0; i < 10; i++) { const g = i * Math.PI / 5, R = i % 2 ? 3.4 : 8; Q.push([a + Math.cos(g) * R, b + Math.sin(g) * R]); } poly(c, Q, '#ff8a5a'); } else if (k < .36) { ell(c, a, b, 6, 5, '#ffd0c0'); for (let i = -1; i < 2; i++) line(c, [[a, b + 4], [a + i * 4, b - 3]], '#e8907a', 1.2); } }
      if (bio === 11) { if (k < .2) [[4, 4], [38, 4], [4, 38], [38, 38]].forEach(q => ell(c, X + q[0] + 3, Y + q[1] + 3, 2, 2, '#4f4238')); else if (k < .26) { for (let i = 0; i < 6; i++) { const g = i * TAU / 6; line(c, [[a, b], [a + Math.cos(g) * 9, b + Math.sin(g) * 9]], '#ae8c5a', 4); } ell(c, a, b, 6, 6, '#ae8c5a'); ell(c, a, b, 2.4, 2.4, '#5a4634'); } }
      if (bio === 4) { if (k < .5) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 6, b - 11 - (i ? 0 : 4)]], '#7f9552', 2); else if (k < .6) { box(c, a - 1.5, b - 6, 3, 7, 1, '#f2e2c8'); ell(c, a, b - 7, 6, 4, '#b8503f'); ell(c, a - 2, b - 8, 1.2, 1, '#fff'); } }
      if (bio === 5) { if (k < .2) line(c, [[a, b], [a + 8, b + 5], [a + 15, b + 1]], '#342d42', 2); else if (k < .3) [[0, 0], [6, 3], [3, -4]].forEach(q => ell(c, a + q[0], b + q[1], 2.4, 2, '#ffcf4a')); else if (k < .38) poly(c, [[a, b], [a + 3, b - 10], [a + 7, b]], '#54cfd0'); }
      if (bio === 3) { if (k < .22) line(c, [[a, b], [a + 8, b + 5], [a + 15, b + 2]], '#ef5a24', 1.8); else if (k < .4) poly(c, [[a, b], [a + 5, b - 7], [a + 11, b]], '#36212a'); } }
  }
  c.strokeStyle = m.path2; c.lineWidth = 5; c.beginPath(); c.arc(M.arena.x, M.arena.y, 150, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(M.arena.x, M.arena.y, 136, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.save(); c.translate(M.arena.x + Math.cos(a) * 143, M.arena.y + Math.sin(a) * 143); c.rotate(a); poly(c, [[-13, 0], [0, -9], [13, 0], [0, 9]], m.path); c.restore(); }
  return cv;
}
function props(mi) { return [0, 1, 2].map(v => { const cv = document.createElement('canvas'); cv.width = 180; cv.height = 240; const c = cv.getContext('2d'); c.scale(2, 2); c.translate(45, 105); c.scale(1.12, 1.12); tinted(MAPS[mi], () => drawProp(c, MAPS[mi].b, v)); return cv; }); }

/* ---------- starea ---------- */
let G = null, mode = 'menu', cam = { x: 0, y: 0, s: 1 }, vw = 0, vh = 0, dpr = 1;
const cv = $('cv'), C = cv.getContext('2d'), mini = $('mini').getContext('2d');
const stick = () => ({ id: null, x: 0, y: 0, dx: 0, dy: 0 }), key = {}, key2 = {}, joy = stick(), joy2 = stick(), mouse = { on: false, x: 0, y: 0 }; let hold = false, sayT = 0;
const touching = () => document.body.classList.contains('touch');
const duo = () => G && G.ps.length > 1 && G.ps[1].ctl === 1; // doi pe același ecran
// comenzile unui jucător de pe acest ecran; pe telefon, în doi, atacul pornește singur lângă dușmani
function localInput(i) {
  const k = i ? key2 : key, j = i ? joy2 : joy; let x = j.dx + (k.right ? 1 : 0) - (k.left ? 1 : 0), y = j.dy + (k.down ? 1 : 0) - (k.up ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  let act = !!(k.act || (!i && hold)); if (!act && duo() && touching()) { const p = G.ps[i]; act = !!as(p, () => near(p.h.atk.t === 'arc' ? p.h.atk.R + 8 : Math.min(p.h.range || 300, 300), f => sees(p, f))); } return { x, y, act };
}
// rulează ceva din punctul de vedere al unui jucător
function as(p, fn) { const a = G.p, b = G.h; G.p = p; G.h = p.h; try { return fn(); } finally { if (G) { G.p = a; G.h = b; } } }
function makePlayer(o, x, y) { const h = HEROES[o.hero], max = h.hp + save.up.hp * 20; return { ...o, h, x, y, r: 13, hp: max, max, vx: 0, vy: 0, fx: 1, fy: 0, face: 1, up: false, mv: false, atk: 0, cool: 0, sp: 0, dash: 0, dcd: 0, inv: 1, hurt: 0, rage: 0, van: 0, shield: 0, song: 0, lunge: 0, tick: 0, rev: 0, down: false, regen: 0, sharp: 0, iron: 0, bag: bagOf(o) }; }

function begin(mi, hero, got = [], who = party()) {
  shutBag();   if (hosting()) NET.run++; if (who.length === 1 && !online()) who[0].hero = hero; const m = MAPS[mi], M = makeMap(m), h = HEROES[who[0].hero];
  G = { mi, m, M, h, hero, D: DIFF[save.diff], t: 0, stop: 0, shake: 0, foes: [], shots: [], bits: [], loot: [], loot2: [], pals: [], fx2: [], fx: [], nums: [], amb: [], got: [], boss: null, gateOpen: false, kills: 0, coins: 0, flowT: 0, F: null,
    uid: 0, last: 0, gone: [], tough: 1 + (who.length - 1) * .4, ps: who.map((o, i) => makePlayer(o, M.start.x + (i % 2 ? 26 : 0), M.start.y + (i > 1 ? 26 : 0))) };
  G.me = G.p = G.ps.find(p => p.peer && p.peer === NET.me) || G.ps[0]; G.h = G.me.h; G.hero = G.me.hero;
  tinted(m, () => { G.ground = paintGround(mi, M); }); G.props = m.kind === 'fort' ? null : props(mi);
  const r = rng(m.seed + 99), free = []; M.reach.forEach((d, i) => { if (d > 11 && M.g[i] !== BRIDGE) free.push({ x: i % W * T + 24, y: (i / W | 0) * T + 24 }); });
  const at = () => free[r() * free.length | 0];
  M.spots.forEach((s, i) => { if (got.includes(i)) { G.got.push(i); return; } G.loot.push({ k: 'apple', i, ...s, t: 0 }); for (let j = 0; j < 4; j++) { const a = j * TAU / 4 + .7; foe(m.foes[j % 3], s.x + Math.cos(a) * 85, s.y + Math.sin(a) * 85); } });
  for (let i = 0; i < m.n * 1.6; i++) { const q = at(); foe(m.foes[r() * 3 | 0], q.x, q.y); }
  for (let i = 0; i < 9; i++) G.loot.push({ k: 'chest', ...at(), t: 0 });
  for (let i = 0; i < 50; i++) G.amb.push({ x: Math.random(), y: Math.random(), s: .4 + Math.random(), p: Math.random() * 9 });
  const c = G.miniBase = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  M.g.forEach((t, i) => { x.fillStyle = t === SOLID ? m.mini[1] : t === LIQ ? m.mini[2] : t === GATE ? '#c4243a' : t === PATH || t === BRIDGE ? m.path2 : m.mini[0]; x.fillRect(i % W, i / W | 0, 1, 1); });
  mode = 'play'; $('menu').hidden = true; $('game').hidden = false; $('veil').hidden = true; $('bb').hidden = true; $('sname').textContent = G.h.special.toLowerCase(); document.body.classList.toggle('duo', duo()); if (duo()) $('sname2').textContent = G.ps[1].h.special.toLowerCase(); $('mates').replaceChildren(); $('bname').textContent = '';
  tag(G.loot); resize(); cam.x = G.p.x; cam.y = G.p.y; if (G.got.length === 3) openGate(); else say(`${m.name}. Find ${3 - G.got.length} golden apple${G.got.length === 2 ? '' : 's'}`); hud();
}
const tag = L => { for (const o of L) o.id ??= ++G.uid; };
function addFx(o) { o.own = G.p; o.id = ++G.uid; o.t0 = G.t; G.fx.push(o); }
function foe(k, x, y, wake = false) { const d = FOES[k], [, a, b] = G.D; const f = { ...d, k, x, y, hx: x, hy: y, id: ++G.uid, max: d.hp * a * G.tough, hp: d.hp * a * G.tough, dmg: d.dmg * b, t: Math.random() * 9, wind: 0, atk: 0, cool: Math.random(), hurt: 0, face: 1, mv: false, on: wake, kx: 0, ky: 0 }; G.foes.push(f); return f; }
function say(t, d = 3) { $('say').textContent = t; $('say').style.opacity = 1; sayT = d; }
function openGate() { G.gateOpen = true; const g = G.M.g; g.forEach((t, i) => { if (t === GATE) { g[i] = PATH; bits(i % W * T + 24, (i / W | 0) * T + 24, '#e2b45c', 8); const c = G.miniBase.getContext('2d'); c.fillStyle = G.m.path2; c.fillRect(i % W, i / W | 0, 1, 1); } }); SFX.gate(); G.shake = 8; say(`The gate is open. ${BOSSES[G.m.boss].name} is waiting`, 4); }
function bits(x, y, col, n, sp = 130) { for (let i = 0; i < n && G.bits.length < 260; i++) { const a = Math.random() * TAU, v = sp * (.3 + Math.random()); G.bits.push({ x, y: y - 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l: .3 + Math.random() * .4, m: .7, col, r: 2 + Math.random() * 3 }); } }
function num(x, y, t, col = '#fff') { G.nums.push({ x: x + Math.random() * 16 - 8, y: y - 50, t, col, l: .7 }); }

/* ---------- coliziuni ---------- */
const tile = (x, y) => G.M.g[(y / T | 0) * W + (x / T | 0)];
const stops = (t, e) => t === SOLID || t === GATE || (t === LIQ && !e.lavaOk);
function hitWall(e, x, y) { const r = e.r * .85; for (const a of [-r, r]) for (const b of [-r * .6, r * .6]) if (stops(tile(x + a, y + b), e)) return true; return false; }
function move(e, dx, dy) {
  if (e.fly) { e.x = clamp(e.x + dx, T * 2, (W - 2) * T); e.y = clamp(e.y + dy, T * 2, (H - 2) * T); return true; }
  let ok = true; if (!hitWall(e, e.x + dx, e.y)) e.x += dx; else ok = false; if (!hitWall(e, e.x, e.y + dy)) e.y += dy; else ok = false; return ok;
}
const sees = (a, b) => { const n = Math.ceil(dist(a, b) / 20); for (let i = 1; i < n; i++) if ([SOLID, GATE].includes(tile(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n))) return false; return true; };

/* ---------- lupta ---------- */
const power = () => G.h.dmg * (1 + save.up.dmg * .15) * (G.p.van > 0 ? 2 : 1) * (G.p.sharp > 0 ? 1.5 : 1);
const all = () => G.boss ? [...G.foes, G.boss] : G.foes;
function near(R, ok = () => true) { let b = null, d = R; for (const f of all()) { const q = dist(f, G.p) - f.r; if (q < d && ok(f)) { d = q; b = f; } } return b; }
function hurt(f, d, x, y, kb = 160) {
  if (f.hp <= 0 || f.boss && (f.st === 'intro' || f.st === 'dive')) return; const crit = Math.random() < .12; d = Math.round(d * (.9 + Math.random() * .2) * (crit ? 1.8 : 1)); f.hp -= d; f.hurt = .12; f.on = true;
  const l = Math.hypot(f.x - x, f.y - y) || 1; if (!f.boss) { f.kx = (f.x - x) / l * kb; f.ky = (f.y - y) / l * kb; }
  num(f.x, f.y - (f.boss ? 50 : 0), d, crit ? '#ffcf4a' : '#fff'); bits(f.x, f.y, crit ? '#ffcf4a' : '#fff3df', 4); SFX.hit(); G.stop = Math.max(G.stop, crit ? .05 : .025);
  if (f.hp <= 0) f.boss ? win() : die(f);
}
function die(f) {
  SFX.kill(); bits(f.x, f.y, shift((f.col || [f.look.skin])[0], f.hue || 0, f.lum || 1), 14); G.kills++; G.foes.splice(G.foes.indexOf(f), 1);
  const n = f.summoned ? 1 : 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) G.loot.push({ k: 'coin', x: f.x, y: f.y, vx: Math.random() * 200 - 100, vy: Math.random() * 200 - 100, t: 0 });
  if (Math.random() < .2) G.loot.push({ k: 'heart', x: f.x, y: f.y, vx: 0, vy: 0, t: 0 }); if (!f.summoned && Math.random() < .07) G.loot.push(dropItem(f.x, f.y));
}
function ouch(d, x, y, p = G.p) {
  if (p.down || p.inv > 0 || mode !== 'play') return; d = Math.round(d * (p.iron > 0 ? .5 : 1)); p.hp -= d; p.inv = .7; p.hurt = .2; G.shake = calm ? 0 : 7; SFX.hurt(); num(p.x, p.y, '-' + d, '#ff8a7a');
  const l = Math.hypot(p.x - x, p.y - y) || 1; p.vx += (p.x - x) / l * 220; p.vy += (p.y - y) / l * 220; if (p.hp <= 0) { p.hp = 0; if (feather(p)) return; if (G.ps.every(q => q.down || q === p)) return lose(); p.down = true; p.rev = 0; p.rage = p.van = p.shield = p.song = 0; say(`${p.h.name} is down. Stand close to help`, 3); }
}
// ținta unui dușman: cel mai apropiat jucător în picioare și vizibil
function aim(f) { let b = null, m = 1e9; for (const p of G.ps) if (!p.down) { const d = dist(p, f) + (p.van > 0 ? 5000 : 0); if (d < m) { m = d; b = p; } } return b || G.me; }
function attack() {
  const p = G.p, h = G.h; if (p.cool > 0) return; p.cool = h.rate * (p.rage > 0 ? .5 : 1); p.atk = 1;
  if (mouse.on && p.ctl === 0) { const x = (mouse.x - vw / 2) / cam.s + cam.x - p.x, y = (mouse.y - vh / 2) / cam.s + cam.y - p.y + 14, l = Math.hypot(x, y) || 1; p.fx = x / l; p.fy = y / l; }
  else { const e = near(h.atk.t === 'arc' ? h.atk.R + 45 : h.range || 360, f => sees(p, f)); if (e) { const l = dist(e, p) || 1; p.fx = (e.x - p.x) / l; p.fy = (e.y - p.y) / l; } }
  if (Math.abs(p.fx) > .2) p.face = Math.sign(p.fx); p.up = p.fy < -.75; const a = Math.atan2(p.fy, p.fx), A = h.atk;
  if (A.t === 'arc') {
    SFX.swing(); addFx({ k: 'arc', a, l: .16, m: .16, side: p.face, R: A.R - 8, w: A.c > .8 ? .22 : A.c < 0 ? 1.7 : 1, thrust: A.c > .8 });
    for (const f of [...all()]) { const d = dist(f, p) - f.r; if (d < A.R && (d < 14 || Math.cos(Math.atan2(f.y - p.y, f.x - p.x) - a) > A.c)) { hurt(f, power(), p.x, p.y, 240); if (A.steal) p.hp = Math.min(p.max, p.hp + power() * A.steal); } } return;
  }
  if (A.t === 'chain') {
    tone(900, .09, 'square', .05, 200); const P = [[p.x + p.fx * 16, p.y - 14]], hit = []; let from = p, f = near(h.range, q => sees(p, q));
    while (f && hit.length < 4) { hit.push(f); P.push([f.x, f.y - 16]); from = f; f = all().filter(q => !hit.includes(q) && dist(q, from) < 150).sort((x, y) => dist(x, from) - dist(y, from))[0]; }
    if (!hit.length) P.push([p.x + p.fx * 90, p.y - 14 + p.fy * 90]); addFx({ k: 'zap', P, l: .16, m: .16, s: G.t * 99 | 0 }); hit.forEach((q, i) => hurt(q, power() * .85 ** i, p.x, p.y, 90)); return;
  }
  if (A.t === 'pulse') { [523, 659, 784].forEach((n, i) => tone(n, .14, 'triangle', .05, n, i * .03)); addFx({ k: 'ring', l: .3, m: .3, R: A.R + 8 }); for (const f of [...all()]) if (dist(f, p) - f.r < A.R) hurt(f, power(), p.x, p.y, 130); return; }
  SFX.shoot(); const n = A.n || 1; for (let i = 0; i < n; i++) shoot(A.k, a + (i - (n - 1) / 2) * (A.s || 0));
}
function shoot(k, a, mul = 1, o = G.p) { const d = SHOT[k]; G.shots.push({ id: ++G.uid, t0: G.t, own: G.p, k, x: o.x + Math.cos(a) * 16, y: o.y + Math.sin(a) * 10, vx: Math.cos(a) * d.v, vy: Math.sin(a) * d.v, l: d.l, d: power() * mul, hits: [], n: d.n || (d.back ? 99 : 1), r: d.r }); }
const area = (R, fn) => { for (const f of [...all()]) if (dist(f, G.p) < R + f.r) fn(f); };
const stun = (f, t) => { f.stun = t; if (!f.boss) f.wind = 0; };
const SPECIAL = {
  spin: p => { p.inv = Math.max(p.inv, .6); addFx({ k: 'spin', l: .55, m: .55, tick: 0 }); },
  whirl: p => { p.inv = Math.max(p.inv, 1.3); addFx({ k: 'spin', l: 1.3, m: 1.3, tick: 0, mul: .55 }); },
  bloom: p => { const v = Math.round(p.max * .35); p.hp = Math.min(p.max, p.hp + v); num(p.x, p.y, '+' + v, '#9be36a'); SFX.heal(); addFx({ k: 'bloom', x: p.x, y: p.y, l: .7, m: .7 }); area(170, f => hurt(f, power() * 3, p.x, p.y, 420)); },
  burst: () => { for (let i = 0; i < 20; i++) shoot('arrow', i * TAU / 20, 1.5); }, discs: () => { for (let i = 0; i < 10; i++) shoot('disc', i * TAU / 10, 1.4); }, crows: () => { for (let i = 0; i < 12; i++) shoot('crow', i * TAU / 12, 2); },
  volley: p => { const a = Math.atan2(p.fy, p.fx); for (let i = 0; i < 13; i++) shoot('quarrel', a + (i - 6) * .075, .9); },
  bolts: p => all().filter(f => dist(f, p) < 420).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 6).forEach((f, i) => { addFx({ k: 'bolt', x: f.x, y: f.y, l: .35, m: .35, s: i * 7 + 1 }); hurt(f, power() * 2.6, p.x, p.y, 200); SFX.boom(); }),
  quake: p => { SFX.boom(); G.shake = calm ? 0 : 12; addFx({ k: 'quake', x: p.x, y: p.y, l: .5, m: .5 }); area(185, f => { stun(f, 2); hurt(f, power() * 2.6, p.x, p.y, 260); }); },
  wave: p => { addFx({ k: 'quake', water: 1, x: p.x, y: p.y, l: .6, m: .6 }); area(210, f => { stun(f, 1.1); hurt(f, power() * 3, p.x, p.y, 620); }); G.shots = G.shots.filter(s => !s.e || dist(s, p) > 230); },
  sleep: p => { addFx({ k: 'sleep', x: p.x, y: p.y, l: .8, m: .8 }); area(360, f => { stun(f, 4.5); hurt(f, power() * 1.2, p.x, p.y, 0); }); },
  rage: p => { p.rage = 5; }, song: p => { p.song = 5; SFX.heal(); }, vanish: p => { p.van = 3.2; p.inv = 3.2; for (const f of G.foes) { f.on = false; f.wind = 0; } bits(p.x, p.y, '#5a2a78', 26); }, shield: p => { p.shield = 4; p.inv = 4; },
  lunge: p => { p.lunge = .3; p.dash = .3; p.inv = Math.max(p.inv, .5); p.cut = []; },
  turret: p => { G.pals.push({ id: ++G.uid, own: p, k: 'turret', x: p.x, y: p.y, l: 9, m: 9, cool: 0, face: 1, r: 12, t: 0 }); }, pets: p => { for (const q of [-1, 1]) G.pals.push({ id: ++G.uid, own: p, k: 'wolf', x: p.x + q * 24, y: p.y, l: 11, m: 11, cool: 0, face: 1, r: 12, t: q, mv: false, fly: 1 }); },
  fires: p => { for (let i = 0; i < 7; i++) { const a = i * TAU / 6, R = i < 6 ? 82 : 0; addFx({ k: 'pool', fire: 1, x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, l: 4, m: 4, tick: i * .05, mul: 1.1 }); } },
  hole: p => { const f = near(320), x = f ? f.x : p.x + p.fx * 130, y = f ? f.y : p.y + p.fy * 130; addFx({ k: 'hole', x, y, l: 2.6, m: 2.6, tick: 0 }); },
  meteor: p => { const F = all().filter(f => dist(f, p) < 430); for (let i = 0; i < 10; i++) { const f = F[i % (F.length || 1)], q = i < F.length ? 20 : 110; addFx({ k: 'meteor', x: (f || p).x + (Math.random() - .5) * q * 2, y: (f || p).y + (Math.random() - .5) * q * 2, l: .5 + i * .13, m: .5 }); } },
};
function special() { const p = G.p, h = G.h; if (p.sp > 0) return; p.sp = p.spm = h.cd * .9 ** save.up.cd; p.atk = 1; SFX.power(); G.shake = calm ? 0 : 6; SPECIAL[h.sp](p); }
function pals(dt) { // ajutoarele eroilor: turela și lupii
  G.pals = G.pals.filter(o => as(o.own, () => {
    o.l -= dt; o.t += dt; o.cool -= dt; o.mv = false; let b = null, m = o.k === 'turret' ? 330 : 420; for (const f of all()) { const d = dist(f, o); if (d < m && (o.k === 'wolf' || sees(o, f))) { m = d; b = f; } }
    if (b) { o.face = b.x > o.x ? 1 : -1; if (o.k === 'turret') { if (o.cool <= 0) { o.cool = .28; shoot('gear', Math.atan2(b.y - o.y, b.x - o.x), .9, o); SFX.shoot(); } } else if (m > b.r + 18) { o.mv = true; move(o, (b.x - o.x) / m * 270 * dt, (b.y - o.y) / m * 270 * dt); } else if (o.cool <= 0) { o.cool = .45; hurt(b, power() * 1.5, o.x, o.y, 120); } }
    else if (o.k === 'wolf') { const d = dist(o, G.p); if (d > 70) { o.mv = true; o.face = G.p.x > o.x ? 1 : -1; move(o, (G.p.x - o.x) / d * 240 * dt, (G.p.y - o.y) / d * 240 * dt); } }
    if (o.l <= 0) bits(o.x, o.y, '#fff3df', 10); return o.l > 0;
  }));
}
function dash() { const p = G.p; if (p.dcd > 0) return; p.dcd = 1; p.dash = .2; p.inv = Math.max(p.inv, .32); SFX.dash(); bits(p.x, p.y + 10, '#fff3df', 6, 60); }

/* ---------- căpetenii ---------- */
function wakeBoss() {
  const d = BOSSES[G.m.boss], [, a, b] = G.D; G.boss = { ...d, boss: true, id: G.m.boss, x: G.M.arena.x, y: G.M.arena.y - 60, hp: d.hp * a * (G.tough * 1.75 - .75), max: d.hp * a * (G.tough * 1.75 - .75), dmg: d.dmg * b, t: 0, st: 'intro', tm: 1.6, i: 0, face: -1, hurt: 0, wind: 0, atk: 0, mv: false };
  G.foes = G.foes.filter(f => dist(f, G.boss) > 330); $('bb').hidden = false; $('bname').textContent = d.name; say(d.name, 2); SFX.gate(); G.shake = calm ? 0 : 10;
}
function shotE(x, y, a, v, d, col, r = 8) { G.shots.push({ id: ++G.uid, t0: G.t, e: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 3, d, col, r }); }
function bossAI(b, dt) {
  if (b.stun > 0) { b.stun -= dt; dt *= .4; }
  const p = aim(b), ang = Math.atan2(p.y - b.y, p.x - b.x), rage = b.hp < b.max / 2 ? 1.35 : 1; b.t += dt; b.tm -= dt * (b.st === 'chase' ? rage : 1); b.hurt -= dt; b.atk = Math.max(0, b.atk - dt * 3); b.mv = false; if (b.st !== 'charge') b.face = p.x > b.x ? 1 : -1;
  if (b.st === 'intro') { if (b.tm < 0) { b.st = 'chase'; b.tm = 1.2; } return; }
  if (b.st === 'chase') { b.mv = true; if (dist(b, p) > b.r + 14) move(b, Math.cos(ang) * b.spd * rage * dt, Math.sin(ang) * b.spd * rage * dt); if (b.tm < 0) { b.mvk = b.moves[b.i++ % b.moves.length]; b.st = 'wind'; b.wind = 1; b.tm = .75; b.a = ang; if (b.mvk === 'slam') for (let i = 0; i < 3 + (rage > 1 ? 2 : 0); i++) addFx({ k: 'slam', x: p.x + (i ? Math.random() * 240 - 120 : 0), y: p.y + (i ? Math.random() * 240 - 120 : 0), R: 62, l: .95 + i * .12, m: .95 + i * .12, d: b.dmg, col: b.shot }); if (b.mvk === 'charge') addFx({ k: 'lane', b, a: ang, l: .75, m: .75 }); } }
  else if (b.st === 'wind') { if (b.tm < 0) { b.wind = 0; b.atk = 1; b.st = 'chase'; b.tm = 1.5; const n = rage > 1 ? 18 : 13;
      if (b.mvk === 'ring') { for (let i = 0; i < n; i++) shotE(b.x, b.y - 10, i * TAU / n + b.t, 170, b.dmg * .8, b.shot, 9); SFX.boom(); }
      if (b.mvk === 'fan') { for (let i = -3; i < 4; i++) shotE(b.x, b.y - 10, ang + i * .17, 270, b.dmg * .8, b.shot, 10); SFX.boom(); }
      if (b.mvk === 'summon' && G.foes.filter(f => f.summoned).length < 6) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + b.t, x = G.M.arena.x + Math.cos(a) * 150, y = G.M.arena.y + Math.sin(a) * 150; foe(b.add, x, y, true).summoned = 1; bits(x, y, b.shot, 12); }
      if (b.mvk === 'spiral') { b.st = 'spiral'; b.tm = 1.7; b.n = 0; SFX.power(); }
      if (b.mvk === 'dive') { b.st = 'dive'; b.tm = 1.05; b.x0 = p.x; b.y0 = p.y; const u = { r: b.r }; if (hitWall(u, p.x, p.y)) { b.x0 = G.M.arena.x; b.y0 = G.M.arena.y; } bits(b.x, b.y, b.shot, 26, 200); SFX.dash(); addFx({ k: 'slam', x: b.x0, y: b.y0, R: 82, l: 1, m: 1, d: b.dmg, col: b.shot }); }
      if (b.mvk === 'charge') { b.st = 'charge'; b.tm = .7; SFX.power(); } } }
  else if (b.st === 'charge') { b.mv = true; if (!move(b, Math.cos(b.a) * 520 * dt, Math.sin(b.a) * 520 * dt) || b.tm < 0) { b.st = 'chase'; b.tm = 1.7; G.shake = calm ? 0 : 9; SFX.boom(); bits(b.x, b.y, '#d8c0a0', 14); } }
  else if (b.st === 'spiral') { b.wind = 1; if ((b.n -= dt) < 0) { b.n = .1; for (let i = 0; i < 3; i++) shotE(b.x, b.y - 10, b.tm * 2.6 + i * TAU / 3, 185, b.dmg * .7, b.shot, 8); } if (b.tm < 0) { b.wind = 0; b.st = 'chase'; b.tm = 1.6; } }
  else if (b.st === 'dive') { if (b.tm < 0) { b.x = b.x0; b.y = b.y0; b.st = 'chase'; b.tm = 1.3; b.atk = 1; for (let i = 0; i < 10; i++) shotE(b.x, b.y - 10, i * TAU / 10, 190, b.dmg * .7, b.shot, 8); } return; }
  if (dist(b, p) < b.r + p.r) ouch(b.dmg * (b.st === 'charge' ? 1.3 : .8), b.x, b.y, p);
}

/* ---------- pasul de joc ---------- */
function walkPlayer(p, dt, i) {
  let { x: ix, y: iy } = i; const l = Math.hypot(ix, iy); p.mv = l > .15;
  if (p.mv && p.atk < .3) { p.fx = ix / l; p.fy = iy / l; if (Math.abs(ix) > .2) p.face = Math.sign(ix); p.up = p.fy < -.75; }
  const sp = p.h.spd * (1 + save.up.spd * .03) * (p.song > 0 ? 1.3 : 1), ds = p.dash > 0; if (ds && !p.mv || p.lunge > 0) { ix = p.fx; iy = p.fy; } const v = p.lunge > 0 ? 980 : ds ? 560 : sp * (i.act ? .85 : 1), x0 = p.x, y0 = p.y;
  move(p, (ix * v + p.vx) * dt, (iy * v + p.vy) * dt); p.vx *= .0008 ** dt; p.vy *= .0008 ** dt; if (ds && Math.random() < .6) addFx({ k: 'trail', x: p.x, y: p.y, l: .2, m: .2, face: p.face });
  if (duo()) { const o = G.ps[1 - p.ctl], mx = (vw - 120) / (cam.b * .6), my = (vh - 190) / (cam.b * .6); if (Math.abs(p.x - o.x) > mx && Math.abs(p.x - o.x) > Math.abs(x0 - o.x)) p.x = x0; if (Math.abs(p.y - o.y) > my && Math.abs(p.y - o.y) > Math.abs(y0 - o.y)) p.y = y0; }
}
function stepPlayer(p, dt) {
  const i = p.peer ? netInput(p) : localInput(p.ctl);
  if (p.down) { p.mv = false; const by = G.ps.some(q => !q.down && dist(q, p) < 62); p.rev = clamp(p.rev + (by ? dt : -dt), 0, 2.5); if (p.rev >= 2.5) { p.down = false; p.hp = Math.round(p.max * .4); p.inv = 2; p.rev = 0; SFX.heal(); bits(p.x, p.y, '#9be36a', 20); num(p.x, p.y, '+' + p.hp, '#9be36a'); } return; }
  if (i.use >= 0) { useItem(p, i.use); if (mode !== 'play') return; }
  if (i.dash) dash(); if (i.special) special(); walkPlayer(p, dt, i);
  for (const k of ['cool', 'sp', 'dash', 'dcd', 'inv', 'hurt', 'rage', 'van', 'shield', 'song', 'lunge', 'regen', 'sharp', 'iron']) p[k] = Math.max(0, p[k] - dt); p.atk = Math.max(0, p.atk - dt * 4.5); if (p.regen > 0) p.hp = Math.min(p.max, p.hp + p.max * .05 * dt);
  if (p.lunge > 0) for (const f of [...all()]) if (!p.cut.includes(f) && dist(f, p) < 34 + f.r) { p.cut.push(f); hurt(f, power() * 3, p.x, p.y, 200); }
  if ((p.tick -= dt) < 0) { p.tick = .3; if (p.shield > 0) area(62, f => hurt(f, power() * .6, p.x, p.y, 200)); if (p.song > 0) for (const q of G.ps) if (!q.down && q.hp < q.max && dist(q, p) < 200) { q.hp = Math.min(q.max, q.hp + q.max * .025); bits(q.x, q.y, '#9be36a', 2, 60); } }
  if (i.act) attack();
}
function sparks(dt) { G.bits = G.bits.filter(b => { b.l -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 220 * dt; return b.l > 0; }); G.nums = G.nums.filter(n => { n.l -= dt; n.y -= 46 * dt; return n.l > 0; }); }
function update(dt) {
  const was = new Set(G.shots.map(s => s.id));
  G.t += dt; if ((sayT -= dt) < 0) $('say').style.opacity = 0; G.shake = Math.max(0, G.shake - dt * 24); G.p = G.me; G.h = G.me.h;
  for (const p of G.ps) { as(p, () => stepPlayer(p, dt)); if (mode !== 'play') return; } pals(dt); if (mode !== 'play') return; const up = G.ps.filter(p => !p.down);
  if ((G.flowT -= dt) < 0) { G.flowT = .35; G.F = flow(G.M.g, up[0].x / T | 0, up[0].y / T | 0, up.slice(1)); }
  if (G.gateOpen && !G.boss && !G.won && up.some(p => dist(p, G.M.arena) < 235)) wakeBoss();
  // dușmani
  for (const f of [...G.foes]) {
    const p = aim(f);
    f.t += dt; f.hurt -= dt; f.cool -= dt; f.atk = Math.max(0, f.atk - dt * 4); f.mv = false; const d = dist(f, p); if (d > 900) continue;
    move(f, f.kx * dt, f.ky * dt); f.kx *= .002 ** dt; f.ky *= .002 ** dt;
    if (f.stun > 0) { f.stun -= dt; continue; }
    if (!f.on) { if (d < 260 && p.van <= 0 && (f.fly || sees(f, p))) { f.on = true; num(f.x, f.y, '!', '#ffcf4a'); for (const o of G.foes) if (dist(o, f) < 130) o.on = true; } else { const a = f.t * .5, s = Math.sin(f.t * .8) > .3; if (s) { f.mv = true; f.face = Math.cos(a) > 0 ? 1 : -1; move(f, Math.cos(a) * 30 * dt, Math.sin(a) * 30 * dt); } } continue; }
    if (d > 620 && !f.summoned) { f.on = false; continue; } f.face = p.x > f.x ? 1 : -1;
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.wind = 0; f.atk = 1; f.cool = f.range ? 1.7 : .8; if (f.range) { shotE(f.x, f.y - 8, Math.atan2(p.y - f.y, p.x - f.x), 235, f.dmg, f.shot); SFX.shoot(); } else if (d < f.r + p.r + 24) ouch(f.dmg, f.x, f.y, p); if (mode !== 'play') return; } continue; }
    const los = f.fly || sees(f, p), reach = f.range ? (los ? f.range : 0) : f.r + p.r + 10;
    if (d < reach && f.cool <= 0) { f.wind = f.range ? .5 : .36; continue; }
    let a = Math.atan2(p.y - f.y, p.x - f.x); if (f.range && los && d < f.range * .6) a += Math.PI; else if (d < reach) continue;
    if (!los || !f.fly && d > 90) { const i = (f.y / T | 0) * W + (f.x / T | 0); let b = -1, q = G.F[i] < 0 ? 1e4 : G.F[i]; if (!los || G.F[i] > d / T * 1.6) { for (const n of [1, -1, W, -W]) if (G.F[i + n] >= 0 && G.F[i + n] < q) { q = G.F[i + n]; b = i + n; } if (b >= 0) a = Math.atan2((b / W | 0) * T + 24 - f.y, b % W * T + 24 - f.x); } }
    let ax = Math.cos(a), ay = Math.sin(a); for (const o of G.foes) if (o !== f) { const q = dist(o, f); if (q < f.r + o.r && q > .1) { ax += (f.x - o.x) / q * .8; ay += (f.y - o.y) / q * .8; } }
    f.mv = true; move(f, ax * f.spd * dt, ay * f.spd * dt);
  }
  if (G.boss) bossAI(G.boss, dt); if (mode !== 'play') return;
  // proiectile
  G.shots = G.shots.filter(s => {
    const p = s.own || G.me; G.p = p; G.h = p.h; s.l -= dt; const K = SHOT[s.k] || {}; if (K.home) { let b = null, m = 230; for (const f of all()) { const d = dist(f, s); if (d < m && f.on !== false) { m = d; b = f; } } if (b) { const a = Math.atan2(b.y - 12 - s.y, b.x - s.x); s.vx += Math.cos(a) * 1900 * dt; s.vy += Math.sin(a) * 1900 * dt; const q = 400 / Math.hypot(s.vx, s.vy); s.vx *= q; s.vy *= q; } if (s.k === 'light' && Math.random() < .5) G.bits.push({ x: s.x, y: s.y - 14, vx: 0, vy: -10, l: .3, m: .4, col: '#ffe08a', r: 3 }); }
    if (K.bounce) { if ([SOLID, GATE, undefined].includes(tile(s.x + s.vx * dt, s.y))) s.vx *= -1; if ([SOLID, GATE, undefined].includes(tile(s.x, s.y + s.vy * dt))) s.vy *= -1; }
    if (K.back) { // buzduganul se întoarce la stăpân
      if (!s.back && (s.l < 0 || [SOLID, GATE, undefined].includes(tile(s.x + s.vx * dt, s.y + s.vy * dt)))) { s.back = 1; s.hits = []; s.age = 0; }
      if (s.back) { const q = dist(s, p) || 1; if (q < 26 || (s.age += dt) > 2) return false; s.vx = (p.x - s.x) / q * 720; s.vy = (p.y - s.y) / q * 720; }
      s.x += s.vx * dt; s.y += s.vy * dt; for (const f of [...all()]) if (!s.hits.includes(f) && dist(f, s) < f.r + s.r) { s.hits.push(f); hurt(f, s.d, s.x - s.vx, s.y - s.vy, 150); } return true;
    }
    s.x += s.vx * dt; s.y += s.vy * dt; const t = tile(s.x, s.y);
    const boom = () => { if (K.pool) { addFx({ k: 'pool', x: s.x, y: s.y, l: 2.6, m: 2.6, tick: .4 }); bits(s.x, s.y, '#b8e05a', 14); tone(300, .2, 'sine', .1, 90); for (const f of [...all()]) if (dist(f, s) < 52 + f.r) hurt(f, s.d, s.x, s.y, 60); } else if (K.boom) { addFx({ k: 'ice', fire: s.k === 'fire', x: s.x, y: s.y, l: .3, m: .3 }); SFX.boom(); for (const f of [...all()]) if (dist(f, s) < K.boom + f.r) hurt(f, s.d, s.x, s.y, 180); } else bits(s.x, s.y, s.col || '#ffe9b8', 5, 80); return false; };
    if (s.l < 0 || t === SOLID || t === GATE || t === undefined) return boom();
    if (s.e) { for (const q of G.ps) if (!q.down && dist(s, q) < s.r + q.r - 2 && q.inv <= 0) { ouch(s.d, s.x, s.y, q); return boom(); } return true; }
    for (const f of [...all()]) if (!s.hits.includes(f) && dist(f, s) < f.r + s.r) { if (K.boom) return boom(); s.hits.push(f); hurt(f, s.d, s.x - s.vx, s.y - s.vy, 130); if (!--s.n) return false; if (K.bounce) { const a = Math.atan2(s.y - f.y, s.x - f.x) + (Math.random() - .5); s.vx = Math.cos(a) * K.v; s.vy = Math.sin(a) * K.v; s.hits = [f]; } }
    return true;
  });
  G.p = G.me; G.h = G.me.h; if (mode !== 'play') return;
  G.gone = G.gone.filter(q => q[1] > G.t); { const live = new Set(G.shots.map(s => s.id)); for (const id of was) if (!live.has(id)) G.gone.push([id, G.t + .3]); if (G.gone.length > 40) G.gone.splice(0, G.gone.length - 40); }
  // efecte
  G.fx = G.fx.filter(e => { const p = e.own || G.me; G.p = p; G.h = p.h; e.l -= dt; if (e.k === 'pool' && (e.tick -= dt) < 0) { e.tick = .45; const st = G.stop; for (const f of [...all()]) if (dist(f, e) < 50 + f.r) hurt(f, power() * .3 * (e.mul || 1), e.x, e.y, 0); G.stop = st; }
    if (e.k === 'hole') { const st = G.stop, go = (e.tick -= dt) < 0; if (go) e.tick = .3; for (const f of [...all()]) { const d = dist(f, e); if (d < 210) { if (!f.boss && d > 12) { f.stun = .15; move(f, (e.x - f.x) / d * 230 * dt, (e.y - f.y) / d * 230 * dt); } if (go && d < 90 + f.r) hurt(f, power() * .42, e.x, e.y, 0); } } G.stop = st; }
    if (e.k === 'meteor' && e.l <= 0) { SFX.boom(); G.shake = calm ? 0 : 6; bits(e.x, e.y, '#ff9a3c', 12, 190); G.fx2.push({ own: G.p, id: ++G.uid, t0: G.t, k: 'ice', fire: 1, x: e.x, y: e.y, l: .3, m: .3 }); for (const f of [...all()]) if (dist(f, e) < 68 + f.r) hurt(f, power() * 1.5 * (e.mul || 1), e.x, e.y, 150); } if (e.k === 'spin' && (e.tick -= dt) < 0) { e.tick = .13; SFX.swing(); for (const f of [...all()]) if (dist(f, p) < 105 + f.r) hurt(f, power() * 1.1 * (e.mul || 1), p.x, p.y, 200); } if (e.k === 'slam' && e.l <= 0) { SFX.boom(); G.shake = calm ? 0 : 7; bits(e.x, e.y, e.col, 16, 200); for (const q of G.ps) if (dist(e, q) < e.R + 6) ouch(e.d, e.x, e.y, q); } return e.l > 0; }).concat(G.fx2.splice(0)); G.p = G.me; G.h = G.me.h; if (mode !== 'play') return;
  sparks(dt);
  // pradă
  G.loot = G.loot.filter(o => {
    let p = up[0]; for (const q of G.ps) if (!q.down && (dist(q, o) < dist(p, o) || o.k === 'heart' && p.hp >= p.max && q.hp < q.max)) p = q;
    o.t += dt; const d = dist(o, p); if (o.vx !== undefined) { const nx = o.x + o.vx * dt, ny = o.y + o.vy * dt; if (walk(tile(nx, ny))) { o.x = nx; o.y = ny; } o.vx *= .01 ** dt; o.vy *= .01 ** dt; if (d < 110 && o.t > .35 && !(o.k === 'item' && p.bag[o.it] >= BAGMAX) && !(o.k === 'heart' && p.hp >= p.max)) { o.x += (p.x - o.x) / d * 330 * dt; o.y += (p.y - o.y) / d * 330 * dt; } }
    if (o.k === 'chest') { if (d < 38 && !o.open) { o.open = 1; SFX.apple(); bits(o.x, o.y, '#ffcf6a', 14); for (let i = 0; i < 12; i++) G.loot2.push({ k: 'coin', x: o.x, y: o.y + 6, vx: Math.random() * 260 - 130, vy: Math.random() * 200 - 60, t: 0 }); G.loot2.push({ k: 'heart', x: o.x, y: o.y + 14, vx: 0, vy: 90, t: 0 }, dropItem(o.x, o.y + 10)); } return true; }
    if (d > 26) return true;
    if (o.k === 'heart') { if (p.hp >= p.max) return true; const v = Math.round(p.max * .18); p.hp = Math.min(p.max, p.hp + v); num(p.x, p.y, '+' + v, '#9be36a'); SFX.heal(); return false; }
    if (o.k === 'item') return !takeItem(p, o.it);
    if (o.k === 'coin') { G.coins++; save.coins++; SFX.coin(); return false; }
    G.got.push(o.i); SFX.apple(); bits(o.x, o.y, '#ffcf4a', 24); if (G.got.length === 3) openGate(); else say(`Golden apple ${G.got.length} of 3`, 2); return false;
  }).concat(G.loot2.splice(0)); tag(G.loot);
}
function hud() {
  const p = duo() ? G.ps[0] : G.me; $('hp').style.width = p.hp / p.max * 100 + '%'; $('hpt').textContent = `${Math.ceil(p.hp)} / ${p.max}`; $('apples').textContent = `${G.got.length}/3`; $('coins').textContent = save.coins;
  const s = p.sp / (p.spm || 1) * 100 + '%', d = p.dcd * 100 + '%'; $('ks').style.width = s; $('kd').style.width = d; $('ps').firstChild.style.height = s; $('pd').firstChild.style.height = d;
  if (duo()) { const q = G.ps[1], s = q.sp / (q.spm || 1) * 100 + '%', d = q.dcd * 100 + '%'; $('ks2').style.width = s; $('kd2').style.width = d; [['q1d', G.ps[0], 1], ['q1s', G.ps[0]], ['q2d', q, 1], ['q2s', q]].forEach(([id, o, x]) => $(id).firstChild.style.height = (x ? o.dcd : o.sp / (o.spm || 1)) * 100 + '%'); }
  const L = $('mates'), O = G.ps.filter(q => q !== p); while (L.children.length > O.length) L.lastChild.remove(); while (L.children.length < O.length) { const b = document.createElement('div'); b.className = 'bar'; b.append(document.createElement('i'), document.createElement('b')); L.append(b); }
  O.forEach((q, i) => { const b = L.children[i]; b.style.setProperty('--c', TINT[G.ps.indexOf(q)]); b.firstChild.style.width = q.hp / q.max * 100 + '%'; const t = q.h.name + (q.down ? ': down' : ''); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; });
  if (G.boss) $('bhp').style.width = Math.max(0, G.boss.hp / G.boss.max * 100) + '%';
  { const t = [['sharp', 'Sharp blade'], ['iron', 'Iron skin'], ['regen', 'Healing']].filter(([k]) => p[k] > 0).map(([k, n]) => guest() ? n : `${n} ${Math.ceil(p[k])}`).join(' · '); if ($('buffs').textContent !== t) $('buffs').textContent = t; } if (BAG.up) drawBag();
  mini.imageSmoothingEnabled = false; mini.drawImage(G.miniBase, 0, 0, mini.canvas.width, mini.canvas.height); const k = mini.canvas.width / (W * T), dot = (o, r, c) => ell(mini, o.x * k, o.y * k, r, r, c);
  for (const f of G.foes) if (f.on) dot(f, 3, '#ff5a4a'); for (const o of G.loot) if (o.k === 'apple') { dot(o, 7, '#5a2a10'); dot(o, 5, '#ffc23e'); } if (G.gateOpen) { dot(G.M.arena, 8, '#fff'); dot(G.M.arena, 6, '#e23b4e'); } G.ps.forEach((q, i) => { dot(q, 7, '#2a1220'); dot(q, 5, q.down ? '#e23b4e' : G.ps.length > 1 ? TINT[i] : '#fff'); });
}

/* ---------- desen ---------- */
function resize() { dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = window.fullH || innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; cam.b = cam.s = clamp(Math.sqrt(vw * vh / (15 * 9.5 * T * T)), .85, 2.2); menuArt(); }
function wallBlock(c, x, y, i) { const below = G.M.g[i + W], K = G.m.wall || ['#4a3943', '#5a4751', '#66525b', '#35262f', '#4d3a45']; box(c, x, y - 26, T, T, 0, K[0]); c.fillStyle = K[1]; c.fillRect(x + 2, y - 24, 44, 44); c.fillStyle = K[2]; c.fillRect(x + 6, y - 20, 34, 12);
  if (below !== SOLID) { c.fillStyle = K[3]; c.fillRect(x, y + 22, T, 26); c.fillStyle = K[4]; for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) c.fillRect(x + 1 + k * 24 - (r && k ? 10 : 0), y + 23 + r * 13, r && !k ? 12 : 22, 11); if (i % 5 === 0) { const f = Math.sin(G.t * 11 + i) * 1.5; ell(c, x + 24, y + 26, 26, 24, 'rgba(255,160,60,.14)'); line(c, [[x + 24, y + 40], [x + 24, y + 30]], '#2a1a16', 4); ell(c, x + 24, y + 24, 5, 8 + f, '#ff8a2e'); ell(c, x + 24, y + 26, 2.6, 4.5 + f, '#ffe08a'); } } }
function drawActor(c, e, fn, sc = 1) { ell(c, e.x, e.y + 8, e.r * 1.15, e.r * .45, 'rgba(15,5,20,.3)'); c.save(); c.translate(e.x, e.y + 8); c.scale(e.face * sc, sc); if (e.hurt > 0) { c.translate(Math.sin(e.t * 90) * 2, 0); c.globalAlpha = .6; } fn(); c.restore(); }
function render() {
  if (!vw) return; const c = C, p = G.me, { g } = G.M, two = duo() ? G.ps : null; let ax = p.x + p.fx * 26, ay = p.y - 14 + p.fy * 20;
  if (two) { const [a, b] = two; ax = (a.x + b.x) / 2; ay = (a.y + b.y) / 2 - 14; const z = clamp(Math.min((vw - 110) / (Math.abs(a.x - b.x) + 1), (vh - 180) / (Math.abs(a.y - b.y) + 1)), cam.b * .6, cam.b); cam.s += (z - cam.s) * .08; } const s = cam.s;
  const hx = vw / 2 / s, hy = vh / 2 / s, k = .14; cam.x += (ax - cam.x) * k; cam.y += (ay - cam.y) * k;
  cam.x = hx * 2 > W * T ? W * T / 2 : clamp(cam.x, hx, W * T - hx); cam.y = hy * 2 > H * T ? H * T / 2 : clamp(cam.y, hy, H * T - hy);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = G.m.mini[1]; c.fillRect(0, 0, vw, vh);
  c.translate(vw / 2 + (Math.random() - .5) * G.shake, vh / 2 + (Math.random() - .5) * G.shake); c.scale(s, s); c.translate(-cam.x, -cam.y);
  const L = cam.x - hx, U = cam.y - hy, q = G.ground.width / (W * T); { const x = Math.max(0, L - 12), y = Math.max(0, U - 12), w = Math.min(W * T - x, hx * 2 + 24), h = Math.min(H * T - y, hy * 2 + 24); c.drawImage(G.ground, x * q, y * q, w * q, h * q, x, y, w, h); }
  const x0 = Math.max(0, (L / T | 0) - 1), x1 = Math.min(W - 1, ((L + hx * 2) / T | 0) + 1), y0 = Math.max(0, (U / T | 0) - 1), y1 = Math.min(H - 1, ((U + hy * 2) / T | 0) + 3), Q = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, t = g[i];
    if (t === LIQ && !calm) { const a = G.t * 1.2 + i * 1.7, z = (Math.sin(a) + 1) / 2; c.globalAlpha = z * .6; ell(c, x * T + 24 + Math.cos(i) * 12, y * T + 26, 7 * z, 2 * z, G.m.lava ? '#ffe08a' : '#fff'); c.globalAlpha = 1; }
    if (t === SOLID) Q.push([y * T + 40, () => { if (!G.props) return wallBlock(c, x * T, y * T, i); const h = (i * 7919 >> 3) % 10, X = x * T + 24 + (h - 5) * 1.6, Y = y * T + 36 + h % 4, hide = G.ps.some(p => Math.abs(p.x - X) < 30 && p.y < Y && p.y > Y - 75); if (hide) c.globalAlpha = .45; c.drawImage(G.props[h % 3], X - 45, Y - 105, 90, 120); c.globalAlpha = 1; }]);
    if (t === GATE) Q.push([y * T + 40, () => { const X = x * T, Y = y * T; for (let j = 0; j < 4; j++) { box(c, X + j * 12 + 1, Y - 20, 10, 64, 2, j % 2 ? '#7d5130' : '#8f6038'); poly(c, [[X + j * 12 + 1, Y - 19], [X + j * 12 + 6, Y - 28], [X + j * 12 + 11, Y - 19]], '#6b4527'); } box(c, X, Y - 6, T, 7, 0, '#3d3238'); box(c, X, Y + 24, T, 7, 0, '#3d3238'); for (let j = 0; j < 3; j++) ell(c, X + 8 + j * 16, Y - 2.5, 2, 2, '#c9b8a2'); }]); }
  for (const e of G.fx) { const z = 1 - e.l / e.m;
    if (e.k === 'pool') { c.globalAlpha = Math.min(1, e.l * 2) * .75; ell(c, e.x, e.y, 54, 38, e.fire ? '#a82a1c' : '#4f7a24'); ell(c, e.x, e.y - 2, 47, 32, e.fire ? '#ff7a2e' : '#8fcf3a'); for (let i = 0; i < 5; i++) { const q = (G.t * .9 + i * .37) % 1; ell(c, e.x + Math.cos(i * 2.4) * 28, e.y + Math.sin(i * 2.4) * 18 - q * 7, 5 * q * (e.fire ? 1.6 : 1), 5 * q * (e.fire ? 2.4 : 1), e.fire ? '#ffd04a' : '#d8f58a'); } c.globalAlpha = 1; }
    if (e.k === 'quake') { c.globalAlpha = 1 - z; for (let i = 0; i < 3; i++) { c.strokeStyle = (e.water ? ['#2f9ad0', '#8ae0f5', '#eafcff'] : ['#ffcf6a', '#fff3df', '#8a5226'])[i]; c.lineWidth = 12 - i * 3; const R = Math.max(1, 195 * z - i * 22); c.beginPath(); c.ellipse(e.x, e.y + 6, R, R * .8, 0, 0, TAU); c.stroke(); } if (!e.water) for (let i = 0; i < 9; i++) { const a = i * TAU / 9, x = Math.cos(a), y = Math.sin(a) * .8; line(c, [[e.x + x * 24, e.y + y * 24], [e.x + x * 80 - y * 14, e.y + y * 80 + x * 14], [e.x + x * 150, e.y + y * 150]], '#2a1220', 4); } c.globalAlpha = 1; }
    if (e.k === 'hole') { const R = 90 * Math.min(1, z * 6, e.l * 4); c.save(); c.translate(e.x, e.y); c.scale(1, .8); for (let i = 0; i < 3; i++) ell(c, 0, 0, R * (1.5 - i * .3), R * (1.5 - i * .3), ['#5a3a9a40', '#7a4ac070', '#2a1450'][i]); for (let i = 0; i < 9; i++) { const q = 1 - (G.t * .9 + i / 9) % 1, a = i * 2.4 + G.t * 5; ell(c, Math.cos(a) * R * 1.6 * q, Math.sin(a) * R * 1.6 * q, 4, 4, i % 2 ? '#ff8ad0' : '#ffe08a'); } ell(c, 0, 0, R * .4, R * .4, '#0d0512'); c.restore(); }
    if (e.k === 'meteor') { const q = clamp(1 - e.l / .5, 0, 1); ell(c, e.x, e.y, 62 * q, 48 * q, 'rgba(255,140,50,.28)'); }
    if (e.k === 'sleep') { c.globalAlpha = (1 - z) * .55; ell(c, e.x, e.y, 380 * z, 310 * z, '#8a6ab0'); ell(c, e.x, e.y, 300 * z, 245 * z, '#b8a0d8'); c.globalAlpha = 1; }
    if (e.k === 'slam') { ell(c, e.x, e.y, e.R, e.R * .8, 'rgba(226,40,50,.22)'); ell(c, e.x, e.y, e.R * z, e.R * .8 * z, 'rgba(226,40,50,.4)'); c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.ellipse(e.x, e.y, e.R, e.R * .8, 0, 0, TAU); c.stroke(); }
    if (e.k === 'lane') { c.save(); c.translate(e.b.x, e.b.y); c.rotate(e.a); c.fillStyle = 'rgba(226,40,50,.25)'; c.fillRect(0, -30, 370, 60); c.fillStyle = 'rgba(226,40,50,.35)'; c.fillRect(0, -30, 370 * z, 60); c.restore(); } }
  for (const o of G.loot) Q.push([o.y, () => { const b = Math.sin(o.t * 4) * 3;
    if (o.k === 'coin') { ell(c, o.x, o.y + 5, 5, 2, 'rgba(0,0,0,.25)'); const w = 5.5 * Math.abs(Math.cos(o.t * 4)) + 1; ell(c, o.x, o.y - 3, w, 5.5, '#d8932f'); ell(c, o.x - .5, o.y - 3.5, w * .7, 4, '#ffdc7a'); }
    if (o.k === 'item') { ell(c, o.x, o.y + 7, 12, 4, 'rgba(0,0,0,.28)'); ell(c, o.x, o.y - 8 + b, 21, 21, o.it < 4 ? 'rgba(155,227,106,.3)' : 'rgba(255,140,70,.3)'); c.save(); c.translate(o.x, o.y - 8 + b); drawItem(c, o.it); c.restore(); }
    if (o.k === 'heart') { c.save(); c.translate(o.x, o.y - 4 + b * .5); c.fillStyle = '#e23b4e'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -7, -11, 0, -4); c.bezierCurveTo(7, -11, 14, -2, 0, 8); c.fill(); ell(c, -4, -3, 2, 1.6, '#ff9a94'); c.restore(); }
    if (o.k === 'apple') { for (let i = 0; i < 3; i++) ell(c, o.x, o.y - 10 + b, 34 - i * 8, 34 - i * 8, 'rgba(255,207,90,.13)'); ell(c, o.x, o.y + 12, 17, 6, 'rgba(0,0,0,.28)'); box(c, o.x - 15, o.y - 1, 30, 14, 4, '#7d6a6c'); box(c, o.x - 18, o.y - 5, 36, 7, 3, '#a8969a'); const Y = o.y - 20 + b; ell(c, o.x - 4, Y, 10, 11, '#f0a52e'); ell(c, o.x + 4, Y, 10, 11, '#ffc23e'); ell(c, o.x + 6, Y - 4, 3, 4, '#fff0b8'); line(c, [[o.x, Y - 9], [o.x + 2, Y - 16]], '#5b3b26', 2.5); ell(c, o.x + 8, Y - 15, 6, 3, '#7fb14a', -.4); }
    if (o.k === 'chest') { ell(c, o.x, o.y + 13, 21, 6, 'rgba(0,0,0,.3)'); box(c, o.x - 18, o.y - 6, 36, 19, 3, '#8a4f28'); if (o.open) { box(c, o.x - 18, o.y - 20, 36, 11, 4, '#6b3a1d'); box(c, o.x - 16, o.y - 9, 32, 6, 1, '#2a1410'); } else { box(c, o.x - 19, o.y - 17, 38, 14, 7, '#a5622f'); box(c, o.x - 4, o.y - 7, 8, 9, 2, '#ffcf6a'); } box(c, o.x - 14, o.y - 5, 4, 18, 0, '#e0a93a'); box(c, o.x + 10, o.y - 5, 4, 18, 0, '#e0a93a'); } }]);
  for (const f of G.foes) if (Math.abs(f.x - cam.x) < hx + 60 && Math.abs(f.y - cam.y) < hy + 80) Q.push([f.y + 8, () => { drawActor(c, f, () => tinted(f, () => drawFoe(c, f, f))); if (f.hp < f.max) { box(c, f.x - 17, f.y - 60, 34, 6, 3, '#1b0a14'); box(c, f.x - 16, f.y - 59, Math.max(2, 32 * f.hp / f.max), 4, 2, '#e23b4e'); } if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = G.t * 5 + i * TAU / 3; ell(c, f.x + Math.cos(a) * 14, f.y - 52 + Math.sin(a) * 4, 3, 3, '#ffe08a'); } if (f.wind) { box(c, f.x - 2.5, f.y - 80, 5, 11, 2, '#ffcf4a'); ell(c, f.x, f.y - 65, 2.8, 2.8, '#ffcf4a'); } }]);
  for (const o of G.pals) Q.push([o.y + 8, () => { if (o.l < 1.5 && Math.sin(o.l * 20) > 0) return; if (o.k === 'wolf') return drawActor(c, o, () => wolf(c, ['#a8845c', '#7a5a3c', '#f0dcc0'], o)); drawActor(c, o, () => { [-12, 0, 12].forEach(x => line(c, [[0, -16], [x, 0]], '#5a3a24', 4)); box(c, -11, -31, 22, 17, 4, '#c98a3a'); ell(c, 0, -22, 5, 5, '#e0a93a'); box(c, 6, -28, 19, 8, 2, '#6a4a34'); if (o.cool > .18) ell(c, 28, -24, 6, 5, '#ffe08a'); }); }]);
  if (G.boss && G.boss.st !== 'dive') { const b = G.boss; Q.push([b.y + 8, () => drawActor(c, b, () => tinted(b, () => drawBoss(c, b.art || b.id, b)))]); }
  G.ps.forEach((p, pi) => Q.push([p.y + 8, () => { const many = G.ps.length > 1; if (many) { c.strokeStyle = TINT[pi]; c.lineWidth = 3; c.beginPath(); c.ellipse(p.x, p.y + 9, 21, 9.5, 0, 0, TAU); c.stroke(); }
    if (p.down) { c.save(); c.translate(p.x - 22, p.y + 6); c.rotate(Math.PI / 2 - .12); c.scale(.95, -.95); c.globalAlpha = .75; human(c, { ...p.h.look, weapon: 'none', cape: null }, { t: 1, mv: false, up: false, atk: 0 }); c.restore(); c.lineWidth = 6; c.strokeStyle = '#1b0a14'; c.beginPath(); c.arc(p.x, p.y - 34, 14, 0, TAU); c.stroke(); c.strokeStyle = '#9be36a'; c.beginPath(); c.arc(p.x, p.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + TAU * p.rev / 2.5); c.stroke(); line(c, [[p.x - 5, p.y - 34], [p.x + 5, p.y - 34]], '#fff', 3); line(c, [[p.x, p.y - 39], [p.x, p.y - 29]], '#fff', 3); return; }
    const sp = G.fx.find(e => e.k === 'spin' && e.own === p); c.globalAlpha = 1; if (p.inv > 0 && !sp && Math.sin(G.t * 40) > .3 && G.t > 1) c.globalAlpha = .55; if (p.shield > 0) c.globalAlpha = 1; if (p.van > 0) c.globalAlpha = .35; ell(c, p.x, p.y + 9, 19, 8, 'rgba(255,243,223,.28)'); drawActor(c, { ...p, t: G.t, face: sp ? (Math.sin(sp.l * 40) > 0 ? 1 : -1) : p.face, hurt: 0 }, () => human(c, G.shots.some(s => SHOT[s.k]?.back && s.own === p) ? { ...p.h.look, weapon: 'none' } : p.h.look, { t: G.t, mv: p.mv, up: p.up, atk: p.atk })); c.globalAlpha = 1; if (p.shield > 0) { ell(c, p.x, p.y - 16, 46, 46, 'rgba(255,207,74,.22)'); c.strokeStyle = '#ffe08a'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + G.t; c.lineTo(p.x + Math.cos(a) * 46, p.y - 16 + Math.sin(a) * 46); } c.stroke(); } if (p.rage > 0) for (let i = 0; i < 4; i++) { const a = G.t * 9 + i * TAU / 4, x = p.x + Math.cos(a) * 24, y = p.y - 18 + Math.sin(a) * 22; line(c, [[x, y], [x + 5, y - 7], [x + 2, y - 7], [x + 7, y - 15]], '#8ff4ff', 2.2); } if (p.song > 0) for (let i = 0; i < 3; i++) { const q = (G.t * .8 + i / 3) % 1, x = p.x - 22 + i * 22, y = p.y - 34 - q * 30; ell(c, x, y, 4, 3.2, '#ffcf4a', -.4); line(c, [[x + 3.5, y], [x + 3.5, y - 11]], '#ffcf4a', 2); } }]));
  Q.sort((a, b) => a[0] - b[0]); for (const z of Q) z[1]();
  for (const S of G.shots) { c.save(); c.translate(S.x, S.y - 14); const a = Math.atan2(S.vy, S.vx);
    if (S.e) { ell(c, 0, 0, S.r * 1.8, S.r * 1.8, S.col + '44'); ell(c, 0, 0, S.r + 1.5, S.r + 1.5, '#3a1020'); ell(c, 0, 0, S.r, S.r, S.col); ell(c, -2, -2, S.r * .4, S.r * .4, '#fff'); }
    else if (S.k === 'bubble') { ell(c, 0, 0, 13, 13, 'rgba(160,232,255,.5)'); c.strokeStyle = '#eafcff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 12.5, 0, TAU); c.stroke(); ell(c, -4, -5, 3.4, 2.4, '#fff', -.6); }
    else if (S.k === 'flame') { const q = clamp(S.l / .42, .2, 1); c.rotate(a); ell(c, 0, 0, 17 - q * 5, 12 - q * 4, '#ff6a2ec0'); ell(c, 2, 0, 9, 6, '#ffb03b'); ell(c, 4, 0, 4, 3, '#fff0b0'); }
    else if (S.k === 'disc') { c.rotate(G.t * 22); ARMS.disc(c, 0); }
    else if (S.k === 'star') { c.rotate(G.t * 3); ell(c, 0, 0, 24, 24, 'rgba(255,138,208,.25)'); const P = []; for (let i = 0; i < 10; i++) { const g = i * Math.PI / 5, R = i % 2 ? 8 : 18; P.push([Math.cos(g) * R, Math.sin(g) * R]); } poly(c, P, '#ffcf4a'); ell(c, 0, 0, 6, 6, '#fff3df'); }
    else if (S.k === 'feather') { c.rotate(a); poly(c, [[-14, 0], [-4, -4.5], [14, 0], [-4, 4.5]], '#2b2538'); line(c, [[-14, 0], [11, 0]], '#e2503a', 1.4); }
    else if (S.k === 'quarrel') { c.rotate(a); line(c, [[-20, 0], [12, 0]], '#e2503a', 3.4); poly(c, [[11, -5.5], [23, 0], [11, 5.5]], '#eef4f3'); line(c, [[-46, 0], [-22, 0]], '#ffffff60', 2.4); }
    else if (S.k === 'fire') { c.rotate(a); poly(c, [[-26, 0], [-4, -11], [-4, 11]], '#ff6a2e'); ell(c, 0, 0, 12, 12, '#ff7a2e'); ell(c, 2, 0, 8, 8, '#ffb03b'); ell(c, 3, 0, 4, 4, '#fff0b0'); }
    else if (S.k === 'gear') { c.rotate(G.t * 18); for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); box(c, -2.5, -10, 5, 6, 1, '#c98a3a'); } ell(c, 0, 0, 7, 7, '#e0a93a'); ell(c, 0, 0, 2.6, 2.6, '#5a3a24'); }
    else if (S.k === 'crow') { c.scale(S.vx < 0 ? -1 : 1, 1); const f = Math.sin(G.t * 22 + S.d) * 8; poly(c, [[-3, 0], [-13, -8 - f], [5, -1]], '#3a3448'); ell(c, 0, 0, 9, 5, '#1f1b28'); ell(c, 8, -3, 4.4, 4, '#1f1b28'); poly(c, [[11, -4], [18, -2], [11, -1]], '#e0a93a'); ell(c, 9, -4, 1.2, 1.2, '#ff5a4a'); poly(c, [[-1, 0], [-6, -14 - f], [7, 0]], '#2b2538'); }
    else if (S.k === 'arrow') { c.rotate(a); line(c, [[-16, 0], [10, 0]], '#8a5226', 2.5); poly(c, [[9, -4], [18, 0], [9, 4]], '#eef4f3'); poly(c, [[-18, -4], [-10, 0], [-18, 4]], '#c4243a'); }
    else if (S.k === 'light') { ell(c, 0, 0, 14, 14, 'rgba(255,214,110,.3)'); ell(c, 0, 0, 7, 7, '#ffe08a'); ell(c, 0, 0, 3.5, 3.5, '#fff'); }
    else if (S.k === 'mace') { c.rotate(G.t * 20); line(c, [[-20, 0], [4, 0]], '#4a2b20', 4); for (let i = 0; i < 8; i++) { const g = i * TAU / 8; poly(c, [[8 + Math.cos(g - .3) * 8, Math.sin(g - .3) * 8], [8 + Math.cos(g) * 15, Math.sin(g) * 15], [8 + Math.cos(g + .3) * 8, Math.sin(g + .3) * 8]], '#d8c9b4'); } ell(c, 8, 0, 9.5, 9.5, '#6f6163'); ell(c, 6, -3, 3, 2.4, '#a89a98'); }
    else if (S.k === 'potion') { c.translate(0, -Math.sin(clamp(S.l / .72, 0, 1) * Math.PI) * 26); c.rotate(G.t * 14); ell(c, 0, 0, 9, 9, '#dff5c8'); ell(c, 0, 1, 7, 6.4, '#8fcf3a'); box(c, -2.5, -15, 5, 8, 1, '#dff5c8'); box(c, -3, -17, 6, 4, 1, '#8a5226'); }
    else { ell(c, 0, 0, 16, 16, 'rgba(143,227,224,.3)'); c.rotate(G.t * 12); poly(c, [[-9, -5], [0, -11], [9, -5], [9, 5], [0, 11], [-9, 5]], '#c9fbf7'); poly(c, [[0, -11], [9, -5], [9, 5], [0, 0]], '#7fd0d4'); } c.restore(); }
  for (const e of G.fx) { const z = e.l / e.m, p = e.own || G.me;
    if (e.k === 'arc' || e.k === 'spin') { const R = e.k === 'spin' ? 92 : e.R, a = e.k === 'spin' ? e.l * 24 : e.a + (z - .5) * -1.8 * e.side; c.save(); c.translate(p.x, p.y - 12); c.globalAlpha = Math.min(1, z * 1.6); for (let i = 0; i < 3; i++) { c.strokeStyle = ['#ffcf6a', '#fff3df', '#fff'][i]; c.lineWidth = [22, 13, 5][i] * (.4 + z * .6); c.lineCap = 'round'; const h = (e.k === 'spin' ? 2.4 : e.w) - i * .06; c.beginPath(); c.arc(0, 0, R - 6 + i * 4, a - h, a + h); c.stroke(); } c.restore(); }
    if (e.k === 'arc' && e.thrust) { c.globalAlpha = z; line(c, [[p.x + Math.cos(e.a) * 26, p.y - 12 + Math.sin(e.a) * 26], [p.x + Math.cos(e.a) * e.R, p.y - 12 + Math.sin(e.a) * e.R]], '#fff', 5 * z + 1); c.globalAlpha = 1; }
    if (e.k === 'zap') { const r = rng(e.s), P = []; e.P.forEach((q, i) => { const o = e.P[i - 1]; if (o) for (let j = 1; j < 5; j++) P.push([o[0] + (q[0] - o[0]) * j / 5 + (r() - .5) * 18, o[1] + (q[1] - o[1]) * j / 5 + (r() - .5) * 18]); P.push(q); }); c.globalAlpha = Math.min(1, z * 1.5); line(c, P, '#4ad8f0', 8); line(c, P, '#fff', 3); c.globalAlpha = 1; }
    if (e.k === 'ring') { c.globalAlpha = z; for (let i = 0; i < 2; i++) { c.strokeStyle = i ? '#fff3df' : '#f08ab0'; c.lineWidth = i ? 3 : 9; c.beginPath(); c.arc(p.x, p.y - 10, e.R * (1 - z * .7), 0, TAU); c.stroke(); } for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + z * 2, x = p.x + Math.cos(a) * e.R * (1 - z * .7), y = p.y - 10 + Math.sin(a) * e.R * (1 - z * .7); ell(c, x, y, 4.6, 3.6, '#ffcf4a', -.4); line(c, [[x + 4, y - 1], [x + 4, y - 13], [x + 9, y - 10]], '#ffcf4a', 2); } c.globalAlpha = 1; }
    if (e.k === 'meteor' && e.l < .5) { const q = e.l / .5, x = e.x - q * 150, y = e.y - q * 380; poly(c, [[x - 34, y - 80], [x - 15, y + 5], [x + 15, y - 5]], '#ff7a2ea0'); ell(c, x, y, 17, 17, '#5a2a24'); ell(c, x + 4, y + 4, 11, 11, '#ff7a2e'); ell(c, x + 6, y + 6, 5, 5, '#ffe08a'); }
    if (e.k === 'trail') { c.globalAlpha = z * .35; ell(c, e.x, e.y - 18, 12, 24, '#fff3df'); c.globalAlpha = 1; }
    if (e.k === 'bloom') { c.save(); c.translate(e.x, e.y - 8); c.globalAlpha = z; c.rotate((1 - z) * .6); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); ell(c, 0, -60 - 100 * (1 - z), 17, 42, i % 2 ? '#ffd76e' : '#ff8a7a'); } c.restore(); }
    if (e.k === 'ice') { c.globalAlpha = z; ell(c, e.x, e.y - 8, 66 * (1.1 - z), 54 * (1.1 - z), e.fire ? 'rgba(255,130,50,.65)' : 'rgba(169,243,238,.6)'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, d = 66 * (1 - z) + 8; poly(c, [[e.x + Math.cos(a) * d - 4, e.y - 8 + Math.sin(a) * d], [e.x + Math.cos(a) * d, e.y - 22 + Math.sin(a) * d], [e.x + Math.cos(a) * d + 4, e.y - 8 + Math.sin(a) * d]], e.fire ? '#ffd04a' : '#eaffff'); } c.globalAlpha = 1; }
    if (e.k === 'bolt') { const r = rng(e.s), P = []; for (let i = 0; i <= 9; i++) P.push([e.x + (i < 9 ? (r() - .5) * 46 : 0), e.y - 10 - (9 - i) * 40]); c.globalAlpha = z; line(c, P, '#8fe3e0', 11); line(c, P, '#fff', 4); ell(c, e.x, e.y, 34, 14, 'rgba(200,255,250,.6)'); c.globalAlpha = 1; } }
  for (const b of G.bits) { c.globalAlpha = Math.min(1, b.l / b.m * 1.6); ell(c, b.x, b.y, b.r, b.r, b.col); } c.globalAlpha = 1;
  c.textAlign = 'center'; for (const n of G.nums) { c.globalAlpha = Math.min(1, n.l * 3); c.font = '800 20px "Alegreya Sans",sans-serif'; c.lineWidth = 4; c.strokeStyle = '#2a1220'; c.strokeText(n.t, n.x, n.y); c.fillStyle = n.col; c.fillText(n.t, n.x, n.y); } c.globalAlpha = 1;
  // vremea și săgeata spre țintă, în coordonate de ecran
  c.setTransform(dpr, 0, 0, dpr, 0, 0); if (!calm) for (const a of G.amb) { const k = G.m.amb, up = k !== 'leaf' && k !== 'snow', x = ((a.x * vw + Math.sin(G.t * a.s + a.p) * 30 - cam.x * s * .3 + G.t * (k === 'snow' ? -50 : 12)) % vw + vw) % vw, y = ((a.y * vh + G.t * (up ? -22 : k === 'snow' ? 60 : 26) * a.s - cam.y * s * .3) % vh + vh) % vh; if (k === 'leaf') ell(c, x, y, 5 * a.s, 2.4 * a.s, a.p > 5 ? '#d9a441cc' : '#8fb04acc', G.t * a.s + a.p); else ell(c, x, y, 2.2 * a.s, 2.2 * a.s, { snow: '#ffffffd0', ember: '#ffae4ad0', dust: '#ffe0c055', spark: '#8ff0e8a0', sugar: '#ffffffc0', spore: '#d8b0ffb0', firefly: Math.sin(G.t * 2 + a.p) > 0 ? '#eaff8ae0' : '#eaff8a40' }[k]); }
  let q2 = null, bd = 1e9; for (const o of G.loot) if (o.k === 'apple') { const d = dist(o, p); if (d < bd) { bd = d; q2 = o; } } if (G.gateOpen && !G.boss) q2 = (p.y - G.M.gate.y) * G.M.side > 0 ? G.M.gate : G.M.arena;
  if (q2) { const X = (q2.x - cam.x) * s, Y = (q2.y - cam.y) * s; if (Math.abs(X) > vw / 2 - 30 || Math.abs(Y) > vh / 2 - 30) { const a = Math.atan2(Y, X), R = Math.min((vw / 2 - 46) / Math.abs(Math.cos(a) || .01), (vh / 2 - 130) / Math.abs(Math.sin(a) || .01)); c.save(); c.translate(vw / 2 + Math.cos(a) * R, vh / 2 + Math.sin(a) * R); c.rotate(a); ell(c, 0, 0, 20, 20, '#2a1220e0'); poly(c, [[14, 0], [-6, -10], [-2, 0], [-6, 10]], G.gateOpen ? '#ff6a5a' : '#ffcf4a'); c.restore(); } }
  for (const j of [joy, joy2]) if (j.id !== null) { ell(c, j.x, j.y, 56, 56, '#fff3df22'); c.strokeStyle = '#fff3df88'; c.lineWidth = 3; c.beginPath(); c.arc(j.x, j.y, 56, 0, TAU); c.stroke(); ell(c, j.x + j.dx * 42, j.y + j.dy * 42, 25, 25, '#fff3dfcc'); }
}

/* ---------- ferestre ---------- */
function panel(title, text, acts, shop) {
  shutBag();   $('join').hidden = true; $('vt').textContent = title; $('vp').textContent = text; $('shop').hidden = !shop; if (shop) drawShop();
  $('va').replaceChildren(...acts.map(([t, fn, alt]) => { const b = document.createElement('button'); b.className = alt ? 'alt' : 'big'; b.textContent = t; b.onclick = fn; return b; })); $('veil').hidden = false; $('va').firstChild.focus({ preventScroll: true });
}
function drawShop() {
  $('shop').innerHTML = UPS.map(([k, n, t]) => { const l = save.up[k], c = 30 * (l + 1); return `<button id="up-${k}" ${l > 9 || save.coins < c ? 'disabled' : ''}><span>${n}<small>${t}</small></span><span class="pips">${[...Array(10).keys()].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span><span class="cost">${l > 9 ? 'max' : `<i class="coin"></i>${c}`}</span></button>`; }).join('') + `<p style="text-align:center">You have ${save.coins} coins</p>`;
  UPS.forEach(([k]) => $('up-' + k).onclick = () => { save.coins -= 30 * (save.up[k] + 1); save.up[k]++; SFX.apple(); store(); drawShop(); drawMenu(); });
}
const release = () => { hold = false; for (const K of [key, key2]) for (const k in K) K[k] = false; for (const j of [joy, joy2]) { j.id = null; j.dx = j.dy = 0; } };
function pause() { if (mode !== 'play') return; shutBag(); mode = 'pause'; release(); store(); const mt = () => save.mute ? 'Turn sound on' : 'Turn sound off', mu = () => save.music ? 'Turn music off' : 'Turn music on'; panel('Paused', touching() ? (duo() ? 'Each player uses one half of the screen: drag to move, tap Dodge and Power. Tap a hero to open the backpack. Attacks start by themselves near enemies.' : 'Drag on the left side to move. Attack, dodge and use your power with the buttons on the right. Tap your hero to open the backpack.') : duo() ? 'Player 1: W A S D, Space to attack, left Shift to dodge, E for power, B for the backpack. Player 2: arrow keys, K or Enter to attack, L or right Shift to dodge, O for power, I for the backpack.' : 'Move: W A S D or arrow keys. Attack: Space or click. Dodge: Shift. Power: E. Backpack: B, or click your hero.', [['Resume', resume], [mt(), e => { save.mute = !save.mute; store(); e.target.textContent = mt(); }, 1], [mu(), e => { save.music = !save.music; store(); e.target.textContent = mu(); drawMusic(); }, 1], ...(guest() ? [['Leave room', () => leaveRoom(), 1]] : [['Restart map', () => begin(G.mi, G.hero), 1], ['Menu', toMenu, 1]])]); NET.acc = 9; }
function resume() { $('veil').hidden = true; mode = 'play'; last = performance.now(); }
function lose() { mode = 'over'; release(); store(); const c = G.coins; setTimeout(() => G && mode === 'over' && panel('You were defeated', `You keep the ${c} coins you collected. Buy an upgrade and try again.`, [['Try again', () => begin(G.mi, G.hero)], ['Menu', toMenu, 1]], true), 700); }
function reward(mi, t) { const old = save.done[mi], best = !old || t < old; if (best) save.done[mi] = t; if (mi <= save.open) save.open = Math.max(save.open, Math.min(MAPS.length - 1, mi + 1)); store(); return { old, best }; }
function win() {
  const b = G.boss; G.won = true; mode = 'over'; release(); b.hp = 0; bits(b.x, b.y, '#ffcf4a', 60, 320); SFX.apple(); SFX.boom(); G.shake = calm ? 0 : 14; G.coins += 60; save.coins += 60; const t = Math.round(G.t), nx = G.mi + 1, { best, old } = reward(G.mi, t); if (nx < MAPS.length) save.map = nx; store();
  const tm = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, end = nx >= MAPS.length, ask = window.FEEDBACK && !old && (G.mi === 0 || G.mi % 6 === 2 || end); G.boss = null; // FEEDBACK: adresa paginii, doar pe itch.io; întreabă rar, la prima trecere $('bb').hidden = true;
  setTimeout(() => G && mode === 'over' && panel(end ? 'You saved Emberwild' : 'Map cleared', `${b.name} is defeated. Time ${tm}${best && old ? ', a new record' : ''}, ${G.kills} enemies beaten, ${G.coins} coins earned.` + (end ? ' Try another hero, or play on Hard.' : ` Next: ${MAPS[nx].name}.`) + (ask ? ' Enjoying Emberwild? A comment on the game page helps a lot.' : ''), (end ? [['Menu', toMenu]] : [['Next map', () => begin(nx, G.hero)], ['Menu', toMenu, 1]]).concat(ask ? [['Leave a comment', () => window.open(window.FEEDBACK, '_blank', 'noopener'), 1]] : []), true), 1100);
}

/* ---------- meniu ---------- */
function toMenu() { shutBag(); release(); document.body.classList.remove('duo'); mode = 'menu'; G = null; $('veil').hidden = true; $('game').hidden = true; $('menu').hidden = false; wd = save.map / 6 | 0; drawMenu(); menuArt(); center(); }
const fit = (cv, r = Math.min(2, devicePixelRatio || 1)) => { const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r)) cv.width = Math.round(w * r); if (cv.height !== Math.round(h * r)) cv.height = Math.round(h * r); const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); return [c, w, h]; };
$('heroes').innerHTML = HEROES.map((h, i) => `<button id="h${i}"><canvas></canvas><b>${h.name}</b></button>`).join('');
$('maps').innerHTML = [0, 1, 2, 3, 4, 5].map(i => `<button id="m${i}"><canvas></canvas><span><b></b><small></small></span></button>`).join(''); let wd = 0; // lumea afișată
const center = (smooth) => { const s = $('heroes'), b = $('h' + heroNow()); s.scrollTo({ left: b.offsetLeft - (s.clientWidth - b.clientWidth) / 2, behavior: smooth && !calm ? 'smooth' : 'auto' }); };
$('diff').innerHTML = DIFF.map((d, i) => `<button id="d${i}">${d[0]}</button>`).join('');
const drawMusic = () => { const on = save.music && !save.mute; $('bmusic').setAttribute('aria-pressed', on); $('bmusic').setAttribute('aria-label', on ? 'Turn music off' : 'Turn music on'); };
function drawMenu() {
  drawMusic();
  const h = HEROES[heroNow()]; drawParty(); save.map = Math.min(save.map, save.open); $('coins0').textContent = save.coins; $('hname').textContent = h.name; $('htext').textContent = h.text;
  $('stats').innerHTML = [['Health', h.hp / 175], ['Attack', Math.min(1, h.dmg * (h.atk.n ? 3 : 1) / h.rate / 62)], ['Speed', (h.spd - 110) / 90]].map(([n, v]) => `<span>${n}</span><i style="--v:${v * 100}%"></i>`).join('');
  HEROES.forEach((_, i) => $('h' + i).setAttribute('aria-pressed', i === heroNow())); DIFF.forEach((_, i) => $('d' + i).setAttribute('aria-pressed', i === save.diff));
  $('wname').textContent = `World ${wd + 1}: ${WORLDS[wd]}`; $('wprev').disabled = !wd; $('wnext').disabled = wd === WORLDS.length - 1;
  for (let j = 0; j < 6; j++) { const i = wd * 6 + j, m = MAPS[i], b = $('m' + j), d = save.done[i]; b.disabled = i > save.open; b.setAttribute('aria-pressed', i === save.map); b.querySelector('b').textContent = m.name; b.querySelector('small').textContent = i > save.open ? 'Locked' : d ? `Best ${d / 60 | 0}:${String(d % 60).padStart(2, '0')}` : BOSSES[m.boss].name; }
}
function menuArt() { if (mode !== 'menu') return; const [c, w, h] = fit($('back'), 1.5); scene(c, w, h, save.map); thumbs(); }
function thumbs() { for (let j = 0; j < 6; j++) { const [c, w, h] = fit($('m' + j).firstChild); scene(c, w, h, wd * 6 + j); } }
HEROES.forEach((_, i) => $('h' + i).onclick = () => choose(i)); for (let j = 0; j < 6; j++) $('m' + j).onclick = () => { save.map = wd * 6 + j; store(); drawMenu(); menuArt(); };
function choose(i) { i = (i + HEROES.length) % HEROES.length; if (pickP && save.duo && !online()) save.hero2 = i; else save.hero = i; store(); NET.acc = 9; drawMenu(); center(true); }
$('hprev').onclick = () => choose(heroNow() - 1); $('hnext').onclick = () => choose(heroNow() + 1); $('bfriends').onclick = () => { wake(); friendsPanel(); }; $('wprev').onclick = () => { wd--; drawMenu(); thumbs(); }; $('wnext').onclick = () => { wd++; drawMenu(); thumbs(); }; DIFF.forEach((_, i) => $('d' + i).onclick = () => { save.diff = i; store(); drawMenu(); });
$('bmusic').onclick = () => { if (save.music && !save.mute) save.music = false; else { save.music = true; save.mute = false; } store(); drawMusic(); }; for (const k of ['click', 'touchend', 'keydown']) document.addEventListener(k, wake); // iPhone-ul pornește sunetul doar la o atingere
$('play').onclick = () => { if (guest()) return; wake(); begin(save.map, save.hero); }; $('bshop').onclick = () => { wake(); panel('Upgrades', 'Spend the coins you collect on maps. Upgrades apply to every hero.', [['Done', () => $('veil').hidden = true]], true); }; $('bpause').onclick = pause;

/* ---------- comenzi ---------- */
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'act', KeyJ: 'act' };
const KEYS2 = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyK: 'act', Enter: 'act' };
function press(i, what) { // eschivă sau putere; prietenul din rețea o cere gazdei
  if (mode !== 'play' || BAG.up) return; const p = duo() ? G.ps[i] : G.me; if (p.down) return;
  if (guest()) { if (what === 'dash') { if (p.dcd <= 0) { dash(); NET.nd++; } } else if (p.sp <= 0) NET.ns++; NET.acc = 9; } else as(p, what === 'dash' ? dash : special);
}
addEventListener('keydown', e => { if (bagKey(e)) return; if (mode === 'menu' && $('veil').hidden && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); return choose(heroNow() + (e.key === 'ArrowLeft' ? -1 : 1)); } if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) return resume(); if (mode !== 'play') return; wake(); if (duo()) { const k = KEYS2[e.code]; if (k) { key2[k] = true; return e.preventDefault(); } if (!e.repeat) { if (e.code === 'KeyO') return press(1, 'special'); if (e.code === 'KeyL' || e.code === 'ShiftRight') return press(1, 'dash'); } } const k = KEYS[e.code]; if (k) { key[k] = true; if (k === 'act') mouse.on = false; e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyE' || e.code === 'KeyK') press(0, 'special'); if (e.key === 'Shift' || e.code === 'KeyL') press(0, 'dash'); if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') { save.mute = !save.mute; store(); say(save.mute ? 'Sound off' : 'Sound on', 1); } });
addEventListener('keyup', e => { const k = KEYS[e.code], k2 = KEYS2[e.code]; if (k) key[k] = false; if (k2) key2[k2] = false; }); addEventListener('blur', () => { release(); if (!online()) pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); pause(); NET.acc = 9; netTick(0); } });
const touch = () => document.body.classList.add('touch'); if (matchMedia('(pointer: coarse)').matches) touch();
const steer = (e, j) => { const x = (e.clientX - j.x) / 50, y = (e.clientY - j.y) / 50, l = Math.max(1, Math.hypot(x, y)); j.dx = x / l; j.dy = y / l; };
let tap = null; // atingere scurtă pe erou: deschide rucsacul
cv.addEventListener('pointerdown', e => { wake(); const on = heroAt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 0 : 10); if (e.pointerType === 'mouse' && e.button === 0 && on >= 0) return openBag(on); tap = on >= 0 && e.pointerType !== 'mouse' ? { id: e.pointerId, on, x: e.clientX, y: e.clientY, t: e.timeStamp } : tap;
  if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) press(0, 'special'); else hold = true; } else { touch(); mouse.on = false; const j = duo() && e.clientX > vw / 2 ? joy2 : joy; if (j.id === null) { j.id = e.pointerId; j.x = e.clientX; j.y = e.clientY; j.dx = j.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch { } } } });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } else for (const j of [joy, joy2]) if (e.pointerId === j.id) steer(e, j); });
const lift = e => { for (const j of [joy, joy2]) if (e.pointerId === j.id) { j.id = null; j.dx = j.dy = 0; } if (e.pointerType === 'mouse') hold = false; }; addEventListener('pointerup', e => { lift(e); if (tap?.id === e.pointerId) { if (e.timeStamp - tap.t < 300 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) openBag(tap.on); tap = null; } }); addEventListener('pointercancel', lift); $('game').addEventListener('contextmenu', e => e.preventDefault());
[['pa', () => hold = true], ['ps', () => press(0, 'special')], ['pd', () => press(0, 'dash')], ['q1s', () => press(0, 'special')], ['q1d', () => press(0, 'dash')], ['q2s', () => press(1, 'special')], ['q2d', () => press(1, 'dash')]].forEach(([i, f]) => $(i).addEventListener('pointerdown', e => { e.preventDefault(); wake(); mouse.on = false; if (mode === 'play' && !BAG.up) f(); })); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('pa').addEventListener(n, () => hold = false);

/* ---------- bucla ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(.033, (now - last) / 1000)); last = now;
  netTick(dt); music(); if (mode === 'menu') { const S = $('heroes'); HEROES.forEach((h, i) => { const q = $('h' + i); if (q.offsetLeft > S.scrollLeft + S.clientWidth || q.offsetLeft + q.clientWidth < S.scrollLeft) return; const [c, w, H] = fit($('h' + i).firstChild), on = i === heroNow(), z = Math.min(w / 62, H / 84) * (on ? 1 : .8); c.clearRect(0, 0, w, H); c.translate(w / 2 - z, H - 10); c.scale(z, z); ell(c, 0, -1, 17, 4, 'rgba(10,5,15,.4)'); human(c, h.look, { t: calm ? 1 : now / 1000 + i, mv: false, up: false, atk: 0 }); }); return; }
  if (!G) return;
  if (mode === 'play') { if (guest()) guestUpdate(dt); else if (G.stop > 0) G.stop -= dt; else update(dt); }
  else if (mode === 'over') { G.t += dt; G.shake = Math.max(0, G.shake - dt * 24); G.bits = G.bits.filter(b => { b.l -= dt * .6; b.x += b.vx * dt; b.y += b.vy * dt; return b.l > 0; }); }
  if (G) { render(); hud(); }
}
let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(resize, 60); }).observe(document.documentElement);
const boot = d => { if (d?.save) load(d.save); save.map = Math.min(save.map, save.open); save.hero = HEROES[save.hero] ? save.hero : 0; wd = save.map / 6 | 0; drawMenu(); resize(); center(); if (d?.run) { begin(d.run.mi, d.run.hero, d.run.got); pause(); } requestAnimationFrame(frame); };
initBag(); const hot = window.claude?.hot; hot?.snapshot?.(() => ({ save, run: G && !online() && !G.won && mode !== 'over' ? { mi: G.mi, hero: G.hero, got: G.got } : null })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
