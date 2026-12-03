// =====================================================================
// SAHNELER · Bölüm 2 "Buhara"  (lt: sahne içi zaman, p: 0..1, T: global zaman)
// =====================================================================
const S = {};
const HANCI = { robe: '#4f6b45', hat: 'turban', turbanCol: '#e6d3a0', beard: '#f2efe8' };

// ---------- Bölüm 2'ye özel parçalar ----------
function stable(c, T, o = {}) {
  // kervansaray ahırı: kerpiç duvar, ahşap kirişler, saman, arkada kemerli kapı
  const lamps = o.lamps || [1, 1, 1];
  c.fillStyle = o.day ? '#8a6446' : '#3a2a26'; c.fillRect(-600, -600, W + 1200, H + 1200);
  // kerpiç tuğlalar
  ink(c, 3); c.globalAlpha = .22;
  for (let y = 300; y < 1500; y += 54) for (let x = -600 + (y / 54 % 2) * 55; x < W + 600; x += 110) c.strokeRect(x, y, 110, 54);
  c.globalAlpha = 1;
  // kemerli kapı (dışarısı)
  c.fillStyle = o.day ? '#f3b56a' : '#141236';
  c.beginPath(); c.moveTo(400, 1450); c.lineTo(400, 1020); c.quadraticCurveTo(540, 830, 680, 1020); c.lineTo(680, 1450); c.closePath(); c.fill(); ink(c, 5); c.stroke();
  if (!o.day) { c.save(); c.clip(); stars(c, 30, 61, 1450, .9); c.restore(); }
  // kirişler
  c.fillStyle = '#4a2f1d';
  for (const y of [420, 700]) { c.fillRect(-600, y, W + 1200, 46); ink(c, 4); c.strokeRect(-600, y, W + 1200, 46); }
  for (const x of [120, 960]) { c.fillRect(x - 26, 420, 52, 1100); c.strokeRect(x - 26, 420, 52, 1100); }
  // zemin + saman
  c.fillStyle = o.day ? '#a5825a' : '#4a3a2c'; c.fillRect(-600, 1450, W + 1200, 900); ink(c, 4); c.beginPath(); c.moveTo(-600, 1450); c.lineTo(W + 600, 1450); c.stroke();
  const r = rng(44); c.strokeStyle = o.day ? '#d9b46a' : '#8a7040'; c.lineWidth = 3;
  for (let i = 0; i < 140; i++) { const x = r() * (W + 600) - 300, y = 1470 + r() * 400, a = r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 30, y + Math.sin(a) * 8); c.stroke(); }
  // asılı fenerler
  [[260, 760], [540, 760], [820, 760]].forEach(([x, y], i) => {
    const on = lamps[i];
    c.save(); ink(c, 3); c.beginPath(); c.moveTo(x, 466); c.lineTo(x, y - 70); c.stroke(); c.restore();
    if (on > 0) { c.save(); c.globalAlpha = 1; lantern(c, x, y, 70, T + i); c.restore(); if (on < 1) darken(c, 0); }
    else { c.save(); ink(c, 3.5); c.fillStyle = '#2a2420'; c.fillRect(x - 17, y - 36, 34, 34); c.strokeRect(x - 17, y - 36, 34, 34); c.restore(); }
  });
}
function dustOutline(c, x, y, w, a = 1) {
  // sandığın durduğu yerde kalan toz izi
  c.save(); c.globalAlpha = a;
  c.fillStyle = 'rgba(30,20,14,.45)'; c.beginPath(); c.ellipse(x, y - 8, w * .56, w * .1, 0, 0, 7); c.fill();
  c.setLineDash([14, 10]); c.strokeStyle = 'rgba(240,210,160,.6)'; c.lineWidth = 4;
  c.beginPath(); c.rect(x - w / 2, y - w * .14, w, w * .14); c.stroke();
  c.restore();
}
function kalyan(c, x, y, h) {
  // Kalyan minaresi: yukarı doğru incelen tuğla gövde, desen kuşakları, kemerli fener katı
  const b = 70, tp = 46; ink(c, 4);
  c.fillStyle = '#c99a62';
  c.beginPath(); c.moveTo(x - b, y); c.lineTo(x - tp, y - h); c.lineTo(x + tp, y - h); c.lineTo(x + b, y); c.closePath(); c.fill(); c.stroke();
  c.save(); c.clip();
  for (let k = 0; k < 9; k++) {
    const yy = y - h * (k + .5) / 9;
    c.fillStyle = k % 3 === 1 ? '#3f86c4' : '#b0804c'; c.globalAlpha = k % 3 === 1 ? .9 : .5;
    c.fillRect(x - b, yy - 10, b * 2, 20);
    c.globalAlpha = .35; c.strokeStyle = '#5a3a1a'; c.lineWidth = 2;
    for (let j = -6; j <= 6; j++) { c.beginPath(); c.moveTo(x + j * 14, yy - 10); c.lineTo(x + j * 14 + 7, yy + 10); c.stroke(); }
  }
  c.restore(); ink(c, 4);
  // fener katı
  c.fillStyle = '#d8b07a'; c.fillRect(x - tp - 10, y - h - 90, (tp + 10) * 2, 90); c.strokeRect(x - tp - 10, y - h - 90, (tp + 10) * 2, 90);
  c.fillStyle = '#2a1f2a';
  for (let k = -2; k <= 2; k++) { const ax = x + k * 20; c.beginPath(); c.moveTo(ax - 7, y - h - 15); c.lineTo(ax - 7, y - h - 60); c.quadraticCurveTo(ax, y - h - 75, ax + 7, y - h - 60); c.lineTo(ax + 7, y - h - 15); c.closePath(); c.fill(); }
  c.fillStyle = '#c99a62'; c.beginPath(); c.moveTo(x - tp - 16, y - h - 90); c.lineTo(x + tp + 16, y - h - 90); c.lineTo(x + tp, y - h - 115); c.lineTo(x - tp, y - h - 115); c.closePath(); c.fill(); c.stroke();
}
function arkWall(c, x0, x1, y, h) {
  // Ark kalesi: eğimli duvar, yuvarlak burçlar
  ink(c, 4); c.fillStyle = '#b8895a';
  c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + 40, y - h); c.lineTo(x1 - 40, y - h); c.lineTo(x1, y); c.closePath(); c.fill(); c.stroke();
  for (let x = x0 + 60; x < x1 - 40; x += 150) {
    c.fillStyle = '#c4966a'; c.beginPath(); c.moveTo(x - 45, y); c.lineTo(x - 35, y - h - 30); c.quadraticCurveTo(x, y - h - 50, x + 35, y - h - 30); c.lineTo(x + 45, y); c.closePath(); c.fill(); c.stroke();
  }
  c.fillStyle = '#9a7048'; for (let x = x0 + 40; x < x1 - 40; x += 36) { c.fillRect(x, y - h - 18, 20, 18); c.strokeRect(x, y - h - 18, 20, 18); }
}
function toki(c, x, y, r) {
  // çarşı kubbesi (tuğla, tepede fener)
  ink(c, 4);
  c.fillStyle = '#c49464'; c.fillRect(x - r * 1.1, y - r * .6, r * 2.2, r * .6); c.strokeRect(x - r * 1.1, y - r * .6, r * 2.2, r * .6);
  c.fillStyle = '#d2a472'; c.beginPath(); c.arc(x, y - r * .6, r, Math.PI, 0); c.fill(); c.stroke();
  c.globalAlpha = .35; for (let k = 1; k < 4; k++) { c.beginPath(); c.arc(x, y - r * .6, r * k / 4, Math.PI, 0); c.stroke(); } c.globalAlpha = 1;
  c.fillStyle = '#c49464'; c.fillRect(x - r * .2, y - r * 1.75, r * .4, r * .25); c.strokeRect(x - r * .2, y - r * 1.75, r * .4, r * .25);
  c.fillStyle = '#2a1f2a'; c.beginPath(); c.moveTo(x - r * .4, y); c.lineTo(x - r * .4, y - r * .35); c.quadraticCurveTo(x, y - r * .6, x + r * .4, y - r * .35); c.lineTo(x + r * .4, y); c.closePath(); c.fill(); c.stroke();
}
function teapot(c, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); ink(c, s * .06);
  c.fillStyle = '#b8862e';
  c.beginPath(); c.ellipse(0, 0, s * .5, s * .38, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(s * .4, -s * .05); c.quadraticCurveTo(s * .8, -s * .1, s * .85, -s * .45); c.lineWidth = s * .1; c.stroke(); ink(c, s * .06);
  c.beginPath(); c.arc(-s * .55, 0, s * .2, -1.6, 1.6); c.stroke();
  c.fillStyle = '#d9a441'; c.beginPath(); c.ellipse(0, -s * .38, s * .2, s * .08, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -s * .48, s * .06, 0, 7); c.fill(); c.stroke();
  c.restore();
}
function zzz(c, x, y, s, t) {
  c.save(); c.font = `900 ${s}px ${FONT}`; c.textAlign = 'center'; c.lineWidth = s * .15; c.strokeStyle = '#140b1a'; c.fillStyle = '#fffaf0';
  for (let k = 0; k < 3; k++) { const ph = (t * .6 + k / 3) % 1; c.globalAlpha = Math.sin(ph * Math.PI); const zs = .6 + ph * .6; c.font = `900 ${s * zs}px ${FONT}`; c.strokeText('Z', x + ph * s * 1.2, y - ph * s * 2.2); c.fillText('Z', x + ph * s * 1.2, y - ph * s * 2.2); }
  c.restore();
}
function sepiaOn(c) { c.filter = 'sepia(0.85) saturate(0.8) contrast(1.05) brightness(0.95)'; }

