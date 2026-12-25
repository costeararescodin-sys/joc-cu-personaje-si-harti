// Logica jocului: hărți generate, luptă, căpetenii, magazin, salvare.
const $ = i => document.getElementById(i), T = 48, W = 46, H = 34;
const FLOOR = 0, PATH = 1, SOLID = 2, LIQ = 3, BRIDGE = 4, GATE = 5;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pick = a => a[Math.random() * a.length | 0];

const DIFF = [['Easy', .75, .55], ['Normal', 1, 1], ['Hard', 1.3, 1.45]];
const UPS = [['dmg', 'Sharp edge', '+15% attack'], ['hp', 'Armor', '+20 health'], ['spd', 'Swift boots', '+5% speed'], ['cd', 'Charm', 'power recharges 10% faster']];
let save = { coins: 0, up: { dmg: 0, hp: 0, spd: 0, cd: 0 }, open: 0, done: {}, hero: 0, map: 0, diff: 1, mute: false };
const load = d => { if (d && d.up) { save = { ...save, ...d, up: { ...save.up, ...d.up } }; for (const k in save.done) save.open = Math.max(save.open, Math.min(MAPS.length - 1, +k + 1)); } };
try { load(JSON.parse(localStorage.getItem('taramul-zmeilor'))); } catch { }
const store = () => { try { localStorage.setItem('taramul-zmeilor', JSON.stringify(save)); } catch { } };

/* ---------- sunet ---------- */
let AC, step = 0, nextNote = 0;
const wake = () => { try { AC ??= new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume().catch(() => { }); } catch { } };
function tone(f, d, type = 'triangle', v = .12, to = f, at = 0) {
  if (!AC || save.mute || AC.state !== 'running') return;
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d);
}
const SFX = {
  swing: () => tone(420, .1, 'sawtooth', .04, 150), shoot: () => tone(620, .1, 'triangle', .08, 300), hit: () => tone(190, .09, 'square', .06, 80), kill: () => tone(260, .22, 'square', .06, 50),
  hurt: () => tone(150, .25, 'sawtooth', .13, 60), coin: () => { tone(988, .07, 'square', .035); tone(1318, .14, 'square', .035, 1318, .06); }, dash: () => tone(260, .16, 'sine', .12, 700),
  apple: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .25, 'triangle', .12, f, i * .09)), power: () => tone(140, .5, 'sawtooth', .1, 720), boom: () => tone(110, .35, 'square', .12, 30), gate: () => tone(70, .9, 'sawtooth', .14, 45), heal: () => tone(520, .3, 'sine', .12, 880)
};
const TUNE = [0, 3, 7, 6, 7, 3, 2, 0, null, 2, 3, 6, 7, null, 8, 7, 6, 3, 2, null, 0, -2, 0, null, 7, 8, 11, 12, 11, 8, 7, null];
function music() {
  if (!AC || AC.state !== 'running') return; if (nextNote < AC.currentTime - .5) nextNote = AC.currentTime;
  const q = G.boss ? .16 : .24;
  while (nextNote < AC.currentTime + .15) {
    const n = TUNE[step % 32], at = Math.max(0, nextNote - AC.currentTime), r = G.m.root;
    if (n !== null) tone(r * 2 ** (n / 12) * (step % 64 > 31 ? 2 : 1), q * 1.7, 'triangle', .035, undefined, at);
    if (step % 4 === 0) tone(r / 2 * (step % 16 > 11 ? 1.5 : 1), q * 3.5, 'sine', .07, undefined, at);
    if (G.boss && step % 2 === 0) tone(90, .09, 'square', .035, 40, at);
    step++; nextNote += q;
  }
}

/* ---------- harta ---------- */
function noise(r, s) {
  const g = Array.from({ length: 20 * 20 }, r), f = (x, y) => g[(y % 20) * 20 + x % 20];
  return (x, y) => { x /= s; y /= s; const i = x | 0, j = y | 0, e = v => v * v * (3 - 2 * v), u = e(x - i), v = e(y - j); return (f(i, j) * (1 - u) + f(i + 1, j) * u) * (1 - v) + (f(i, j + 1) * (1 - u) + f(i + 1, j + 1) * u) * v; };
}
function makeMap(m) {
  const r = rng(m.seed), a = noise(r, 3.4), b = noise(r, 5.5), g = new Uint8Array(W * H), I = (x, y) => y * W + x;
  const arena = { x: W - 10, y: 9 }, gate = { x: W - 10, y: 18 }, start = { x: 5, y: H - 6 }, fort = m.kind === 'fort';
  const spots = [{ x: 7, y: 7 }, { x: 21, y: 14 }, { x: W - 8, y: H - 6 }];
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
  const px = p => ({ x: p.x * T + T / 2, y: p.y * T + T / 2 });
  const reach = flow(g, start.x, start.y);
  return { g, arena: px(arena), gate: px({ x: arena.x, y: arena.y + 6.5 }), start: px(start), spots: spots.map(px), reach };
}
function flow(g, x, y) { const D = new Int16Array(W * H).fill(-1), q = [y * W + x]; D[q[0]] = 0; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const n = q[i] + d; if (D[n] === -1 && walk(g[n])) { D[n] = D[q[i]] + 1; q.push(n); } } return D; }
const walk = t => t === FLOOR || t === PATH || t === BRIDGE;

