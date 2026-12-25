// Face dosarul docs: același joc ca în aplicație, dar instalabil din browser pe telefon (GitHub Pages).
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import './build.mjs';
rmSync('docs', { recursive: true, force: true }); cpSync('www', 'docs', { recursive: true }); cpSync('app/icons', 'docs/icons', { recursive: true });
writeFileSync('docs/.nojekyll', '');
writeFileSync('docs/manifest.webmanifest', JSON.stringify({ name: 'Emberwild', short_name: 'Emberwild', id: './', start_url: './', scope: './', display: 'standalone', display_override: ['fullscreen', 'standalone'], background_color: '#184a4c', theme_color: '#184a4c', icons: [192, 512].map(n => ({ src: `icons/${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' })) }, null, 2));
const h = readFileSync('docs/index.html', 'utf8'), out = h.replace('</head>', () => `<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icons/180.png"><link rel="icon" href="icons/192.png"><meta name="theme-color" content="#184a4c"><meta name="robots" content="noindex"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Emberwild"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"></head>`).replace('</body>', () => `<script>navigator.serviceWorker?.register('sw.js').catch(() => { });navigator.storage?.persist?.().catch(() => { });</script></body>`);
if (out.length < h.length + 500) throw new Error('Page not changed'); writeFileSync('docs/index.html', out);
const files = readdirSync('docs', { recursive: true, withFileTypes: true }).filter(f => f.isFile() && !f.name.startsWith('.')).map(f => `${f.parentPath}/${f.name}`.slice(5)).sort();
const v = createHash('sha256'); for (const f of files) v.update(f).update(readFileSync('docs/' + f));
writeFileSync('docs/sw.js', `// Ține tot jocul pe telefon, ca să meargă fără internet. Versiunea nouă se ia în fundal și apare la următoarea pornire.
const NAME = 'emberwild-${v.digest('hex').slice(0, 12)}', FILES = ${JSON.stringify(['./', ...files])};
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('emberwild-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET') e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
`);
