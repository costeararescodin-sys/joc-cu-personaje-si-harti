// Face arhiva pentru itch.io: node app/itch.mjs <fișier.zip>. Are nevoie de comanda zip.
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import './build.mjs';
const h = readFileSync('www/index.html', 'utf8'), n = h.replace('<script src="capacitor.js">', () => `<script>window.FEEDBACK = 'https://rares2110.itch.io/emberwild'</script><script src="capacitor.js">`);
if (n === h) throw new Error('Page not changed'); writeFileSync('www/index.html', n);
const out = resolve(process.argv[2] || 'emberwild-itch.zip'); rmSync(out, { force: true });
execFileSync('zip', ['-qrX', out, '.'], { cwd: 'www' }); console.log(out);