function paintGround(mi, M) {
  const m = MAPS[mi], S = 1.4, cv = document.createElement('canvas'); cv.width = W * T * S; cv.height = H * T * S;
  const c = cv.getContext('2d'), r = rng(m.seed + 5), fort = m.kind === 'fort', is = (x, y, ...k) => k.includes(M.g[y * W + x]); c.scale(S, S);
  c.fillStyle = m.g[0]; c.fillRect(0, 0, W * T, H * T);
  if (fort) for (let y = 0; y < H * 2; y++) for (let x = 0; x < W; x++) box(c, x * T + (y % 2) * 24 + 1, y * 24 + 1, 46, 22, 3, pick(m.g));
  else for (let i = 0; i < 700; i++) ell(c, r() * W * T, r() * H * T, 20 + r() * 50, 12 + r() * 30, m.g[1 + (r() * 2 | 0)] + '88');
  const blob = (k, col, R, dy = 0) => { c.fillStyle = col; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (is(x, y, ...k)) { c.beginPath(); if (fort) c.roundRect(x * T + 24 - R, y * T + 24 - R + dy, R * 2, R * 2, 8); else c.arc(x * T + 24, y * T + 24 + dy, R, 0, TAU); c.fill(); if (!fort) { if (is(x + 1, y, ...k)) c.fillRect(x * T + 24, y * T + 25 - R + dy, T, R * 2 - 2); if (is(x, y + 1, ...k)) c.fillRect(x * T + 25 - R, y * T + 24 + dy, R * 2 - 2, T); } } };
  blob([PATH, GATE], m.path, 29); blob([PATH, GATE], m.path2, 23);
  blob([LIQ, BRIDGE], m.shore, 34); blob([LIQ, BRIDGE], 'rgba(10,5,20,.35)', 27); blob([LIQ, BRIDGE], m.liqc, 26, 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x * T, Y = y * T, t = M.g[y * W + x];
    if (t === LIQ) { for (let i = 0; i < 2; i++) { const a = X + 6 + r() * 24, b = Y + 10 + r() * 32; curve(c, [a, b, a + 7, b - 4, a + 15, b], m.liq2, m.lava ? 4 : 2); } if (m.lava && r() < .4) ell(c, X + r() * 40, Y + 24, 8, 5, '#4a1a1c'); if (mi === 4 && r() < .35) { const a = X + 12 + r() * 20, b = Y + 26; ell(c, a, b, 10, 6.5, '#5f8a3c'); poly(c, [[a, b], [a + 11, b - 4], [a + 11, b + 3]], m.liqc); if (r() < .6) { for (let i = 0; i < 5; i++) ell(c, a - 2 + Math.cos(i * 1.256) * 3.4, b - 3 + Math.sin(i * 1.256) * 2.6, 2.6, 2.2, '#f7b8c8'); ell(c, a - 2, b - 3, 1.8, 1.6, '#ffe08a'); } } }
    if (t === BRIDGE) { box(c, X - 1, Y + 1, T + 2, T - 2, 2, '#4f3020'); for (let i = 0; i < 4; i++) box(c, X + i * 12 + .5, Y + 2, 11, T - 5, 2, i % 2 ? '#a0703f' : '#8d6036'); }
    if (t === PATH && r() < .5) for (let i = 0; i < 3; i++) ell(c, X + r() * T, Y + r() * T, 2 + r() * 3, 1.5 + r() * 1.6, 'rgba(40,20,20,.18)');
    if (t === FLOOR) { const a = X + 8 + r() * 30, b = Y + 14 + r() * 26, k = r();
      if (mi === 0) { if (k < .55) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 5, b - 8 - (i ? 0 : 3)]], '#74a558', 2); else if (k < .7) { for (let i = 0; i < 5; i++) ell(c, a + Math.cos(i * 1.256) * 3, b + Math.sin(i * 1.256) * 3, 2.3, 2.3, r() < .5 ? '#fff6e6' : '#ef6a5a'); ell(c, a, b, 1.8, 1.8, '#ffcf4a'); } }
      if (mi === 1 && k < .2) line(c, [[a, b], [a + 7, b + 6], [a + 5, b + 14]], '#46373f', 1.6); if (mi === 1 && k > .93) { ell(c, a, b, 6, 5, '#d8cbb4'); ell(c, a - 2, b, 1.3, 1.6, '#3a2a32'); ell(c, a + 2.5, b, 1.3, 1.6, '#3a2a32'); line(c, [[a + 9, b + 4], [a + 20, b + 8]], '#d8cbb4', 3); }
      if (mi === 2) { if (k < .25) curve(c, [a, b, a + 10, b - 5, a + 20, b], '#bcd2dc', 2); else if (k < .32) { ell(c, a, b, 8, 5, '#93aebb'); ell(c, a - 1, b - 2, 6, 3, '#fff'); } }
      if (mi === 4) { if (k < .5) for (let i = -1; i < 2; i++) line(c, [[a + i * 3, b], [a + i * 6, b - 11 - (i ? 0 : 4)]], '#7f9552', 2); else if (k < .6) { box(c, a - 1.5, b - 6, 3, 7, 1, '#f2e2c8'); ell(c, a, b - 7, 6, 4, '#b8503f'); ell(c, a - 2, b - 8, 1.2, 1, '#fff'); } }
      if (mi === 5) { if (k < .2) line(c, [[a, b], [a + 8, b + 5], [a + 15, b + 1]], '#342d42', 2); else if (k < .3) [[0, 0], [6, 3], [3, -4]].forEach(q => ell(c, a + q[0], b + q[1], 2.4, 2, '#ffcf4a')); else if (k < .38) poly(c, [[a, b], [a + 3, b - 10], [a + 7, b]], '#54cfd0'); }
      if (mi === 3) { if (k < .22) line(c, [[a, b], [a + 8, b + 5], [a + 15, b + 2]], '#ef5a24', 1.8); else if (k < .4) poly(c, [[a, b], [a + 5, b - 7], [a + 11, b]], '#36212a'); } }
  }
  c.strokeStyle = m.path2; c.lineWidth = 5; c.beginPath(); c.arc(M.arena.x, M.arena.y, 150, 0, TAU); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(M.arena.x, M.arena.y, 136, 0, TAU); c.stroke();
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.save(); c.translate(M.arena.x + Math.cos(a) * 143, M.arena.y + Math.sin(a) * 143); c.rotate(a); poly(c, [[-13, 0], [0, -9], [13, 0], [0, 9]], m.path); c.restore(); }
  return cv;
}
function props(mi) { return [0, 1, 2].map(v => { const cv = document.createElement('canvas'); cv.width = 180; cv.height = 240; const c = cv.getContext('2d'); c.scale(2, 2); c.translate(45, 105); c.scale(1.12, 1.12); drawProp(c, mi, v); return cv; }); }

/* ---------- starea ---------- */
let G = null, mode = 'menu', cam = { x: 0, y: 0, s: 1 }, vw = 0, vh = 0, dpr = 1;
const cv = $('cv'), C = cv.getContext('2d'), mini = $('mini').getContext('2d');
const key = {}, joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, mouse = { on: false, x: 0, y: 0 }; let hold = false, sayT = 0;

