// Muzica jocului, compusă aici și cântată de sintetizator: nu se descarcă nimic.
// Note: treptele gamei 1-7, ' = octava de sus, , = octava de jos, - = ține nota, . = pauză. Opt pe măsură.
const SC = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], desert: [0, 1, 4, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11] };
const SONGS = {
  menu: { bpm: 80, sc: 'major', lead: 'flute', drum: 0, arp: 'harp', A: [[1, 4, 6, 5], "3 - - 2 1 - 5, - 6, - 1 - 4 - - 3 3 - 1 - 6, - - - 2 - - 3 5, - - -"], B: [[4, 5, 3, 6], "4 - 6 - 1' - - 6 5 - 7 - 2' - - 7 7 - 5 - 3 - - 5 6 - - - 3 - - ."] },
  forest: { bpm: 98, sc: 'major', lead: 'flute', drum: 1, arp: 'harp', A: [[1, 5, 6, 4], "3 - 4 5 - - 3 1 2 - 3 4 5 - 2 - 3 - 2 1 6, - 1 - 1 - 6, 1 4 - 3 2"], B: [[4, 1, 2, 5], "6 - 5 4 6 - 1' - 5 - 3 1 5 - - - 4 - 3 2 4 - 6 - 5 - 4 3 2 - - ."] },
  castle: { bpm: 86, sc: 'minor', lead: 'reed', drum: 1, arp: 'harp', A: [[1, 6, 4, 5], "1 - 2 3 5 - 3 - 1 - 3 - 6 - 5 3 4 - 5 6 4 - 1 - 2 - 3 4 2 - 7, -"], B: [[3, 7, 6, 5], "5 - 3 5 7 - 5 - 4 - 2 4 7, - 2 - 3 - 1 3 6 - 5 4 5 - 4 2 5 - - ."] },
  snow: { bpm: 78, sc: 'major', lead: 'bell', drum: 0, arp: 'bell', A: [[1, 3, 4, 1], "5 - - 3 1' - 7 - 7 - 5 - 3 - - . 6 - - 4 1' - 6 - 5 - - - 3 - - ."], B: [[6, 3, 4, 5], "1' - 7 6 3 - - - 5 - 3 5 7 - - - 6 - 5 4 1 - 4 - 2 - 4 - 5 - - ."] },
  fire: { bpm: 122, sc: 'phryg', lead: 'reed', drum: 2, arp: 'pluck', A: [[1, 1, 2, 1], "1 . 1 2 3 - 2 1 5 - 4 3 1 - - . 2 . 2 4 6 - 4 2 1 - 2 . 5, - 1 -"], B: [[6, 7, 1, 2], "6 - 5 6 1' - 6 - 7 - 6 5 4 - 2 - 3 - 2 1 5 - 3 - 4 - 2 - 6 - 2 -"] },
  swamp: { bpm: 90, sc: 'dorian', lead: 'reed', drum: 1, arp: 'pluck', A: [[1, 4, 1, 7], "1 . 3 4 5 - - 4 6 - 4 . 1 - - . 5 . 3 2 1 - 3 - 2 - 4 - 7, - - ."], B: [[3, 4, 1, 5], "3 - 5 - 7 - 5 - 6 - 5 4 1' - - - 5 - 4 3 1 - - - 2 - 4 - 5 - - ."] },
  mine: { bpm: 106, sc: 'minor', lead: 'bell', drum: 1, arp: 'pluck', A: [[1, 3, 7, 4], "1 3 5 - 1' - 5 - 7 - 5 3 5 - - - 4 - 2 4 7 - 4 - 6 - 4 - 1 - - ."], B: [[6, 7, 1, 5], "6 - 1' - 3' - 1' - 2' - 7 - 4 - - - 3 - 5 - 1' - - - 7 - 5 - 2 - - ."] },
  desert: { bpm: 102, sc: 'desert', lead: 'reed', drum: 1, arp: 'harp', A: [[1, 2, 1, 7], "1 - 2 3 1 - - 2 4 3 2 - 6 - 4 - 5 - 4 3 5 - 3 - 2 - 1 7, 2 - - ."], B: [[4, 1, 2, 1], "4 - 6 - 1' - 6 4 5 - 4 3 1 - - - 2 - 3 4 6 - 4 - 3 - 2 - 1 - - ."] },
  candy: { bpm: 126, sc: 'major', lead: 'pluck', drum: 1, arp: 'pluck', A: [[1, 6, 2, 5], "1 . 3 . 5 . 3 . 6 . 5 3 1 . 3 . 4 . 3 2 6 . 4 . 5 . 4 3 2 . . ."], B: [[4, 5, 3, 6], "6 . 1' . 4 . 6 . 7 . 5 . 2' . 7 . 5 . 3 5 7 . 5 . 1' - - . 6 . . ."] },
  boss: { bpm: 142, sc: 'harm', lead: 'brass', drum: 3, arp: 'pluck', A: [[1, 1, 6, 5], "1 1 . 1 3 - 2 1 5 - . 4 3 2 1 . 6 - 5 3 1 - 3 - 2 - 4 - 7, - 2 5"], B: [[4, 1, 6, 5], "4 - 6 - 1' - 6 4 3 - 5 - 1' - 5 3 6 - 5 4 3 - 1 - 7, 2 4 5 7 - - ."] },
};
const BIOME_SONG = ['forest', 'castle', 'snow', 'fire', 'swamp', 'mine', 'desert', 'candy', 'swamp', 'castle', 'forest', 'mine'];
// cum crește piesa: [partea, solist (1 normal, 2 cu octava de sus), tobe, arpegiu]
const FORM = [['A', 0, 0, 1], ['A', 1, 1, 1], ['A', 1, 1, 1], ['B', 1, 1, 1], ['A', 1, 1, 1], ['A', 0, 0, 1], ['B', 2, 0, 1], ['A', 1, 1, 1]];
for (const k in SONGS) for (const p of ['A', 'B']) { // notele devin [început, treaptă, durată]
  const L = SONGS[k][p], out = []; L[1].split(' ').forEach((s, i) => { if (s === '-') out.at(-1)[2]++; else if (s !== '.') out.push([i, +s[0] - 1 + (s[1] === "'" ? 7 : s[1] === ',' ? -7 : 0), 1]); }); L[1] = out;
}
let MX = null;
function mixer(ac) { // volum, ecou de sală și un limitator, ca să nu pârâie pe difuzorul telefonului
  const out = ac.createGain(), lim = ac.createDynamicsCompressor(), song = ac.createGain(), wet = ac.createGain(), rev = ac.createConvolver(), n = ac.sampleRate * 1.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate), z = ac.createBuffer(1, ac.sampleRate / 2 | 0, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += (Math.random() * 2 - 1 - y) * .35; d[i] = y * (1 - i / n) ** 3; } } const d = z.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  rev.buffer = b; wet.gain.value = .5; out.gain.value = .85; lim.threshold.value = -14; lim.ratio.value = 6; song.connect(out); wet.connect(rev).connect(out); out.connect(lim).connect(ac.destination); return { ac, out, song, wet, noise: z, id: null, step: 0, next: 0, sw: 0 };
}
function note(m, kind, f, at, dur, v) {
  const { ac } = m, g = ac.createGain(), end = { harp: 1.1, bell: 1.6, pluck: .32 }[kind] ?? dur, P = { flute: [['sine', 1, 1], ['triangle', 2, .18]], reed: [['square', 1, .42], ['triangle', 1, .5]], brass: [['sawtooth', 1, .5], ['sawtooth', 1.006, .4]], harp: [['triangle', 1, 1], ['sine', 2, .25]], bell: [['sine', 1, .9], ['sine', 2.76, .22], ['sine', 2, .25]], pluck: [['triangle', 1, .9], ['square', 1, .16]], bass: [['triangle', 1, 1], ['sine', 2, .35]], pad: [['triangle', 1, .6], ['triangle', 1.004, .6]] }[kind];
  let to = g; if (['reed', 'brass', 'pad'].includes(kind)) { to = ac.createBiquadFilter(); to.type = 'lowpass'; to.frequency.value = kind === 'pad' ? 900 : kind === 'brass' ? 2000 : 1700; to.connect(g); }
  const a = kind === 'pad' ? dur * .3 : { flute: .05, reed: .03, brass: .02 }[kind] ?? .006; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a);
  if (['harp', 'bell', 'pluck'].includes(kind)) g.gain.exponentialRampToValueAtTime(.0005, at + end); else { g.gain.setValueAtTime(v, Math.max(at + a, at + dur * .75)); g.gain.linearRampToValueAtTime(.0001, at + end + .06); }
  g.connect(m.song); if (kind !== 'bass') { const w = ac.createGain(); w.gain.value = kind === 'pluck' ? .35 : .8; g.connect(w).connect(m.wet); }
  for (const [type, k, q] of P) { const o = ac.createOscillator(), h = ac.createGain(); o.type = type; o.frequency.value = f * k; h.gain.value = q; if (kind === 'flute' && dur > .45) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * k * .006, at + .4); l.connect(lg).connect(o.frequency); l.start(at); l.stop(at + end + .1); } o.connect(h).connect(to); o.start(at); o.stop(at + end + .1); }
}
function drum(m, k, at, v) {
  const { ac } = m, g = ac.createGain(); g.connect(m.song); g.gain.setValueAtTime(v, at);
  if (k === 'kick') { const o = ac.createOscillator(); o.frequency.setValueAtTime(170, at); o.frequency.exponentialRampToValueAtTime(48, at + .12); g.gain.exponentialRampToValueAtTime(.001, at + .2); o.connect(g); o.start(at); o.stop(at + .22); return; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), d = k === 'snare' ? .14 : .045; s.buffer = m.noise; f.type = k === 'snare' ? 'bandpass' : 'highpass'; f.frequency.value = k === 'snare' ? 1900 : 7000; g.gain.exponentialRampToValueAtTime(.001, at + d); s.connect(f).connect(g); s.start(at, Math.random() * .3); s.stop(at + d + .02);
}
function playStep(m, S, root, i, at) { // o optime din piesă
  const e = 30 / S.bpm, [part, solo, dr, ar] = FORM[(i / 32 | 0) % FORM.length], [prog, mel] = S[part], q = i % 32, bar = q / 8 | 0, b = q % 8, sc = SC[S.sc], hz = d => root * 2 ** ((sc[(d % 7 + 7) % 7] + 12 * Math.floor(d / 7)) / 12), ch = prog[bar] - 1, low = ch > 3 ? ch - 7 : ch;
  if (b === 0) for (const k of [0, 2, 4]) note(m, 'pad', hz(low + k), at, e * 8, .05);
  const B = S.drum > 1 ? [0, 2, 3, 4, 6, 7] : S.drum ? [0, 3, 4, 6] : [0, 4]; if (B.includes(b)) note(m, 'bass', hz(low + (b === 6 ? 4 : 0)) / 2, at, e * (S.drum ? .85 : 3.4), .2);
  if (ar) { const A = [0, 2, 4, 7, 4, 2, 4, 2]; if (S.drum || b % 2 === 0) note(m, S.arp, hz(low + A[b]), at, e, solo ? .06 : .1); }
  if (solo) for (const n of mel) if (n[0] === q) note(m, S.lead, hz(n[1] + (solo > 1 ? 7 : 0)) * (S.lead === 'brass' ? 1 : 2), at, e * n[2] * .95, (S.lead === 'brass' || S.lead === 'reed' ? .11 : .15) * (solo > 1 ? .7 : 1));
  if (dr && S.drum) { if (b === 0 || b === 4 && S.drum > 1 || b === 3 && S.drum === 3 || b === 5 && S.drum === 1) drum(m, 'kick', at, .3); if (b === (S.drum > 1 ? 2 : 4) || b === 6 && S.drum > 1) drum(m, 'snare', at, S.drum > 1 ? .16 : .09); drum(m, 'hat', at, b % 2 ? .035 : .055); if (S.drum === 3) drum(m, 'hat', at + e / 2, .03); }
}
// ce piesă trebuie acum: meniul, lumea hărții sau căpetenia; la sfârșit de hartă, liniște
function music() {
  if (!AC || AC.state !== 'running') return; const m = MX ??= mixer(AC), t = AC.currentTime, on = save.music && !save.mute, r = G ? G.m.root : 196;
  const name = !on || mode === 'over' ? null : mode === 'menu' || !G ? 'menu' : G.boss ? 'boss' : BIOME_SONG[(G.m.b ?? G.mi) % 12], id = name && name + '|' + (name === 'menu' ? 0 : G.mi);
  if (id !== m.id) { m.id = id; m.sw = t + .35; m.song.gain.cancelScheduledValues(t); m.song.gain.setTargetAtTime(0, t, .09); m.next = 0; m.step = 0; }
  if (!name || t < m.sw) return; if (!m.next) { m.song.gain.cancelScheduledValues(t); m.song.gain.setTargetAtTime(1, t, .02); m.next = t + .05; } if (m.next < t - .3) m.next = t + .05;
  m.out.gain.setTargetAtTime(mode === 'pause' || mode === 'wait' ? .3 : .85, t, .15); let root = name === 'menu' ? 196 : r; while (root < 165) root *= 2; while (root > 330) root /= 2;
  while (m.next < t + .22) { playStep(m, SONGS[name], root, m.step++, m.next); m.next += 30 / SONGS[name].bpm; }
}