// 1) Kanca: ahırda boş yer + toz izi → sandık geri gelir, ağır bir "güm"
S.hook = (c, lt, p, T, D) => {
  const cut = TL.cuts.hook - D.s;
  const swing = Math.sin(T * 2.2) * .18;
  c.save(); camera(c, lerp(1.85, 2.05, ease(p)), 560, 1400);
  stable(c, T, { lamps: [0, 1, 0] });
  if (lt < cut) {
    dustOutline(c, 560, 1560, 300);
    // sallanan fener ışığı boş yere düşer
    glow(c, 560 + swing * 400, 1450, 420, LAMP, .5);
  } else {
    const d = lt - cut, land = easeOut(clamp(d / .25));
    const heavyAt = TL.heavy - D.s;
    const sq = (lt > heavyAt && lt < heavyAt + .25) ? Math.sin((lt - heavyAt) / .25 * Math.PI) : 0;
    chest(c, 560, 1560 - (1 - land) * 140 + sq * 6, 300, { shy: 0 });
    if (lt > heavyAt) { // toz bulutu
      const k = clamp((lt - heavyAt) / .9); c.save(); c.globalAlpha = (1 - k) * .7; c.fillStyle = '#d9c09a';
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(560 + i * 60 * (1 + k), 1560 - 20 - k * 30, 30 + k * 40, 0, 7); c.fill(); } c.restore();
    }
  }
  c.restore();
  darken(c, .25);
};