function begin(mi, hero, got = []) {
  const m = MAPS[mi], M = makeMap(m), h = HEROES[hero], max = h.hp + save.up.hp * 20;
  G = { mi, m, M, h, hero, D: DIFF[save.diff], t: 0, stop: 0, shake: 0, foes: [], shots: [], bits: [], loot: [], loot2: [], fx: [], nums: [], amb: [], got: [], boss: null, gateOpen: false, kills: 0, coins: 0, flowT: 0, F: null,
    p: { x: M.start.x, y: M.start.y, r: 13, hp: max, max, vx: 0, vy: 0, fx: 1, fy: 0, face: 1, up: false, mv: false, atk: 0, cool: 0, sp: 0, dash: 0, dcd: 0, inv: 1, hurt: 0, lava: 0 } };
  G.ground = paintGround(mi, M); G.props = m.kind === 'fort' ? null : props(mi);
  const r = rng(m.seed + 99), free = []; M.reach.forEach((d, i) => { if (d > 11 && M.g[i] !== BRIDGE) free.push({ x: i % W * T + 24, y: (i / W | 0) * T + 24 }); });
  const at = () => free[r() * free.length | 0];
  M.spots.forEach((s, i) => { if (got.includes(i)) { G.got.push(i); return; } G.loot.push({ k: 'apple', i, ...s, t: 0 }); for (let j = 0; j < 4; j++) { const a = j * TAU / 4 + .7; foe(m.foes[j % 3], s.x + Math.cos(a) * 85, s.y + Math.sin(a) * 85); } });
  for (let i = 0; i < m.n; i++) { const q = at(); foe(m.foes[r() * 3 | 0], q.x, q.y); }
  for (let i = 0; i < 5; i++) G.loot.push({ k: 'chest', ...at(), t: 0 });
  for (let i = 0; i < 50; i++) G.amb.push({ x: Math.random(), y: Math.random(), s: .4 + Math.random(), p: Math.random() * 9 });
  const c = G.miniBase = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  M.g.forEach((t, i) => { x.fillStyle = t === SOLID ? m.mini[1] : t === LIQ ? m.mini[2] : t === GATE ? '#c4243a' : t === PATH || t === BRIDGE ? m.path2 : m.mini[0]; x.fillRect(i % W, i / W | 0, 1, 1); });
  mode = 'play'; $('menu').hidden = true; $('game').hidden = false; $('veil').hidden = true; $('bb').hidden = true; $('sname').textContent = h.special.toLowerCase(); $('bname').textContent = '';
  resize(); cam.x = G.p.x; cam.y = G.p.y; if (G.got.length === 3) openGate(); else say(`${m.name}. Find ${3 - G.got.length} golden apple${G.got.length === 2 ? '' : 's'}`); hud();
}
function foe(k, x, y, wake = false) { const d = FOES[k], [, a, b] = G.D; const f = { ...d, k, x, y, hx: x, hy: y, max: d.hp * a, hp: d.hp * a, dmg: d.dmg * b, t: Math.random() * 9, wind: 0, atk: 0, cool: Math.random(), hurt: 0, face: 1, mv: false, on: wake, kx: 0, ky: 0 }; G.foes.push(f); return f; }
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
const power = () => G.h.dmg * (1 + save.up.dmg * .15);
const all = () => G.boss ? [...G.foes, G.boss] : G.foes;
function near(R, ok = () => true) { let b = null, d = R; for (const f of all()) { const q = dist(f, G.p) - f.r; if (q < d && ok(f)) { d = q; b = f; } } return b; }
function hurt(f, d, x, y, kb = 160) {
  if (f.hp <= 0 || f.boss && (f.st === 'intro' || f.st === 'dive')) return; const crit = Math.random() < .12; d = Math.round(d * (.9 + Math.random() * .2) * (crit ? 1.8 : 1)); f.hp -= d; f.hurt = .12; f.on = true;
  const l = Math.hypot(f.x - x, f.y - y) || 1; if (!f.boss) { f.kx = (f.x - x) / l * kb; f.ky = (f.y - y) / l * kb; }
  num(f.x, f.y - (f.boss ? 50 : 0), d, crit ? '#ffcf4a' : '#fff'); bits(f.x, f.y, crit ? '#ffcf4a' : '#fff3df', 4); SFX.hit(); G.stop = Math.max(G.stop, crit ? .05 : .025);
  if (f.hp <= 0) f.boss ? win() : die(f);
}
function die(f) {
  SFX.kill(); bits(f.x, f.y, (f.col || [f.look.skin])[0], 14); G.kills++; G.foes.splice(G.foes.indexOf(f), 1);
  const n = f.summoned ? 1 : 2 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) G.loot.push({ k: 'coin', x: f.x, y: f.y, vx: Math.random() * 200 - 100, vy: Math.random() * 200 - 100, t: 0 });
  if (Math.random() < .2) G.loot.push({ k: 'heart', x: f.x, y: f.y, vx: 0, vy: 0, t: 0 });
}
function ouch(d, x, y) {
  const p = G.p; if (p.inv > 0 || mode !== 'play') return; d = Math.round(d); p.hp -= d; p.inv = .7; p.hurt = .2; G.shake = calm ? 0 : 7; SFX.hurt(); num(p.x, p.y, '-' + d, '#ff8a7a');
  const l = Math.hypot(p.x - x, p.y - y) || 1; p.vx += (p.x - x) / l * 220; p.vy += (p.y - y) / l * 220; if (p.hp <= 0) { p.hp = 0; lose(); }
}
function attack() {
  const p = G.p, h = G.h; if (p.cool > 0) return; p.cool = h.rate; p.atk = 1;
  if (mouse.on) { const x = (mouse.x - vw / 2) / cam.s + cam.x - p.x, y = (mouse.y - vh / 2) / cam.s + cam.y - p.y + 14, l = Math.hypot(x, y) || 1; p.fx = x / l; p.fy = y / l; }
  else { const e = near(h.id === 'dax' ? 110 : h.range || 360, f => sees(p, f)); if (e) { const l = dist(e, p) || 1; p.fx = (e.x - p.x) / l; p.fy = (e.y - p.y) / l; } }
  if (Math.abs(p.fx) > .2) p.face = Math.sign(p.fx); p.up = p.fy < -.75; const a = Math.atan2(p.fy, p.fx);
  if (h.id === 'dax') { SFX.swing(); G.fx.push({ k: 'arc', a, l: .16, m: .16, side: p.face }); for (const f of [...all()]) { const d = dist(f, p) - f.r; if (d < 66 && (d < 14 || Math.cos(Math.atan2(f.y - p.y, f.x - p.x) - a) > .25)) hurt(f, power(), p.x, p.y, 240); } return; }
  SFX.shoot(); shoot(h.id, a);
}
function shoot(k, a, mul = 1) { const p = G.p, v = { rook: 620, lumi: 400, orlo: 440, bram: 640, mags: 400 }[k]; G.shots.push({ k, x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: { rook: .75, bram: .4, mags: .72 }[k] || .95, d: power() * mul, hits: [], n: k === 'rook' ? 2 : k === 'bram' ? 99 : 1, r: k === 'bram' ? 16 : 9 }); }
function special() {
  const p = G.p, h = G.h; if (p.sp > 0) return; p.sp = p.spm = h.cd * (1 - save.up.cd * .1); p.atk = 1; SFX.power(); G.shake = calm ? 0 : 6;
  if (h.id === 'dax') { p.inv = Math.max(p.inv, .6); G.fx.push({ k: 'spin', l: .55, m: .55, tick: 0 }); }
  if (h.id === 'lumi') { const v = Math.round(p.max * .35); p.hp = Math.min(p.max, p.hp + v); num(p.x, p.y, '+' + v, '#9be36a'); SFX.heal(); G.fx.push({ k: 'bloom', x: p.x, y: p.y, l: .7, m: .7 }); for (const f of [...all()]) if (dist(f, p) < 170 + f.r) hurt(f, power() * 3, p.x, p.y, 420); }
  if (h.id === 'bram') { SFX.boom(); G.shake = calm ? 0 : 12; G.fx.push({ k: 'quake', x: p.x, y: p.y, l: .5, m: .5 }); for (const f of [...all()]) if (dist(f, p) < 185 + f.r) { f.stun = 2; f.wind = f.boss ? f.wind : 0; hurt(f, power() * 2.6, p.x, p.y, 260); } }
  if (h.id === 'mags') { G.fx.push({ k: 'sleep', x: p.x, y: p.y, l: .8, m: .8 }); for (const f of [...all()]) if (dist(f, p) < 380) { f.stun = 4.5; f.wind = f.boss ? f.wind : 0; hurt(f, power() * 1.2, p.x, p.y, 0); } }
  if (h.id === 'rook') for (let i = 0; i < 20; i++) shoot('rook', i * TAU / 20, 1.5);
  if (h.id === 'orlo') all().filter(f => dist(f, p) < 420).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 6).forEach((f, i) => { G.fx.push({ k: 'bolt', x: f.x, y: f.y, l: .35, m: .35, s: i * 7 + 1 }); hurt(f, power() * 2.6, p.x, p.y, 200); SFX.boom(); });
}
function dash() { const p = G.p; if (p.dcd > 0) return; p.dcd = 1; p.dash = .2; p.inv = Math.max(p.inv, .32); SFX.dash(); bits(p.x, p.y + 10, '#fff3df', 6, 60); }

/* ---------- căpetenii ---------- */
function wakeBoss() {
  const d = BOSSES[G.m.boss], [, a, b] = G.D; G.boss = { ...d, boss: true, id: G.m.boss, x: G.M.arena.x, y: G.M.arena.y - 60, hp: d.hp * a, max: d.hp * a, dmg: d.dmg * b, t: 0, st: 'intro', tm: 1.6, i: 0, face: -1, hurt: 0, wind: 0, atk: 0, mv: false };
  G.foes = G.foes.filter(f => dist(f, G.boss) > 330); $('bb').hidden = false; $('bname').textContent = d.name; say(d.name, 2); SFX.gate(); G.shake = calm ? 0 : 10;
}
function shotE(x, y, a, v, d, col, r = 8) { G.shots.push({ e: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 3, d, col, r }); }
function bossAI(b, dt) {
  if (b.stun > 0) { b.stun -= dt; dt *= .4; }
  const p = G.p, ang = Math.atan2(p.y - b.y, p.x - b.x), rage = b.hp < b.max / 2 ? 1.35 : 1; b.t += dt; b.tm -= dt * (b.st === 'chase' ? rage : 1); b.hurt -= dt; b.atk = Math.max(0, b.atk - dt * 3); b.mv = false; if (b.st !== 'charge') b.face = p.x > b.x ? 1 : -1;
  if (b.st === 'intro') { if (b.tm < 0) { b.st = 'chase'; b.tm = 1.2; } return; }
  if (b.st === 'chase') { b.mv = true; if (dist(b, p) > b.r + 14) move(b, Math.cos(ang) * b.spd * rage * dt, Math.sin(ang) * b.spd * rage * dt); if (b.tm < 0) { b.mvk = b.moves[b.i++ % b.moves.length]; b.st = 'wind'; b.wind = 1; b.tm = .75; b.a = ang; if (b.mvk === 'slam') for (let i = 0; i < 3 + (rage > 1 ? 2 : 0); i++) G.fx.push({ k: 'slam', x: p.x + (i ? Math.random() * 240 - 120 : 0), y: p.y + (i ? Math.random() * 240 - 120 : 0), R: 62, l: .95 + i * .12, m: .95 + i * .12, d: b.dmg, col: b.shot }); if (b.mvk === 'charge') G.fx.push({ k: 'lane', b, a: ang, l: .75, m: .75 }); } }
  else if (b.st === 'wind') { if (b.tm < 0) { b.wind = 0; b.atk = 1; b.st = 'chase'; b.tm = 1.5; const n = rage > 1 ? 18 : 13;
      if (b.mvk === 'ring') { for (let i = 0; i < n; i++) shotE(b.x, b.y - 10, i * TAU / n + b.t, 170, b.dmg * .8, b.shot, 9); SFX.boom(); }
      if (b.mvk === 'fan') { for (let i = -3; i < 4; i++) shotE(b.x, b.y - 10, ang + i * .17, 270, b.dmg * .8, b.shot, 10); SFX.boom(); }
      if (b.mvk === 'summon' && G.foes.filter(f => f.summoned).length < 6) for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + b.t, x = G.M.arena.x + Math.cos(a) * 150, y = G.M.arena.y + Math.sin(a) * 150; foe(b.add, x, y, true).summoned = 1; bits(x, y, b.shot, 12); }
      if (b.mvk === 'spiral') { b.st = 'spiral'; b.tm = 1.7; b.n = 0; SFX.power(); }
      if (b.mvk === 'dive') { b.st = 'dive'; b.tm = 1.05; b.x0 = p.x; b.y0 = p.y; const u = { r: b.r }; if (hitWall(u, p.x, p.y)) { b.x0 = G.M.arena.x; b.y0 = G.M.arena.y; } bits(b.x, b.y, b.shot, 26, 200); SFX.dash(); G.fx.push({ k: 'slam', x: b.x0, y: b.y0, R: 82, l: 1, m: 1, d: b.dmg, col: b.shot }); }
      if (b.mvk === 'charge') { b.st = 'charge'; b.tm = .7; SFX.power(); } } }
  else if (b.st === 'charge') { b.mv = true; if (!move(b, Math.cos(b.a) * 520 * dt, Math.sin(b.a) * 520 * dt) || b.tm < 0) { b.st = 'chase'; b.tm = 1.7; G.shake = calm ? 0 : 9; SFX.boom(); bits(b.x, b.y, '#d8c0a0', 14); } }
  else if (b.st === 'spiral') { b.wind = 1; if ((b.n -= dt) < 0) { b.n = .1; for (let i = 0; i < 3; i++) shotE(b.x, b.y - 10, b.tm * 2.6 + i * TAU / 3, 185, b.dmg * .7, b.shot, 8); } if (b.tm < 0) { b.wind = 0; b.st = 'chase'; b.tm = 1.6; } }
  else if (b.st === 'dive') { if (b.tm < 0) { b.x = b.x0; b.y = b.y0; b.st = 'chase'; b.tm = 1.3; b.atk = 1; for (let i = 0; i < 10; i++) shotE(b.x, b.y - 10, i * TAU / 10, 190, b.dmg * .7, b.shot, 8); } return; }
  if (dist(b, p) < b.r + p.r) ouch(b.dmg * (b.st === 'charge' ? 1.3 : .8), b.x, b.y);
}

