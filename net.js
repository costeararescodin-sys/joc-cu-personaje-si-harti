// Jocul cu prietenii. Gazda calculează lupta și trimite starea; ceilalți trimit doar comenzile și desenează ce primesc.
// Tot ce vine din rețea este tratat ca neverificat: numere forțate la numere, indici verificați, text doar prin textContent.
const NET = { api: null, room: null, role: null, code: '', me: '', host: null, off: [], run: 0, sent: '', acc: 0, seen: -1, nd: 0, ns: 0, nu: [0, 0], peers: [] };
const TINT = ['#fff3df', '#6ff0ff', '#ff9ac0', '#b8e05a'], N = (v, d = 0) => Number.isFinite(+v) ? +v : d, R1 = v => Math.round(v);
const heroOf = v => HEROES[v | 0] ? v | 0 : 0;
const online = () => !!NET.room, guest = () => NET.role === 'guest', hosting = () => NET.role === 'host';
const guests = () => NET.peers.filter(q => q.presence.r === 'g').slice(0, 3);
// cine joacă acum: { hero, ctl: 0 | 1 } pentru cei de pe acest ecran, { hero, peer } pentru cei din rețea
function party() {
  const L = [{ hero: save.hero, ctl: 0 }]; if (hosting()) guests().forEach(q => L.push({ hero: heroOf(q.presence.h), peer: q.peer })); else if (!online() && save.duo) L.push({ hero: heroOf(save.hero2), ctl: 1 }); return L;
}
async function openRoom(code, role) {
  const api = NET.api ??= await Promise.race([window.claude?.use?.('room') ?? null, new Promise(r => setTimeout(r, 12000, null))]).catch(() => null);
  if (!api) throw 'Online play needs the game opened on claude.ai while signed in. You can still play on one screen.';
  let room; try { room = await api.join('emberwild-' + code.toLowerCase()); } catch { throw 'Could not connect. Check that you are signed in and that the game was shared with you.'; }
  Object.assign(NET, { room, role, code, sent: '', host: null, seen: -1, peers: [] }); save.duo = false;
  NET.off = [room.onPeers(({ peers }) => peersChanged(peers), () => leaveRoom('The connection to the room was lost.'))];
  if (role === 'host') { room.presence({ r: 'h', m: save.map, hh: save.hero, s: null }).catch(() => { }); }
  else { sendInput(true); await new Promise(r => setTimeout(r, 200)); for (let i = 0; i < 25 && NET.room && !NET.host; i++) await new Promise(r => setTimeout(r, 200)); if (NET.room && !NET.host) { leaveRoom(); throw 'No open room has that code.'; } }
}
function peersChanged(peers) {
  NET.peers = peers; NET.me = peers.find(q => q.sameTab)?.peer || NET.me;
  if (guest()) {
    const h = NET.host ? peers.find(q => q.peer === NET.host) : peers.find(q => q.presence.r === 'h'); if (h) { NET.host = h.peer; if (NET.was !== h.presence) { NET.was = h.presence; receive(h.presence); } } else if (NET.host) return leaveRoom('The host left the room.');
  } else if (hosting() && G) syncParty();
  drawParty();
}
function leaveRoom(why) {
  const r = NET.room, g = guest(); NET.off.forEach(f => f()); Object.assign(NET, { room: null, role: null, host: null, off: [], peers: [], code: '' }); r?.leave().catch(() => { });
  if (G) { if (g) toMenu(); else syncParty(); } drawMenu(); if (why) panel('Room closed', why, [['OK', closePanel]]);
}
// un prieten a intrat sau a ieșit în timpul hărții
function syncParty() {
  const L = guests(); G.ps = G.ps.filter(p => { const ok = !p.peer || L.some(q => q.peer === p.peer); if (!ok) { bits(p.x, p.y, '#fff3df', 14); say('A friend left', 2); } return ok; });
  for (const q of L) if (!G.ps.some(p => p.peer === q.peer) && mode !== 'over') { const a = G.ps.find(p => !p.down) || G.me; G.ps.push(makePlayer({ hero: heroOf(q.presence.h), peer: q.peer }, a.x, a.y)); say('A friend joined', 2); }
  if (mode === 'play' && G.ps.every(p => p.down)) lose();
}
function sendInput(force) {
  if (!guest()) return; const i = localInput(0), d = { r: 'g', h: save.hero, i: mode === 'play' ? [R1(i.x * 50) / 50, R1(i.y * 50) / 50, i.act ? 1 : 0, R1((G?.me.fx || 1) * 50) / 50, R1((G?.me.fy || 0) * 50) / 50] : [0, 0, 0, 1, 0], n: [NET.nd, NET.ns], u: NET.nu, b: bagFor(save.hero).join('') }, k = JSON.stringify(d);
  if (force || k !== NET.sent) { NET.sent = k; NET.room.presence(d).catch(() => { }); }
}
// gazda citește comenzile unui prieten
function netInput(p) {
  const q = NET.peers.find(q => q.peer === p.peer)?.presence || {}, i = Array.isArray(q.i) ? q.i : [], n = Array.isArray(q.n) ? q.n : [0, 0], u = Array.isArray(q.u) ? q.u : [0, 0];
  p.nd ??= N(n[0]); p.ns ??= N(n[1]); p.nu ??= N(u[0]); const r = { use: N(u[0]) !== p.nu ? N(u[1]) | 0 : -1, x: clamp(N(i[0]), -1, 1), y: clamp(N(i[1]), -1, 1), act: !!i[2], dash: N(n[0]) !== p.nd, special: N(n[1]) !== p.ns }; p.nd = N(n[0]); p.ns = N(n[1]); p.nu = N(u[0]); return r;
}
const FK = Object.keys(FOES), SK = Object.keys(SHOT), CODE = { play: 0, pause: 1, over: 2 };
function snapshot() {
  const P = G.ps, D = o => Math.min(...P.map(p => dist(o, p))), byD = a => a.map(o => [D(o), o]).sort((x, y) => x[0] - y[0]);
  const s = { n: NET.run, m: G.mi, d: save.diff, t: G.won ? 3 : CODE[mode] ?? 0, g: G.got, o: G.loot.filter(o => o.open).map(o => o.id), c: G.coins, k: G.kills, e: R1(G.t),
    P: P.map(p => [p.peer || NET.me, p.hero, R1(p.x), R1(p.y), Math.ceil(p.hp), p.max, (p.up ? 1 : 0) | (p.mv ? 2 : 0) | (p.down ? 4 : 0) | (p.rage > 0 ? 8 : 0) | (p.van > 0 ? 16 : 0) | (p.shield > 0 ? 32 : 0) | (p.song > 0 ? 64 : 0) | (p.inv > 0 ? 128 : 0) | (p.sharp > 0 ? 256 : 0) | (p.iron > 0 ? 512 : 0) | (p.regen > 0 ? 1024 : 0) | (p.lamp ? 2048 : 0), p.face, R1(p.atk * 9), R1(p.sp * 10), R1((p.spm || 1) * 10), R1(p.dcd * 10), R1(p.rev * 10), p.bag.join('')]),
    B: G.boss ? [R1(G.boss.x), R1(G.boss.y), R1(G.boss.hp / G.boss.max * 1000), G.boss.st === 'dive' ? 1 : 0, G.boss.wind ? 1 : 0, G.boss.mv ? 1 : 0, G.boss.face] : 0,
    A: G.pals.map(o => [o.id, o.k === 'wolf' ? 1 : 0, R1(o.x), R1(o.y), o.face, o.mv ? 1 : 0]),
    F: byD(G.foes).filter(q => q[0] < 850).slice(0, 38).map(([, f]) => [f.id, FK.indexOf(f.k), R1(f.x), R1(f.y), Math.ceil(f.hp / f.max * 100), (f.wind ? 1 : 0) | (f.mv ? 2 : 0) | (f.stun > 0 ? 4 : 0), f.face]),
    S: G.shots.filter(o => G.t - o.t0 < .35 || SHOT[o.k] && (SHOT[o.k].home || SHOT[o.k].back || SHOT[o.k].bounce)).slice(-50).map(o => [o.id, o.e ? -1 : SK.indexOf(o.k), R1(o.x), R1(o.y), R1(o.vx), R1(o.vy), R1(o.l * 100), ...(o.e ? [o.col, o.r] : [])]), Z: G.gone.map(q => q[0]),
    L: byD(G.loot.filter(o => o.k === 'coin' || o.k === 'heart' || o.k === 'item')).filter(q => q[0] < 700).slice(0, 30).map(([, o]) => [o.id, o.k === 'coin' ? 0 : o.k === 'heart' ? 1 : 2 + o.it, R1(o.x), R1(o.y)]),
    X: G.fx.filter(e => G.t - e.t0 < .35 && e.k !== 'trail').slice(-14).map(e => { const o = { w: P.indexOf(e.own) }; for (const k in e) if (!['own', 'b', 't0', 'tick', 'd'].includes(k)) o[k === 'w' ? 'W' : k] = typeof e[k] === 'number' ? R1(e[k] * 100) / 100 : k === 'P' ? e.P.map(q => q.map(R1)) : e[k]; return o; }) };
  const big = () => new TextEncoder().encode(JSON.stringify(s)).length > 3700; for (const [k, n] of [['L', 8], ['X', 5], ['F', 22], ['S', 28], ['X', 0], ['L', 0], ['F', 14], ['S', 14]]) if (big()) s[k] = s[k].slice(k === 'F' || k === 'L' ? 0 : -n || s[k].length, k === 'F' || k === 'L' ? n : undefined); return s;
}
function netTick(dt) {
  if (!NET.room) return; NET.acc += dt; if (NET.acc < (mode === 'play' ? .05 : .4)) return; NET.acc = 0;
  if (guest()) return sendInput(); if (hosting()) { const d = { r: 'h', m: save.map, hh: save.hero, s: G ? snapshot() : null }, k = JSON.stringify(d); if (k !== NET.sent) { NET.sent = k; NET.room.presence(d).catch(() => { }); } }
}