// 2) Buhara: Kalyan minaresi, Ark, gün batımında giren kervan
S.buhara = (c, lt, p, T, D) => {
  const k = ease(p);
  c.save(); camera(c, lerp(1.0, 1.12, k), lerp(480, 600, k), 1000);
  c.fillStyle = vgrad(c, -200, 1500, [[0, '#2f2a62'], [.4, '#b8607a'], [.7, '#f39a52'], [1, '#ffd08a']]); c.fillRect(-600, -600, W + 1200, H + 1200);
  glow(c, 760, 1150, 600, '#ffb070', .7);
  c.beginPath(); c.arc(760, 1180, 100, 0, 7); c.fillStyle = '#ffe2a8'; c.fill();
  arkWall(c, -300, 360, 1330, 260);
  kalyan(c, 600, 1330, 760);
  dome(c, 860, 1230, 120);
  c.fillStyle = '#c99a62'; c.fillRect(700, 1230, 340, 100); ink(c, 4); c.strokeRect(700, 1230, 340, 100);
  c.fillStyle = '#9a7048'; c.fillRect(-600, 1330, W + 1200, 900); c.beginPath(); c.moveTo(-600, 1330); c.lineTo(W + 600, 1330); c.stroke();
  // giren kervan
  for (let i = 0; i < 6; i++) {
    const x = lerp(1250, 350, clamp(lt / 2.3)) + i * 190, y = 1520 + i * 4;
    camel(c, x, y, 170, { face: -1, walk: T * 3 + i, col: '#b0805a', load: true });
    if (i % 2 === 0) egg(c, { ...(i === 0 ? BABA : GUARD), x: x - 130, y: y + 4, s: 66, walk: T * 4 + i, look: [-1, 0], face: -1 });
  }
  egg(c, { ...KEREM, x: lerp(1250, 350, clamp(lt / 2.3)) + 3 * 190 - 120, y: 1530, s: 56, walk: T * 5, look: [-1, -.3], face: -1, brows: 'up' });
  c.restore();
};