/* ---------- pasul de joc ---------- */
function update(dt) {
  const p = G.p; G.t += dt; if ((sayT -= dt) < 0) $('say').style.opacity = 0; G.shake = Math.max(0, G.shake - dt * 24);
  let ix = joy.dx + (key.right ? 1 : 0) - (key.left ? 1 : 0), iy = joy.dy + (key.down ? 1 : 0) - (key.up ? 1 : 0), l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } p.mv = l > .15;
  if (p.mv) { if (p.atk < .3) { p.fx = ix / Math.min(l, 1); p.fy = iy / Math.min(l, 1); const n = Math.hypot(p.fx, p.fy); p.fx /= n; p.fy /= n; if (Math.abs(ix) > .2) p.face = Math.sign(ix); p.up = p.fy < -.75; } }
  const sp = G.h.spd * (1 + save.up.spd * .05), ds = p.dash > 0; if (ds && !p.mv) { ix = p.fx; iy = p.fy; } const v = ds ? 560 : sp * (key.act || hold ? .85 : 1);
  move(p, (ix * v + p.vx) * dt, (iy * v + p.vy) * dt); p.vx *= .0008 ** dt; p.vy *= .0008 ** dt; if (ds && Math.random() < .6) G.fx.push({ k: 'trail', x: p.x, y: p.y, l: .2, m: .2, face: p.face });
  for (const k of ['cool', 'sp', 'dash', 'dcd', 'inv', 'hurt']) p[k] = Math.max(0, p[k] - dt); p.atk = Math.max(0, p.atk - dt * 4.5);
  if (key.act || hold) attack();
  if ((G.flowT -= dt) < 0) { G.flowT = .35; G.F = flow(G.M.g, p.x / T | 0, p.y / T | 0); }
  if (G.gateOpen && !G.boss && !G.won && dist(p, G.M.arena) < 235) wakeBoss();
  // dușmani
  for (const f of [...G.foes]) {
    f.t += dt; f.hurt -= dt; f.cool -= dt; f.atk = Math.max(0, f.atk - dt * 4); f.mv = false; const d = dist(f, p); if (d > 900) continue;
    move(f, f.kx * dt, f.ky * dt); f.kx *= .002 ** dt; f.ky *= .002 ** dt;
    if (f.stun > 0) { f.stun -= dt; continue; }
    if (!f.on) { if (d < 260 && (f.fly || sees(f, p))) { f.on = true; num(f.x, f.y, '!', '#ffcf4a'); for (const o of G.foes) if (dist(o, f) < 130) o.on = true; } else { const a = f.t * .5, s = Math.sin(f.t * .8) > .3; if (s) { f.mv = true; f.face = Math.cos(a) > 0 ? 1 : -1; move(f, Math.cos(a) * 30 * dt, Math.sin(a) * 30 * dt); } } continue; }
    if (d > 620 && !f.summoned) { f.on = false; continue; } f.face = p.x > f.x ? 1 : -1;
    if (f.wind > 0) { f.wind -= dt; if (f.wind <= 0) { f.wind = 0; f.atk = 1; f.cool = f.range ? 1.7 : .8; if (f.range) { shotE(f.x, f.y - 8, Math.atan2(p.y - f.y, p.x - f.x), 235, f.dmg, f.shot); SFX.shoot(); } else if (d < f.r + p.r + 24) ouch(f.dmg, f.x, f.y); } continue; }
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
    s.l -= dt; if (s.k === 'lumi') { let b = null, m = 230; for (const f of all()) { const d = dist(f, s); if (d < m && f.on !== false) { m = d; b = f; } } if (b) { const a = Math.atan2(b.y - 12 - s.y, b.x - s.x); s.vx += Math.cos(a) * 1900 * dt; s.vy += Math.sin(a) * 1900 * dt; const q = 400 / Math.hypot(s.vx, s.vy); s.vx *= q; s.vy *= q; } if (Math.random() < .5) G.bits.push({ x: s.x, y: s.y - 14, vx: 0, vy: -10, l: .3, m: .4, col: '#ffe08a', r: 3 }); }
    if (s.k === 'bram') { // buzduganul se întoarce la stăpân
      if (!s.back && (s.l < 0 || [SOLID, GATE, undefined].includes(tile(s.x + s.vx * dt, s.y + s.vy * dt)))) { s.back = 1; s.hits = []; s.age = 0; }
      if (s.back) { const q = dist(s, p) || 1; if (q < 26 || (s.age += dt) > 2) return false; s.vx = (p.x - s.x) / q * 720; s.vy = (p.y - s.y) / q * 720; }
      s.x += s.vx * dt; s.y += s.vy * dt; for (const f of [...all()]) if (!s.hits.includes(f) && dist(f, s) < f.r + s.r) { s.hits.push(f); hurt(f, s.d, s.x - s.vx, s.y - s.vy, 150); } return true;
    }
    s.x += s.vx * dt; s.y += s.vy * dt; const t = tile(s.x, s.y);
    const boom = () => { if (s.k === 'mags') { G.fx.push({ k: 'pool', x: s.x, y: s.y, l: 2.6, m: 2.6, tick: .4 }); bits(s.x, s.y, '#b8e05a', 14); tone(300, .2, 'sine', .1, 90); for (const f of [...all()]) if (dist(f, s) < 52 + f.r) hurt(f, s.d, s.x, s.y, 60); } else if (s.k === 'orlo') { G.fx.push({ k: 'ice', x: s.x, y: s.y, l: .3, m: .3 }); SFX.boom(); for (const f of [...all()]) if (dist(f, s) < 64 + f.r) hurt(f, s.d, s.x, s.y, 180); } else bits(s.x, s.y, s.col || '#ffe9b8', 5, 80); return false; };
    if (s.l < 0 || t === SOLID || t === GATE || t === undefined) return boom();
    if (s.e) { if (dist(s, p) < s.r + p.r - 2 && p.inv <= 0) { ouch(s.d, s.x, s.y); return boom(); } return true; }
    for (const f of [...all()]) if (!s.hits.includes(f) && dist(f, s) < f.r + s.r) { if (s.k === 'orlo' || s.k === 'mags') return boom(); s.hits.push(f); hurt(f, s.d, s.x - s.vx, s.y - s.vy, 130); if (!--s.n) return false; }
    return true;
  });
  if (mode !== 'play') return;
  // efecte
  G.fx = G.fx.filter(e => { e.l -= dt; if (e.k === 'pool' && (e.tick -= dt) < 0) { e.tick = .45; const st = G.stop; for (const f of [...all()]) if (dist(f, e) < 50 + f.r) hurt(f, power() * .3, e.x, e.y, 0); G.stop = st; } if (e.k === 'spin' && (e.tick -= dt) < 0) { e.tick = .13; SFX.swing(); for (const f of [...all()]) if (dist(f, p) < 105 + f.r) hurt(f, power() * 1.1, p.x, p.y, 200); } if (e.k === 'slam' && e.l <= 0) { SFX.boom(); G.shake = calm ? 0 : 7; bits(e.x, e.y, e.col, 16, 200); if (dist(e, p) < e.R + 6) ouch(e.d, e.x, e.y); } return e.l > 0; }); if (mode !== 'play') return;
  G.bits = G.bits.filter(b => { b.l -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 220 * dt; return b.l > 0; }); G.nums = G.nums.filter(n => { n.l -= dt; n.y -= 46 * dt; return n.l > 0; });
  // pradă
  G.loot = G.loot.filter(o => {
    o.t += dt; const d = dist(o, p); if (o.vx !== undefined) { const nx = o.x + o.vx * dt, ny = o.y + o.vy * dt; if (walk(tile(nx, ny))) { o.x = nx; o.y = ny; } o.vx *= .01 ** dt; o.vy *= .01 ** dt; if (d < 110 && o.t > .35 && !(o.k === 'heart' && p.hp >= p.max)) { o.x += (p.x - o.x) / d * 330 * dt; o.y += (p.y - o.y) / d * 330 * dt; } }
    if (o.k === 'chest') { if (d < 38 && !o.open) { o.open = 1; SFX.apple(); bits(o.x, o.y, '#ffcf6a', 14); for (let i = 0; i < 12; i++) G.loot2.push({ k: 'coin', x: o.x, y: o.y + 6, vx: Math.random() * 260 - 130, vy: Math.random() * 200 - 60, t: 0 }); G.loot2.push({ k: 'heart', x: o.x, y: o.y + 14, vx: 0, vy: 90, t: 0 }); } return true; }
    if (d > 26) return true;
    if (o.k === 'heart') { if (p.hp >= p.max) return true; const v = Math.round(p.max * .18); p.hp = Math.min(p.max, p.hp + v); num(p.x, p.y, '+' + v, '#9be36a'); SFX.heal(); return false; }
    if (o.k === 'coin') { G.coins++; save.coins++; SFX.coin(); return false; }
    G.got.push(o.i); SFX.apple(); bits(o.x, o.y, '#ffcf4a', 24); if (G.got.length === 3) openGate(); else say(`Golden apple ${G.got.length} of 3`, 2); return false;
  }).concat(G.loot2.splice(0));
}
function hud() {
  const p = G.p; $('hp').style.width = p.hp / p.max * 100 + '%'; $('hpt').textContent = `${Math.ceil(p.hp)} / ${p.max}`; $('apples').textContent = `${G.got.length}/3`; $('coins').textContent = save.coins;
  const s = p.sp / (p.spm || 1) * 100 + '%', d = p.dcd * 100 + '%'; $('ks').style.width = s; $('kd').style.width = d; $('ps').firstChild.style.height = s; $('pd').firstChild.style.height = d;
  if (G.boss) $('bhp').style.width = Math.max(0, G.boss.hp / G.boss.max * 100) + '%';
  mini.imageSmoothingEnabled = false; mini.drawImage(G.miniBase, 0, 0, 184, 136); const k = 4 / T, dot = (o, r, c) => ell(mini, o.x * k, o.y * k, r, r, c);
  for (const f of G.foes) if (f.on) dot(f, 3, '#ff5a4a'); for (const o of G.loot) if (o.k === 'apple') { dot(o, 7, '#5a2a10'); dot(o, 5, '#ffc23e'); } if (G.gateOpen) { dot(G.M.arena, 8, '#fff'); dot(G.M.arena, 6, '#e23b4e'); } dot(p, 7, '#2a1220'); dot(p, 5, '#fff');
}

