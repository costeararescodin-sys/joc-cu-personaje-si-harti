// Face din pagina web dosarul www pentru aplicația de iPhone: totul local, fără internet și fără jocul online.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('Not found exactly once in index.html: ' + a); return s.replace(a, () => b); };
rmSync('www', { recursive: true, force: true }); mkdirSync('www/fonts', { recursive: true });
for (const f of ['art.js', 'world.js', 'music.js', 'net.js', 'bag.js', 'real.js', 'model.js', 'light.js', 'game.js']) cpSync(f, 'www/' + f);
for (const f of ['app.js', 'app.css']) cpSync('app/' + f, 'www/' + f);
cpSync('node_modules/@capacitor/core/dist/capacitor.js', 'www/capacitor.js'); cpSync('node_modules/@capacitor/preferences/dist/plugin.js', 'www/preferences.js');
let css = '';
for (const [dir, name, ws] of [['alegreya-sans', 'Alegreya Sans', [500, 700, 800]], ['grenze-gotisch', 'Grenze Gotisch', [700]]]) {
  cpSync(`node_modules/@fontsource/${dir}/LICENSE`, `www/fonts/${dir}-LICENSE.txt`);
  for (const w of ws) { const f = `${dir}-latin-${w}-normal.woff2`; cpSync(`node_modules/@fontsource/${dir}/files/${f}`, 'www/fonts/' + f); css += `@font-face{font-family:"${name}";font-weight:${w};src:url(fonts/${f}) format("woff2")}\n`; }
}
writeFileSync('www/fonts.css', css);
let h = readFileSync('index.html', 'utf8');
h = swap(h, h.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/)?.[0] ?? '(Google Fonts link)', '<link rel="stylesheet" href="fonts.css">');
h = swap(h, (h.match(/<meta name="claude:search"[^>]*>\n/)?.[0]) ?? '(claude:search)', '');
h = swap(h, 'content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"');
h = swap(h, '</style></head>', '</style><link rel="stylesheet" href="app.css"></head>');
h = swap(h, '<script src="art.js"></script><script src="world.js"></script><script src="music.js"></script><script src="net.js"></script><script src="bag.js"></script><script src="real.js"></script><script src="model.js"></script><script src="light.js"></script><script src="game.js"></script>', '<script src="capacitor.js"></script><script src="preferences.js"></script><script src="app.js"></script>');
if (/https?:\/\//.test(h)) throw new Error('The app page must not load anything from the internet');
writeFileSync('www/index.html', h);
