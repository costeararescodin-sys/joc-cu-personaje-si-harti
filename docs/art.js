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
// LIT: aceleași forme, dar cu volum (lumină din stânga-sus). Degradeurile sunt făcute pe un pătrat de 1×1 și întinse peste formă.
let LIT = false; const GRAD = new Map(), clear1 = f => typeof f !== 'string' || f[0] !== '#' || f.length === 5 || f.length === 9;
function unit(c, k, col) {
  let g = GRAD.get(k + col); if (g) return g; const L = (...S) => S.forEach(([p, l]) => g.addColorStop(p, shift(col, 0, l)));
  if (k === 'b') { g = c.createRadialGradient(-.36, -.44, .04, 0, 0, 1.08); L([0, 1.34], [.42, 1.02], [.75, .74], [1, .4]); }
  else if (k === 'l') { g = c.createLinearGradient(1, 0, -1, 0); L([0, .82], [.25, 1.22], [.55, .95], [1, .4]); }
  else if (k === 's') { g = c.createLinearGradient(0, 0, 1, 0); L([0, .55], [.3, 1.3], [.5, 1.05], [.52, .6], [.8, .95], [1, .5]); }
  else if (k === 'g') { g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col + 'a0'); g.addColorStop(.4, col + '48'); g.addColorStop(1, col + '00'); }
  else if (k === 'v') { g = c.createLinearGradient(-16, -62, 15, -4); L([0, 1.28], [.4, 1], [1, .42]); }
  else { g = c.createLinearGradient(0, 0, 1, .75); L([0, 1.24], [.4, 1], [1, .5]); }
  GRAD.set(k + col, g); return g;
}
let ctx0; const vol = col => { const q = hue(col); return !LIT || clear1(q) ? q : unit(ctx0 ||= document.createElement('canvas').getContext('2d'), 'v', q); };
const over1 = (c, k, q, x, y, w, h) => { c.save(); c.translate(x, y); c.scale(w || .01, h || .01); c.fillStyle = unit(c, k, q); c.fill(); c.restore(); };
const ell = (c, x, y, rx, ry, f, a = 0) => { const q = hue(f); c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); if (!LIT || rx < 1.3 || ry < 1.1 || clear1(q)) { c.fillStyle = q; c.fill(); } else over1(c, 'b', q, x, y, rx, ry); };
const box = (c, x, y, w, h, r, f) => { const q = hue(f); c.beginPath(); c.roundRect(x, y, w, h, r); if (!LIT || clear1(q)) { c.fillStyle = q; c.fill(); } else over1(c, 'p', q, x, y, w, h); };
const poly = (c, p, f) => { const q = hue(f); c.beginPath(); let a = 1e9, b = 1e9, A = -1e9, B = -1e9; p.forEach((q, i) => { i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); a = Math.min(a, q[0]); A = Math.max(A, q[0]); b = Math.min(b, q[1]); B = Math.max(B, q[1]); }); c.closePath(); if (!LIT || clear1(q)) { c.fillStyle = q; c.fill(); } else over1(c, 'p', q, a, b, A - a, B - b); };
const ink = (c, col, w, path) => { const q = hue(col); c.lineCap = c.lineJoin = 'round'; if (!LIT || w < 2 || clear1(q)) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); path(0); c.stroke(); return; } for (const [l, z, d] of [[.42, 1, 0], [.95, .74, .1], [1.3, .26, .22]]) { c.strokeStyle = shade1(q, l); c.lineWidth = w * z; c.beginPath(); path(-w * d); c.stroke(); } };
const SH1 = new Map(), shade1 = (q, l) => { const k = q + l; let v = SH1.get(k); if (!v) SH1.set(k, v = shift(q, 0, l)); return v; };
const line = (c, p, col, w) => ink(c, col, w, d => p.forEach((q, i) => i ? c.lineTo(q[0] + d, q[1] + d) : c.moveTo(q[0] + d, q[1] + d)));
const curve = (c, a, col, w) => ink(c, col, w, d => { c.moveTo(a[0] + d, a[1] + d); c.quadraticCurveTo(a[2] + d, a[3] + d, a[4] + d, a[5] + d); });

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
  const g = s.t * 15, w = s.mv ? 1 : 0, y = w * Math.abs(Math.cos(g)) * 2, l = s.wind ? 3 : 0, D = dim(k[0], .62);
  c.save(); c.translate(-l, -y);
  // coada stufoasă
  for (let i = 0; i < 7; i++) curve(c, [-17, -21, -26 - i * .6, -20 + i, -33 + i * .8 - w * Math.sin(g) * 2, -10 + i * 1.7 - (i % 2) * 2], i % 2 ? k[1] : k[0], 3.2);
  const hind = (x, q, col) => { const a = w * Math.sin(q) * .55, kx = x + 1 + Math.sin(a) * 7, ky = -11, hx = kx - 4.4 + Math.sin(a) * 4, hy = -6.5; limb(c, x, -18, 5.4, kx, ky, 3, col); limb(c, kx, ky, 2.8, hx, hy, 1.7, col); limb(c, hx, hy, 1.7, hx + 1.4 + Math.sin(a) * 4, y - 1, 1.5, col); ell(c, hx + 3 + Math.sin(a) * 4, y - .8, 3, 1.6, col); };
  const fore = (x, q, col) => { const a = w * Math.sin(q) * .6, kx = x + Math.sin(a) * 8, ky = -9.5; limb(c, x, -19, 4.4, kx, ky, 2.2, col); limb(c, kx, ky, 2.1, kx + Math.sin(a - .15) * 7, y - 1.4, 1.5, col); ell(c, kx + 1.6 + Math.sin(a - .15) * 7, y - .8, 3, 1.6, col); };
  hind(-9, g + 3, D); fore(12, g, D);
  c.fillStyle = unit(c, 'b', hue(k[0])); c.save(); c.beginPath(); c.moveTo(-18, -22); c.bezierCurveTo(-14, -30, 0, -28, 9, -31); c.bezierCurveTo(18, -32, 21, -22, 16, -14); c.quadraticCurveTo(10, -9, 2, -13); c.quadraticCurveTo(-6, -17, -12, -14); c.quadraticCurveTo(-19, -14, -18, -22); c.translate(0, -20); c.scale(21, 13); c.fill(); c.restore();
  hind(-12, g, k[0]); fore(9, g + 3, k[0]);
  strands(c, Array.from({ length: 12 }, (_, i) => [16 - i * 2.8, -31 + i * .35, 13 - i * 2.8, -34 + i * .4, 10 - i * 2.8, -31.5 + i * .5]), k[1], 1.9); strands(c, Array.from({ length: 9 }, (_, i) => [13 + i % 3 * 2, -26 + i, 13 + i % 4, -20 + i * .7, 10 + i, -13 - i % 2 * 2]), k[2], 1.3);
  // capul
  limb(c, 11, -24, 7.4, 20, -31, 5.6, k[0]); poly(c, [[14, -35], [13.4, -44.5], [20, -37]], k[1]); poly(c, [[19, -36.5], [21.6, -44.5], [24.4, -35]], k[0]); poly(c, [[20.4, -37.4], [21.7, -42], [23.2, -36.6]], '#4a2c30');
  ell(c, 20, -31.5, 6.6, 5.8, k[0]); limb(c, 23, -30, 4, 33, -26.8, 2, k[0]); limb(c, 22, -26.4 + l * .3, 2.6, 30.4, -23.6 + l, 1.3, k[2]); curve(c, [22, -26.6, 27, -24.4, 33, -25.4], '#241418', 1.1); for (const x of [25.6, 28, 30.4]) poly(c, [[x, -25.4], [x + 1.4, -25.2], [x + .7, -23]], '#f4efe2');
  ell(c, 34, -28, 1.7, 1.4, '#141014'); ell(c, 24, -32.4, 1.7, 1.25, '#e8b030'); ell(c, 24.4, -32.4, .7, .9, '#0c0608'); curve(c, [21.6, -33.6, 24, -34.8, 26.4, -32.6], '#1c1418', 1); strands(c, [[17, -30, 15, -27, 14, -24], [18, -28, 16, -25, 16, -22], [19, -27, 18, -24, 18, -21]], k[2], 1.5);
  c.restore();
}
function ghost(c, k, s) {
  c.save(); c.translate(0, -8 + Math.sin(s.t * 3) * 3); const f = i => Math.sin(s.t * 6 + i) * 2.5;
  c.fillStyle = vol(k[1]); c.beginPath(); c.moveTo(-14, -28); c.quadraticCurveTo(-15, -52, 1, -53); c.quadraticCurveTo(16, -51, 15, -26); c.lineTo(17, 0 + f(0)); c.lineTo(9, -6); c.lineTo(3, 3 + f(1)); c.lineTo(-4, -5); c.lineTo(-11, 2 + f(2)); c.lineTo(-18, -4 + f(3)); c.fill();
  c.fillStyle = vol(k[0]); c.beginPath(); c.moveTo(-8, -28); c.quadraticCurveTo(-9, -49, 3, -50); c.quadraticCurveTo(15, -48, 15, -26); c.lineTo(15, -4 + f(0)); c.lineTo(9, -10); c.lineTo(3, -2 + f(1)); c.lineTo(-4, -11); c.fill();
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
  [-1, 1].forEach(q => { c.fillStyle = vol(q < 0 ? k[1] : '#583e60'); c.beginPath(); c.moveTo(q * 5, -5); c.quadraticCurveTo(q * 18, -18 - f, q * 32, -8 - f); c.quadraticCurveTo(q * 27, -3 - f * .5, q * 25, 6 - f * .4); c.quadraticCurveTo(q * 19, 0, q * 15, 8); c.quadraticCurveTo(q * 10, 2, q * 5, 7); c.fill(); });
  poly(c, [[-8, -7], [-10, -22], [-1, -11]], k[1]); poly(c, [[2, -11], [11, -22], [9, -7]], k[0]); ell(c, 0, 0, 10, 11, k[0]); ell(c, 1, 4, 6, 5, '#8c6a92');
  ell(c, -2, -3, 2.4, 2.6, k[2]); ell(c, 6, -3, 2.4, 2.6, k[2]); ell(c, -1.4, -3, 1, 1.6, '#1d1418'); ell(c, 6.6, -3, 1, 1.6, '#1d1418'); poly(c, [[0, 3], [3, 3], [1.5, 7]], '#fff'); poly(c, [[4, 3], [7, 3], [5.5, 7]], '#fff'); c.restore();
}
function drawFoe(c, f, s) {
  if (FOE_ART[f.art]) FOE_ART[f.art](c, f.col, s); else if (f.art === 'frog') frog(c, f.col, s); else if (f.art === 'bat') bat(c, f.col, s); else if (f.art === 'wolf') wolf(c, f.col, s); else if (f.art === 'ghost') ghost(c, f.col, s);
  else {
    if (f.art === 'imp') { c.save(); c.scale(.82, .82); curve(c, [-6, -12, -20, -6, -21, -18 + Math.sin(s.t * 7) * 3], f.look.skin, 3); }
    else if (f.size) { c.save(); c.scale(f.size, f.size); } else c.save();
    human(c, f.art === 'imp' ? { ...f.look, big: .68 } : f.look, { ...s, atk: s.wind ? .9 : s.atk }); c.restore();
  }
}
function drawBoss(c, id, s) {
  const t = s.t, b = Math.sin(t * 3) * 1.5;
  if (id === 'scorch') { c.save(); c.scale(1.95, 1.95); c.save(); c.translate(0, -14);
    const f = Math.sin(t * 4) * 3; [-1, 1].forEach(q => { c.fillStyle = vol(q < 0 ? '#7a1c26' : '#94242c'); c.beginPath(); c.moveTo(q * 5, -30); c.quadraticCurveTo(q * 22, -58 - f, q * 42, -48 - f); c.quadraticCurveTo(q * 33, -38, q * 35, -26 - f); c.quadraticCurveTo(q * 26, -30, q * 22, -18); c.quadraticCurveTo(q * 14, -24, q * 5, -18); c.fill(); }); c.restore();
    human(c, { skin: '#c23a2c', shirt: '#a02a26', scales: '#e5673c', pants: '#2c1a28', boot: '#170d16', horns: '#f7e3c2', eyes: '#ffe26a', fangs: 1, belt: '#f0a53e', crown: '#f5b942', weapon: 'mace', vest: '#2c1a28', trim: '#f5b942', ears: 1 }, { ...s, atk: s.wind ? .9 : s.atk }); c.restore(); return; }
  c.save(); c.scale(1.35, 1.35); BOSS_ART[id]?.(c, s, b);
  if (id === 'mossmaw') {
    for (let i = 0; i < 6; i++) curve(c, [-15 + i * 6, -8, -20 + i * 8, -2, -26 + i * 10 + Math.sin(t * 3 + i) * 2, 1], '#4a3222', 5);
    c.fillStyle = vol('#4c3b2a'); c.beginPath(); c.moveTo(-22, 0); c.quadraticCurveTo(-32, -44, -4, -54); c.quadraticCurveTo(24, -50, 21, 0); c.fill();
    c.fillStyle = vol('#5f7a34'); c.beginPath(); c.moveTo(-23, -14); c.quadraticCurveTo(-31, -46, -4, -55); c.quadraticCurveTo(6, -40, -2, -24); c.quadraticCurveTo(-10, -26, -12, -14); c.quadraticCurveTo(-17, -19, -23, -14); c.fill();
    line(c, [[8, -46], [14, -66], [6, -78]], '#5b4029', 4.5); line(c, [[14, -66], [24, -74]], '#5b4029', 3); line(c, [[-6, -48], [-14, -68], [-26, -74]], '#5b4029', 4.5); line(c, [[-14, -68], [-10, -80]], '#5b4029', 3);
    [[24, -75], [6, -79], [-27, -75], [-10, -81]].forEach(q => ell(c, q[0], q[1], 5, 3.4, '#8fb04a', .6));
    ell(c, 7, -42 + b, 15, 14, '#9a8a5c'); c.fillStyle = vol('#c9c4ae'); c.beginPath(); c.moveTo(-9, -40 + b); c.quadraticCurveTo(-8, -60, 9, -58 + b); c.quadraticCurveTo(22, -56, 21, -46 + b); c.quadraticCurveTo(8, -52, 0, -46 + b); c.quadraticCurveTo(-5, -36, -7, -18); c.quadraticCurveTo(-13, -28, -9, -40 + b); c.fill();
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
    [-1, 1].forEach(q => { c.fillStyle = vol(q < 0 ? '#2f687e' : '#3f8299'); c.beginPath(); c.moveTo(q * 8, -34); c.quadraticCurveTo(q * 26, -76 - f, q * 56, -66 - f); c.quadraticCurveTo(q * 46, -52, q * 50, -38 - f); c.quadraticCurveTo(q * 36, -42, q * 32, -26); c.quadraticCurveTo(q * 20, -32, q * 8, -18); c.fill(); });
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
    c.fillStyle = vol('#35a090'); c.beginPath(); c.moveTo(-13, -44); c.quadraticCurveTo(-24, -14, -14, -3); c.quadraticCurveTo(2, 4, 16, -6); c.quadraticCurveTo(20, -20, 12, -44); c.fill();
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) c.beginPath(), c.strokeStyle = hue('#7fe0ca'), c.lineWidth = 1.5, c.arc(-9 + x * 6 + y % 2 * 3, -30 + y * 7, 3, .2, 2.9), c.stroke();
    [[-10, -26, -22], [-4, -30, -8], [9, 24, -18]].forEach(q => curve(c, [q[0], -76, q[1] + w, -54, q[2] - w, -18], '#1f5a4a', 10));
    line(c, [[-11, -52], [-24, -40 + w]], '#8fc9b4', 6); box(c, -11, -58, 23, 20, 8, '#a8dcc8'); box(c, -11, -50, 23, 12, 5, '#28705c'); line(c, [[-10, -44], [11, -44]], '#7fe0ca', 1.6);
    ell(c, 1, -70 + b, 14, 14, '#a8dcc8'); c.fillStyle = vol('#28705c'); c.beginPath(); c.arc(1, -71 + b, 14.8, Math.PI * .9, Math.PI * 2.05); c.quadraticCurveTo(6, -80 + b, -4, -77 + b); c.lineTo(-13, -62 + b); c.fill();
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

// Peisajul din meniu și de pe cartonașele hărților
function scene(c, w, h, i) {
  const m = MAPS[i], B = m.b, r = rng(m.seed * 7), g = c.createLinearGradient(0, 0, 0, h * .8);
  g.addColorStop(0, m.sky[0]); g.addColorStop(.6, m.sky[1]); g.addColorStop(1, m.sky[2]); c.fillStyle = hue(g); c.fillRect(0, 0, w, h);
  const u = Math.min(w, h * 1.6) / 100, sx = w * .76, sy = h * .27;
  glow(c, sx, sy, 46 * u, m.sun); glow(c, sx, sy, 20 * u, m.sun); ell(c, sx, sy, 6 * u, 6 * u, m.sun);
  if (B !== 2) for (let k = 0; k < 24; k++) ell(c, r() * w, r() * h * .3, .22 * u, .22 * u, '#fff8');
  for (let k = 0; k < 4; k++) { const x = r() * w, y = h * (.12 + r() * .28); for (let j = 0; j < 9; j++) { c.save(); c.translate(x + (j - 4) * 4.5 * u + r() * 4 * u, y + r() * 2 * u); c.scale(1, .28); glow(c, 0, 0, (6 + r() * 7) * u, m.sky[2]); c.restore(); } }
  for (let L = 0; L < 3; L++) {
    const by = h * (.52 + L * .13), amp = h * (.26 - L * .07), n = 4 + L * 2, pts = [];
    for (let k = 0; k <= n * 2; k++) pts.push([k / (n * 2) * w * 1.1 - w * .05, by - (k % 2 ? amp * (.5 + r() * .6) : r() * amp * .15)]);
    { const f = c.createLinearGradient(0, by - amp, 0, h); f.addColorStop(0, shift(m.ridge[L], 0, 1.12)); f.addColorStop(.55, m.ridge[L]); f.addColorStop(1, L < 2 ? m.sky[2] : shift(m.ridge[L], 0, .6)); c.fillStyle = f; } c.beginPath(); c.moveTo(-9, h); pts.forEach((p, k) => { if (L === 0) c.lineTo(p[0], p[1]); else { const q = pts[k - 1] || p; c.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); } }); c.lineTo(w + 9, by); c.lineTo(w + 9, h); c.fill();
    { c.save(); c.clip(); const p = c.createPattern(TEX.ridge ||= tileArt('rock', ['#808080', '#5c5c5c', '#a4a4a4'], rng(6)), 'repeat'); p.setTransform(new DOMMatrix().scale(Math.max(.18, u / 9))); c.globalCompositeOperation = 'overlay'; c.globalAlpha = .55; c.fillStyle = p; c.fillRect(0, 0, w, h); c.restore(); }
    if (L === 0) pts.forEach((p, k) => { if (k % 2) { const a = pts[k - 1], b = pts[k + 1] || p, s = .32; poly(c, [p, [p[0] + (b[0] - p[0]) * s, p[1] + (b[1] - p[1]) * s], [p[0] + u, p[1] + (b[1] - p[1]) * s * .7], [p[0] + (a[0] - p[0]) * s, p[1] + (a[1] - p[1]) * s]], B === 3 ? '#ff9d4a88' : '#ffffffa0'); } });
    if (L === 1 && (B === 1 || B === 9 || B === 11 || B === 3)) { // cetatea
      const x = w * .3, y = by - amp * .35, k = u * (B === 3 ? 1.15 : 1), f = m.ridge[2];
      [[-15, 14, 7], [-6, 23, 8], [4, 18, 7], [12, 12, 6]].forEach(([a, H, W], j) => { c.fillStyle = hue(f); c.fillRect(x + a * k, y - H * k, W * k, (H + 30) * k); poly(c, [[x + (a - 1) * k, y - H * k], [x + (a + W / 2) * k, y - (H + 9) * k], [x + (a + W + 1) * k, y - H * k]], f); box(c, x + (a + W / 2 - .7) * k, y - (H - 4) * k, 1.4 * k, 2.6 * k, k, '#ffcf6a'); });
      c.fillStyle = hue(f); c.fillRect(x - 15 * k, y - 8 * k, 32 * k, 40 * k);
    }
  }
  const k = u / 5.2; for (let j = 0; j < 14; j++) { const x = (j + r() * .8) / 13 * w; if (Math.abs(x - w * .5) < w * .16) continue; c.save(); c.translate(x, h * (.84 + r() * .1)); c.scale(k * 1.1, k * 1.1); if (B === 1 || B === 11) { box(c, -5, -20 - j % 3 * 6, 10, 34, 3, '#4a3340'); box(c, -10, -14, 20, 5, 2, '#4a3340'); } else c.drawImage(propArt(i, j % 3, k > 1.2 ? 2.6 : 1), -45, -105, 90, 120); c.restore(); }
  const e = c.createLinearGradient(0, h * .8, 0, h); e.addColorStop(0, m.ridge[2] + '00'); e.addColorStop(1, m.ridge[2]); c.fillStyle = hue(e); c.fillRect(0, h * .8, w, h * .2);
}