// 3) Hancı sandığı görür, çaydanlığı düşürür
S.hanci = (c, lt, p, T, D) => {
  const drop = TL.drop - D.s;
  const k = ease(p);
  c.save(); camera(c, lerp(2.0, 2.3, k), 500, 1240);
  stable(c, T, { day: false });
  const sh = lt > drop ? 1 : 0;
  egg(c, { ...HANCI, x: 420, y: 1560, s: 130, armL: sh ? .6 : 1.4, armR: .3, eyes: sh ? 'wide' : 'open', brows: sh ? 'up' : 'calm', mouth: sh ? 'o' : 'smile', look: [1, 0] });
  // çaydanlık: elinde → düşer
  if (lt < drop) teapot(c, 420 - 115, 1360, 60, 0);
  else { const d = lt - drop, y = Math.min(1540, 1360 + 900 * d * d); teapot(c, 420 - 115 - d * 40, y, 60, d * 5); if (y >= 1540) { c.save(); c.fillStyle = 'rgba(200,140,60,.6)'; c.beginPath(); c.ellipse(300, 1560, 90 * clamp((d - .45) * 3), 16, 0, 0, 7); c.fill(); c.restore(); } }
  chest(c, 760, 1560, 220, {});
  c.restore();
  if (lt > drop && lt < drop + .12) { c.save(); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, 0, W, H); c.restore(); }
};

// 4) Geri dönüş (1498): aynı sandıkla gelen kervan → sabah bomboş avlu (sepya)
S.flash = (c, lt, p, T, D) => {
  const half = TL.cuts.flash - D.s;
  c.save(); sepiaOn(c);
  if (lt < half) {
    camera(c, lerp(1.1, 1.25, ease(clamp(lt / half))), 540, 1250);
    c.fillStyle = vgrad(c, 0, H, [[0, '#0f0d22'], [1, '#2a2030']]); c.fillRect(-600, -600, W + 1200, H + 1200);
    stars(c, 80, 71, 1000, .7); moon(c, 820, 500, 60, .8);
    c.fillStyle = '#4a3a2c'; c.fillRect(-600, 1450, W + 1200, 900);
    for (let i = 0; i < 4; i++) camel(c, 120 + i * 260, 1500, 170, { face: -1, col: '#8a6a4a', load: true, walk: T * 2 + i });
    chest(c, 540, 1620, 200, {});
    egg(c, { robe: '#5a4a6a', hat: 'turban', x: 380, y: 1640, s: 90, look: [1, 0] });
    egg(c, { robe: '#4a5a6a', hat: 'turban', x: 720, y: 1640, s: 90, look: [-1, 0], face: -1 });
  } else {
    camera(c, lerp(1.25, 1.35, ease(clamp((lt - half) / (D.e - D.s - half)))), 540, 1250);
    c.fillStyle = vgrad(c, 0, H, [[0, '#8aa0c0'], [1, '#f0d0a0']]); c.fillRect(-600, -600, W + 1200, H + 1200);
    c.fillStyle = '#a58a6a'; c.fillRect(-600, 1450, W + 1200, 900); ink(c, 4); c.beginPath(); c.moveTo(-600, 1450); c.lineTo(W + 600, 1450); c.stroke();
    // geride kalan izler: ayak ve deve izleri, düşmüş bir sarık
    c.fillStyle = 'rgba(60,40,20,.5)'; const r = rng(5);
    for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(100 + r() * 880, 1480 + r() * 300, 14, 7, 0, 0, 7); c.fill(); }
    c.fillStyle = '#efe8da'; c.beginPath(); c.ellipse(560, 1660, 60, 28, .2, 0, 7); c.fill(); ink(c, 4); c.stroke();
    sandParticles(c, T, 50, 9, '#e7c9a0', .3, .5);
  }
  c.restore();
  // film titremesi + tarih damgası
  c.save(); c.fillStyle = `rgba(40,25,10,${.08 + .05 * Math.sin(T * 40)})`; c.fillRect(0, 0, W, H);
  c.globalAlpha = .9; c.font = `bold italic 72px ${SERIF}`; c.textAlign = 'center'; c.fillStyle = '#f2e0b8'; c.lineWidth = 8; c.strokeStyle = '#2a1a0c';
  c.strokeText('1498', W / 2, 420); c.fillText('1498', W / 2, 420); c.restore();
};

