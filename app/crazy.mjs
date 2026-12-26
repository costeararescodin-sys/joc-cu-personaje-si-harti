// Versiunea pentru CrazyGames, într-un singur fișier: node app/crazy.mjs <dosar> [--ads]
// Fără --ads: pentru Basic Launch (testul lor nu permite reclame). Cu --ads: pentru Full Launch.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import './build.mjs';
const read = f => readFileSync(f, 'utf8'), out = resolve(process.argv[2] || 'www-crazy'), ads = process.argv.includes('--ads');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error('Not found exactly once: ' + a); return s.replace(a, () => b); };
const safe = f => { const s = read(f); if (/<\/script/i.test(s)) throw new Error('</script in ' + f); return s; };
const fonts = read('www/fonts.css').replace(/url\((fonts\/[^)]+)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync('www/' + f).toString('base64')})`);
const css = `${fonts}${read('www/app.css')}
#loading{position:fixed;inset:0;z-index:90;display:grid;place-items:center;background:#1d4a52;color:#fff3df;font:700 34px "Grenze Gotisch",serif}
#adwait{position:fixed;inset:0;z-index:95;background:#14090f}#adwait[hidden],#tip[hidden]{display:none}
#tip{position:fixed;left:50%;bottom:17%;transform:translateX(-50%);z-index:6;width:max-content;max-width:min(88vw,460px);padding:10px 16px;border-radius:10px;background:rgba(30,12,24,.86);color:#fff3df;font:700 18px/1.3 "Alegreya Sans",sans-serif;text-align:center;pointer-events:none}
@media(orientation:portrait){#tip{bottom:auto;top:41%}}`;
let h = read('www/index.html');
h = swap(h, '<link rel="stylesheet" href="fonts.css">', '<!-- Fonts: Alegreya Sans, Grenze Gotisch (SIL Open Font License 1.1) --><script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>');
h = swap(h, '<link rel="stylesheet" href="app.css">', `<style>${css}</style>`);
h = swap(h, '<script src="capacitor.js"></script><script src="preferences.js"></script><script src="app.js"></script>',
  '<div id="loading">Emberwild</div><div id="adwait" hidden></div><div id="tip" hidden></div>\n' + ['art', 'world', 'music', 'net', 'bag', 'real', 'model', 'light', 'game'].map(f => `<script type="text/game">${safe(`www/${f}.js`)}</script>`).join('\n') + `\n<script>window.ADS = ${ads};\n${safe('app/crazy.js')}</script>`);
mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'index.html'), h); console.log(join(out, 'index.html'), Math.round(h.length / 1024) + ' KB', ads ? 'with ads' : 'no ads');
