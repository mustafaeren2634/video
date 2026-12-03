// Kullanım:
//   node render.js stills 2 9 13 ...        -> build/stills/t_<sn>.png (kontrol kareleri)
//   node render.js video [start] [end] [out] -> kareleri ffmpeg'e akıtır (sessiz mp4)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const HERE = __dirname;
const TL = JSON.parse(fs.readFileSync(path.join(HERE, 'build', 'timeline.json'), 'utf8'));

async function open() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto('file://' + path.join(HERE, 'render.html'));
  await page.evaluate(tl => { window.TL = tl; }, TL);
  await page.evaluate(() => document.fonts.ready);
  return { browser, page };
}

async function frameJpeg(page, t) {
  const b64 = await page.evaluate(t => { window.renderFrame(t); return document.getElementById('c').toDataURL('image/jpeg', 0.93).split(',')[1]; }, t);
  return Buffer.from(b64, 'base64');
}

(async () => {
  const mode = process.argv[2];
  const { browser, page } = await open();
  if (mode === 'stills') {
    const dir = path.join(HERE, 'build', 'stills'); fs.mkdirSync(dir, { recursive: true });
    for (const a of process.argv.slice(3)) {
      const t = parseFloat(a);
      await page.evaluate(t => window.renderFrame(t), t);
      await page.locator('#c').screenshot({ path: path.join(dir, `t_${t.toFixed(2)}.png`) });
    }
  } else if (mode === 'video') {
    const fps = TL.fps;
    const start = parseInt(process.argv[3] ?? '0'), end = parseInt(process.argv[4] ?? String(Math.round(TL.total * fps)));
    const out = process.argv[5] ?? path.join(HERE, 'build', 'video_silent.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const t0 = Date.now();
    for (let f = start; f < end; f++) {
      const buf = await frameJpeg(page, f / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if ((f - start) % 150 === 0) console.log(`kare ${f}/${end}  ${((Date.now() - t0) / 1000).toFixed(0)} sn`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('bitti', out, ((Date.now() - t0) / 1000).toFixed(0), 'sn');
  }
  await browser.close();
})();