/* ---------- desen ---------- */
function resize() { dpr = Math.min(2, devicePixelRatio || 1); vw = innerWidth; vh = innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; cam.s = clamp(Math.sqrt(vw * vh / (15 * 9.5 * T * T)), .85, 2.2); menuArt(); }
function wallBlock(c, x, y, i) { const below = G.M.g[i + W]; box(c, x, y - 26, T, T, 0, '#4a3943'); c.fillStyle = '#5a4751'; c.fillRect(x + 2, y - 24, 44, 44); c.fillStyle = '#66525b'; c.fillRect(x + 6, y - 20, 34, 12);
  if (below !== SOLID) { c.fillStyle = '#35262f'; c.fillRect(x, y + 22, T, 26); c.fillStyle = '#4d3a45'; for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) c.fillRect(x + 1 + k * 24 - (r && k ? 10 : 0), y + 23 + r * 13, r && !k ? 12 : 22, 11); if (i % 5 === 0) { const f = Math.sin(G.t * 11 + i) * 1.5; ell(c, x + 24, y + 26, 26, 24, 'rgba(255,160,60,.14)'); line(c, [[x + 24, y + 40], [x + 24, y + 30]], '#2a1a16', 4); ell(c, x + 24, y + 24, 5, 8 + f, '#ff8a2e'); ell(c, x + 24, y + 26, 2.6, 4.5 + f, '#ffe08a'); } } }