// 5) Demir Baba sandığı ahırın dibine koydurur, iki muhafız diker
S.guard = (c, lt, p, T, D) => {
  const k = ease(p);
  c.save(); camera(c, lerp(1.45, 1.6, k), 540, 1320);
  stable(c, T, {});
  chest(c, 540, 1560, 230, {});
  egg(c, { ...GUARD, x: 330, y: 1580, s: 100, armR: -.4, look: [1, 0] });
  egg(c, { ...GUARD, x: 750, y: 1580, s: 100, armL: -.4, look: [-1, 0], face: -1 });
  // mızraklar
  ink(c, 6); for (const x of [395, 685]) { c.beginPath(); c.moveTo(x, 1580); c.lineTo(x, 1250); c.stroke(); c.fillStyle = '#c9c9d4'; c.beginPath(); c.moveTo(x - 12, 1255); c.lineTo(x, 1215); c.lineTo(x + 12, 1255); c.closePath(); c.fill(); c.stroke(); }
  egg(c, { ...BABA, x: lerp(250, 280, k), y: 1640, s: 120, armR: 1.4, look: [1, 0], mouth: 'flat' });
  c.restore();
};

// 6) Fenerler birer birer söner
S.lights = (c, lt, p, T, D) => {
  const offs = TL.lampsOff.map(t => T < t);
  c.save(); camera(c, 1.35, 540, 1150);
  stable(c, T, { lamps: offs.map(o => o ? 1 : 0) });
  chest(c, 540, 1560, 230, {});
  const sleepy = clamp((lt - .6) / 1.5);
  egg(c, { ...GUARD, x: 330, y: 1580, s: 100, eyes: sleepy > .5 ? 'closed' : 'squint', look: [1, 0], lean: sleepy * .3 });
  egg(c, { ...GUARD, x: 750, y: 1580, s: 100, eyes: sleepy > .7 ? 'closed' : 'squint', look: [-1, 0], face: -1, lean: -sleepy * .3 });
  c.restore();
  const n = offs.filter(Boolean).length;
  darken(c, [0.55, .35, .2, .1][n] ?? .1);
  // sönme anında duman
  for (const t of TL.lampsOff) { const d = T - t; if (d > 0 && d < 1.2) { /* duman izi */ c.save(); c.globalAlpha = (1 - d / 1.2) * .5; c.strokeStyle = '#cfc7d8'; c.lineWidth = 6; const idx = TL.lampsOff.indexOf(t); const x = 540 + ([260, 540, 820][idx] - 540) * 1.35; c.beginPath(); c.moveTo(x, 960 - 120); c.bezierCurveTo(x + 30, 960 - 200 - d * 80, x - 30, 960 - 260 - d * 100, x + 10, 960 - 330 - d * 140); c.stroke(); c.restore(); } }
};

