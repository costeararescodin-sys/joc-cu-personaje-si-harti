// Desenele jocului: personaje, monștri, căpetenii, peisaje. Originea fiecărui personaj este la tălpi (0,0).
const TAU = Math.PI * 2;
// Recolorare: HUE, LUM și SAT se aplică tuturor culorilor desenate cât timp sunt setate (monștri și peisaje din aceeași familie).
let HUE = 0, LUM = 1, SAT = 1; const cache = new Map(), ready = new Set(), done = c => (ready.add(c), c);
function shift(col, h, l, sat = 1) {
  if (col[0] !== '#' || (!h && l === 1 && sat === 1)) return col; let s = col.slice(1); if (s.length < 5) s = [...s].map(x => x + x).join('');
  const [r, g, b] = [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, L = (M + m) / 2, S = d ? Math.min(1, sat * d / (1 - Math.abs(2 * L - 1))) : 0;
  let H = !d ? 0 : M === r ? (g - b) / d % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; H = (H * 60 + h + 720) % 360; const l2 = Math.min(.97, L * l), a = S * Math.min(l2, 1 - l2);
  return '#' + [0, 8, 4].map(n => { const k = (n + H / 30) % 12; return Math.round(255 * (l2 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('') + s.slice(6);
}
const hue = c => { if ((!HUE && LUM === 1 && SAT === 1) || typeof c !== 'string' || ready.has(c.slice(0, 7))) return c; const k = c + HUE + '/' + LUM + '/' + SAT; let v = cache.get(k); if (!v) cache.set(k, v = shift(c, HUE, LUM, SAT)); return v; };
const tinted = (o, fn) => { HUE = o.hue || 0; LUM = o.lum || 1; SAT = o.sat || 1; fn(); HUE = 0; LUM = SAT = 1; };
const ell = (c, x, y, rx, ry, f, a = 0) => { c.fillStyle = hue(f); c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const box = (c, x, y, w, h, r, f) => { c.fillStyle = hue(f); c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const poly = (c, p, f) => { c.fillStyle = hue(f); c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
const line = (c, p, col, w) => { c.strokeStyle = hue(col); c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); };
const curve = (c, a, col, w) => { c.strokeStyle = hue(col); c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[2], a[3], a[4], a[5]); c.stroke(); };

const HEROES = [
  { id: 'dax', name: 'Dax Ember', hp: 130, spd: 168, dmg: 22, rate: .38, cd: 7, special: 'Blade storm',
    text: 'Fights up close and takes the most hits. Blade storm cuts everything around him.',
    look: { skin: '#f3c49b', hair: '#2f8fb0', shirt: '#fff6e6', vest: '#e0702a', trim: '#ffd98a', pants: '#3f4a6a', boot: '#2b2438', belt: '#2b2438', cape: '#b8323a', style: 'short', weapon: 'sword' } },
  { id: 'lumi', name: 'Lumi Vale', hp: 95, spd: 176, dmg: 13, rate: .33, cd: 9, special: 'Starbloom',
    text: 'Her lights find their own targets. Starbloom heals her and burns nearby enemies.',
    look: { skin: '#a8694a', hair: '#ff8fb8', shirt: '#fffaf0', vest: '#7a5bd0', trim: '#ffe08a', pants: '#5a3fb0', boot: '#4a3090', belt: '#ffcf4a', skirt: '#b49af0', style: 'long', hat: 'star', weapon: 'light' } },
  { id: 'rook', name: 'Rook Tanner', hp: 100, spd: 194, dmg: 17, rate: .36, cd: 7, special: 'Arrow burst',
    text: 'The fastest hero. His arrows fly far and pass through two enemies.',
    look: { skin: '#dba277', hair: '#5a3420', shirt: '#e6dcb8', vest: '#3f7a4a', trim: '#e2b45c', pants: '#6b5236', boot: '#3a231a', belt: '#3a231a', style: 'short', hat: 'ranger', weapon: 'bow' } },
  { id: 'orlo', name: 'Orlo Frost', hp: 90, spd: 158, dmg: 27, rate: .62, cd: 10, special: 'Thunder call',
    text: 'Throws hail that explodes. Thunder call strikes the closest enemies with lightning.',
    look: { skin: '#e6bb95', hair: '#dfe6e4', shirt: '#2d6a78', vest: '#1d4a58', trim: '#8fe3e0', pants: '#1d4a58', boot: '#3b2a24', belt: '#c9a15a', robe: '#24596a', style: 'short', hat: 'hood', beard: 'long', weapon: 'staff' } },
  { id: 'bram', name: 'Bram Boulder', hp: 120, spd: 162, dmg: 25, rate: .72, cd: 8, range: 270, special: 'Ground shaker',
    text: 'Throws a mace that hits on the way out and back. Ground shaker stuns everyone near him.',
    look: { skin: '#e8b088', hair: '#c4501f', shirt: '#8d97a3', vest: '#4a5a70', trim: '#c9d4de', pants: '#5a4636', boot: '#33261f', belt: '#e0a93a', cape: '#6a4630', style: 'short', beard: 'full', weapon: 'mace' } },
  { id: 'mags', name: 'Mags Muddle', hp: 95, spd: 166, dmg: 17, rate: .6, cd: 10, range: 300, special: 'Deep sleep',
    text: 'Throws potions that leave toxic puddles. Deep sleep knocks out nearby enemies.',
    look: { skin: '#dcb594', hair: '#6fae3a', shirt: '#6a4a78', vest: '#3d2a4a', trim: '#b8e05a', pants: '#3d2a4a', boot: '#2b1c22', belt: '#e2b45c', skirt: '#7d5a88', style: 'long', hat: 'witch', nose: 1, weapon: 'potion' } },
];

// Corp de om, folosit și de unii monștri. s: {t, mv, up, atk (0..1), hurt}
function human(c, o, s) {
  const t = s.t, w = s.mv ? Math.sin(t * 13) : 0, bob = s.mv ? Math.abs(Math.cos(t * 13)) * 2 : Math.sin(t * 2.6) * .8;
  if (o.cape) { const f = Math.sin(t * 5) * 2 + (s.mv ? 5 : 0); c.fillStyle = hue(o.cape); c.beginPath(); c.moveTo(-8, -31 - bob); c.quadraticCurveTo(-17 - f, -16, -15 - f, -3); c.quadraticCurveTo(-4, -1, 6, -5); c.lineTo(8, -31 - bob); c.fill(); }
  if (!o.robe && !o.skirt) {
    box(c, -8 + w * 3, -14, 7, 12 - Math.max(0, w) * 3, 3, o.pants); box(c, 1 - w * 3, -14, 7, 12 - Math.max(0, -w) * 3, 3, o.pants);
  }
  box(c, -9 + w * 4, -6 - Math.max(0, w) * 4, 9, 6, 3, o.boot); box(c, 1 - w * 4, -6 - Math.max(0, -w) * 4, 9, 6, 3, o.boot);
  c.save(); c.translate(0, -bob); if (o.bag && !s.up) wornBag(c, o, 0);
  if (o.skirt || o.robe) {
    c.fillStyle = hue(o.skirt || o.robe); c.beginPath(); c.moveTo(-8, -20); c.quadraticCurveTo(-13, -10, -14 + w, -3); c.quadraticCurveTo(0, 1, 14 + w, -3); c.quadraticCurveTo(12, -10, 8, -20); c.fill();
    if (o.skirt) { poly(c, [[-5, -19], [5, -19], [7 + w, -2], [-7 + w, -2]], o.pants); for (let i = 0; i < 3; i++) box(c, -4 + w * .5, -16 + i * 5, 8, 1.6, 0, '#ffd98a'); }
    else line(c, [[-13 + w, -4], [0, -1.5], [13 + w, -4]], o.trim, 1.8);
  }
  const hand = o.weapon && o.weapon !== 'none', a = s.atk || 0;
  // brațul din spate
  line(c, [[-8, -29], [-12 - w, -20 + (o.weapon === 'bow' && a ? -4 : 0)]], o.shirt, 6.5); ell(c, -12.5 - w, -18.5, 3, 3, o.skin);
  box(c, -9.5, -33, 19, 19, 6, o.shirt);
  if (o.vest) { c.fillStyle = hue(o.vest); c.beginPath(); c.roundRect(-9.5, -33, 6.5, 18, [5, 0, 0, 3]); c.roundRect(3, -33, 6.5, 18, [0, 5, 3, 0]); if (s.up) c.rect(-4, -33, 8, 18); c.fill(); line(c, [[-3, -31], [-3, -17]], o.trim, 1.3); line(c, [[3, -31], [3, -17]], o.trim, 1.3); }
  if (o.trim && !s.up) for (let i = 0; i < 3; i++) ell(c, 0, -28 + i * 4, 1, 1, o.trim);
  if (o.scales) for (let y = 0; y < 3; y++) for (let x = -1; x < 2; x++) ell(c, x * 5 + (y % 2) * 2 - 1, -29 + y * 5, 2.4, 2, o.scales);
  c.fillStyle = 'rgba(30,5,20,.16)'; c.beginPath(); c.roundRect(-9.5, -33, 5, 19, 5); c.fill();
  if (o.belt) box(c, -10, -18, 20, 4.2, 2, o.belt);
  if (o.bag) wornBag(c, o, s.up ? 2 : 1);
  // cap
  if (o.style === 'long') { const f = w * 1.5; curve(c, [-7, -44, -17 - f, -32, -13 - f, -16], o.hair, 8); curve(c, [7, -44, 13 - f, -34, 11 - f, -24], o.hair, 6); }
  if (o.horns) { curve(c, [-7, -52, -17, -56, -13, -66], o.horns, 4.5); curve(c, [7, -52, 17, -56, 13, -66], o.horns, 4.5); }
  if (o.ears) { poly(c, [[-9, -46], [-21, -51], [-9, -39]], o.skin); poly(c, [[9, -46], [21, -51], [9, -39]], o.skin); }
  ell(c, 0, -43, 12, 12, o.skin);
  if (o.skull) box(c, -6, -36, 12, 7, 3, o.skin);
  if (s.up) { if (o.hair) ell(c, 0, -44, 12.4, 12, o.hair); }
  else {
    ell(c, -5, -39.5, 2.6, 1.7, 'rgba(225,80,60,.28)'); ell(c, 8, -39.5, 2.4, 1.7, 'rgba(225,80,60,.28)');
    const bl = !o.skull && (t % 3.4) < .12 ? .4 : 1;
    if (o.eyes) { ell(c, -2.5, -43, 3, 3 * bl, o.skull ? '#241a20' : '#2a0f14'); ell(c, 6, -43, 3, 3 * bl, o.skull ? '#241a20' : '#2a0f14'); ell(c, -2, -43, 1.5, 1.5, o.eyes); ell(c, 6.4, -43, 1.5, 1.5, o.eyes); }
    else { ell(c, -2, -42.5, 1.9, 2.8 * bl, '#2b1a1c'); ell(c, 6, -42.5, 1.9, 2.8 * bl, '#2b1a1c'); ell(c, -1.4, -43.6, .7, .8, '#fff'); ell(c, 6.6, -43.6, .7, .8, '#fff'); }
    if (o.beard === 'long') { c.fillStyle = hue(o.hair); c.beginPath(); c.moveTo(-9, -40); c.quadraticCurveTo(-9, -24, 2, -17); c.quadraticCurveTo(12, -26, 11, -40); c.quadraticCurveTo(2, -34, -9, -40); c.fill(); }
    if (o.beard === 'mustache') { curve(c, [2, -37.5, -3, -36, -6, -39], o.hair, 2.6); curve(c, [2, -37.5, 7, -36, 10, -39], o.hair, 2.6); }
    if (o.beard === 'full') { c.fillStyle = hue(o.hair); c.beginPath(); c.moveTo(-11, -43); c.quadraticCurveTo(-12, -28, 2, -25); c.quadraticCurveTo(14, -29, 12, -43); c.quadraticCurveTo(8, -37, 2, -39.5); c.quadraticCurveTo(-5, -37, -11, -43); c.fill(); curve(c, [0, -34.5, 2.5, -33, 5, -34.5], '#6b2414', 1.5); }
    if (o.nose) { poly(c, [[2, -43], [10, -36], [2, -37]], '#c4946f'); ell(c, 8, -37.4, 1.1, 1.1, '#7d4f3c'); }
    else if (!o.beard && !o.skull) curve(c, [0, -36.8, 2.5, -35.2, 5, -36.8], '#a14a3b', 1.4);
    if (o.skull) for (let i = 0; i < 3; i++) line(c, [[-3 + i * 3, -33.5], [-3 + i * 3, -30.5]], '#6a5a58', 1);
    if (o.fangs) { poly(c, [[-1, -37], [1, -37], [0, -33.5]], '#fff'); poly(c, [[5, -37], [7, -37], [6, -33.5]], '#fff'); }
    if (o.hair && o.hat !== 'hood') { c.fillStyle = hue(o.hair); c.beginPath(); c.arc(0, -44, 12.6, Math.PI * .92, Math.PI * 2.02); c.quadraticCurveTo(8, -50, 3, -50.5); c.quadraticCurveTo(-5, -50, -9, -45); c.lineTo(-11, -38); c.fill(); }
  }
  if (o.hat === 'ranger') { curve(c, [8, -56, 14, -72, 4, -78], '#e2503a', 4); ell(c, 0, -50, 18, 4.5, '#2c5a36'); c.fillStyle = hue('#3f7a4a'); c.beginPath(); c.moveTo(-12, -51); c.quadraticCurveTo(-13, -65, 0, -65); c.quadraticCurveTo(9, -66, 14, -51); c.quadraticCurveTo(0, -47, -12, -51); c.fill(); line(c, [[-11, -52], [1, -50], [12, -52]], '#e2b45c', 2.2); }
  if (o.hat === 'star') { curve(c, [-11, -51, 0, -58, 11, -51], '#ffcf4a', 2.4); const P = []; for (let i = 0; i < 10; i++) { const g = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 3 : 7; P.push([1 + Math.cos(g) * R, -57 + Math.sin(g) * R]); } poly(c, P, '#ffe08a'); ell(c, 1, -57, 1.8, 1.8, '#fff'); }
  if (o.hat === 'hood') { c.fillStyle = hue(o.vest); c.beginPath(); c.moveTo(-14, -34); c.quadraticCurveTo(-17, -60, -4, -64); c.quadraticCurveTo(15, -60, 14, -38); c.quadraticCurveTo(11, -53, 2, -53); c.quadraticCurveTo(-9, -52, -10, -36); c.fill(); if (s.up) ell(c, 0, -46, 13.5, 14, o.vest); c.strokeStyle = hue(o.trim); c.lineWidth = 1.5; c.beginPath(); if (!s.up) { c.moveTo(14, -38); c.quadraticCurveTo(11, -53, 2, -53); c.quadraticCurveTo(-9, -52, -10, -36); } c.stroke(); }
  if (o.hat === 'witch') { ell(c, 0, -50, 20, 5, '#2a1c36'); c.fillStyle = hue('#3d2a4a'); c.beginPath(); c.moveTo(-12, -51); c.quadraticCurveTo(-6, -66, -12, -80); c.quadraticCurveTo(8, -72, 12, -51); c.quadraticCurveTo(0, -47, -12, -51); c.fill(); line(c, [[-11, -53], [0, -50.5], [11.5, -53]], '#b8e05a', 3); box(c, -2, -55, 6, 5.5, 1, '#ffcf4a'); }
  if (o.crown) poly(c, [[-9, -52], [-11, -62], [-5, -57], [0, -65], [5, -57], [11, -62], [9, -52]], o.crown);
  HATS[o.hat]?.(c, o, s);
  // brațul cu arma
  c.save(); c.translate(9, -28);
  const sw = o.weapon === 'sword' || o.weapon === 'mace' ? (a ? -1.9 + (1 - a) * 3 : -.1 + w * .15) : a ? -.7 * a : w * .12;
  c.rotate(sw); line(c, [[0, 0], [5, 8]], o.shirt, 6.5); if (o.vest && o.trim) line(c, [[3.2, 7.6], [6.4, 5.8]], o.trim, 1.6);
  c.translate(6, 10); ell(c, 0, 0, 3.2, 3.2, o.skin);
  if (o.weapon === 'sword') { c.rotate(.75); poly(c, [[-2.4, -4], [2.4, -4], [2, -27], [0, -32], [-2, -27]], o.blade || '#e9f3f2'); poly(c, [[0, -4], [2.4, -4], [2, -27], [0, -32]], 'rgba(40,80,90,.3)'); box(c, -6, -5, 12, 3, 1.5, '#e0a93a'); box(c, -1.4, -3, 2.8, 7, 1, '#6b2a1c'); }
  if (o.weapon === 'mace') { c.rotate(.6); line(c, [[0, 5], [0, -22]], '#4a2b20', 3.5); for (let i = 0; i < 8; i++) { const g = i * TAU / 8; poly(c, [[Math.cos(g - .25) * 6, -27 + Math.sin(g - .25) * 6], [Math.cos(g) * 12, -27 + Math.sin(g) * 12], [Math.cos(g + .25) * 6, -27 + Math.sin(g + .25) * 6]], '#d8c9b4'); } ell(c, 0, -27, 7.5, 7.5, '#6f6163'); ell(c, -2, -29, 2.6, 2, '#a89a98'); }
  if (o.weapon === 'bow') { c.rotate(-sw); c.strokeStyle = hue('#8a5226'); c.lineWidth = 3; c.beginPath(); c.arc(-4, -1, 16, -1.25, 1.25); c.stroke(); const p = a ? -9 * a : 0; line(c, [[1, -16], [1 + p, -1], [1, 14]], '#f7ead0', 1); if (a) line(c, [[p, -1], [16, -1]], '#e8d6ae', 1.8); }
  if (o.weapon === 'staff') { c.rotate(-sw * .5); line(c, [[0, 17], [0, -30]], '#7d5534', 3.2); curve(c, [0, -30, 9, -38, 1, -42], '#7d5534', 3.2); ell(c, 1, -35, 8, 8, 'rgba(143,227,224,.25)'); ell(c, 1, -35, 4.2 + a * 2, 4.2 + a * 2, '#a9f3ee'); ell(c, 0, -36.5, 1.5, 1.5, '#fff'); }
  ARMS[o.weapon]?.(c, a);
  if (o.weapon === 'potion' && !a) { ell(c, 3, 0, 6.5, 6.5, '#dff5c8'); ell(c, 3, 1, 5, 4.6, '#8fcf3a'); ell(c, 1.5, -1, 1.4, 1.4, '#fff'); box(c, 1, -10, 4, 6, 1, '#dff5c8'); box(c, .5, -12, 5, 3, 1, '#8a5226'); }
  if (o.weapon === 'light') { ell(c, 3, -3, 10 + a * 5, 10 + a * 5, 'rgba(255,214,110,.28)'); ell(c, 3, -3, 5 + a * 2, 5 + a * 2, '#ffe08a'); ell(c, 3, -3, 2.5, 2.5, '#fff'); }
  c.restore(); c.restore();
}

const FOES = {
  wolf: { name: 'Wolf', art: 'wolf', hp: 32, spd: 122, dmg: 8, r: 14, col: ['#6b6470', '#4b4553', '#cfc6c0'] },
  thornling: { name: 'Thornling', art: 'imp', hp: 26, spd: 82, dmg: 7, r: 12, range: 230, shot: '#b8e05a', look: { skin: '#8fb04a', shirt: '#6d4c2c', pants: '#5a3d24', boot: '#3b2718', ears: 1, eyes: '#ffe26a', hair: '#5a7a2c' } },
  wisp: { name: 'Wisp', art: 'ghost', hp: 40, spd: 74, dmg: 11, r: 14, fly: 1, col: ['#c9d8cf', '#7f9c98', '#e23b4e'] },
  bones: { name: 'Rattlebones', art: 'human', hp: 54, spd: 84, dmg: 12, r: 13, look: { skin: '#eee3cf', shirt: '#d8cbb4', vest: '#5b4a5c', pants: '#d8cbb4', boot: '#8a7a68', skull: 1, eyes: '#ff7a4a', weapon: 'sword', blade: '#c9b8a2', belt: '#3f3040' } },
  frostwolf: { name: 'Frost wolf', art: 'wolf', hp: 58, spd: 138, dmg: 13, r: 15, col: ['#e6eff2', '#a9c0cc', '#ffffff'] },
  chill: { name: 'Chill wisp', art: 'ghost', hp: 52, spd: 70, dmg: 11, r: 14, fly: 1, range: 250, shot: '#bdf4ff', col: ['#bfeaf2', '#5fa3b8', '#134a5e'] },
  imp: { name: 'Cinder imp', art: 'imp', hp: 60, spd: 96, dmg: 13, r: 13, range: 220, shot: '#ff9a3c', look: { skin: '#d8432f', shirt: '#57202a', pants: '#3d1720', boot: '#241014', ears: 1, eyes: '#ffe26a', horns: '#f2dcc0', fangs: 1 } },
  ashguard: { name: 'Ash guard', art: 'human', hp: 105, spd: 88, dmg: 18, r: 16, size: 1.2, look: { skin: '#5e9478', shirt: '#4a7a66', scales: '#79b396', vest: '#6a2030', trim: '#f0a53e', pants: '#40304a', boot: '#241a26', horns: '#efdcc0', eyes: '#ffcf4a', fangs: 1, belt: '#f0a53e', weapon: 'mace' } },
  bogger: { name: 'Bogger', art: 'frog', hp: 92, spd: 112, dmg: 16, r: 15, col: ['#7a9a3a', '#56752a', '#dbe08a'] },
  mire: { name: 'Mire wisp', art: 'ghost', hp: 84, spd: 76, dmg: 14, r: 14, fly: 1, range: 250, shot: '#9fe8c0', col: ['#a8dcc0', '#3f7f78', '#f4ff8a'] },
  gloomwing: { name: 'Gloomwing', art: 'bat', hp: 72, spd: 142, dmg: 15, r: 13, fly: 1, col: ['#6a4a72', '#46304e', '#ffcf4a'] },
  digger: { name: 'Stone digger', art: 'human', hp: 140, spd: 86, dmg: 20, r: 15, look: { skin: '#a9a3b0', shirt: '#7d7688', scales: '#9890a6', pants: '#57505f', boot: '#3a3442', eyes: '#5ff0e0', belt: '#e0a93a', hair: '#e8e2ea', beard: 'long', weapon: 'mace' } },
};
const BOSSES = {
  mossmaw: { name: 'Old Mossmaw', hp: 950, spd: 62, dmg: 14, r: 30, shot: '#b8e05a', moves: ['ring', 'summon', 'slam'], add: 'wolf' },
  gnarl: { name: 'Gnarl Bonebiter', hp: 1400, spd: 80, dmg: 20, r: 32, shot: '#e9c9a0', moves: ['charge', 'slam', 'charge', 'ring'], add: 'bones' },
  shiver: { name: 'Triple Shiver', hp: 1900, spd: 58, dmg: 18, r: 38, shot: '#bdf4ff', moves: ['fan', 'ring', 'slam', 'fan'], add: 'chill' },
  scorch: { name: 'King Scorch', hp: 2600, spd: 98, dmg: 22, r: 32, shot: '#ff9a3c', moves: ['charge', 'fan', 'slam', 'ring', 'summon'], add: 'imp' },
  marla: { name: 'Marla Brine', hp: 3000, spd: 84, dmg: 23, r: 32, shot: '#8ff0d8', moves: ['dive', 'fan', 'spiral', 'dive', 'summon'], add: 'bogger' },
  goldjaw: { name: 'Goldjaw', hp: 3600, spd: 78, dmg: 25, r: 36, shot: '#ffcf4a', moves: ['slam', 'spiral', 'charge', 'ring', 'summon', 'fan'], add: 'gloomwing' },
};

function wolf(c, k, s) {
  const w = s.mv ? Math.sin(s.t * 15) * 6 : 0, y = s.mv ? Math.abs(Math.cos(s.t * 15)) * 2 : 0, l = s.wind ? 3 : 0;
  c.save(); c.translate(-l, -y);
  curve(c, [-15, -17, -27, -20 + w * .4, -30, -10 - w * .4], k[1], 7);
  [[-11, w, 1], [9, -w, 1], [-14, -w, 0], [12, w, 0]].forEach(q => line(c, [[q[0], -12], [q[0] + q[1], y]], q[2] ? k[1] : k[0], 5));
  ell(c, -2, -17, 18, 9, k[0]); ell(c, 8, -19, 11, 10, k[0]); ell(c, 4, -12, 11, 4, k[2]);
  for (let i = 0; i < 4; i++) poly(c, [[-12 + i * 6, -24], [-14 + i * 6, -30], [-6 + i * 6, -25]], k[1]);
  poly(c, [[12, -32], [11, -43], [18, -34]], k[1]); poly(c, [[18, -33], [21, -42], [24, -31]], k[0]);
  ell(c, 18, -27, 10, 8.5, k[0]); poly(c, [[20, -32], [33, -24], [31, -20], [18, -20]], k[0]); poly(c, [[19, -22], [31, -20], [20, -17 + l]], k[2]);
  ell(c, 32, -23.5, 2.2, 2, '#1d1418'); ell(c, 20, -29, 2.2, 1.8, '#ffd34a'); ell(c, 20.8, -29, .9, 1.5, '#1d1418');
  poly(c, [[25, -20.5], [27, -20.3], [26, -17]], '#fff'); c.restore();
}
function ghost(c, k, s) {
  c.save(); c.translate(0, -8 + Math.sin(s.t * 3) * 3); const f = i => Math.sin(s.t * 6 + i) * 2.5;
  c.fillStyle = hue(k[1]); c.beginPath(); c.moveTo(-14, -28); c.quadraticCurveTo(-15, -52, 1, -53); c.quadraticCurveTo(16, -51, 15, -26); c.lineTo(17, 0 + f(0)); c.lineTo(9, -6); c.lineTo(3, 3 + f(1)); c.lineTo(-4, -5); c.lineTo(-11, 2 + f(2)); c.lineTo(-18, -4 + f(3)); c.fill();
  c.fillStyle = hue(k[0]); c.beginPath(); c.moveTo(-8, -28); c.quadraticCurveTo(-9, -49, 3, -50); c.quadraticCurveTo(15, -48, 15, -26); c.lineTo(15, -4 + f(0)); c.lineTo(9, -10); c.lineTo(3, -2 + f(1)); c.lineTo(-4, -11); c.fill();
  const a = s.wind ? -9 : 0; curve(c, [-9, -27, -18, -24, -18, -15 + a], k[0], 5); curve(c, [12, -27, 22, -25, 23, -16 + a], k[0], 5);
  for (let i = -1; i < 2; i++) { line(c, [[23 + i * 2.6, -14 + a], [24 + i * 3.4, -8 + a]], '#fff8ea', 1.5); }
  if (!s.up) { ell(c, 0, -39, 3.2, 4.2, '#1c1a22'); ell(c, 8.5, -39, 3.2, 4.2, '#1c1a22'); ell(c, .6, -38.5, 1.5, 1.8, k[2]); ell(c, 9, -38.5, 1.5, 1.8, k[2]); ell(c, 4.5, -30, 3.4, s.wind ? 4.5 : 2.4, '#1c1a22'); }
  c.restore();
}
function frog(c, k, s) {
  const j = s.mv ? Math.abs(Math.sin(s.t * 7)) : 0, q = s.wind ? .84 : 1 + j * .08; c.save(); c.translate(0, -j * 13); c.scale(2 - q, q);
  ell(c, -11, -6, 10, 7, k[1], -.5); line(c, [[-14, -3], [-20, j * 7], [-9, j * 7]], k[1], 5); line(c, [[10, -8], [13, j * 5], [19, j * 5]], k[1], 5);
  ell(c, 0, -14, 19, 14, k[0]); ell(c, 5, -9, 13, 9, k[2]); [[-9, -20], [-14, -13], [-3, -24]].forEach(p => ell(c, p[0], p[1], 2.8, 2.2, k[1]));
  [2, 14].forEach(x => { ell(c, x, -26, 6, 6, k[0]); ell(c, x + 1, -26.5, 4, 4, '#ffe26a'); ell(c, x + 2, -26.5, 1.4, 3, '#1d1418'); });
  curve(c, [-3, -15, 10, s.wind ? -4 : -10, 19, -16], '#3a4a1c', 2); if (s.atk > .2) { line(c, [[14, -13], [14 + s.atk * 22, -12]], '#e8607a', 4); ell(c, 14 + s.atk * 22, -12, 4, 4, '#e8607a'); } c.restore();
}
function bat(c, k, s) {
  const f = Math.sin(s.t * 16) * 13; c.save(); c.translate(0, -28 + Math.sin(s.t * 4) * 3 + (s.wind ? -7 : 0));
  [-1, 1].forEach(q => { c.fillStyle = hue(q < 0 ? k[1] : '#583e60'); c.beginPath(); c.moveTo(q * 5, -5); c.quadraticCurveTo(q * 18, -18 - f, q * 32, -8 - f); c.quadraticCurveTo(q * 27, -3 - f * .5, q * 25, 6 - f * .4); c.quadraticCurveTo(q * 19, 0, q * 15, 8); c.quadraticCurveTo(q * 10, 2, q * 5, 7); c.fill(); });
  poly(c, [[-8, -7], [-10, -22], [-1, -11]], k[1]); poly(c, [[2, -11], [11, -22], [9, -7]], k[0]); ell(c, 0, 0, 10, 11, k[0]); ell(c, 1, 4, 6, 5, '#8c6a92');
  ell(c, -2, -3, 2.4, 2.6, k[2]); ell(c, 6, -3, 2.4, 2.6, k[2]); ell(c, -1.4, -3, 1, 1.6, '#1d1418'); ell(c, 6.6, -3, 1, 1.6, '#1d1418'); poly(c, [[0, 3], [3, 3], [1.5, 7]], '#fff'); poly(c, [[4, 3], [7, 3], [5.5, 7]], '#fff'); c.restore();
}
function drawFoe(c, f, s) {
  if (FOE_ART[f.art]) FOE_ART[f.art](c, f.col, s); else if (f.art === 'frog') frog(c, f.col, s); else if (f.art === 'bat') bat(c, f.col, s); else if (f.art === 'wolf') wolf(c, f.col, s); else if (f.art === 'ghost') ghost(c, f.col, s);
  else {
    if (f.art === 'imp') { c.save(); c.scale(.82, .82); curve(c, [-6, -12, -20, -6, -21, -18 + Math.sin(s.t * 7) * 3], f.look.skin, 3); }
    else if (f.size) { c.save(); c.scale(f.size, f.size); } else c.save();
    human(c, f.look, { ...s, atk: s.wind ? .9 : s.atk }); c.restore();
  }
}
function drawBoss(c, id, s) {
  const t = s.t, b = Math.sin(t * 3) * 1.5;
  if (id === 'scorch') { c.save(); c.scale(1.95, 1.95);
    const f = Math.sin(t * 4) * 3; [-1, 1].forEach(q => { c.fillStyle = hue(q < 0 ? '#7a1c26' : '#94242c'); c.beginPath(); c.moveTo(q * 5, -30); c.quadraticCurveTo(q * 22, -58 - f, q * 42, -48 - f); c.quadraticCurveTo(q * 33, -38, q * 35, -26 - f); c.quadraticCurveTo(q * 26, -30, q * 22, -18); c.quadraticCurveTo(q * 14, -24, q * 5, -18); c.fill(); });
    human(c, { skin: '#c23a2c', shirt: '#a02a26', scales: '#e5673c', pants: '#2c1a28', boot: '#170d16', horns: '#f7e3c2', eyes: '#ffe26a', fangs: 1, belt: '#f0a53e', crown: '#f5b942', weapon: 'mace', vest: '#2c1a28', trim: '#f5b942', ears: 1 }, { ...s, atk: s.wind ? .9 : s.atk }); c.restore(); return; }
  c.save(); c.scale(1.35, 1.35); BOSS_ART[id]?.(c, s, b);
  if (id === 'mossmaw') {
    for (let i = 0; i < 6; i++) curve(c, [-15 + i * 6, -8, -20 + i * 8, -2, -26 + i * 10 + Math.sin(t * 3 + i) * 2, 1], '#4a3222', 5);
    c.fillStyle = hue('#4c3b2a'); c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-32, -44, -4, -54); c.quadraticCurveTo(24, -50, 21, 0); c.fill();
    c.fillStyle = hue('#5f7a34'); c.beginPath(); c.moveTo(-23, -14); c.quadraticCurveTo(-31, -46, -4, -55); c.quadraticCurveTo(6, -40, -2, -24); c.quadraticCurveTo(-10, -26, -12, -14); c.quadraticCurveTo(-17, -19, -23, -14); c.fill();
    line(c, [[8, -46], [14, -66], [6, -78]], '#5b4029', 4.5); line(c, [[14, -66], [24, -74]], '#5b4029', 3); line(c, [[-6, -48], [-14, -68], [-26, -74]], '#5b4029', 4.5); line(c, [[-14, -68], [-10, -80]], '#5b4029', 3);
    [[24, -75], [6, -79], [-27, -75], [-10, -81]].forEach(q => ell(c, q[0], q[1], 5, 3.4, '#8fb04a', .6));
    ell(c, 7, -42 + b, 15, 14, '#9a8a5c'); c.fillStyle = hue('#c9c4ae'); c.beginPath(); c.moveTo(-9, -40 + b); c.quadraticCurveTo(-8, -60, 9, -58 + b); c.quadraticCurveTo(22, -56, 21, -46 + b); c.quadraticCurveTo(8, -52, 0, -46 + b); c.quadraticCurveTo(-5, -36, -7, -18); c.quadraticCurveTo(-13, -28, -9, -40 + b); c.fill();
    poly(c, [[11, -43 + b], [26, -35 + b], [13, -35 + b]], '#86774c'); ell(c, 5, -44 + b, 3.6, 3, '#23180f'); ell(c, 15, -44 + b, 3.2, 3, '#23180f'); ell(c, 5.6, -44 + b, 1.8, 1.8, '#d5ff5a'); ell(c, 15.4, -44 + b, 1.7, 1.8, '#d5ff5a'); curve(c, [3, -32 + b, 10, -28, 17, -32 + b], '#3a2414', 2);
    const a = s.wind ? -14 : 0; line(c, [[16, -28], [28, -24 + a]], '#6d5234', 6); line(c, [[29, 2 + a], [29, -52 + a]], '#4a3222', 4.5); curve(c, [29, -52 + a, 20, -66 + a, 32, -68 + a], '#4a3222', 4.5); ell(c, 29, -61 + a, 9, 9, 'rgba(184,224,90,.3)'); ell(c, 29, -61 + a, 4.5, 4.5, '#d5ff5a');
  }
  if (id === 'gnarl') {
    const w = s.mv ? Math.sin(t * 9) * 5 : 0;
    line(c, [[-11, -16], [-12 + w, -3]], '#6e4a3a', 14); line(c, [[11, -16], [12 - w, -3]], '#7d5643', 14); box(c, -21 + w, -6, 18, 7, 3, '#3d2620'); box(c, 4 - w, -6, 18, 7, 3, '#3d2620');
    line(c, [[-21, -44], [-32, -28], [-29, -16]], '#7d5643', 12);
    ell(c, 0, -32, 25, 24, '#a37257'); ell(c, 5, -27, 17, 16, '#c39272'); box(c, -22, -20, 44, 12, 5, '#5a3044'); poly(c, [[-14, -10], [-6, -10], [-10, 1]], '#5a3044'); poly(c, [[2, -10], [14, -10], [8, 2]], '#5a3044'); line(c, [[-20, -46], [10, -18]], '#4c2f24', 5);
    poly(c, [[-14, -66 + b], [-24, -82 + b], [-4, -74 + b]], '#7d5643'); poly(c, [[9, -73 + b], [20, -84 + b], [19, -66 + b]], '#8c6049');
    ell(c, 1, -62 + b, 17, 15, '#a37257'); ell(c, 14, -56 + b, 13, 8.5, '#c39272'); ell(c, 25, -59 + b, 3.5, 3, '#2b1814'); ell(c, 1, -65 + b, 3.8, 3.6, '#2b1814'); ell(c, 11, -66 + b, 3.6, 3.4, '#2b1814'); ell(c, 1.8, -65 + b, 1.8, 1.8, '#ffcf4a'); ell(c, 11.6, -66 + b, 1.8, 1.8, '#ffcf4a'); curve(c, [6, -51 + b, 15, -47 + b, 25, -53 + b], '#4a1a1a', 2.5); [9, 15, 21].forEach(x => poly(c, [[x, -50 + b], [x + 4, -50 + b], [x + 2, -56 + b]], '#fff6e0'));
    c.save(); c.translate(22, -42); c.rotate(s.wind ? -1.7 : s.atk ? .8 : -.2 + w * .02); line(c, [[0, 0], [9, 14]], '#8c6049', 12); c.translate(10, 16); c.rotate(.7); poly(c, [[-4, 8], [4, 8], [10, -42], [4, -50], [-7, -48], [-10, -40]], '#6b4526'); [[-6, -40], [5, -36], [-3, -28], [5, -22]].forEach(q => poly(c, [[q[0] - 3, q[1]], [q[0] + 3, q[1] + 1], [q[0] + (q[0] > 0 ? 9 : -9), q[1] - 3]], '#e8dcc6')); ell(c, 0, 2, 6, 6, '#a37257'); c.restore();
  }
  if (id === 'shiver') {
    const f = Math.sin(t * 3.5) * 5;
    curve(c, [-22, -10, -48, -4, -52, -22 + f], '#3f8299', 12); poly(c, [[-58, -20 + f], [-52, -36 + f], [-45, -20 + f]], '#d9f6fb');
    [-1, 1].forEach(q => { c.fillStyle = hue(q < 0 ? '#2f687e' : '#3f8299'); c.beginPath(); c.moveTo(q * 8, -34); c.quadraticCurveTo(q * 26, -76 - f, q * 56, -66 - f); c.quadraticCurveTo(q * 46, -52, q * 50, -38 - f); c.quadraticCurveTo(q * 36, -42, q * 32, -26); c.quadraticCurveTo(q * 20, -32, q * 8, -18); c.fill(); });
    ell(c, 0, -20, 30, 21, '#5aa3b8'); ell(c, 5, -14, 20, 14, '#c5edf3'); for (let i = 0; i < 3; i++) curve(c, [-10 + i, -20 + i * 6, 6, -16 + i * 6, 22 - i, -20 + i * 6], '#8cc6d3', 1.6);
    ell(c, -18, -3, 9, 5, '#3f8299'); ell(c, 18, -3, 9, 5, '#3f8299'); [-23, -17, 14, 20].forEach(x => poly(c, [[x, -3], [x + 4, -3], [x + 3, 2]], '#fff'));
    [[-26, -58, 0], [28, -52, 2], [2, -74, 1]].forEach(([x, y, i]) => { const hx = x + Math.sin(t * 2 + i * 2) * 4, hy = y + Math.cos(t * 2.4 + i) * 3 - (s.wind ? 5 : 0);
      curve(c, [x * .35, -28, x * 1.1 - 6, -46, hx - 3, hy + 3], '#4b93a9', 13); curve(c, [x * .35 + 3, -28, x * 1.1 - 2, -46, hx, hy + 4], '#c5edf3', 5);
      poly(c, [[hx - 7, hy - 5], [hx - 16, hy - 18], [hx, hy - 9]], '#eefcff'); poly(c, [[hx + 1, hy - 7], [hx - 2, hy - 21], [hx + 7, hy - 7]], '#d9f6fb');
      ell(c, hx, hy, 11, 9, '#5aa3b8'); ell(c, hx + 9, hy + 2.5, 9, 5.5, '#6fb7ca'); if (s.wind) ell(c, hx + 17, hy + 4, 5, 5, '#eaffff'); ell(c, hx + 3, hy - 3, 3, 2.6, '#102a36'); ell(c, hx + 3.8, hy - 3, 1.4, 1.8, '#ffdf57'); ell(c, hx + 15, hy, 1, 1, '#102a36'); poly(c, [[hx + 8, hy + 6], [hx + 11, hy + 6], [hx + 10, hy + 11]], '#fff'); poly(c, [[hx + 13, hy + 5], [hx + 16, hy + 5], [hx + 15, hy + 9]], '#fff'); });
  }
  if (id === 'marla') {
    const w = Math.sin(t * 3) * 4; ell(c, 0, -3, 34, 9, 'rgba(143,240,216,.35)');
    curve(c, [-4, -16, -34, 2, -36, -20 + w], '#2a8a80', 13); poly(c, [[-36, -18 + w], [-54, -34 + w], [-36, -30 + w], [-24, -40 + w], [-31, -18 + w]], '#6fd8c0');
    c.fillStyle = hue('#35a090'); c.beginPath(); c.moveTo(-13, -44); c.quadraticCurveTo(-24, -14, -14, -3); c.quadraticCurveTo(2, 4, 16, -6); c.quadraticCurveTo(20, -20, 12, -44); c.fill();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) c.beginPath(), c.strokeStyle = hue('#7fe0ca'), c.lineWidth = 1.5, c.arc(-9 + x * 6 + y % 2 * 3, -30 + y * 7, 3, .2, 2.9), c.stroke();
    [[-10, -26, -22], [-4, -30, -8], [9, 24, -18]].forEach(q => curve(c, [q[0], -76, q[1] + w, -54, q[2] - w, -18], '#1f5a4a', 10));
    line(c, [[-11, -52], [-24, -40 + w]], '#8fc9b4', 6); box(c, -11, -58, 23, 20, 8, '#a8dcc8'); box(c, -11, -50, 23, 12, 5, '#28705c'); line(c, [[-10, -44], [11, -44]], '#7fe0ca', 1.6);
    ell(c, 1, -70 + b, 14, 14, '#a8dcc8'); c.fillStyle = hue('#28705c'); c.beginPath(); c.arc(1, -71 + b, 14.8, Math.PI * .9, Math.PI * 2.05); c.quadraticCurveTo(6, -80 + b, -4, -77 + b); c.lineTo(-13, -62 + b); c.fill();
    ell(c, -2, -69 + b, 3, 3.8, '#12302c'); ell(c, 8, -69 + b, 3, 3.8, '#12302c'); ell(c, -1.4, -69 + b, 1.5, 2, '#f4ff8a'); ell(c, 8.6, -69 + b, 1.5, 2, '#f4ff8a'); curve(c, [0, -61 + b, 4, -59 + b, 8, -61.5 + b], '#a03a4a', 2);
    for (let i = 0; i < 5; i++) { const x = -9 + i * 5.5; poly(c, [[x - 3, -81 + b], [x, -90 - (i === 2 ? 7 : i % 2 * 3) + b], [x + 3, -81 + b]], '#ffb59a'); ell(c, x, -82 + b, 2, 2, '#fff'); }
    const a = s.wind ? -13 : 0; line(c, [[11, -52], [25, -44 + a]], '#a8dcc8', 6); line(c, [[26, 0 + a], [26, -72 + a]], '#d8b45a', 3.5); line(c, [[17, -84 + a], [17, -72 + a], [35, -72 + a], [35, -84 + a]], '#d8b45a', 3.2); line(c, [[26, -72 + a], [26, -88 + a]], '#d8b45a', 3.2);
  }
  if (id === 'goldjaw') {
    const w = s.mv ? Math.sin(t * 7) * 5 : 0, a = s.wind ? -24 : 0; poly(c, [[-20 + w, 0], [-20, -20], [-5, -20], [-3 + w, 0]], '#57505f'); poly(c, [[4 - w, 0], [5, -20], [20, -20], [22 - w, 0]], '#6a6274');
    poly(c, [[-28, -58], [-42, -46], [-46, -18 + a], [-32, -14 + a], [-28, -34]], '#57505f'); poly(c, [[-27, -60], [0, -68], [28, -58], [30, -36], [18, -14], [-18, -14], [-30, -34]], '#7d7688'); poly(c, [[0, -68], [28, -58], [30, -36], [18, -14], [6, -30]], '#938b9e');
    line(c, [[-20, -48], [-8, -38], [-13, -24]], '#ffcf4a', 3.5); line(c, [[20, -52], [13, -44], [21, -30]], '#ffcf4a', 3); ell(c, 3, -40, 11, 11, 'rgba(95,240,224,.3)'); poly(c, [[3, -50], [10, -40], [3, -30], [-4, -40]], '#5ff0e0'); poly(c, [[3, -50], [10, -40], [3, -40]], '#d8fffa');
    poly(c, [[-25, -56], [-32, -76], [-14, -64]], '#46c8c4'); poly(c, [[14, -64], [30, -80], [27, -56]], '#5ff0e0');
    poly(c, [[-14, -64 + b], [-11, -84 + b], [6, -89 + b], [18, -80 + b], [17, -62 + b], [2, -57 + b]], '#938b9e'); poly(c, [[6, -89 + b], [18, -80 + b], [17, -62 + b], [2, -57 + b], [8, -72 + b]], '#a9a3b0');
    [[-8, -84, -13, -101], [2, -87, 1, -110], [11, -85, 18, -102]].forEach(q => { poly(c, [[q[0] - 5, q[1] + b], [q[2], q[3] + b], [q[0] + 6, q[1] + b]], '#ffcf4a'); poly(c, [[q[2], q[3] + b], [q[0] + 6, q[1] + b], [q[0] + 1, q[1] + b]], '#d8932f'); });
    ell(c, -1, -74 + b, 4, 3.4, '#241c2a'); ell(c, 11, -74 + b, 4, 3.4, '#241c2a'); ell(c, 0, -74 + b, 2.2, 2.2, '#5ff0e0'); ell(c, 11.6, -74 + b, 2.2, 2.2, '#5ff0e0'); line(c, [[-2, -65 + b], [2, -67 + b], [6, -64 + b], [11, -67 + b]], '#3a3442', 2.4);
    poly(c, [[26, -58], [42, -48], [47, -22 + a], [32, -16 + a], [27, -34]], '#938b9e'); poly(c, [[31, -22 + a], [48, -24 + a], [50, -7 + a], [38, -2 + a], [29, -9 + a]], '#a9a3b0');
  }
  c.restore();
}

const MAPS = [
  { name: 'Mosswood', boss: 'mossmaw', foes: ['wolf', 'wolf', 'thornling'], n: 22, seed: 11, kind: 'wild', solid: .60, liq: .30, amb: 'leaf',
    g: ['#4f7f45', '#477640', '#5b8c4c'], path: '#b99a68', path2: '#cbae7c', liqc: '#2f8a94', liq2: '#56b0b2', shore: '#8d9a5a', sky: ['#184a4c', '#5d9a7e', '#f6cf8e'], ridge: ['#4f8f7b', '#2f6d5b', '#1c4a3c'], sun: '#ffeab8', mini: ['#6d9c58', '#24482d', '#3f9aa3'], root: 220 },
  { name: 'Hollow Keep', boss: 'gnarl', foes: ['wisp', 'bones', 'bones'], n: 25, seed: 27, kind: 'fort', solid: 2, liq: .26, amb: 'dust',
    g: ['#6d5b62', '#64535b', '#77656a'], path: '#8a7370', path2: '#9a827c', liqc: '#274a4a', liq2: '#3b6a62', shore: '#4d4148', sky: ['#2b2233', '#7a3b4b', '#e58a5e'], ridge: ['#6b3a4a', '#46293a', '#2a1a28'], sun: '#ffe0c0', mini: ['#8d777a', '#35262f', '#35605c'], root: 196 },
  { name: 'Shiverpeak', boss: 'shiver', foes: ['frostwolf', 'chill', 'frostwolf'], n: 27, seed: 43, kind: 'wild', solid: .61, liq: .32, amb: 'snow',
    g: ['#dfeaee', '#d3e2e8', '#edf4f5'], path: '#b9c6cb', path2: '#c8d4d7', liqc: '#5fb2cc', liq2: '#a5dbe6', shore: '#b4d3dd', sky: ['#1f5a78', '#74b3c4', '#f5e3dc'], ridge: ['#a9cbd6', '#6b9db0', '#3b6f86'], sun: '#ffffff', mini: ['#e4eef1', '#4a7488', '#74bfd6'], root: 247 },
  { name: 'Cinderlands', boss: 'scorch', foes: ['imp', 'ashguard', 'imp'], n: 29, seed: 65, kind: 'wild', solid: .62, liq: .33, amb: 'ember',
    g: ['#4d3238', '#452c33', '#573a3e'], path: '#7a5148', path2: '#8a6053', liqc: '#ef5a24', liq2: '#ffb03b', shore: '#2a171d', sky: ['#2a0f1a', '#a02a26', '#ff9d4a'], ridge: ['#7c2527', '#4d1a22', '#26101a'], sun: '#ffd27a', mini: ['#7b5450', '#24131a', '#ef5a24'], root: 175, lava: 1 },
  { name: 'Murkmere', boss: 'marla', foes: ['bogger', 'mire', 'bogger'], n: 30, seed: 82, kind: 'wild', solid: .62, liq: .42, amb: 'firefly',
    g: ['#59703f', '#4f6639', '#647a45'], path: '#8a7550', path2: '#9c875e', liqc: '#24595a', liq2: '#4f8f80', shore: '#3f4c2c', sky: ['#1c2f45', '#5a6f86', '#f2a58a'], ridge: ['#5a7a78', '#35564f', '#1d3a34'], sun: '#ffd9c4', mini: ['#71894f', '#2b3d24', '#2f7472'], root: 208 },
  { name: 'Glimmer Mine', boss: 'goldjaw', foes: ['gloomwing', 'digger', 'gloomwing'], n: 32, seed: 91, kind: 'wild', solid: .60, liq: .30, amb: 'spark',
    g: ['#4a4458', '#423c50', '#534c62'], path: '#7a6a62', path2: '#8c7a6e', liqc: '#1f8a92', liq2: '#6fe0dc', shore: '#2f2a3c', sky: ['#1a1526', '#3f3558', '#c98a4a'], ridge: ['#5a4e72', '#3a324e', '#221c30'], sun: '#ffe2a0', mini: ['#746b86', '#231e30', '#2aa3a8'], root: 185 },
];

const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Copaci și stânci; originea la baza trunchiului
function drawProp(c, m, v) {
  ell(c, 3, 0, 24, 9, 'rgba(15,10,25,.25)'); if (PROPS[m]) return PROPS[m](c, v);
  if (m === 0 && v < 2) {
    const k = v ? ['#2f6a3c', '#3f8046', '#6aa457'] : ['#356f37', '#4b8a3f', '#86b24f'];
    c.fillStyle = hue('#5b3b26'); c.beginPath(); c.moveTo(-8, 1); c.quadraticCurveTo(-4, -12, -5, -30); c.lineTo(5, -30); c.quadraticCurveTo(4, -12, 9, 1); c.fill();
    ell(c, 0, -42, 28, 23, k[0]); ell(c, -13, -50, 17, 16, k[1]); ell(c, 11, -55, 19, 17, k[1]); ell(c, -4, -64, 17, 14, k[1]); ell(c, 5, -66, 11, 8, k[2]); ell(c, 16, -59, 8, 6, k[2]); ell(c, -14, -56, 8, 5, k[2]);
    if (!v) [[-16, -40], [6, -44], [18, -46], [-3, -54]].forEach(q => ell(c, q[0], q[1], 2.6, 2.6, '#d8432f'));
  } else if (m === 0 || m === 2 && v < 2) {
    box(c, -4, -14, 8, 15, 2, '#54362a'); const k = m ? ['#2f6474', '#3d7a88'] : ['#235440', '#2f6b4c'];
    for (let i = 0; i < 4; i++) { const y = -10 - i * 17, w = 26 - i * 5; poly(c, [[-w, y], [0, y - 32], [w, y], [w * .5, y + 3], [0, y - 1], [-w * .5, y + 3]], k[0]); poly(c, [[0, y - 32], [w, y], [w * .5, y + 3], [2, y - 1]], k[1]); if (m) poly(c, [[0, y - 32], [w * .72, y - 9], [w * .3, y - 13], [0, y - 8], [-w * .35, y - 13], [-w * .66, y - 10]], '#f6fbfc'); }
  } else if (m === 2) {
    poly(c, [[-25, 2], [-20, -22], [-6, -38], [10, -33], [22, -14], [25, 2]], '#64899a'); poly(c, [[-6, -38], [10, -33], [22, -14], [25, 2], [6, 2], [2, -16]], '#83a8b5'); poly(c, [[-20, -22], [-6, -38], [10, -33], [18, -21], [6, -24], [-4, -18], [-12, -24]], '#f8fcfd');
  } else if (m === 3 && v < 2) {
    poly(c, [[-25, 3], [-20, -24], [-9, -16], [-3, -60 - v * 10], [8, -26], [17, -40], [24, 3]], '#33202a'); poly(c, [[-3, -60 - v * 10], [8, -26], [17, -40], [24, 3], [4, 3]], '#543540'); line(c, [[-8, 0], [-4, -14], [-9, -22]], '#ff7a2e', 2.4); line(c, [[12, 0], [9, -12], [14, -22]], '#ffb03b', 1.8);
  } else if (m === 3) {
    line(c, [[0, 0], [-2, -28], [-13, -50], [-10, -62]], '#2a171d', 8); line(c, [[-2, -28], [12, -46], [22, -50]], '#2a171d', 5); line(c, [[12, -46], [12, -62]], '#2a171d', 3.5); line(c, [[-13, -50], [-24, -54]], '#2a171d', 3.5); line(c, [[-1, -4], [0, -24]], '#ff7a2e', 1.8);
  } else if (m === 4 && v < 2) { // salcie
    curve(c, [0, 1, v ? 7 : -7, -20, 0, -50], '#4f3d2c', 10); ell(c, 0, -56, 24, 17, '#4d6b34'); ell(c, 5, -62, 17, 11, '#6d8c42');
    for (let i = 0; i < 9; i++) { const x = -28 + i * 7, y = -14 - Math.abs(i - 4) * -3 - (i % 2) * 7; curve(c, [x * .7, -60, x * 1.12, -48, x * 1.05, y - 12], i % 2 ? '#7f9e4c' : '#5b7a3a', 5.5); }
  } else if (m === 4) { // stuf
    for (let i = 0; i < 9; i++) { const x = -20 + i * 5, y = -34 - i * 7 % 17; curve(c, [x, 1, x, y / 2, x + i % 3 * 4 - 4, y], i % 2 ? '#7f9e4c' : '#5b7a3a', 3); if (i % 2) line(c, [[x + i % 3 * 4 - 4, y], [x + i % 3 * 4 - 4, y - 9]], '#6b4022', 5.5); }
  } else if (m === 5 && v < 2) { // cristale
    const k = v ? ['#a83f7a', '#e87ab0', '#ffd0e4'] : ['#2a8f98', '#54cfd0', '#d0fffa']; poly(c, [[-26, 3], [-20, -12], [0, -17], [20, -12], [26, 3]], '#332c40');
    [[-13, -34, -20, 8], [12, -42, 20, 8], [0, -64, 0, 11]].forEach(([x, y, tx, w]) => { poly(c, [[x - w, -5], [tx - w * .8, y + 9], [tx, y], [tx + w * .8, y + 9], [x + w, -5]], k[0]); poly(c, [[x, -5], [tx, y], [tx + w * .8, y + 9], [x + w, -5]], k[1]); line(c, [[x - w * .4, -9], [tx - w * .3, y + 11]], k[2], 1.6); });
  } else if (m === 5) { // stâncă cu aur
    poly(c, [[-26, 3], [-22, -26], [-7, -46], [12, -41], [24, -18], [26, 3]], '#3a3348'); poly(c, [[-7, -46], [12, -41], [24, -18], [26, 3], [5, 3], [2, -20]], '#564d68'); line(c, [[-16, -20], [-8, -26], [-3, -14]], '#ffcf4a', 3); [[13, -27], [17, -12], [8, -8]].forEach(q => ell(c, q[0], q[1], 3, 2.4, '#ffcf4a'));
  }
}

// Peisajul din meniu și de pe cartonașele hărților
function scene(c, w, h, i) {
  const m = MAPS[i], B = m.b, r = rng(m.seed * 7), g = c.createLinearGradient(0, 0, 0, h * .8);
  g.addColorStop(0, m.sky[0]); g.addColorStop(.6, m.sky[1]); g.addColorStop(1, m.sky[2]); c.fillStyle = hue(g); c.fillRect(0, 0, w, h);
  const u = Math.min(w, h * 1.6) / 100, sx = w * .76, sy = h * .27;
  ell(c, sx, sy, 17 * u, 17 * u, m.sun + '18'); ell(c, sx, sy, 12 * u, 12 * u, m.sun + '2a'); ell(c, sx, sy, 7.5 * u, 7.5 * u, m.sun);
  if (B !== 2) for (let k = 0; k < 24; k++) ell(c, r() * w, r() * h * .3, .22 * u, .22 * u, '#fff8');
  for (let k = 0; k < 4; k++) { const x = r() * w, y = h * (.12 + r() * .28); [0, 1, 2].forEach(j => ell(c, x + (j - 1) * 7 * u, y + (j % 2) * -u, 9 * u, 1.6 * u, '#ffffff1c')); }
  for (let L = 0; L < 3; L++) {
    const by = h * (.52 + L * .13), amp = h * (.26 - L * .07), n = 4 + L * 2, pts = [];
    for (let k = 0; k <= n * 2; k++) pts.push([k / (n * 2) * w * 1.1 - w * .05, by - (k % 2 ? amp * (.5 + r() * .6) : r() * amp * .15)]);
    c.fillStyle = hue(m.ridge[L]); c.beginPath(); c.moveTo(-9, h); pts.forEach((p, k) => { if (L === 0) c.lineTo(p[0], p[1]); else { const q = pts[k - 1] || p; c.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); } }); c.lineTo(w + 9, by); c.lineTo(w + 9, h); c.fill();
    if (L === 0) pts.forEach((p, k) => { if (k % 2) { const a = pts[k - 1], b = pts[k + 1] || p, s = .32; poly(c, [p, [p[0] + (b[0] - p[0]) * s, p[1] + (b[1] - p[1]) * s], [p[0] + u, p[1] + (b[1] - p[1]) * s * .7], [p[0] + (a[0] - p[0]) * s, p[1] + (a[1] - p[1]) * s]], B === 3 ? '#ff9d4a88' : '#ffffffa0'); } });
    if (L === 1 && (B === 1 || B === 9 || B === 11 || B === 3)) { // cetatea
      const x = w * .3, y = by - amp * .35, k = u * (B === 3 ? 1.15 : 1), f = m.ridge[2];
      [[-15, 14, 7], [-6, 23, 8], [4, 18, 7], [12, 12, 6]].forEach(([a, H, W], j) => { c.fillStyle = hue(f); c.fillRect(x + a * k, y - H * k, W * k, (H + 30) * k); poly(c, [[x + (a - 1) * k, y - H * k], [x + (a + W / 2) * k, y - (H + 9) * k], [x + (a + W + 1) * k, y - H * k]], f); box(c, x + (a + W / 2 - .7) * k, y - (H - 4) * k, 1.4 * k, 2.6 * k, k, '#ffcf6a'); });
      c.fillStyle = hue(f); c.fillRect(x - 15 * k, y - 8 * k, 32 * k, 40 * k);
    }
  }
  const k = u / 5.2; for (let j = 0; j < 14; j++) { const x = (j + r() * .8) / 13 * w; if (Math.abs(x - w * .5) < w * .16) continue; c.save(); c.translate(x, h * (.84 + r() * .1)); c.scale(k * 1.1, k * 1.1); if (B === 1 || B === 11) { box(c, -5, -20 - j % 3 * 6, 10, 34, 3, '#4a3340'); box(c, -10, -14, 20, 5, 2, '#4a3340'); } else tinted(m, () => drawProp(c, B, j % 3)); c.restore(); }
  const e = c.createLinearGradient(0, h * .8, 0, h); e.addColorStop(0, m.ridge[2] + '00'); e.addColorStop(1, m.ridge[2]); c.fillStyle = hue(e); c.fillRect(0, h * .8, w, h * .2);
}