function drawActor(c, e, fn, sc = 1) { ell(c, e.x, e.y + 8, e.r * 1.15, e.r * .45, 'rgba(15,5,20,.3)'); c.save(); c.translate(e.x, e.y + 8); c.scale(e.face * sc, sc); if (e.hurt > 0) { c.translate(Math.sin(e.t * 90) * 2, 0); c.globalAlpha = .6; } fn(); c.restore(); }
function render() {
  const c = C, p = G.p, { g } = G.M, s = cam.s; if (!vw) return;
  const hx = vw / 2 / s, hy = vh / 2 / s, k = .14; cam.x += (p.x + p.fx * 26 - cam.x) * k; cam.y += (p.y - 14 + p.fy * 20 - cam.y) * k;
  cam.x = hx * 2 > W * T ? W * T / 2 : clamp(cam.x, hx, W * T - hx); cam.y = hy * 2 > H * T ? H * T / 2 : clamp(cam.y, hy, H * T - hy);
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = G.m.mini[1]; c.fillRect(0, 0, vw, vh);
  c.translate(vw / 2 + (Math.random() - .5) * G.shake, vh / 2 + (Math.random() - .5) * G.shake); c.scale(s, s); c.translate(-cam.x, -cam.y);
  const L = cam.x - hx, U = cam.y - hy, q = G.ground.width / (W * T); { const x = Math.max(0, L - 12), y = Math.max(0, U - 12), w = Math.min(W * T - x, hx * 2 + 24), h = Math.min(H * T - y, hy * 2 + 24); c.drawImage(G.ground, x * q, y * q, w * q, h * q, x, y, w, h); }
  const x0 = Math.max(0, (L / T | 0) - 1), x1 = Math.min(W - 1, ((L + hx * 2) / T | 0) + 1), y0 = Math.max(0, (U / T | 0) - 1), y1 = Math.min(H - 1, ((U + hy * 2) / T | 0) + 3), Q = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, t = g[i];
    if (t === LIQ && !calm) { const a = G.t * 1.2 + i * 1.7, z = (Math.sin(a) + 1) / 2; c.globalAlpha = z * .6; ell(c, x * T + 24 + Math.cos(i) * 12, y * T + 26, 7 * z, 2 * z, G.m.lava ? '#ffe08a' : '#fff'); c.globalAlpha = 1; }
    if (t === SOLID) Q.push([y * T + 40, () => { if (!G.props) return wallBlock(c, x * T, y * T, i); const h = (i * 7919 >> 3) % 10, X = x * T + 24 + (h - 5) * 1.6, Y = y * T + 36 + h % 4, hide = Math.abs(p.x - X) < 30 && p.y < Y && p.y > Y - 75; if (hide) c.globalAlpha = .45; c.drawImage(G.props[h % 3], X - 45, Y - 105, 90, 120); c.globalAlpha = 1; }]);
    if (t === GATE) Q.push([y * T + 40, () => { const X = x * T, Y = y * T; for (let j = 0; j < 4; j++) { box(c, X + j * 12 + 1, Y - 20, 10, 64, 2, j % 2 ? '#7d5130' : '#8f6038'); poly(c, [[X + j * 12 + 1, Y - 19], [X + j * 12 + 6, Y - 28], [X + j * 12 + 11, Y - 19]], '#6b4527'); } box(c, X, Y - 6, T, 7, 0, '#3d3238'); box(c, X, Y + 24, T, 7, 0, '#3d3238'); for (let j = 0; j < 3; j++) ell(c, X + 8 + j * 16, Y - 2.5, 2, 2, '#c9b8a2'); }]); }
  for (const e of G.fx) { const z = 1 - e.l / e.m;
    if (e.k === 'pool') { c.globalAlpha = Math.min(1, e.l * 2) * .75; ell(c, e.x, e.y, 54, 38, '#4f7a24'); ell(c, e.x, e.y - 2, 47, 32, '#8fcf3a'); for (let i = 0; i < 5; i++) { const q = (G.t * .9 + i * .37) % 1; ell(c, e.x + Math.cos(i * 2.4) * 28, e.y + Math.sin(i * 2.4) * 18 - q * 7, 5 * q, 5 * q, '#d8f58a'); } c.globalAlpha = 1; }
    if (e.k === 'quake') { c.globalAlpha = 1 - z; for (let i = 0; i < 3; i++) { c.strokeStyle = ['#ffcf6a', '#fff3df', '#8a5226'][i]; c.lineWidth = 12 - i * 3; const R = Math.max(1, 195 * z - i * 22); c.beginPath(); c.ellipse(e.x, e.y + 6, R, R * .8, 0, 0, TAU); c.stroke(); } for (let i = 0; i < 9; i++) { const a = i * TAU / 9, x = Math.cos(a), y = Math.sin(a) * .8; line(c, [[e.x + x * 24, e.y + y * 24], [e.x + x * 80 - y * 14, e.y + y * 80 + x * 14], [e.x + x * 150, e.y + y * 150]], '#2a1220', 4); } c.globalAlpha = 1; }
    if (e.k === 'sleep') { c.globalAlpha = (1 - z) * .55; ell(c, e.x, e.y, 380 * z, 310 * z, '#8a6ab0'); ell(c, e.x, e.y, 300 * z, 245 * z, '#b8a0d8'); c.globalAlpha = 1; }
    if (e.k === 'slam') { ell(c, e.x, e.y, e.R, e.R * .8, 'rgba(226,40,50,.22)'); ell(c, e.x, e.y, e.R * z, e.R * .8 * z, 'rgba(226,40,50,.4)'); c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.ellipse(e.x, e.y, e.R, e.R * .8, 0, 0, TAU); c.stroke(); }
    if (e.k === 'lane') { c.save(); c.translate(e.b.x, e.b.y); c.rotate(e.a); c.fillStyle = 'rgba(226,40,50,.25)'; c.fillRect(0, -30, 370, 60); c.fillStyle = 'rgba(226,40,50,.35)'; c.fillRect(0, -30, 370 * z, 60); c.restore(); } }
  for (const o of G.loot) Q.push([o.y, () => { const b = Math.sin(o.t * 4) * 3;
    if (o.k === 'coin') { ell(c, o.x, o.y + 5, 5, 2, 'rgba(0,0,0,.25)'); const w = 5.5 * Math.abs(Math.cos(o.t * 4)) + 1; ell(c, o.x, o.y - 3, w, 5.5, '#d8932f'); ell(c, o.x - .5, o.y - 3.5, w * .7, 4, '#ffdc7a'); }
    if (o.k === 'heart') { c.save(); c.translate(o.x, o.y - 4 + b * .5); c.fillStyle = '#e23b4e'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -7, -11, 0, -4); c.bezierCurveTo(7, -11, 14, -2, 0, 8); c.fill(); ell(c, -4, -3, 2, 1.6, '#ff9a94'); c.restore(); }
    if (o.k === 'apple') { for (let i = 0; i < 3; i++) ell(c, o.x, o.y - 10 + b, 34 - i * 8, 34 - i * 8, 'rgba(255,207,90,.13)'); ell(c, o.x, o.y + 12, 17, 6, 'rgba(0,0,0,.28)'); box(c, o.x - 15, o.y - 1, 30, 14, 4, '#7d6a6c'); box(c, o.x - 18, o.y - 5, 36, 7, 3, '#a8969a'); const Y = o.y - 20 + b; ell(c, o.x - 4, Y, 10, 11, '#f0a52e'); ell(c, o.x + 4, Y, 10, 11, '#ffc23e'); ell(c, o.x + 6, Y - 4, 3, 4, '#fff0b8'); line(c, [[o.x, Y - 9], [o.x + 2, Y - 16]], '#5b3b26', 2.5); ell(c, o.x + 8, Y - 15, 6, 3, '#7fb14a', -.4); }
    if (o.k === 'chest') { ell(c, o.x, o.y + 13, 21, 6, 'rgba(0,0,0,.3)'); box(c, o.x - 18, o.y - 6, 36, 19, 3, '#8a4f28'); if (o.open) { box(c, o.x - 18, o.y - 20, 36, 11, 4, '#6b3a1d'); box(c, o.x - 16, o.y - 9, 32, 6, 1, '#2a1410'); } else { box(c, o.x - 19, o.y - 17, 38, 14, 7, '#a5622f'); box(c, o.x - 4, o.y - 7, 8, 9, 2, '#ffcf6a'); } box(c, o.x - 14, o.y - 5, 4, 18, 0, '#e0a93a'); box(c, o.x + 10, o.y - 5, 4, 18, 0, '#e0a93a'); } }]);
  for (const f of G.foes) if (Math.abs(f.x - cam.x) < hx + 60 && Math.abs(f.y - cam.y) < hy + 80) Q.push([f.y + 8, () => { drawActor(c, f, () => drawFoe(c, f, f)); if (f.hp < f.max) { box(c, f.x - 17, f.y - 60, 34, 6, 3, '#1b0a14'); box(c, f.x - 16, f.y - 59, Math.max(2, 32 * f.hp / f.max), 4, 2, '#e23b4e'); } if (f.stun > 0) for (let i = 0; i < 3; i++) { const a = G.t * 5 + i * TAU / 3; ell(c, f.x + Math.cos(a) * 14, f.y - 52 + Math.sin(a) * 4, 3, 3, '#ffe08a'); } if (f.wind) { box(c, f.x - 2.5, f.y - 80, 5, 11, 2, '#ffcf4a'); ell(c, f.x, f.y - 65, 2.8, 2.8, '#ffcf4a'); } }]);
  if (G.boss && G.boss.st !== 'dive') { const b = G.boss; Q.push([b.y + 8, () => drawActor(c, b, () => drawBoss(c, b.id, b))]); }
  Q.push([p.y + 8, () => { const sp = G.fx.find(e => e.k === 'spin'); c.globalAlpha = 1; if (p.inv > 0 && !sp && Math.sin(G.t * 40) > .3 && G.t > 1) c.globalAlpha = .55; ell(c, p.x, p.y + 9, 19, 8, 'rgba(255,243,223,.28)'); drawActor(c, { ...p, t: G.t, face: sp ? (Math.sin(sp.l * 40) > 0 ? 1 : -1) : p.face, hurt: 0 }, () => human(c, G.shots.some(s => s.k === 'bram') ? { ...G.h.look, weapon: 'none' } : G.h.look, { t: G.t, mv: p.mv, up: p.up, atk: p.atk })); c.globalAlpha = 1; }]);
  Q.sort((a, b) => a[0] - b[0]); for (const z of Q) z[1]();
  for (const S of G.shots) { c.save(); c.translate(S.x, S.y - 14); const a = Math.atan2(S.vy, S.vx);
    if (S.e) { ell(c, 0, 0, S.r * 1.8, S.r * 1.8, S.col + '44'); ell(c, 0, 0, S.r + 1.5, S.r + 1.5, '#3a1020'); ell(c, 0, 0, S.r, S.r, S.col); ell(c, -2, -2, S.r * .4, S.r * .4, '#fff'); }
    else if (S.k === 'rook') { c.rotate(a); line(c, [[-16, 0], [10, 0]], '#8a5226', 2.5); poly(c, [[9, -4], [18, 0], [9, 4]], '#eef4f3'); poly(c, [[-18, -4], [-10, 0], [-18, 4]], '#c4243a'); }
    else if (S.k === 'lumi') { ell(c, 0, 0, 14, 14, 'rgba(255,214,110,.3)'); ell(c, 0, 0, 7, 7, '#ffe08a'); ell(c, 0, 0, 3.5, 3.5, '#fff'); }
    else if (S.k === 'bram') { c.rotate(G.t * 20); line(c, [[-20, 0], [4, 0]], '#4a2b20', 4); for (let i = 0; i < 8; i++) { const g = i * TAU / 8; poly(c, [[8 + Math.cos(g - .3) * 8, Math.sin(g - .3) * 8], [8 + Math.cos(g) * 15, Math.sin(g) * 15], [8 + Math.cos(g + .3) * 8, Math.sin(g + .3) * 8]], '#d8c9b4'); } ell(c, 8, 0, 9.5, 9.5, '#6f6163'); ell(c, 6, -3, 3, 2.4, '#a89a98'); }
    else if (S.k === 'mags') { c.translate(0, -Math.sin(clamp(S.l / .72, 0, 1) * Math.PI) * 26); c.rotate(G.t * 14); ell(c, 0, 0, 9, 9, '#dff5c8'); ell(c, 0, 1, 7, 6.4, '#8fcf3a'); box(c, -2.5, -15, 5, 8, 1, '#dff5c8'); box(c, -3, -17, 6, 4, 1, '#8a5226'); }
    else { ell(c, 0, 0, 16, 16, 'rgba(143,227,224,.3)'); c.rotate(G.t * 12); poly(c, [[-9, -5], [0, -11], [9, -5], [9, 5], [0, 11], [-9, 5]], '#c9fbf7'); poly(c, [[0, -11], [9, -5], [9, 5], [0, 0]], '#7fd0d4'); } c.restore(); }
  for (const e of G.fx) { const z = e.l / e.m;
    if (e.k === 'arc' || e.k === 'spin') { const R = e.k === 'spin' ? 92 : 58, a = e.k === 'spin' ? e.l * 24 : e.a + (z - .5) * -1.8 * e.side; c.save(); c.translate(p.x, p.y - 12); c.globalAlpha = Math.min(1, z * 1.6); for (let i = 0; i < 3; i++) { c.strokeStyle = ['#ffcf6a', '#fff3df', '#fff'][i]; c.lineWidth = [22, 13, 5][i] * (.4 + z * .6); c.lineCap = 'round'; const h = (e.k === 'spin' ? 2.4 : 1) - i * .1; c.beginPath(); c.arc(0, 0, R - 6 + i * 4, a - h, a + h); c.stroke(); } c.restore(); }
    if (e.k === 'trail') { c.globalAlpha = z * .35; ell(c, e.x, e.y - 18, 12, 24, '#fff3df'); c.globalAlpha = 1; }
    if (e.k === 'bloom') { c.save(); c.translate(e.x, e.y - 8); c.globalAlpha = z; c.rotate((1 - z) * .6); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); ell(c, 0, -60 - 100 * (1 - z), 17, 42, i % 2 ? '#ffd76e' : '#ff8a7a'); } c.restore(); }
    if (e.k === 'ice') { c.globalAlpha = z; ell(c, e.x, e.y - 8, 66 * (1.1 - z), 54 * (1.1 - z), 'rgba(169,243,238,.6)'); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, d = 66 * (1 - z) + 8; poly(c, [[e.x + Math.cos(a) * d - 4, e.y - 8 + Math.sin(a) * d], [e.x + Math.cos(a) * d, e.y - 22 + Math.sin(a) * d], [e.x + Math.cos(a) * d + 4, e.y - 8 + Math.sin(a) * d]], '#eaffff'); } c.globalAlpha = 1; }
    if (e.k === 'bolt') { const r = rng(e.s), P = []; for (let i = 0; i <= 9; i++) P.push([e.x + (i < 9 ? (r() - .5) * 46 : 0), e.y - 10 - (9 - i) * 40]); c.globalAlpha = z; line(c, P, '#8fe3e0', 11); line(c, P, '#fff', 4); ell(c, e.x, e.y, 34, 14, 'rgba(200,255,250,.6)'); c.globalAlpha = 1; } }
  for (const b of G.bits) { c.globalAlpha = Math.min(1, b.l / b.m * 1.6); ell(c, b.x, b.y, b.r, b.r, b.col); } c.globalAlpha = 1;
  c.textAlign = 'center'; for (const n of G.nums) { c.globalAlpha = Math.min(1, n.l * 3); c.font = '800 20px "Alegreya Sans",sans-serif'; c.lineWidth = 4; c.strokeStyle = '#2a1220'; c.strokeText(n.t, n.x, n.y); c.fillStyle = n.col; c.fillText(n.t, n.x, n.y); } c.globalAlpha = 1;
  // vremea și săgeata spre țintă, în coordonate de ecran
  c.setTransform(dpr, 0, 0, dpr, 0, 0); if (!calm) for (const a of G.amb) { const k = G.m.amb, up = k !== 'leaf' && k !== 'snow', x = ((a.x * vw + Math.sin(G.t * a.s + a.p) * 30 - cam.x * s * .3 + G.t * (k === 'snow' ? -50 : 12)) % vw + vw) % vw, y = ((a.y * vh + G.t * (up ? -22 : k === 'snow' ? 60 : 26) * a.s - cam.y * s * .3) % vh + vh) % vh; if (k === 'leaf') ell(c, x, y, 5 * a.s, 2.4 * a.s, a.p > 5 ? '#d9a441cc' : '#8fb04acc', G.t * a.s + a.p); else ell(c, x, y, 2.2 * a.s, 2.2 * a.s, { snow: '#ffffffd0', ember: '#ffae4ad0', dust: '#ffe0c055', spark: '#8ff0e8a0', firefly: Math.sin(G.t * 2 + a.p) > 0 ? '#eaff8ae0' : '#eaff8a40' }[k]); }
  let q2 = null, bd = 1e9; for (const o of G.loot) if (o.k === 'apple') { const d = dist(o, p); if (d < bd) { bd = d; q2 = o; } } if (G.gateOpen && !G.boss) q2 = p.y > G.M.gate.y ? G.M.gate : G.M.arena;
  if (q2) { const X = (q2.x - cam.x) * s, Y = (q2.y - cam.y) * s; if (Math.abs(X) > vw / 2 - 30 || Math.abs(Y) > vh / 2 - 30) { const a = Math.atan2(Y, X), R = Math.min((vw / 2 - 46) / Math.abs(Math.cos(a) || .01), (vh / 2 - 130) / Math.abs(Math.sin(a) || .01)); c.save(); c.translate(vw / 2 + Math.cos(a) * R, vh / 2 + Math.sin(a) * R); c.rotate(a); ell(c, 0, 0, 20, 20, '#2a1220e0'); poly(c, [[14, 0], [-6, -10], [-2, 0], [-6, 10]], G.gateOpen ? '#ff6a5a' : '#ffcf4a'); c.restore(); } }
  if (joy.id !== null) { ell(c, joy.x, joy.y, 56, 56, '#fff3df22'); c.strokeStyle = '#fff3df88'; c.lineWidth = 3; c.beginPath(); c.arc(joy.x, joy.y, 56, 0, TAU); c.stroke(); ell(c, joy.x + joy.dx * 42, joy.y + joy.dy * 42, 25, 25, '#fff3dfcc'); }
}