/* ---------- partea prietenului ---------- */
function receive(d) {
  const s = d.s; NET.map = MAPS[d.m | 0] ? d.m | 0 : 0; if (!s || typeof s !== 'object') { NET.seen = -1; if (G) toMenu(); return; }
  const A = k => Array.isArray(s[k]) ? s[k].filter(Array.isArray).slice(0, 80) : [], P = A('P').slice(0, 4), mi = MAPS[s.m | 0] ? s.m | 0 : 0; if (!P.some(q => q[0] === NET.me)) return;
  const fresh = NET.seen !== s.n || !G; if (fresh) { if (s.t === 2 || s.t === 3) return; NET.seen = s.n; begin(mi, 0, [], P.map(q => ({ hero: heroOf(q[1]), peer: String(q[0]) }))); G.foes = []; }
  G.ps = P.map(q => { let p = G.ps.find(p => p.peer === q[0]); const X = N(q[2]), Y = N(q[3]); if (!p) p = makePlayer({ hero: heroOf(q[1]), peer: String(q[0]) }, X, Y); const f = q[6] | 0, mine = p.peer === NET.me; if (fresh) { p.x = X; p.y = Y; }
    if (N(q[4]) < p.hp - 1) { num(p.x, p.y, '-' + R1(p.hp - N(q[4])), '#ff8a7a'); p.hurt = .2; if (mine) { G.shake = calm ? 0 : 7; SFX.hurt(); } } else if (N(q[4]) > p.hp + 3 && !fresh) num(p.x, p.y, '+' + R1(N(q[4]) - p.hp), '#9be36a');
    Object.assign(p, { tx: X, ty: Y, hp: N(q[4]), max: N(q[5], 1) || 1, down: !!(f & 4), rage: f & 8 ? 1 : 0, van: f & 16 ? 1 : 0, shield: f & 32 ? 1 : 0, song: f & 64 ? 1 : 0, inv: f & 128 ? .2 : 0, sharp: f & 256 ? 1 : 0, iron: f & 512 ? 1 : 0, regen: f & 1024 ? 1 : 0, lamp: !!(f & 2048), atk: N(q[8]) / 9, sp: N(q[9]) / 10, spm: N(q[10], 10) / 10 || 1, rev: N(q[12]) / 10 }); { const b = bagIn(q[13]); if (mine && b.join() !== p.bag.join()) { const n = b.findIndex((v, i) => v > p.bag[i]); if (n >= 0 && !fresh) { SFX.coin(); say(`${ITEMS[n].name} added to the backpack`, 1.8); } p.bag = b; keepBag(p); } else p.bag = b; } if (!mine) Object.assign(p, { up: !!(f & 1), mv: !!(f & 2), face: q[7] < 0 ? -1 : 1 }); return p; });
  G.me = G.ps.find(p => p.peer === NET.me); G.p = G.me; G.h = G.me.h;
  const got = Array.isArray(s.g) ? s.g.map(v => v | 0).filter(v => v >= 0 && v < 3) : []; if (got.length > G.got.length) { SFX.apple(); G.got = got; for (const o of G.loot) if (o.k === 'apple' && got.includes(o.i)) bits(o.x, o.y, '#ffcf4a', 24); if (got.length === 3 && !G.gateOpen) openGate(); else if (got.length < 3) say(`Golden apple ${got.length} of 3`, 2); }
  const c = clamp(N(s.c), 0, 1e5); if (c > G.coins) { save.coins += c - G.coins; G.coins = c; SFX.coin(); } G.kills = s.k | 0; const open = Array.isArray(s.o) ? s.o : [];
  // dușmanii: apar, se mișcă, dispar
  const F = new Map(G.foes.map(f => [f.id, f])); G.foes = A('F').filter(q => FK[q[1]]).map(q => { let f = F.get(q[0]); const X = N(q[2]), Y = N(q[3]), fl = q[5] | 0, hp = clamp(N(q[4]), 0, 100); if (f) F.delete(q[0]); else { f = foe(FK[q[1]], X, Y, true); G.foes.pop(); f.id = q[0]; f.max = 100; f.hp = hp; }
    if (hp < f.hp) { num(f.x, f.y, R1((f.hp - hp) / 100 * FOES[f.k].hp * G.D[1] * G.tough), '#fff'); bits(f.x, f.y, '#fff3df', 4); f.hurt = .12; SFX.hit(); } if (f.wind && !(fl & 1)) f.atk = 1; Object.assign(f, { tx: X, ty: Y, hp, wind: fl & 1, mv: !!(fl & 2), stun: fl & 4 ? 1 : 0, face: q[6] < 0 ? -1 : 1 }); return f; });
  for (const f of F.values()) if (G.ps.some(p => dist(p, f) < 650)) { bits(f.x, f.y, shift((f.col || [f.look.skin])[0], f.hue || 0, f.lum || 1), 14); SFX.kill(); }
  const b = Array.isArray(s.B) ? s.B : null; if (b) { if (!G.boss) { wakeBoss(); G.foes = []; G.boss.x = N(b[0]); G.boss.y = N(b[1]); } const B = G.boss, hp = clamp(N(b[2]), 0, 1000) / 1000 * B.max; if (hp < B.hp - 1) { num(B.x, B.y - 50, R1(B.hp - hp)); B.hurt = .12; SFX.hit(); } if (b[3] && B.st !== 'dive') bits(B.x, B.y, B.shot, 26, 200); if (!b[3] && B.st === 'dive') { B.x = N(b[0]); B.y = N(b[1]); } if (B.wind && !b[4]) B.atk = 1; Object.assign(B, { tx: N(b[0]), ty: N(b[1]), hp, st: b[3] ? 'dive' : 'chase', wind: b[4] ? 1 : 0, mv: !!b[5], face: b[6] < 0 ? -1 : 1 }); }
  const O = new Map(G.pals.map(o => [o.id, o])); G.pals = A('A').map(q => Object.assign(O.get(q[0]) || { id: q[0], x: N(q[2]), y: N(q[3]), t: 0, r: 12, cool: 0 }, { k: q[1] ? 'wolf' : 'turret', tx: N(q[2]), ty: N(q[3]), face: q[4] < 0 ? -1 : 1, mv: !!q[5], l: 5 }));
  const Q = new Map(G.shots.map(o => [o.id, o])); for (const q of A('S')) { const k = q[1] < 0 ? null : SK[q[1]]; if (q[1] >= 0 && !k) continue; const o = Q.get(q[0]), v = { x: N(q[2]), y: N(q[3]), vx: N(q[4]), vy: N(q[5]), l: clamp(N(q[6]) / 100, 0, 5) }; if (o) { if (!o.e) Object.assign(o, v); } else if (!(q[0] <= G.last)) { G.shots.push({ id: q[0], ...v, ...(k ? { k, own: G.me } : { e: 1, col: /^#[0-9a-f]{6}$/i.test(q[7]) ? q[7] : '#fff', r: clamp(N(q[8], 8), 2, 20) }) }); if (k) SFX.shoot(); } } if (Array.isArray(s.Z)) G.shots = G.shots.filter(o => !s.Z.includes(o.id));
  for (const e of Array.isArray(s.X) ? s.X.slice(0, 20) : []) if (e && typeof e === 'object' && N(e.id) > G.last && FXK.includes(e.k)) { const o = { k: e.k, id: N(e.id), own: G.ps[e.w | 0] || G.me, b: G.boss || G.me }; for (const k of ['x', 'y', 'l', 'm', 'a', 'R', 'side', 's', 'mul']) if (k in e) o[k] = clamp(N(e[k]), -1e4, 1e4); o.l = clamp(N(o.l), 0, 6); o.m = clamp(N(o.m), .05, 6); o.w = clamp(N(e.W, 1), 0, 3); o.R = clamp(N(o.R, 60), 1, 300); for (const k of ['water', 'fire', 'thrust']) if (e[k]) o[k] = 1; o.col = /^#[0-9a-f]{6}$/i.test(e.col) ? e.col : '#ffcf4a'; if (e.k === 'zap') { o.P = (Array.isArray(e.P) ? e.P : []).slice(0, 6).filter(Array.isArray).map(q => [N(q[0]), N(q[1])]); if (o.P.length < 2) continue; } if (['ice', 'bolt', 'quake'].includes(e.k)) SFX.boom(); if (['arc', 'spin'].includes(e.k)) SFX.swing(); G.fx.push(o); }
  G.last = Math.max(G.last, ...A('S').map(q => N(q[0])), ...(Array.isArray(s.X) ? s.X.map(e => N(e?.id)) : []));
  const L = new Map(G.loot.map(o => [o.id, o])); G.loot = G.loot.filter(o => o.k === 'chest' || o.k === 'apple' && !G.got.includes(o.i)); for (const o of G.loot) if (o.k === 'chest' && !o.open && open.includes(o.id)) { o.open = 1; bits(o.x, o.y, '#ffcf6a', 14); SFX.apple(); } for (const q of A('L')) G.loot.push(Object.assign(L.get(q[0]) || { id: q[0], x: N(q[2]), y: N(q[3]), t: 0 }, { k: q[1] >= 2 ? 'item' : q[1] ? 'heart' : 'coin', it: clamp((q[1] | 0) - 2, 0, ITEMS.length - 1), tx: N(q[2]), ty: N(q[3]) }));
  if (s.t === 1 && mode === 'play') { mode = 'wait'; release(); panel('Paused', 'The host paused the game.', [['Leave room', () => leaveRoom(), 1]]); } else if (s.t === 0 && mode === 'wait') { closePanel(); mode = 'play'; }
  if (s.t >= 2 && mode !== 'over') { mode = 'over'; release(); const t = s.e | 0; if (s.t === 3) { bits(G.boss?.x || 0, G.boss?.y || 0, '#ffcf4a', 60, 320); SFX.apple(); G.won = true; G.boss = null; $('bb').hidden = true; reward(mi, t); } else store(); panel(s.t === 3 ? 'Map cleared' : 'You were defeated', s.t === 3 ? `${BOSSES[MAPS[mi].boss].name} is defeated. Everyone keeps the coins. Waiting for the host to continue.` : 'You keep the coins you collected. Waiting for the host to try again.', [['Leave room', () => leaveRoom(), 1]], true); }
}
const FXK = ['arc', 'spin', 'zap', 'ring', 'pool', 'ice', 'bolt', 'quake', 'sleep', 'bloom', 'hole', 'meteor', 'slam', 'lane'];
function guestUpdate(dt) {
  const p = G.me, i = localInput(0), lerp = (o, k = 14) => { if (o.tx === undefined) return; const d = Math.hypot(o.tx - o.x, o.ty - o.y), q = d > 260 ? 1 : 1 - Math.exp(-dt * k); o.x += (o.tx - o.x) * q; o.y += (o.ty - o.y) * q; };
  G.t += dt; if ((sayT -= dt) < 0) $('say').style.opacity = 0; G.shake = Math.max(0, G.shake - dt * 24); for (const k of ['dash', 'dcd', 'hurt']) p[k] = Math.max(0, p[k] - dt);
  if (!p.down) { walkPlayer(p, dt, i); const e = Math.hypot(p.tx - p.x, p.ty - p.y); if (e > 190) { p.x = p.tx; p.y = p.ty; } else { const q = 1 - Math.exp(-dt * (p.mv ? e > 70 ? 3 : .6 : 7)); p.x += (p.tx - p.x) * q; p.y += (p.ty - p.y) * q; } } else { p.mv = false; lerp(p); }
  for (const o of G.ps) if (o !== p) { lerp(o); o.hurt = Math.max(0, o.hurt - dt); }
  for (const f of G.boss ? [...G.foes, G.boss] : G.foes) { lerp(f); f.t += dt; f.hurt -= dt; f.atk = Math.max(0, f.atk - dt * 4); } for (const o of G.pals) { lerp(o); o.t += dt; } for (const o of G.loot) { o.t += dt; lerp(o); }
  G.shots = G.shots.filter(s => { s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; const K = SHOT[s.k] || {}, t = tile(s.x, s.y); if (s.l < (K.back ? -2 : 0) || !K.back && !K.bounce && (t === SOLID || t === GATE || t === undefined)) { bits(s.x, s.y, s.col || '#ffe9b8', 4, 80); return false; } return true; });
  G.fx = G.fx.filter(e => { e.l -= dt; if (e.l <= 0 && (e.k === 'slam' || e.k === 'meteor')) { SFX.boom(); bits(e.x, e.y, e.col, 14, 190); } return e.l > 0; }); sparks(dt);
}

/* ---------- interfața ---------- */
const closePanel = () => { $('veil').hidden = true; $('join').hidden = true; };
let pickP = 0; // al cui erou se alege în meniu, când sunt doi pe același ecran
const heroNow = () => pickP && save.duo && !online() ? save.hero2 : save.hero;
function drawParty() {
  const L = $('party'); if (!L) return; const on = online(), duo = save.duo && !on; L.hidden = !on && !duo; $('bfriends').hidden = on || duo; if (!duo) pickP = 0; const go = $('play'); go.disabled = guest(); go.textContent = guest() ? 'Waiting for host' : 'Play'; const sig = JSON.stringify([on, duo, pickP, save.hero, save.hero2, NET.code, NET.role, NET.map, NET.peers.map(q => [q.peer, q.presence.r, q.presence.h, q.presence.hh])]); if (L.hidden || L.sig === sig) return; L.sig = sig;
  const tag = (t, i, on, fn) => { const b = document.createElement(fn ? 'button' : 'span'); b.className = 'tag'; b.style.setProperty('--c', TINT[i]); b.textContent = t; if (fn) { b.onclick = fn; b.setAttribute('aria-pressed', on); } return b; }, out = [];
  if (duo) [save.hero, save.hero2].forEach((h, i) => out.push(tag(`Player ${i + 1}: ${HEROES[heroOf(h)].name}`, i, pickP === i, () => { pickP = i; drawMenu(); center(true); })));
  else { const b = document.createElement('b'); b.className = 'code'; b.textContent = 'Room ' + NET.code; out.push(b); const hosts = NET.peers.filter(q => q.presence.r === 'h').slice(0, 1); [...hosts, ...guests()].forEach((q, i) => out.push(tag(HEROES[heroOf(q.presence.r === 'h' ? (q.sameTab ? save.hero : q.presence.hh) : q.presence.h)].name + (q.sameTab ? ' (you)' : ''), i))); if (hosting() && !guests().length) out.push(tag('Waiting for friends', 1)); if (guest() && NET.map !== undefined) out.push(tag('Map: ' + MAPS[NET.map].name, 0)); }
  const x = document.createElement('button'); x.className = 'alt'; x.textContent = on ? 'Leave room' : 'Play solo'; x.onclick = () => { if (on) leaveRoom(); else { save.duo = false; store(); drawMenu(); center(); } }; L.replaceChildren(...out, x);
}
function friendsPanel(msg) {
  const busy = t => { $('vp').textContent = t; $('va').querySelectorAll('button').forEach(b => b.disabled = true); $('bjoin').disabled = true; };
  panel('Play with friends', msg || 'Play on this screen with one friend, or online with up to three. For online play, share the game with them from the Share menu, then send them the room code.', [
    ['Same screen', () => { save.duo = true; pickP = 1; store(); closePanel(); drawMenu(); center(); }],
    ['Create room', async () => { busy('Opening a room...'); const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random() * 23 | 0]).join(''); try { await openRoom(code, 'host'); if ($('veil').hidden) return; panel('Room ' + code, 'Send this code to your friends. They open the game, tap Play with friends and type it in. Choose a map and press Play when everyone is here.', [['OK', closePanel]]); drawMenu(); } catch (e) { friendsPanel(typeof e === 'string' ? e : 'Could not open a room. Try again.'); } }], ['Close', closePanel, 1]]);
  $('join').hidden = false; $('bjoin').disabled = false; $('join').onsubmit = async e => { e.preventDefault(); const c = $('codein').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return void ($('vp').textContent = 'The room code has four letters.'); busy('Joining room ' + c + '...'); try { await openRoom(c, 'guest'); if (!G) closePanel(); drawMenu(); } catch (e) { friendsPanel(typeof e === 'string' ? e : 'Could not join. Try again.'); } };
}