// 7) Sabah: muhafızlar uyuyor, sandık yok
S.morning = (c, lt, p, T, D) => {
  const gone = TL.gone - D.s;
  c.save(); camera(c, lt < gone ? 1.6 : lerp(1.6, 2.1, ease(clamp((lt - gone) / 1.2))), 540, lt < gone ? 1380 : 1450);
  stable(c, T, { day: true, lamps: [0, 0, 0] });
  glow(c, 540, 1100, 700, '#ffd08a', .5);
  dustOutline(c, 540, 1560, 230, lt < gone ? .6 : 1);
  // uyuyan muhafızlar (yere çökmüş)
  egg(c, { ...GUARD, x: 300, y: 1600, s: 100, eyes: 'closed', mouth: 'o', lean: .5, armL: .8, armR: .8 });
  egg(c, { ...GUARD, x: 790, y: 1600, s: 100, eyes: 'closed', mouth: 'flat', lean: -.5, armL: .8, armR: .8, face: -1 });
  zzz(c, 340, 1300, 54, T); zzz(c, 820, 1300, 54, T + .5);
  c.restore();
  if (lt > gone && lt < gone + .15) { c.save(); c.fillStyle = 'rgba(179,32,26,.18)'; c.fillRect(0, 0, W, H); c.restore(); }
};

// 8) Bütün gün Buhara'yı aradık: çarşı kubbeleri arasında koşan Kerem
S.search = (c, lt, p, T, D) => {
  const k = p;
  c.save(); camera(c, 1.2, lerp(300, 800, k), 1180);
  c.fillStyle = vgrad(c, 0, H, [[0, '#7fb6dd'], [.6, '#f2d39a'], [1, '#c49464']]); c.fillRect(-800, -600, W + 1600, H + 1200);
  glow(c, 200, 400, 500, '#fff2c0', .6);
  kalyan(c, 900, 1330, 560);
  for (let i = 0; i < 6; i++) toki(c, -200 + i * 300, 1360, 150);
  c.fillStyle = '#b48a5e'; c.fillRect(-800, 1360, W + 1600, 900); ink(c, 4); c.beginPath(); c.moveTo(-800, 1360); c.lineTo(W + 800, 1360); c.stroke();
  // tezgâhlar ve kalabalık
  const r = rng(12);
  for (let i = 0; i < 9; i++) {
    const x = -300 + i * 210; c.fillStyle = ['#a33b2c', '#3b6fb0', '#d9a441'][i % 3];
    c.beginPath(); c.moveTo(x - 80, 1430); c.lineTo(x + 80, 1430); c.lineTo(x + 60, 1470); c.lineTo(x - 60, 1470); c.closePath(); c.fill(); c.stroke();
    egg(c, { robe: ['#6a4a7a', '#4a6a5a', '#7a5a3a'][i % 3], hat: r() > .5 ? 'turban' : null, x: x + 40, y: 1600, s: 70, look: [r() - .5, 0] });
  }
  const kx = lerp(200, 900, k);
  egg(c, { ...KEREM, x: kx, y: 1700, s: 95, walk: T * 16, armL: -.6, armR: .9, lean: .4, brows: 'worried', mouth: 'open', look: [1, 0] });
  c.restore();
};

// 9) Akşam ahır: sandık yerinde! kilit sağlam
S.back = (c, lt, p, T, D) => {
  const cut = TL.cuts.back - D.s;
  c.save();
  if (lt < cut) {
    camera(c, lerp(1.3, 1.5, ease(clamp(lt / cut))), 540, 1300);
    stable(c, T, { lamps: [0, 1, 0] });
    egg(c, { ...KEREM, x: 540, y: 1448, s: 105, eyes: 'wide', mouth: 'o', brows: 'up', look: [0, 1] });
    chest(c, 540, 1560, 230, {});
    glow(c, 540, 1450, 380, LAMP, .5);
  } else {
    camera(c, lerp(2.4, 2.7, ease(clamp((lt - cut) / (D.e - D.s - cut)))), 540, 1080);
    c.fillStyle = '#0d0a14'; c.fillRect(-600, -600, W + 1200, H + 1200);
    chest(c, 540, 1500, 900, {});
    glow(c, 540, 1000, 500, LAMP, .5 * flick(T, .6));
    // "çizik yok" — kilidin etrafında tarayan ışık
    const sx = 540 + Math.sin((lt - cut) * 2.2) * 200;
    c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(sx - 60, 0, sx + 60, 0); g.addColorStop(0, 'rgba(255,230,160,0)'); g.addColorStop(.5, 'rgba(255,230,160,.35)'); g.addColorStop(1, 'rgba(255,230,160,0)'); c.fillStyle = g; c.fillRect(sx - 60, 800, 120, 400); c.restore();
  }
  c.restore();
  darken(c, .12);
};