/* ---------- ferestre ---------- */
function panel(title, text, acts, shop) {
  $('vt').textContent = title; $('vp').textContent = text; $('shop').hidden = !shop; if (shop) drawShop();
  $('va').replaceChildren(...acts.map(([t, fn, alt]) => { const b = document.createElement('button'); b.className = alt ? 'alt' : 'big'; b.textContent = t; b.onclick = fn; return b; })); $('veil').hidden = false; $('va').firstChild.focus({ preventScroll: true });
}
function drawShop() {
  $('shop').innerHTML = UPS.map(([k, n, t]) => { const l = save.up[k], c = 30 * (l + 1); return `<button id="up-${k}" ${l > 4 || save.coins < c ? 'disabled' : ''}><span>${n}<small>${t}</small></span><span class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span><span class="cost">${l > 4 ? 'max' : `<i class="coin"></i>${c}`}</span></button>`; }).join('') + `<p style="text-align:center">You have ${save.coins} coins</p>`;
  UPS.forEach(([k]) => $('up-' + k).onclick = () => { save.coins -= 30 * (save.up[k] + 1); save.up[k]++; SFX.apple(); store(); drawShop(); drawMenu(); });
}
const release = () => { hold = false; for (const k in key) key[k] = false; joy.id = null; joy.dx = joy.dy = 0; };
function pause() { if (mode !== 'play') return; mode = 'pause'; release(); store(); const mt = () => save.mute ? 'Turn sound on' : 'Turn sound off'; panel('Paused', 'Move: W A S D or arrow keys. Attack: Space or click. Dodge: Shift. Power: E. On a phone, drag on the left side and tap the buttons on the right.', [['Resume', resume], [mt(), e => { save.mute = !save.mute; store(); e.target.textContent = mt(); }, 1], ['Restart map', () => begin(G.mi, G.hero), 1], ['Menu', toMenu, 1]]); }
function resume() { $('veil').hidden = true; mode = 'play'; last = performance.now(); }
function lose() { mode = 'over'; release(); store(); const c = G.coins; setTimeout(() => panel('You were defeated', `You keep the ${c} coins you collected. Buy an upgrade and try again.`, [['Try again', () => begin(G.mi, G.hero)], ['Menu', toMenu, 1]], true), 700); }
function win() {
  const b = G.boss; G.won = true; mode = 'over'; release(); b.hp = 0; bits(b.x, b.y, '#ffcf4a', 60, 320); SFX.apple(); SFX.boom(); G.shake = calm ? 0 : 14; save.coins += 60; const t = Math.round(G.t), old = save.done[G.mi], best = !old || t < old; if (best) save.done[G.mi] = t; save.open = Math.max(save.open, Math.min(MAPS.length - 1, G.mi + 1)); const nx = G.mi + 1; if (nx < MAPS.length) save.map = nx; store();
  const tm = `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, end = nx >= MAPS.length; G.boss = null; $('bb').hidden = true;
  setTimeout(() => panel(end ? 'You saved Emberwild' : 'Map cleared', `${b.name} is defeated. Time ${tm}${best && old ? ', a new record' : ''}, ${G.kills} enemies beaten, ${G.coins + 60} coins earned.` + (end ? ' Try another hero, or play on Hard.' : ` Next: ${MAPS[nx].name}.`), end ? [['Menu', toMenu]] : [['Next map', () => begin(nx, G.hero)], ['Menu', toMenu, 1]], true), 1100);
}

/* ---------- meniu ---------- */
function toMenu() { mode = 'menu'; G = null; $('veil').hidden = true; $('game').hidden = true; $('menu').hidden = false; drawMenu(); menuArt(); }
const fit = (cv, r = Math.min(2, devicePixelRatio || 1)) => { const w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== Math.round(w * r)) cv.width = Math.round(w * r); if (cv.height !== Math.round(h * r)) cv.height = Math.round(h * r); const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); return [c, w, h]; };
$('heroes').innerHTML = HEROES.map((h, i) => `<button id="h${i}"><canvas></canvas><b>${h.name}</b></button>`).join('');
$('maps').innerHTML = MAPS.map((m, i) => `<button id="m${i}"><canvas></canvas><span>${m.name}<small></small></span></button>`).join('');
$('diff').innerHTML = DIFF.map((d, i) => `<button id="d${i}">${d[0]}</button>`).join('');
function drawMenu() {
  const h = HEROES[save.hero]; save.map = Math.min(save.map, save.open); $('coins0').textContent = save.coins; $('hname').textContent = h.name; $('htext').textContent = h.text;
  $('stats').innerHTML = [['Health', h.hp / 130], ['Attack', h.dmg / h.rate / 60], ['Speed', (h.spd - 110) / 84]].map(([n, v]) => `<span>${n}</span><i style="--v:${v * 100}%"></i>`).join('');
  HEROES.forEach((_, i) => $('h' + i).setAttribute('aria-pressed', i === save.hero)); DIFF.forEach((_, i) => $('d' + i).setAttribute('aria-pressed', i === save.diff));
  MAPS.forEach((m, i) => { const b = $('m' + i), d = save.done[i]; b.disabled = i > save.open; b.setAttribute('aria-pressed', i === save.map); b.querySelector('small').textContent = i > save.open ? 'Locked' : d ? `Best ${d / 60 | 0}:${String(d % 60).padStart(2, '0')}` : BOSSES[m.boss].name; });
}
function menuArt() { if (mode !== 'menu') return; const [c, w, h] = fit($('back'), 1.5); scene(c, w, h, save.map); MAPS.forEach((_, i) => { const [c, w, h] = fit($('m' + i).firstChild); scene(c, w, h, i); }); }
HEROES.forEach((_, i) => $('h' + i).onclick = () => { save.hero = i; store(); drawMenu(); }); MAPS.forEach((_, i) => $('m' + i).onclick = () => { save.map = i; store(); drawMenu(); menuArt(); }); DIFF.forEach((_, i) => $('d' + i).onclick = () => { save.diff = i; store(); drawMenu(); });
$('play').onclick = () => { wake(); begin(save.map, save.hero); }; $('bshop').onclick = () => { wake(); panel('Upgrades', 'Spend the coins you collect on maps. Upgrades apply to every hero.', [['Done', () => $('veil').hidden = true]], true); }; $('bpause').onclick = pause;

/* ---------- comenzi ---------- */
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Space: 'act', KeyJ: 'act' };
addEventListener('keydown', e => { if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) return resume(); if (mode !== 'play') return; wake(); const k = KEYS[e.code]; if (k) { key[k] = true; if (k === 'act') mouse.on = false; e.preventDefault(); } if (e.repeat) return; if (e.code === 'KeyE' || e.code === 'KeyK') special(); if (e.key === 'Shift' || e.code === 'KeyL') dash(); if (e.code === 'Escape' || e.code === 'KeyP') pause(); if (e.code === 'KeyM') { save.mute = !save.mute; store(); say(save.mute ? 'Sound off' : 'Sound on', 1); } });
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) key[k] = false; }); addEventListener('blur', () => { release(); pause(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
const touch = () => document.body.classList.add('touch'); if (matchMedia('(pointer: coarse)').matches) touch();
const steer = e => { const x = (e.clientX - joy.x) / 50, y = (e.clientY - joy.y) / 50, l = Math.max(1, Math.hypot(x, y)); joy.dx = x / l; joy.dy = y / l; };
cv.addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'mouse') { mouse.on = true; mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) special(); else hold = true; } else { touch(); mouse.on = false; if (joy.id === null) { joy.id = e.pointerId; joy.x = e.clientX; joy.y = e.clientY; joy.dx = joy.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch { } } } });
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } else if (e.pointerId === joy.id) steer(e); });
const lift = e => { if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; } if (e.pointerType === 'mouse') hold = false; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift); $('game').addEventListener('contextmenu', e => e.preventDefault());
[['pa', () => hold = true], ['ps', () => special()], ['pd', () => dash()]].forEach(([i, f]) => $(i).addEventListener('pointerdown', e => { e.preventDefault(); wake(); mouse.on = false; if (mode === 'play') f(); })); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('pa').addEventListener(n, () => hold = false);

/* ---------- bucla ---------- */
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.033, (now - last) / 1000); last = now;
  if (mode === 'menu') { HEROES.forEach((h, i) => { const [c, w, H] = fit($('h' + i).firstChild), on = i === save.hero, z = Math.min(w / 62, H / 84) * (on ? 1 : .8); c.clearRect(0, 0, w, H); c.translate(w / 2 - z, H - 10); c.scale(z, z); ell(c, 0, -1, 17, 4, 'rgba(10,5,15,.4)'); human(c, h.look, { t: calm ? 1 : now / 1000 + i, mv: false, up: false, atk: 0 }); }); return; }
  if (!G) return;
  if (mode === 'play') { if (G.stop > 0) G.stop -= dt; else update(dt); if (G) music(); }
  else if (mode === 'over') { G.t += dt; G.shake = Math.max(0, G.shake - dt * 24); G.bits = G.bits.filter(b => { b.l -= dt * .6; b.x += b.vx * dt; b.y += b.vy * dt; return b.l > 0; }); }
  if (G) { render(); hud(); }
}
let rz; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(resize, 60); }).observe(document.documentElement);
const boot = d => { if (d?.save) load(d.save); drawMenu(); resize(); if (d?.run) { begin(d.run.mi, d.run.hero, d.run.got); pause(); } requestAnimationFrame(frame); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ save, run: G && !G.won && mode !== 'over' ? { mi: G.mi, hero: G.hero, got: G.got } : null })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
