// Pornirea aplicației de iPhone. iOS poate șterge localStorage când rămâne fără spațiu,
// așa că progresul se ține și în memoria aplicației (Preferences) și se pune la loc înainte de joc.
(async () => {
  const KEY = 'taramul-zmeilor', P = window.capacitorPreferences?.Preferences;
  try { const { value } = await Promise.race([P.get({ key: KEY }), new Promise(r => setTimeout(r, 2000, {}))]); if (value) localStorage.setItem(KEY, value); } catch { }
  window.onSave = json => { P?.set({ key: KEY, value: json }).catch(() => { }); };
  for (const src of ['art.js', 'world.js', 'net.js', 'game.js']) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  // fără online: butonul pornește direct jocul în doi pe același ecran
  const b = $('bfriends'); b.textContent = 'Two players'; b.onclick = () => { wake(); save.duo = true; pickP = 1; store(); drawMenu(); center(); };
  store();
})();
