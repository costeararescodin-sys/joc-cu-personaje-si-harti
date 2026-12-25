// Pornirea pe CrazyGames: sistemul lor (SDK v3) pentru progres, sunet, evenimente și reclame.
// ADS e pus de app/crazy.mjs. Fără SDK (blocat, alt site) jocul merge la fel, cu progresul din browser.
(async () => {
  const KEY = 'taramul-zmeilor', sdk = window.CrazyGames?.SDK, call = f => { try { return f(); } catch { } };
  let ready = false; const mute = { site: false, ad: false }, outs = [];
  if (sdk) try { ready = await Promise.race([sdk.init().then(() => true), new Promise(r => setTimeout(r, 8000, false))]); } catch { }
  if (ready && sdk.environment === 'disabled') ready = false;
  const on = f => ready && call(() => { const r = f(sdk); r?.catch?.(() => { }); return r; });
  on(s => s.game.loadingStart());

  // tot sunetul trece printr-un singur buton: site-ul și reclamele îl pot opri oricând
  const level = () => outs.forEach(g => { g.gain.value = mute.site || mute.ad ? 0 : 1; }), Base = window.AudioContext || window.webkitAudioContext;
  if (Base) window.AudioContext = class extends Base { constructor(...a) { super(...a); const g = this.createGain(); g.connect(super.destination); Object.defineProperty(this, 'destination', { value: g }); outs.push(g); level(); } };
  const settings = s => { mute.site = !!(s?.muteAudio ?? call(() => sdk.game.settings.muteAudio)); level(); };
  if (ready) { settings(); on(s => s.game.addSettingsChangeListener(settings)); }

  // progresul: cel din contul CrazyGames are întâietate
  const cloud = on(s => s.data.getItem(KEY)); if (typeof cloud === 'string' && cloud) call(() => localStorage.setItem(KEY, cloud));
  const fresh = !cloud && !call(() => localStorage.getItem(KEY));
  window.onSave = json => on(s => s.data.setItem(KEY, json));

  // pauza pornită de schimbarea ferestrei nu se anunță ca oprire a jocului (regula lor); ascultăm înaintea jocului
  let away = false, live = false, busy = false;
  const left = () => { if (window.G_MODE?.() === 'play') away = true; };
  addEventListener('blur', left); document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });
  addEventListener('contextmenu', e => e.preventDefault());

  for (const t of document.querySelectorAll('script[type="text/game"]')) { const s = document.createElement('script'); s.textContent = t.textContent; document.body.append(s); }
  window.G_MODE = () => mode;
  const b = $('bfriends'); b.textContent = 'Two players'; b.onclick = () => { wake(); save.duo = true; pickP = 1; store(); drawMenu(); center(); };

  setInterval(() => { if (mode !== 'pause') away = false; const now = mode === 'play' || away; if (now !== live) { live = now; on(s => now ? s.game.gameplayStart() : s.game.gameplayStop()); } }, 100);
  const won = win; window.win = () => { const mi = G.mi, first = !save.done[mi]; won(); if (first && mi % 6 === 5) on(s => s.game.happytime()); }; // un moment mare: o lume terminată

  // reclamă doar între două hărți, după o victorie; dacă nu există, jocul merge mai departe
  const ad = next => {
    let done = false, seen = false; busy = true; document.activeElement?.blur(); $('adwait').hidden = false;
    const end = () => { mute.ad = false; level(); if (done) return; done = true; busy = false; $('adwait').hidden = true; next(); };
    setTimeout(() => { if (!seen) end(); }, 6000);
    try { sdk.ad.requestAd('midgame', { adStarted: () => { seen = true; mute.ad = true; level(); if (done) pause(); }, adFinished: end, adError: end }); } catch { end(); }
  };
  const start = begin; window.begin = (...a) => { if (busy) return; if (window.ADS && ready && mode === 'over' && G?.won) return ad(() => start(...a)); start(...a); };

  on(s => s.game.loadingStop()); $('loading').remove(); store();
  if (fresh) { // jucător nou: direct în prima hartă, cu comenzile pe ecran
    begin(0, 0); const t = $('tip'), x = G.p.x, y = G.p.y, touch = matchMedia('(pointer:coarse)').matches;
    t.textContent = touch ? 'Drag on the left side to move. Hold Attack to fight.' : 'Move with WASD or the arrow keys. Hold Space or click to attack.'; t.hidden = false;
    const n = setInterval(() => { if (!G || G.mi || G.t > 25 || (G.t > 5 && Math.hypot(G.p.x - x, G.p.y - y) > 150)) { t.hidden = true; clearInterval(n); } else t.style.visibility = mode === 'play' ? '' : 'hidden'; }, 200);
  }
})();
