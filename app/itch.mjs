// Face arhiva pentru itch.io: node app/itch.mjs <fișier.zip>. Are nevoie de comanda zip.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';
import './build.mjs';
const out = resolve(process.argv[2] || 'emberwild-itch.zip'); rmSync(out, { force: true });
execFileSync('zip', ['-qrX', out, '.'], { cwd: 'www' }); console.log(out);
