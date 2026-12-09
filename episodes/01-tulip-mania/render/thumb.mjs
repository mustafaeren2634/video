import { chromium } from 'playwright';
import path from 'path'; import fs from 'fs';
const dir = path.dirname(new URL(import.meta.url).pathname);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.on('pageerror', e => console.error('PAGEERROR', e.message));
await p.goto('file://' + path.join(dir, 'thumbnail.html')); await p.evaluate(() => window.ready);
const data = await p.evaluate(() => document.getElementById('c').toDataURL('image/png'));
fs.writeFileSync(path.join(dir, '..', 'thumbnail-1920.png'), Buffer.from(data.split(',')[1], 'base64'));
await b.close();
