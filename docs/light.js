// Lumina și camera: zi și noapte, lanterna din rucsac, umbrele hărții, cadrele de film.
/* ---------- zi și noapte ---------- */
const DAY = 170, LM = document.createElement('canvas');
// 0 = zi, 1 = noapte; fiecare hartă începe la altă oră, iar timpul trece
function darkness() { const t = (G.t + [0, 40, 84][G.mi % 3]) % DAY, s = (a, b) => { const q = clamp((t - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); }; return s(80, 97) * (1 - s(150, 168)); }
const mixc = (a, b, q) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * q)).join()})`;
function toggleLamp(p) { if (p.down) return; p.lamp = !p.lamp; if (local(p)) save.lamp = p.lamp; tone(p.lamp ? 1900 : 1200, .03, 'square', .06, p.lamp ? 2400 : 900); store(); }
function lampKey() { const p = G.me; if (guest()) { NET.nu = [NET.nu[0] + 1, 8]; NET.acc = 9; save.lamp = !p.lamp; } else toggleLamp(p); }
// conul lanternei: raze care se opresc în copaci și ziduri
function beam(p, L, w) { const a0 = Math.atan2(Math.cos(p.yw ?? 0), Math.sin(p.yw ?? 0)), n = 44, P = [[p.x + Math.cos(a0) * 8, p.y - 8 + Math.sin(a0) * 8]]; for (let i = 0; i <= n; i++) { const a = a0 + (i / n * 2 - 1) * w, x = Math.cos(a), y = Math.sin(a); let d = 16; while (d < L && tile(p.x + x * d, p.y + y * d) !== SOLID) d += 9; P.push([p.x + x * Math.min(L, d + 30), p.y - 8 + y * Math.min(L, d + 30)]); } return P; }
function lights(c, s, ox, oy) {
  const n = G.dark = darkness(); if (n > .45 && !G.nightSaid) { G.nightSaid = true; if (!G.me.lamp) say(touching() ? 'Night is falling. Your flashlight is in the backpack' : 'Night is falling. Press F for the flashlight', 4); } if (n < .01) return;
  const k = 1 / 3, w = Math.ceil(vw * k), h = Math.ceil(vh * k); if (LM.width !== w || LM.height !== h) { LM.width = w; LM.height = h; } const q = LM.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over';
  q.fillStyle = n < .5 ? mixc([255, 255, 255], [214, 142, 120], n * 2) : mixc([214, 142, 120], [30, 40, 86], n * 2 - 1); q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'lighter'; q.setTransform(s * k, 0, 0, s * k, (ox - cam.x * s) * k, (oy - cam.y * s) * k); q.globalAlpha = n;
  const hx = vw / 2 / s + 90, hy = vh / 2 / s + 90, seen = (x, y) => Math.abs(x - G.cx) < hx && Math.abs(y - G.cy) < hy, put = (x, y, r, col, a = 1) => { if (!seen(x, y)) return; q.globalAlpha = n * a; glow(q, x, y, r, col); }, m = G.m;
  const x0 = Math.max(0, (G.cx - hx) / T | 0), x1 = Math.min(W - 1, (G.cx + hx) / T | 0), y0 = Math.max(0, (G.cy - hy) / T | 0), y1 = Math.min(H - 1, (G.cy + hy) / T | 0);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x, t = G.M.g[i]; if (t === LIQ && m.lava) put(x * T + 24, y * T + 24, 70, '#ff7a2a', .5); if (t === SOLID && (x + y * 3) % 2 === 0) { if (m.b === 5) put(x * T + 24, y * T + 10, 80, x % 2 ? '#4ad8e0' : '#e05aa8', .45); if (m.b === 8) put(x * T + 24, y * T, 74, '#a06af0', .4); if (m.b === 3) put(x * T + 24, y * T + 14, 56, '#ff7a2a', .4); } if (t === SOLID && !G.props && G.M.g[i + W] !== SOLID && i % 5 === 0) put(x * T + 24, y * T + 30, 150 + Math.sin(G.t * 11 + i) * 6, '#ffa04a'); }
  for (const p of G.ps) { put(p.x, p.y - 14, 105, '#8a9ad8', .75); if (!p.lamp || p.down) continue; q.globalAlpha = n; for (const [w, L, a] of [[.6, 330, '30'], [.46, 380, '60'], [.32, 420, '80']]) { const P = beam(p, L, w), g = q.createRadialGradient(p.x, p.y - 8, 4, p.x, p.y - 8, L); g.addColorStop(0, '#fff2d0' + a); g.addColorStop(.55, '#ffe9bc' + a); g.addColorStop(1, '#ffe2a000'); q.fillStyle = g; q.beginPath(); P.forEach(z => q.lineTo(...z)); q.fill(); if (w === .32) q.fill(); } put(p.x, p.y - 10, 70, '#fff0c8', .6); }
  for (const o of G.loot) if (o.k === 'apple') put(o.x, o.y - 16, 100, '#ffc84a'); else if (o.k === 'item' || o.k === 'coin') put(o.x, o.y, 34, '#ffe0a0', .6);
  for (const f of G.foes) if (f.art === 'ghost') put(f.x, f.y - 20, 62, '#9ad0e8', .7); else put(f.x, f.y - 22, 30, '#c0a0a0', .5); for (const z of G.shots) put(z.x, z.y - 14, 70, z.col || '#ffd890', .9); if (G.boss) put(G.boss.x, G.boss.y - 50, 220, '#d8b0c0', .9); if (G.gateOpen) put(G.M.gate.x, G.M.gate.y, 120, '#ff9a6a', .8);
  for (const e of G.fx) if (e.x !== undefined) put(e.x, e.y, { meteor: 170, bloom: 220, bolt: 200, pool: 90, ice: 120, quake: 200, hole: 150, slam: 170 }[e.k] || 60, e.fire || e.k === 'meteor' ? '#ff9a4a' : '#d8f0ff', .9); else if (e.k === 'arc' || e.k === 'spin' || e.k === 'ring') put((e.own || G.me).x, (e.own || G.me).y, 120, '#fff0d0', .7); else if (e.P) for (const z of e.P) put(z[0], z[1], 90, '#a0e8ff', .5);
  c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingQuality = 'high'; c.drawImage(LM, 0, 0, w / k, h / k); c.restore();
  // praful luminat din fața lanternei
  c.save(); c.globalCompositeOperation = 'screen'; for (const p of G.ps) if (p.lamp && !p.down) { const g = c.createRadialGradient(p.x, p.y - 8, 2, p.x, p.y - 8, 300); g.addColorStop(.03, 'rgba(255,236,190,0)'); g.addColorStop(.12, `rgba(255,236,190,${.26 * n})`); g.addColorStop(.4, `rgba(255,230,180,${.09 * n})`); g.addColorStop(1, 'rgba(255,230,180,0)'); c.fillStyle = g; c.beginPath(); beam(p, 300, .3).forEach(z => c.lineTo(...z)); c.fill(); } c.restore();
}

/* ---------- umbrele copacilor și ale zidurilor, pictate pe pământ ---------- */
const propAt = i => { const h = (i * 7919 >> 3) % 10; return { v: h % 3, X: i % W * T + 24 + (h - 5) * 1.6, Y: (i / W | 0) * T + 36 + h % 4, z: .9 + (i * 5749 >> 4) % 7 * .045, f: (i * 3571 >> 5) % 2 ? -1 : 1 }; };
function castShadows() {
  const cv = G.ground; if (cv.cast === G.mi) return; cv.cast = G.mi; const k = .5, q = document.createElement('canvas'), g = G.M.g; q.width = W * T * k; q.height = H * T * k; const c = q.getContext('2d');
  g.forEach((t, i) => { if (t !== SOLID) return; const x = i % W; if ([1, 2, -W, 1 - W, 2 - W].every(d => (x + (d === 2 || d === 2 - W ? 2 : 1) >= W) || g[i + d] === undefined || g[i + d] === SOLID)) return; if (G.props) { const p = propAt(i); c.setTransform(k * p.z * p.f, 0, -k * p.z * .72, k * p.z * .3, k * p.X, k * p.Y); c.drawImage(G.props[p.v], -45, -105, 90, 120); } else { c.setTransform(k, 0, 0, k, 0, 0); for (let j = 0; j < 7; j++) c.fillRect(x * T + j * 5, (i / W | 0) * T - j * 1.6, T, T); } });
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#05060f'; c.fillRect(0, 0, q.width, q.height); const d = cv.getContext('2d'); d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.imageSmoothingQuality = 'high'; const z = cv.width / q.width; for (const [x, y, a] of [[0, 0, .4], [2, -1, .17], [-2, 1, .14]]) { d.globalAlpha = a; d.drawImage(q, x, y, q.width * z, q.height * z); } d.restore();
}

/* ---------- cinema ---------- */
const ease = q => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
// cât de „film” e acum: 1 la începutul hărții și când apare căpetenia
function film() { if (calm) return 0; const b = G.boss, B = b ? b.st === 'intro' ? ease((1.6 - b.tm) * 3) : ease(1 - (G.bt = (G.bt ?? 0) + .03)) : 0; return Math.max(ease(1.5 - G.t / 1.6), B); }
function grade(c, s) {
  const n = G.dark, out = G.props && ![5, 8].includes(G.m.b); c.save(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (STAGE.rich && !calm && out && n < .95) { // umbre de nori și raze de soare
    const t = TEX.cloud ||= (() => { const N = 256, F = cloud(N, 3, 4, rng(77)), v = document.createElement('canvas'); v.width = v.height = N; const d = v.getContext('2d'), I = d.createImageData(N, N); for (let i = 0; i < F.length; i++) I.data[i * 4 + 3] = clamp((F[i] - .5) * 5, 0, 1) * 82; d.putImageData(I, 0, 0); return v; })(), p = PATS.get(c)?.sky || c.createPattern(t, 'repeat'); PATS.set(c, { ...PATS.get(c), sky: p }); p.setTransform(new DOMMatrix().translate(vw / 2 - G.cx * s + G.t * 14, vh / 2 - G.cy * s + G.t * 5).scale(5 * s)); c.globalAlpha = 1 - n; c.fillStyle = p; c.fillRect(0, 0, vw, vh);
    c.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) { const x = vw * (-.05 + i * .24) + Math.sin(G.t * .12 + i * 2) * 40, w = vw * (.05 + i % 2 * .05), a = (.07 + .04 * Math.sin(G.t * .4 + i * 1.7)) * (1 - n), g = c.createLinearGradient(0, 0, 0, vh * .95); g.addColorStop(0, `rgba(255,226,165,${a * 1.7})`); g.addColorStop(1, 'rgba(255,226,165,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + w, 0); c.lineTo(x + w * 2 + vh * .55, vh); c.lineTo(x + vh * .55 - w * .3, vh); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  if (STAGE.rich) { const g = c.createLinearGradient(0, 0, vw, vh); const d = out ? 1 - n : 0; g.addColorStop(0, n > .5 ? 'rgba(90,120,255,.16)' : `rgba(255,214,140,${.2 + .42 * d})`); g.addColorStop(.55, `rgba(255,226,170,${.36 * d})`); g.addColorStop(1, d > .5 ? 'rgba(120,130,150,.12)' : 'rgba(10,30,70,.3)'); c.globalCompositeOperation = d > .02 ? 'overlay' : 'soft-light'; c.fillStyle = g; c.fillRect(0, 0, vw, vh); }
  c.restore();
}
function bars(c) { const h = film() * vh * .1; if (h < 1) return; c.fillStyle = '#000'; c.fillRect(0, 0, vw, h); c.fillRect(0, vh - h, vw, h); }

/* ---------- lanterna din rucsac ---------- */
function drawTorch(cv, on) {
  const [c, w, h] = fit(cv), z = Math.min(h / 44, w / 112); c.clearRect(0, 0, w, h); c.translate(Math.max(57 * z, w / 2 - 62 * z), h * .5); c.scale(z, z); if (on) { const g = c.createLinearGradient(48, 0, 150, 0); g.addColorStop(0, 'rgba(255,240,190,.95)'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(46, -12); c.lineTo(150, -34); c.lineTo(150, 34); c.lineTo(46, 12); c.fill(); }
  drop(c, 4, 3, .8); paint(c, rr(-52, -9, 72, 18, [5, 2, 2, 5]), lin(c, 0, -9, 0, 9, ['#16181c', '#7a828c', '#3a4048', '#1a1c20', '#0a0b0d'])); flat(c); for (let i = 0; i < 15; i++) { c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-46 + i * 3.4, -8.6, 1.5, 17.2); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-44.5 + i * 3.4, -8.6, .6, 17.2); }
  paint(c, rr(-55, -9.6, 6, 19.2, 2), metal(c, -55, -9, -49, 9)); paint(c, rr(8, -10, 7, 20, 1.5), metal(c, 8, -10, 15, 10)); drop(c, 3, 2, .7); paint(c, shape([[19, -9], [36, -14], [47, -14], [47, 14], [36, 14], [19, 9]]), lin(c, 0, -14, 0, 14, ['#3a2408', '#f0c868', '#fff0c0', '#b07a28', '#4a2c0a'])); flat(c); paint(c, oval(47, 0, 3.6, 14), on ? '#fffbe0' : lin(c, 0, -14, 0, 14, ['#c8d8e0', '#4a5a66'])); paint(c, rr(-4, -11.4, 11, 4.4, 2), on ? '#7ae05a' : '#a8281e');
}
