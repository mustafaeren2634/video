// Renders brand.html into banner.jpg and avatar.jpg
import { chromium } from 'playwright';
import path from 'path'; import fs from 'fs';
const dir = path.dirname(new URL(import.meta.url).pathname);
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', e => console.error('PAGEERROR', e.message));
await p.goto('file://' + path.join(dir, 'brand.html')); await p.evaluate(() => window.ready);
for (const id of ['banner', 'avatar']) {
  const data = await p.evaluate(i => document.getElementById(i).toDataURL('image/jpeg', 0.93), id);
  fs.writeFileSync(path.join(dir, id + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
}
await b.close();
