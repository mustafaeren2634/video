// Usage: node render.mjs preview t1,t2,...   |   node render.mjs video startFrame endFrame out.mp4
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const [mode, a, b, out] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => { console.error('PAGEERROR', e.message); });
page.on('console', m => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
await page.goto('file://' + path.join(dir, 'index.html'));
await page.evaluate(() => window.ready);
if (mode === 'preview') {
  fs.mkdirSync(path.join(dir, 'preview'), { recursive: true });
  for (const ts of a.split(',')) {
    const data = await page.evaluate(T => window.renderAt(T, 0.85), parseFloat(ts));
    fs.writeFileSync(path.join(dir, 'preview', `f_${ts}.jpg`), Buffer.from(data.split(',')[1], 'base64'));
  }
} else {
  const FPS = 30, s = parseInt(a), e = parseInt(b);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = s; f < e; f++) {
    const data = await page.evaluate(T => window.renderAt(T, 0.92), f / FPS);
    const buf = Buffer.from(data.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - s) % 600 === 0) console.log(`[${out}] frame ${f}/${e} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log(`[${out}] done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
await browser.close();