// 10) İki muhafız kaldıramaz — biri içine bir şey koymuş
S.lift = (c, lt, p, T, D) => {
  const strain = .5 + .5 * Math.sin(T * 9);
  c.save(); camera(c, lerp(1.7, 1.95, ease(p)), 540, 1380);
  stable(c, T, { lamps: [1, 1, 0] });
  const jig = Math.sin(T * 40) * 2 * strain;
  chest(c, 540, 1560 + 0, 230, { shx: jig, rot: jig * .002 });
  egg(c, { ...GUARD, x: 360, y: 1585, s: 100, armR: 1.75, armL: 1.5, lean: .5, eyes: 'squint', brows: 'angry', mouth: 'open', look: [1, 0], sweat: strain });
  egg(c, { ...GUARD, x: 720, y: 1585, s: 100, armR: 1.5, armL: 1.75, lean: -.5, eyes: 'squint', brows: 'angry', mouth: 'open', look: [-1, 0], face: -1, sweat: 1 - strain });
  // efor çizgileri
  c.save(); ink(c, 5); c.globalAlpha = .7; for (const [x, s] of [[300, -1], [780, 1]]) for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + s * i * 14, 1260 - i * 22); c.lineTo(x + s * (i * 14 + 30), 1240 - i * 22); c.stroke(); } c.restore();
  const qa = prog(T, TL.koymus - .5, TL.koymus);
  if (qa > 0) { c.save(); c.globalAlpha = qa; c.font = `900 120px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 14; c.strokeStyle = '#140b1a'; c.strokeText('?', 540, 1300 + Math.sin(T * 4) * 8); c.fillStyle = LAMP; c.fillText('?', 540, 1300 + Math.sin(T * 4) * 8); c.restore(); }
  c.restore();
};

// 11) Yerde kırmızı çarpı ve tarih: 1524
S.floorx = (c, lt, p, T, D) => {
  const fc = TL.cuts.floorx - D.s;
  if (lt > fc) { // "Bu yılın tarihi." — Kerem'in yüzü
    const q = easeOut(clamp((lt - fc) / (D.e - D.s - fc)));
    c.save(); camera(c, lerp(1.6, 2.1, q), 540, 1215);
    c.fillStyle = '#0c0a18'; c.fillRect(-600, -600, W + 1200, H + 1200);
    egg(c, { ...KEREM, x: 540, y: 1500, s: 230, eyes: 'wide', brows: 'worried', mouth: 'o', look: [0, 1], sweat: q });
    c.restore();
    glow(c, 540, 1500, 900, '#ff5a3c', .45 * flick(T, .6));
    c.save(); const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(5,3,12,.75)'); g.addColorStop(.55, 'rgba(5,3,12,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.restore();
    return;
  }
  const k = ease(clamp(lt / fc));
  c.save(); camera(c, lerp(1.25, 1.5, k), 540, 960);
  // tozlu ahşap/toprak zemin, yukarıdan
  c.fillStyle = '#5a4532'; c.fillRect(-600, -600, W + 1200, H + 1200);
  const r = rng(91); c.strokeStyle = '#8a7040'; c.lineWidth = 3;
  for (let i = 0; i < 260; i++) { const x = r() * (W + 600) - 300, y = r() * H, a = r() * 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34); c.stroke(); }
  // sandığın kenarı (üstte)
  c.fillStyle = '#6b3f22'; c.fillRect(-100, 100, 1280, 240); ink(c, 5); c.strokeRect(-100, 100, 1280, 240);
  c.fillStyle = '#3b3b46'; c.fillRect(140, 100, 60, 240); c.strokeRect(140, 100, 60, 240); c.fillRect(880, 100, 60, 240); c.strokeRect(880, 100, 60, 240);
  // kazınmış çarpı
  const xa = clamp((T - TL.xdraw) / .35), xb = clamp((T - TL.xdraw - .35) / .35);
  const cx = 540, cy = 960, s = 230;
  c.save(); c.lineCap = 'round';
  for (const [a, x0, y0, x1, y1] of [[xa, cx - s, cy - s, cx + s, cy + s], [xb, cx + s, cy - s, cx - s, cy + s]]) {
    if (a <= 0) continue;
    const ex = lerp(x0, x1, a), ey = lerp(y0, y1, a);
    c.strokeStyle = '#3a0c0a'; c.lineWidth = 56; c.beginPath(); c.moveTo(x0, y0 + 6); c.lineTo(ex, ey + 6); c.stroke();
    c.strokeStyle = '#b3201a'; c.lineWidth = 44; c.beginPath(); c.moveTo(x0, y0); c.lineTo(ex, ey); c.stroke();
  }
  c.restore();
  // tarih
  const da = clamp((T - TL.datex) / .5);
  if (da > 0) {
    c.save(); c.globalAlpha = da; c.font = `bold italic 150px ${SERIF}`; c.textAlign = 'center';
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillText('1524', cx + 6, cy - 296); c.fillStyle = '#b3201a'; c.fillText('1524', cx, cy - 302); c.restore();
  }
  c.restore();
  glow(c, 300, 700, 600, LAMP, .35 * flick(T, .6));
  darken(c, .1);
};

// 12) Merv yolu: haritada kervan ilerler, üstünde yedinci çarpı belirir → döngü
S.road = (c, lt, p, T, D) => {
  const cut = TL.cuts.road - D.s;
  const xs = [1, 1, 1, 1, 1, 1];
  const A = CITIES[1], Bm = CITIES[2];
  const mk = ease(clamp(lt / 3.2));
  const mx = lerp(A.x, Bm.x, mk * .55), my = lerp(A.y, Bm.y, mk * .55);
  c.save(); c.fillStyle = '#1e1410'; c.fillRect(0, 0, W, H);
  if (lt < cut) camera(c, lerp(1.3, 1.6, ease(clamp(lt / cut))), lerp(700, mx, ease(clamp(lt / cut))), lerp(600, my, ease(clamp(lt / cut))));
  else camera(c, lerp(1.9, 2.6, ease(clamp((lt - cut) / 2.5))), mx, my);
  drawMap(c, T, { xs, dates: 1 });
  c.save(); c.fillStyle = LAMP; ink(c, 4); c.beginPath(); c.arc(mx, my, 16, 0, 7); c.fill(); c.stroke(); c.restore();
  // yedinci çarpı (bizim)
  const a7 = clamp((T - TL.ourx) / .3), b7 = clamp((T - TL.ourx - .3) / .3);
  if (a7 > 0) {
    const s = 46; c.save(); c.strokeStyle = '#b3201a'; c.lineCap = 'round'; c.lineWidth = 14;
    c.beginPath(); c.moveTo(mx - s, my - s); c.lineTo(mx - s + 2 * s * a7, my - s + 2 * s * a7); c.stroke();
    if (b7 > 0) { c.beginPath(); c.moveTo(mx + s, my - s); c.lineTo(mx + s - 2 * s * b7, my - s + 2 * s * b7); c.stroke(); }
    c.fillStyle = '#b3201a'; c.font = `italic bold 30px ${SERIF}`; c.textAlign = 'center'; c.globalAlpha = b7; c.fillText('1524', mx + 100, my + 10);
    c.restore();
  }
  c.restore();
  if (T > TL.ourx + .3 && T < TL.ourx + .45) { c.save(); c.fillStyle = 'rgba(179,32,26,.22)'; c.fillRect(0, 0, W, H); c.restore(); }
  darken(c, .1 + .45 * prog(T, TL.total - 2.2, TL.total - 1.0));
};
