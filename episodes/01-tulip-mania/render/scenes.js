// Scene drawing. Each scene gets (ctx, t) with t = seconds relative to that scene's audio start.
// Scenes draw in "world" coordinates (1920x1080); a per-scene camera (CAMS) zooms/pans over them.
// text() is drawn in screen space while the camera is on, unless { world: true }.
const SCENES = {};

// ---------- S1: HOOK ----------
SCENES.s1 = function (ctx, t) {
  const q = CUES.s1;
  const intro = t < q.welcome;
  if (intro) {
    // sunny Amsterdam street
    sky(ctx); sun(ctx, 1700, 160, 58); clouds(ctx, t, 90, 5, 2);
    canalStreet(ctx, 720, 1.15, 3);
    cobbles(ctx, 720, 420);
    crowd(ctx, t, { y: 800, n: 10, s: 0.5, mode: 'walk', dim: 0.45, seed: 11 });
    // glowing bulb in the center
    const bulbX = t < q.house ? 960 : lerp(960, 700, easeInOut(prog(t, q.house, 0.8)));
    halo(ctx, bulbX, 520, 330, 'rgba(255,248,225,0.9)');
    bulb(ctx, bulbX, 520, 1.6, 0.7 + 0.3 * Math.sin(t * 2));
    if (t > q.house) {
      const p = easeBack(prog(t, q.house + 0.4, 0.5));
      text(ctx, '=', 960, 520, { size: 160, font: FONT_BIG, alpha: clamp(p), color: C.gold, world: true });
      ctx.save(); ctx.globalAlpha = clamp(p);
      halo(ctx, 1230, 520, 300, 'rgba(255,248,225,0.9)');
      house(ctx, 1230, 640, 1.2 * (0.6 + 0.4 * p), '#E0A458', true); ctx.restore();
    }
    // YOU walking in from left, stops and stares
    const walkT = clamp((t + 1) / 2.2);
    const yx = lerp(-80, 330, easeOut(walkT));
    stick(ctx, { x: yx, y: 900, s: 1.3, t, walk: walkT < 1 ? t * 9 : null, scarf: true, arms: walkT < 1 ? null : POSE.think, mouth: t > q.buy ? 'o' : 'flat' });
    // neighbor with money bag
    if (t > q.neighbor && t < q.y1636 + 0.5) {
      const a = win(t, q.neighbor, q.y1636 + 0.3);
      const hop = Math.abs(Math.sin(t * 6)) * 14;
      stick(ctx, { x: 1660, y: 900 - hop, s: 1.2, t, face: -1, hat: 'tall', prop: 'bag', arms: POSE.cheer, mouth: 'big', alpha: a, seed: 2, bob: 0, shirt: '#3E7CB1' });
      pop(ctx, t, q.wages, q.y1636, '+1 YEAR OF WAGES', 1640, 520, { size: 64, font: FONT_BIG, color: C.gold, letter: 3, world: true });
    }
    if (t > q.y1636) {
      pop(ctx, t, q.y1636, q.buy - 0.2, '1636', 960, 170, { size: 150, font: FONT_BIG, color: C.ink, letter: 10 });
      pop(ctx, t, q.amsterdam, q.buy - 0.2, 'AMSTERDAM', 960, 270, { size: 64, font: FONT_BIG, color: C.gold, letter: 14 });
    }
    if (t > q.buy) pop(ctx, t, q.buy, q.welcome - 0.3, 'Would YOU buy?', 960, 190, { size: 120, color: C.ink });
  } else {
    // channel ident
    const lt = t - q.welcome;
    sunburst(ctx, 960, 700, t);
    crowd(ctx, t, { y: 860, n: 12, s: 0.62, mode: 'cheer', dim: 0.35, seed: 31, gap: [560, 1360] });
    const a = easeOut(prog(lt, 0, 0.6));
    ctx.save(); ctx.globalAlpha = a;
    stick(ctx, { x: 960, y: 840, s: 1.25, t, scarf: true, arms: waveArm(t), mouth: 'smile' });
    tulip(ctx, 700, 850, 1.1, Math.sin(t * 1.5) * 0.05, true);
    coinStack(ctx, 1230, 850, 7, 30);
    text(ctx, 'IF IT WERE YOU', 960, 250, { size: 170, font: FONT_BIG, letter: 12, color: C.ink, scale: 0.9 + 0.1 * easeBack(prog(lt, 0, 0.6)) });
    ctx.restore();
    pop(ctx, t, q.stories, null, "history's biggest money stories", 960, 400, { size: 58, color: C.gold });
    pop(ctx, t, q.choices, null, 'You make the choices.', 640, 990, { size: 52 });
    pop(ctx, t, q.history, null, 'History tells you how it ends.', 1280, 990, { size: 52, color: C.gold });
  }
};

// ---------- S2: KNOW YOUR WORLD ----------
SCENES.s2 = function (ctx, t) {
  const q = CUES.s2;
  if (t < q.ships) {
    // parchment map on a wooden desk
    ctx.fillStyle = '#C49A6C'; ctx.fillRect(-400, -300, 2720, 1680);
    ctx.save(); ctx.strokeStyle = 'rgba(90,55,25,0.25)'; ctx.lineWidth = 4; for (let y = -280; y < 1380; y += 90) { ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(2320, y + 20); ctx.stroke(); } ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(60,30,10,0.35)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#F1E2BC'; roundRect(ctx, 200, 140, 1520, 800, 24); ctx.fill(); ctx.restore();
    ctx.save(); ctx.strokeStyle = '#9A7A50'; ctx.lineWidth = 6; roundRect(ctx, 200, 140, 1520, 800, 24); ctx.stroke();
    ctx.fillStyle = '#A9CFE0'; roundRect(ctx, 214, 154, 1492, 772, 18); ctx.fill();
    ctx.fillStyle = '#E6CF98';
    const blob = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i], pr = pts[i - 1]; ctx.quadraticCurveTo(pr[0], pr[1], (pr[0] + p[0]) / 2, (pr[1] + p[1]) / 2); } ctx.closePath(); ctx.fill(); };
    blob([[420, 300], [700, 240], [900, 300], [1150, 280], [1400, 360], [1600, 520], [1580, 760], [1350, 820], [1180, 720], [1000, 780], [820, 700], [650, 760], [470, 640], [430, 480]]);
    ctx.fillStyle = '#A9CFE0'; blob([[1000, 640], [1200, 620], [1330, 700], [1200, 760], [1040, 740]]);
    ctx.restore();
    text(ctx, 'N', 1620, 210, { size: 44, font: FONT_BIG, color: '#5A4428', shadow: false, world: true });
    const am = { x: 640, y: 380 }, ist = { x: 1440, y: 720 };
    const dot = (p, label, a) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.redDark; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore(); text(ctx, label, p.x, p.y + 48, { size: 40, font: FONT_BIG, color: '#3A2A18', alpha: a, letter: 3, world: true }); };
    dot(ist, 'CONSTANTINOPLE (OTTOMAN EMPIRE)', clamp(prog(t, q.ottoman - 0.2, 0.4)));
    dot(am, 'AMSTERDAM', clamp(prog(t, q.europe, 0.4)));
    if (t > q.ottoman) {
      const p = easeInOut(prog(t, q.ottoman + 0.2, 2.6));
      ctx.save(); ctx.strokeStyle = C.redDark; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
      ctx.beginPath();
      const cx = 1000, cy = 300;
      for (let i = 0; i <= 60 * p; i++) { const u = i / 60; const x = (1 - u) * (1 - u) * ist.x + 2 * (1 - u) * u * cx + u * u * am.x; const y = (1 - u) * (1 - u) * ist.y + 2 * (1 - u) * u * cy + u * u * am.y; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
      const u = p, x = (1 - u) * (1 - u) * ist.x + 2 * (1 - u) * u * cx + u * u * am.x, y = (1 - u) * (1 - u) * ist.y + 2 * (1 - u) * u * cy + u * u * am.y;
      tulip(ctx, x, y + 40, 0.45, Math.sin(t * 4) * 0.1, true);
    }
    pop(ctx, t, q.notDutch, q.europe + 1.2, "Tulips aren't Dutch.", 960, 95, { size: 74 });
    pop(ctx, t, q.europe + 0.2, null, 'Late 1500s', 1000, 250, { size: 56, color: '#5A2A18', shadow: false, font: FONT_SCRIPT, world: true });
    pop(ctx, t, q.booming, null, 'THE DUTCH REPUBLIC IS BOOMING', 960, 1000, { size: 66, font: FONT_BIG, color: C.gold, letter: 4 });
  } else if (t < q.want) {
    // bright harbour with ships and dock workers
    sky(ctx, '#86C5EC', '#FFF2D6'); sun(ctx, 260, 170, 60); clouds(ctx, t, 110, 4, 7, 20);
    ctx.fillStyle = '#5FA3C9'; ctx.fillRect(-400, 720, 2720, 500);
    canalStreet(ctx, 720, 0.55, 17, -300, 2220);
    ctx.fillStyle = '#5FA3C9'; ctx.fillRect(-400, 722, 2720, 500);
    waves(ctx, 760, t, 0.45);
    ship(ctx, 520, 790, 1.4, t); ship(ctx, 1150, 800, 1.1, t + 2); ship(ctx, 1600, 795, 0.9, t + 4);
    ctx.fillStyle = '#B8946A'; ctx.fillRect(-400, 930, 2720, 300);
    ctx.strokeStyle = 'rgba(80,50,20,0.35)'; ctx.lineWidth = 3; for (let x = -400; x < 2320; x += 70) { ctx.beginPath(); ctx.moveTo(x, 930); ctx.lineTo(x, 1080); ctx.stroke(); }
    crowd(ctx, t, { y: 1060, n: 9, s: 0.8, mode: 'walk', seed: 41, speed: 90 });
    pop(ctx, t, q.ships + 0.3, null, 'SPICES FROM ASIA', 960, 180, { size: 84, font: FONT_BIG, color: C.orange, letter: 6 });
    if (t > q.merchants) {
      for (let i = 0; i < 8; i++) {
        const cx = 200 + i * 220, cy = 980 - ((t - q.merchants) * 260 + i * 70) % 600;
        coin(ctx, cx, Math.max(400, cy), 26);
      }
      pop(ctx, t, q.merchants, null, 'Merchants get rich. Fast.', 960, 290, { size: 68 });
    }
  } else {
    // rich merchant's bright salon with a striped tulip in a vase
    interior(ctx, '#F6E4C2', 900, '#C99863');
    windowPane(ctx, 1520, 170, 260, 320);
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 14; ctx.strokeRect(260, 180, 340, 250);
    ctx.fillStyle = '#A8D1A0'; ctx.fillRect(267, 187, 326, 236);
    ctx.fillStyle = '#7BAF73'; ctx.beginPath(); ctx.moveTo(267, 380); ctx.quadraticCurveTo(400, 300, 593, 360); ctx.lineTo(593, 423); ctx.lineTo(267, 423); ctx.fill();
    ctx.fillStyle = '#FFD45E'; ctx.beginPath(); ctx.arc(520, 250, 26, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    crowd(ctx, t, { y: 880, n: 3, s: 0.9, mode: 'talk', dim: 0.35, seed: 51, x0: 40, x1: 560 });
    crowd(ctx, t, { y: 880, n: 2, s: 0.9, mode: 'talk', dim: 0.35, seed: 57, x0: 1480, x1: 1900 });
    ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(1170, 700, 160, 200); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1170, 700, 160, 200); ctx.restore();
    ctx.save(); ctx.fillStyle = '#2D5FA8'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1205, 700); ctx.quadraticCurveTo(1170, 620, 1215, 580); ctx.lineTo(1285, 580); ctx.quadraticCurveTo(1330, 620, 1295, 700); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    if (t > q.flames) halo(ctx, 1250, 470, 260, 'rgba(255,240,200,0.8)');
    tulip(ctx, 1250, 590, 1.35, Math.sin(t * 1.2) * 0.04, true);
    stick(ctx, { x: 820, y: 900, s: 1.35, t, hat: 'tall', arms: t < q.showoff ? POSE.idle : POSE.point, mouth: 'smile', seed: 4, shirt: '#8C5E58' });
    pop(ctx, t, q.want, q.perfect - 0.2, 'What do the rich want?', 960, 120, { size: 72 });
    pop(ctx, t, q.showoff, q.perfect - 0.2, 'Something to SHOW OFF.', 960, 205, { size: 72, color: C.gold });
    pop(ctx, t, q.rare, q.flames - 0.1, 'RARE.', 600, 160, { size: 116, font: FONT_BIG, color: C.ink });
    pop(ctx, t, q.beautiful, q.flames - 0.1, 'BEAUTIFUL.', 960, 160, { size: 116, font: FONT_BIG, color: C.petal });
    pop(ctx, t, q.newx, q.flames - 0.1, 'NEW.', 1320, 160, { size: 116, font: FONT_BIG, color: C.gold });
    pop(ctx, t, q.flames + 0.3, q.virus - 0.2, 'Petals streaked like flames', 560, 150, { size: 66, font: FONT_SCRIPT, color: C.ink });
    if (t > q.virus - 0.4 && t < q.rarity) {
      const a = win(t, q.virus - 0.4, q.rarity);
      ctx.save(); ctx.globalAlpha = a; virus(ctx, 1500, 330, 46, t); virus(ctx, 1560, 470, 28, t + 1); virus(ctx, 1420, 500, 22, t + 2); ctx.restore();
      pop(ctx, t, q.virus, q.rarity - 0.3, 'Cause: a VIRUS', 560, 150, { size: 84, font: FONT_BIG, color: C.green, letter: 4 });
      pop(ctx, t, q.sick, q.rarity - 0.3, 'The most beautiful flowers were sick.', 560, 240, { size: 50 });
    }
    if (t > q.rarity) {
      pop(ctx, t, q.rarity, null, 'RARITY', 560, 170, { size: 104, font: FONT_BIG, color: C.ink, letter: 6 });
      pop(ctx, t, q.prestige - 0.25, null, '+', 560, 260, { size: 80, font: FONT_BIG, color: C.gold });
      pop(ctx, t, q.prestige, null, 'PRESTIGE', 560, 350, { size: 104, font: FONT_BIG, color: C.gold, letter: 6 });
      pop(ctx, t, q.mix, null, '= a dangerous mix', 560, 450, { size: 66, color: C.red, font: FONT_SCRIPT });
    }
  }
};

// ---------- S3: JAN + THE WIND TRADE + DECISION 1 ----------
function tavernBg(ctx, t, backCrowd = true) {
  interior(ctx, '#F0D3A0', 920, '#B07C46');
  ctx.save(); ctx.strokeStyle = '#7A5230'; ctx.lineWidth = 26; for (let i = -1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 480 - 100, -40); ctx.lineTo(i * 480 + 60, 120); ctx.stroke(); } ctx.restore();
  windowPane(ctx, 860, 180, 200, 240, '#CDE8F5');
  lantern(ctx, 420, 200, t); lantern(ctx, 1500, 200, t, 1.1);
  if (backCrowd) crowd(ctx, t, { y: 800, n: 11, s: 0.72, mode: 'papers', dim: 0.5, seed: 21, x0: -150, x1: 2070 });
}
SCENES.s3 = function (ctx, t) {
  const q = CUES.s3;
  if (t < q.winter) {
    // Jan's bright cloth shop, street visible through the window
    interior(ctx, '#F5E4C6', 900, '#C99A66');
    ctx.save(); ctx.beginPath(); ctx.rect(180, 170, 480, 360); ctx.clip();
    sky(ctx, '#9ED3F0', '#FFF4DC');
    ctx.save(); ctx.translate(180, 170); ctx.scale(0.42, 0.42);
    canalStreet(ctx, 760, 1.0, 9, -100, 1300); cobbles(ctx, 760, 300);
    crowd(ctx, t, { y: 840, n: 5, s: 0.9, mode: 'walk', seed: 61, x0: -100, x1: 1300, speed: 110 });
    ctx.restore(); ctx.restore();
    windowPane(ctx, 180, 170, 480, 360, 'rgba(0,0,0,0)');
    // shop counter with cloth rolls
    ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(1180, 720, 520, 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1180, 720, 520, 180);
    const cols = ['#B84A5A', '#3E7CB1', '#E0B447', '#6A994E'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(1210 + i * 120, 600, 100, 90); ctx.strokeRect(1210 + i * 120, 600, 100, 90); ctx.beginPath(); ctx.ellipse(1260 + i * 120, 690, 50, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
    ctx.restore();
    // a customer browsing
    if (t > q.cloth) stick(ctx, { x: 1560, y: 900, s: 1.15, t, face: -1, hat: 'cap', arms: POSE.point, mouth: 'smile', seed: 8, shirt: '#E0A458', alpha: clamp(prog(t, q.cloth, 0.5)) });
    const jx = lerp(-100, 820, easeOut(prog(t, q.jan - 0.8, 1.6)));
    stick(ctx, { x: jx, y: 900, s: 1.4, t, scarf: true, walk: t < q.jan + 0.8 ? t * 9 : null, arms: t > q.saved ? POSE.hold : null, prop: t > q.saved ? 'bag' : null, mouth: 'smile' });
    pop(ctx, t, -0.4, q.jan - 0.3, 'FICTIONAL CHARACTER', 960, 420, { size: 94, font: FONT_BIG, color: C.orange, letter: 8 });
    pop(ctx, t, q.world, q.jan - 0.3, '· real world ·', 960, 520, { size: 68, font: FONT_SCRIPT, color: C.blue });
    if (t > q.jan) {
      const p = easeBack(prog(t, q.jan, 0.5));
      ctx.save(); ctx.globalAlpha = clamp(p);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; roundRect(ctx, jx - 110, 520, 220, 80, 12); ctx.fill(); ctx.stroke();
      text(ctx, 'JAN', jx, 562, { size: 64, font: FONT_BIG, color: '#1A1613', shadow: false, letter: 6, world: true });
      ctx.restore();
    }
    pop(ctx, t, q.cloth, null, 'Cloth merchant', 1440, 520, { size: 60, font: FONT_SCRIPT, world: true });
    pop(ctx, t, q.saved, null, 'SAVINGS: 1,000 GUILDERS', 960, 170, { size: 88, font: FONT_BIG, color: C.gold, letter: 4 });
    pop(ctx, t, q.years, null, '≈ 3+ years of a craftsman\'s pay', 960, 260, { size: 56 });
  } else if (t < q.neighbor) {
    tavernBg(ctx, t);
    ground(ctx, 920);
    table(ctx, 420, 760); table(ctx, 1500, 760);
    const mid = [[230, 0], [560, 1], [1360, 2], [1690, 3]];
    mid.forEach(([x, i]) => {
      const up = Math.sin(t * 4 + i * 1.7) > 0;
      stick(ctx, { x, y: 920, s: 1.05, t, face: x < 960 ? 1 : -1, seed: i, hat: i % 2 ? 'cap' : 'tall', prop: 'paper', arms: up ? { l: [0.3, 0.1], r: [2.3, 0.4] } : POSE.hold, mouth: up ? 'big' : 'flat', shirt: SHIRTS[i] });
    });
    stick(ctx, { x: 960, y: 920, s: 1.25, t, scarf: true, arms: t > q.paper ? POSE.hold : POSE.shrug, prop: t > q.paper ? 'paper' : null, mouth: 'o' });
    pop(ctx, t, q.winter, q.ground + 1.5, 'WINTER 1636 · HOLLAND\'S TAVERNS', 960, 120, { size: 72, font: FONT_BIG, letter: 5 });
    if (t > q.ground && t < q.paper + 0.3) {
      const a = win(t, q.ground, q.paper + 0.3);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#7A5636'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; roundRect(ctx, 610, 300, 700, 260, 20); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(650 + i * 120, 360 + (i % 2) * 8, 6, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 4; i++) bulb(ctx, 720 + i * 160, 460, 0.55);
      text(ctx, 'still in the ground', 960, 330, { size: 48, font: FONT_SCRIPT, color: C.light, world: true });
      ctx.restore();
    }
    if (t > q.paper && t < q.historians) {
      const p = easeBack(prog(t, q.paper, 0.5));
      const fly = t > q.tenTimes ? easeInOut(prog(t, q.tenTimes, 3.2)) : 0;
      const hopX = t > q.tenTimes ? 960 + Math.sin(fly * Math.PI * 9) * 560 * (1 - fly * 0.2) : 960;
      const hopY = t > q.tenTimes ? 430 - Math.abs(Math.sin(fly * Math.PI * 9)) * 120 : 430;
      if (t < q.windhandel) {
        paperSheet(ctx, hopX, hopY, 2.1 * p, Math.sin(t * 2) * 0.05);
        if (t > q.promise && t < q.tenTimes) text(ctx, '"When spring comes,', 960, 210, { size: 56, font: FONT_SCRIPT, alpha: prog(t, q.promise, 0.4) });
        if (t > q.spring && t < q.tenTimes) text(ctx, 'I\'ll deliver this bulb."', 960, 275, { size: 56, font: FONT_SCRIPT, alpha: prog(t, q.spring, 0.4) });
        if (t > q.tenTimes) {
          const n = Math.min(10, 1 + Math.floor(fly * 10));
          text(ctx, `SOLD ×${n}`, 960, 220, { size: 100, font: FONT_BIG, color: C.gold, letter: 4 });
        }
      }
    }
    if (t > q.windhandel && t < q.neighbor) {
      ctx.save(); ctx.strokeStyle = 'rgba(60,110,160,0.5)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const y = 260 + i * 46, off = ((t * 700 + i * 260) % 2400) - 300;
        ctx.beginPath(); ctx.moveTo(off, y); ctx.bezierCurveTo(off + 120, y - 30, off + 220, y + 30, off + 360, y); ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const px = ((t - q.windhandel) * 380 + i * 380) % 2300 - 190, py = 600 + Math.sin(t * 2 + i) * 40 - i * 10;
        paperSheet(ctx, px, py, 0.5, t * 2 + i);
      }
      pop(ctx, t, q.windhandel, null, 'WINDHANDEL', 960, 300, { size: 176, font: FONT_BIG, color: C.ink, letter: 10 });
      pop(ctx, t, q.windTrade, null, '"the wind trade"', 960, 420, { size: 74, font: FONT_SCRIPT, color: C.gold });
      pop(ctx, t, q.air, null, 'trading in air', 960, 500, { size: 58, color: C.inkDim });
      if (t > q.historians) pop(ctx, t, q.historians, null, '≈ an early FUTURES CONTRACT', 960, 190, { size: 68, font: FONT_BIG, color: C.blue, letter: 3 });
    }
  } else if (t < q.decision) {
    tavernBg(ctx, t);
    ground(ctx, 920);
    stick(ctx, { x: 760, y: 920, s: 1.45, t, scarf: true, arms: POSE.think, mouth: t > q.onlyUp ? 'o' : 'flat' });
    const lean = t > q.leans ? 12 * easeOut(prog(t, q.leans, 0.6)) : 0;
    stick(ctx, { x: 1180, y: 920, s: 1.45, t, face: -1, hat: 'tall', lean, prop: 'paper', arms: t > q.sold3x ? POSE.cheer : POSE.hold, mouth: 'big', seed: 2, shirt: '#3E7CB1' });
    pop(ctx, t, q.neighbor, q.leans, 'Bought 2 weeks ago...', 1180, 300, { size: 62, font: FONT_SCRIPT, world: true });
    pop(ctx, t, q.sold3x, q.leans, 'SOLD FOR 3×', 1180, 400, { size: 114, font: FONT_BIG, color: C.gold, letter: 4, world: true });
    if (t > q.fool) speech(ctx, 1240, 330, t > q.onlyUp ? 'Prices only go UP.' : "Don't be a fool, Jan.", clamp(prog(t, q.fool, 0.3)), 56);
  }
  if (t >= q.decision) {
    tavernBg(ctx, t, false);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'Put part of my savings\ninto tulip contracts', b: 'Wait', aAt: q.optA, bAt: q.optB }, CUES.s3.aorb + 1.0, 5, 1);
  }
};

// ---------- S4: PRICES FLY + DECISION 2 ----------
function townSquare(ctx, t) {
  sky(ctx, '#8CC9EE', '#FFF3DA'); sun(ctx, 1720, 150, 56); clouds(ctx, t, 80, 4, 13);
  canalStreet(ctx, 700, 1.05, 23); cobbles(ctx, 700, 450);
}
SCENES.s4 = function (ctx, t) {
  const q = CUES.s4;
  const priceFn = x => 0.05 + 0.9 * Math.pow(x, 2.6);
  if (t < q.top) {
    paperBg(ctx);
    const r = clamp((t + 0.5) / q.top);
    const tip = priceGraph(ctx, 220, 900, 1100, 660, priceFn, r, C.green);
    if (tip) { ctx.save(); ctx.globalAlpha = 0.7; for (let i = 0; i < 6; i++) { const a = t * 3 + i; coin(ctx, tip.x + Math.cos(a) * 40 - i * 6, tip.y + 40 + i * 18 + Math.sin(a) * 6, 12); } ctx.restore(); }
    stick(ctx, { x: 1580, y: 940, s: 1.4, t, scarf: true, prop: 'paper', arms: t > q.six ? POSE.cheer : POSE.hold, mouth: t > q.incredible ? 'big' : 'smile', bob: t > q.six ? -Math.abs(Math.sin(t * 6)) * 14 : undefined });
    const n = 1 + Math.floor(clamp(t / q.top) * 6);
    for (let i = 0; i < n; i++) paperSheet(ctx, 1380 + i * 10, 880 - i * 16, 0.55, -0.2 + i * 0.07);
    pop(ctx, t, q.incredible, null, 'The first weeks are INCREDIBLE', 1060, 150, { size: 68 });
  } else if (t < q.everyone) {
    // gallery with spotlight on the scale
    interior(ctx, '#F7E7C9', 980, '#C4935E');
    ctx.save(); const g = ctx.createRadialGradient(960, 620, 50, 960, 620, 720); g.addColorStop(0, 'rgba(255,250,225,0.95)'); g.addColorStop(1, 'rgba(255,250,225,0)'); ctx.fillStyle = g; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
    const tilt = t > q.five ? -0.18 * easeOut(prog(t, q.five, 1.2)) : 0;
    const pans = scale(ctx, 960, 960, tilt, 1.15);
    bulb(ctx, pans[0].x, pans[0].y - 50, 0.75, 0.6);
    const coinsN = t > q.five ? Math.floor(4 + 22 * easeOut(prog(t, q.five, 1.5))) : 4;
    for (let i = 0; i < coinsN; i++) coin(ctx, pans[1].x + ((i % 5) - 2) * 26, pans[1].y - 10 - Math.floor(i / 5) * 12, 20);
    crowd(ctx, t, { y: 1130, n: 8, s: 1.0, mode: 'back', dim: 0.3, seed: 71, x0: -150, x1: 2070 });
    pop(ctx, t, q.semper - 0.4, null, 'SEMPER AUGUSTUS', 960, 120, { size: 108, font: FONT_BIG, color: C.petal, letter: 8 });
    pop(ctx, t, q.semper + 0.5, null, 'the most famous tulip of all', 960, 210, { size: 56, font: FONT_SCRIPT });
    pop(ctx, t, q.five, null, '5,000+ GUILDERS', 1440, 340, { size: 100, font: FONT_BIG, color: C.gold, letter: 4 });
    pop(ctx, t, q.craftsman, null, 'Craftsman: ~300 guilders / year', 480, 340, { size: 56 });
    if (t > q.oneBulb) {
      pop(ctx, t, q.oneBulb, null, 'ONE BULB =', 960, 460, { size: 84, font: FONT_BIG, letter: 4 });
      pop(ctx, t, q.seventeen, null, '17 YEARS OF WORK', 960, 560, { size: 116, font: FONT_BIG, color: C.red, letter: 4 });
    }
  } else if (t < q.decision) {
    townSquare(ctx, t);
    crowd(ctx, t, { y: 790, n: 18, s: 0.55, mode: 'cheer', dim: 0.5, seed: 81, papers: true });
    crowd(ctx, t, { y: 865, n: 10, s: 0.78, mode: 'cheer', dim: 0.2, seed: 91, gap: [820, 1100], papers: true });
    const front = [
      { x: 330, hat: 'baker', at: q.baker, label: 'BAKER', shirt: '#FFFFFF' },
      { x: 680, hat: 'cap', prop: 'hammer', at: q.carpenter, label: 'CARPENTER', shirt: '#8C5E58' },
      { x: 1240, hat: 'tall', prop: 'bag', at: q.neighbor, label: 'NEIGHBOR', shirt: '#3E7CB1' },
      { x: 1600, hat: 'cap', prop: 'paper', at: q.everyone, label: '', shirt: '#6A994E' },
    ];
    front.forEach((c, i) => {
      const p = clamp(prog(t, c.at - 0.2, 0.4));
      if (p <= 0) return;
      stick(ctx, { x: c.x, y: 960 - Math.abs(Math.sin(t * 5 + i)) * 18, s: 1.15, t, face: c.x < 960 ? 1 : -1, hat: c.hat, prop: c.prop, arms: POSE.cheer, mouth: 'big', bob: 0, alpha: p, seed: i, shirt: c.shirt });
      if (c.label && t < q.voice) pop(ctx, t, c.at, q.voice - 0.3, c.label, c.x, 650, { size: 50, font: FONT_BIG, color: C.gold, letter: 3, world: true });
    });
    for (let i = 0; i < 18; i++) { const x = (i * 137) % 2100 - 90, y = ((t - q.everyone) * 300 + i * 113) % 1100 - 60; coin(ctx, x, y, 16); }
    stick(ctx, { x: 960, y: 960, s: 1.3, t, scarf: true, arms: POSE.think, mouth: t > q.voice ? 'frown' : 'flat' });
    pop(ctx, t, q.talking, q.voice - 0.2, 'Everyone is talking about tulips.', 960, 140, { size: 70 });
    if (t > q.voice && t < q.fomo) thought(ctx, 1200, 560, '...should have bought more', clamp(prog(t, q.voice, 0.4)), 50);
    pop(ctx, t, q.fomo, null, 'F.O.M.O.', 960, 230, { size: 210, font: FONT_BIG, color: C.red, letter: 16 });
    pop(ctx, t, q.fomo + 0.4, null, 'fear of missing out', 960, 360, { size: 58, font: FONT_SCRIPT });
    pop(ctx, t, q.years400, null, 'same feeling, 400 years ago', 960, 440, { size: 52, color: C.inkDim });
  }
  if (t >= q.decision) {
    townSquare(ctx, t);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'SELL NOW\ntake the profit', b: 'BORROW MONEY\nand buy more', aAt: q.optA, bAt: q.optB }, CUES.s4.optB + 2.6, 5, 2);
  }
};

// ---------- S5: THE CRASH ----------
SCENES.s5 = function (ctx, t) {
  const q = CUES.s5;
  if (t < q.collapse) {
    // bright auction hall, packed
    interior(ctx, '#EFDDB8', 940, '#B98B58');
    windowPane(ctx, 180, 150, 240, 340); windowPane(ctx, 1500, 150, 240, 340);
    ctx.save(); ctx.fillStyle = '#B84A3A'; ctx.fillRect(700, 80, 520, 90); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(700, 80, 520, 90); ctx.restore();
    text(ctx, 'VEILING · HAARLEM', 960, 128, { size: 50, font: FONT_BIG, color: C.light, letter: 6, world: true, shadow: false });
    lantern(ctx, 560, 160, t * 0.5); lantern(ctx, 1360, 160, t * 0.5);
    ctx.save(); ctx.fillStyle = '#7A5030'; ctx.fillRect(820, 700, 280, 240); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(820, 700, 280, 240);
    ctx.fillStyle = C.gold; ctx.fillRect(820, 740, 280, 10); ctx.restore();
    const raise = t > q.price && t < q.nobody + 1;
    stick(ctx, { x: 960, y: 700, s: 1.2, t, hat: 'tall', prop: 'gavel', arms: raise ? { l: [0.2, 0.1], r: [-2.5, -0.3] } : POSE.hold, mouth: t > q.nobody ? 'o' : 'flat', seed: 5, shirt: '#8C5E58' });
    const still = t > q.price;   // the room freezes when the price is called
    const tc = still ? q.price + (t - q.price) * 0.05 : t;
    crowd(ctx, tc, { y: 860, n: 14, s: 0.62, mode: 'back', dim: 0.55, seed: 101, gap: [800, 1120], x0: -150, x1: 2070 });
    crowd(ctx, tc, { y: 950, n: 10, s: 0.8, mode: 'back', dim: 0.3, seed: 111, gap: [780, 1140], x0: -150, x1: 2070 });
    crowd(ctx, tc, { y: 1060, n: 8, s: 1.0, mode: 'back', seed: 121, gap: [760, 1160], x0: -150, x1: 2070 });
    pop(ctx, t, q.feb, q.price, 'FEBRUARY 1637', 960, 290, { size: 116, font: FONT_BIG, letter: 8 });
    pop(ctx, t, q.haarlem, q.price, 'HAARLEM · AN AUCTION', 960, 400, { size: 66, font: FONT_BIG, color: C.gold, letter: 6 });
    if (t > q.price && t < q.news) speech(ctx, 1160, 470, 'Who bids?', clamp(prog(t, q.price, 0.3)), 56);
    if (t > q.nobodyBids && t < q.news + 0.5) {
      const a = win(t, q.nobodyBids, q.news + 0.5);
      text(ctx, '. . .', 960, 330, { size: 160, font: FONT_BIG, alpha: a, letter: 20 });
      pop(ctx, t, q.nobody, q.news + 0.2, 'NOBODY.', 960, 210, { size: 136, font: FONT_BIG, color: C.red, letter: 10 });
    }
    if (t > q.news) {
      pop(ctx, t, q.news, null, 'News spreads tavern to tavern', 960, 260, { size: 68 });
      pop(ctx, t, q.refuse, null, 'Buyers refuse to pay', 960, 350, { size: 68, color: C.red });
    }
  } else {
    const crashFn = x => x < 0.62 ? 0.05 + 0.9 * Math.pow(x / 0.62, 2.6) : Math.max(0.02, 0.95 * Math.exp(-(x - 0.62) * 14));
    const r = 0.62 + 0.38 * easeIn(prog(t, q.collapse - 0.3, 1.0));
    const redA = clamp(prog(t, q.collapse, 0.8));
    if (t < q.look + 0.3) {
      paperBg(ctx, `rgb(${Math.round(lerp(251, 250, redA))},${Math.round(lerp(244, 214, redA))},${Math.round(lerp(228, 204, redA))})`);
      priceGraph(ctx, 260, 900, 1400, 660, crashFn, r, r > 0.64 ? C.red : C.green);
      pop(ctx, t, q.collapse, q.look, 'PRICES COLLAPSE', 960, 150, { size: 126, font: FONT_BIG, color: C.red, letter: 8 });
    } else {
      // grey, windy street: worried people everywhere
      sky(ctx, '#B9C2CC', '#EDE6DA'); clouds(ctx, t, 90, 6, 19, 40);
      canalStreet(ctx, 720, 1.1, 29); cobbles(ctx, 720, 420, '#CFC2A8');
      ctx.fillStyle = 'rgba(120,130,150,0.18)'; ctx.fillRect(-400, -300, 2720, 1680);
      crowd(ctx, t, { y: 840, n: 12, s: 0.6, mode: 'worried', dim: 0.45, seed: 131 });
      const blowing = t > q.blown - 0.4;
      stick(ctx, { x: 820, y: 920, s: 1.5, t, scarf: true, arms: t > q.borrow ? POSE.headHands : POSE.hold, prop: t < q.borrow ? 'paper' : null, mouth: 'frown' });
      pop(ctx, t, q.who, q.courts, 'Who will buy them now?', 1320, 330, { size: 68 });
      pop(ctx, t, q.noBuyers, q.courts, 'NO BUYERS', 1320, 440, { size: 116, font: FONT_BIG, color: C.red, letter: 6 });
      pop(ctx, t, q.borrow, q.courts, '(and if you borrowed... you still owe)', 1320, 540, { size: 48, color: C.ink });
      if (t > q.courts) {
        pop(ctx, t, q.courts, null, 'Courts & councils argue for months', 1320, 230, { size: 58 });
        pop(ctx, t, q.pct, null, '3.5%', 1320, 420, { size: 236, font: FONT_BIG, color: C.gold, letter: 6 });
        pop(ctx, t, q.pct + 0.3, null, 'of the agreed price (Haarlem)', 1320, 560, { size: 52 });
      }
      for (let i = 0; i < 9; i++) {
        const st = blowing ? (t - q.blown + 0.4) : 0;
        const px = 760 + i * 18 + st * (500 + i * 90), py = 720 - i * 8 - st * (60 + i * 25) + Math.sin(st * 3 + i) * 30;
        if (!blowing && i > 2) continue;
        paperSheet(ctx, px, py, 0.5, st * (2 + i * 0.3));
      }
    }
  }
};

// ---------- S6: MYTH vs RECORD ----------
SCENES.s6 = function (ctx, t) {
  const q = CUES.s6;
  paperBg(ctx, '#EEF3F6');
  text(ctx, 'MYTH  vs.  RECORD', 960, 120, { size: 110, font: FONT_BIG, letter: 10, alpha: easeOut(prog(t, -0.4, 0.6)) });
  if (t < q.goldgar) {
    crowd(ctx, t, { y: 1075, n: 12, s: 0.6, mode: 'papers', dim: 0.45, seed: 141, gap: [700, 1220] });
    book(ctx, 960, 520, 1.6 * easeBack(prog(t, q.book - 0.6, 0.6)), '1841');
    pop(ctx, t, q.pamphlets, null, 'moral pamphlets', 450, 330, { size: 64, font: FONT_SCRIPT, rot: -0.08 });
    pop(ctx, t, q.book, null, 'written 200 years later', 1460, 330, { size: 64, font: FONT_SCRIPT, rot: 0.06 });
    pop(ctx, t, q.houses, null, '"They sold their houses!"', 520, 820, { size: 58, color: C.red });
    pop(ctx, t, q.collapsing, null, '"The economy collapsed!"', 1400, 820, { size: 58, color: C.red });
    magnifier(ctx, 960 + Math.sin(t * 1.2) * 160, 560 + Math.cos(t * 0.9) * 40, 0.9);
  } else {
    const colX = [540, 1380];
    text(ctx, 'MYTH', colX[0], 230, { size: 84, font: FONT_BIG, color: C.red, letter: 8 });
    text(ctx, 'RECORD', colX[1], 230, { size: 84, font: FONT_BIG, color: C.blue, letter: 8 });
    ctx.save(); ctx.strokeStyle = 'rgba(42,36,32,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(960, 200); ctx.lineTo(960, 960); ctx.stroke(); ctx.restore();
    const row = (col, i, str, at, mark, col2) => {
      if (t < at) return;
      const p = easeBack(prog(t, at, 0.45));
      const y = 340 + i * 120;
      text(ctx, str, colX[col] + 40, y, { size: 50, alpha: clamp(p), scale: 0.8 + 0.2 * p });
      text(ctx, mark, colX[col] - (col ? 340 : 330), y, { size: 74, color: col2, alpha: clamp(p) });
    };
    row(0, 0, 'Families sold their homes', q.goldgar, '✗', C.red);
    row(0, 1, 'The economy collapsed', q.goldgar + 0.6, '✗', C.red);
    row(0, 2, 'Everyone lost everything', q.losing, '✗', C.red);
    row(1, 0, 'Wealthy merchants & craftsmen', q.wealthy, '✓', C.green);
    row(1, 1, 'Very few bankruptcies found', q.bankruptcies, '✓', C.green);
    row(1, 2, 'The economy kept growing', q.growing, '✓', C.green);
    row(1, 3, 'Fortunes paid for paper', q.fortunes, '✓', C.green);
    pop(ctx, t, q.records, null, 'Historian Anne Goldgar · archives', 960, 980, { size: 50, color: C.gold });
    if (t > q.myth) {
      ctx.save(); ctx.translate(colX[0] + 20, 760); ctx.rotate(-0.12);
      const p = easeBack(prog(t, q.myth, 0.4));
      ctx.globalAlpha = clamp(p); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; roundRect(ctx, -230, -80, 460, 160, 16); ctx.fill();
      ctx.strokeStyle = C.red; ctx.lineWidth = 10; roundRect(ctx, -230, -80, 460, 160, 16); ctx.stroke();
      text(ctx, 'PROBABLY A MYTH', 0, 6, { size: 74, font: FONT_BIG, color: C.red, letter: 4, shadow: false });
      ctx.restore();
    }
    if (t > q.real) {
      ctx.save(); ctx.translate(colX[1], 850); ctx.rotate(0.12);
      const p = easeBack(prog(t, q.real, 0.4));
      ctx.globalAlpha = clamp(p); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; roundRect(ctx, -170, -70, 340, 140, 16); ctx.fill();
      ctx.strokeStyle = C.green; ctx.lineWidth = 10; roundRect(ctx, -170, -70, 340, 140, 16); ctx.stroke();
      text(ctx, 'REAL', 0, 6, { size: 90, font: FONT_BIG, color: C.green, letter: 8, shadow: false });
      ctx.restore();
    }
  }
};

// ---------- S6b: THE BUBBLE PATTERN ----------
SCENES.s6b = function (ctx, t) {
  const q = CUES.s6b;
  paperBg(ctx);
  if (t < q.e1637 - 0.3) {
    const fn = x => {
      if (x < 0.15) return 0.08 + x * 0.2;
      if (x < 0.4) return 0.11 + Math.pow((x - 0.15) / 0.25, 1.6) * 0.25;
      if (x < 0.62) return 0.36 + Math.pow((x - 0.4) / 0.22, 2.2) * 0.56;
      if (x < 0.72) return 0.92 - Math.pow((x - 0.62) / 0.1, 2) * 0.12;
      return Math.max(0.06, 0.8 - (x - 0.72) / 0.2 * 0.74);
    };
    const stages = [
      { at: q.st1, x: 0.07, title: '1 · SOMETHING NEW', sub: 'flower · technology · investment' },
      { at: q.st2, x: 0.28, title: '2 · PRICES RISE', sub: 'early buyers profit' },
      { at: q.st3, x: 0.52, title: '3 · EUPHORIA', sub: '"how high can it go?"' },
      { at: q.st4, x: 0.67, title: '4 · SMART MONEY SELLS', sub: 'quietly' },
      { at: q.st5, x: 0.84, title: '5 · PANIC', sub: 'the door is small' },
    ];
    const ends = [0.15, 0.4, 0.62, 0.72, 1.0];
    let r = 0;
    stages.forEach((s, i) => { if (t > s.at) r = Math.max(r, (i ? ends[i - 1] : 0) + (ends[i] - (i ? ends[i - 1] : 0)) * easeInOut(prog(t, s.at, 3.5))); });
    const col = r > 0.72 ? C.red : r > 0.62 ? C.orange : C.green;
    const gx = 160, gy = 930, gw = 1600, gh = 560;
    if (t > q.st1 - 0.5) priceGraph(ctx, gx, gy, gw, gh, fn, Math.max(0.001, r), col, 'A TYPICAL BUBBLE');
    stages.forEach((s, i) => {
      if (t < s.at) return;
      const p = easeBack(prog(t, s.at, 0.5));
      const px = gx + s.x * gw, py = gy - fn(s.x) * gh;
      const up = i === 4 ? -80 : -110;
      ctx.save(); ctx.globalAlpha = clamp(p);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      const ty = Math.max(260, py + up - (i === 2 ? 30 : 0));
      text(ctx, s.title, px + (i === 4 ? 40 : 0), ty, { size: 48, font: FONT_BIG, color: C.ink, letter: 2, alpha: clamp(p) });
      text(ctx, s.sub, px + (i === 4 ? 40 : 0), ty + 46, { size: 36, color: C.inkDim, alpha: clamp(p) });
    });
    // the crowd under the curve: a few early buyers, then everyone cheering, then the stampede
    if (t > q.st2 && t < q.st3) crowd(ctx, t, { y: 1070, n: 4, s: 0.55, mode: 'cheer', seed: 151, x0: 300, x1: 900 });
    if (t > q.st3 && t < q.st5) crowd(ctx, t, { y: 1070, n: 16, s: 0.55, mode: 'cheer', seed: 161, papers: true });
    if (t > q.st5) crowd(ctx, t - q.st5, { y: 1070, n: 18, s: 0.55, mode: 'panic', dir: 1, seed: 171 });
    pop(ctx, t, q.bubble, q.st1 - 0.2, 'A BUBBLE', 960, 380, { size: 210, font: FONT_BIG, color: C.gold, letter: 14 });
    pop(ctx, t, q.five, q.st1 - 0.2, 'always the same 5 steps', 960, 540, { size: 70, font: FONT_SCRIPT });
    if (t > q.minsky) {
      pop(ctx, t, q.minsky, null, 'Hyman Minsky · economist', 560, 130, { size: 54, color: C.gold });
      pop(ctx, t, q.kindle, null, 'Charles Kindleberger · historian', 1360, 130, { size: 54, color: C.gold });
    }
  } else {
    const eras = [
      { at: q.e1637, y: '1637', what: 'TULIPS', icon: 'tulip' },
      { at: q.e1840, y: '1840s', what: 'RAILWAYS', icon: 'rail' },
      { at: q.e1929, y: '1929', what: 'STOCKS', icon: 'stock' },
      { at: q.e2000, y: '2000', what: 'DOT-COMS', icon: 'web' },
      { at: q.e2008, y: '2008', what: 'HOUSES', icon: 'house' },
    ];
    ctx.save(); ctx.strokeStyle = 'rgba(42,36,32,0.5)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(160, 640); ctx.lineTo(160 + 1600 * easeOut(prog(t, q.e1637 - 0.3, 1.0)), 640); ctx.stroke(); ctx.restore();
    eras.forEach((e, i) => {
      if (t < e.at) return;
      const p = easeBack(prog(t, e.at, 0.5)); const x = 280 + i * 340;
      ctx.save(); ctx.globalAlpha = clamp(p);
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x, 640, 16, 0, Math.PI * 2); ctx.fill();
      ctx.translate(x, 470); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      if (e.icon === 'tulip') tulip(ctx, 0, 90, 0.75, 0, true);
      if (e.icon === 'rail') { ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.fillStyle = '#5A6B7A'; roundRect(ctx, -80, -40, 120, 70, 8); ctx.fill(); ctx.stroke(); ctx.fillRect(30, -70, 26, 40); ctx.strokeRect(30, -70, 26, 40); for (const wx of [-55, -5, 40]) { ctx.beginPath(); ctx.arc(wx, 45, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
      if (e.icon === 'stock') { ctx.strokeStyle = C.red; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-30, -50); ctx.lineTo(10, -20); ctx.lineTo(40, -80); ctx.lineTo(90, 70); ctx.stroke(); }
      if (e.icon === 'web') { ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 26, 60, 0, 0, Math.PI * 2); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.stroke(); text(ctx, '.com', 0, 100, { size: 40, font: FONT_BIG, color: C.blue }); }
      if (e.icon === 'house') house(ctx, 0, 80, 0.6, '#C8553D');
      ctx.restore();
      text(ctx, e.y, x, 720, { size: 74, font: FONT_BIG, color: C.gold, alpha: clamp(p), letter: 3 });
      text(ctx, e.what, x, 790, { size: 52, font: FONT_BIG, alpha: clamp(p), letter: 4 });
      // a tiny crowd for every era: same people, new clothes
      if (t > e.at + 0.3) crowd(ctx, t, { y: 1000, n: 3, s: 0.5, mode: 'cheer', seed: 181 + i * 7, x0: x - 140, x1: x + 140, alpha: clamp(prog(t, e.at + 0.3, 0.4)) });
    });
    pop(ctx, t, q.different, null, 'Different century.', 700, 200, { size: 84 });
    pop(ctx, t, q.same, null, 'Same five steps.', 1250, 200, { size: 84, color: C.gold });
  }
};

// ---------- S7: ALTERNATE ENDING ----------
SCENES.s7 = function (ctx, t) {
  const q = CUES.s7;
  const rise = easeOut(prog(t, -1.5, 8));
  sky(ctx, '#A9D8F2', '#FFE9C4'); sun(ctx, 1560, 330 - rise * 160, 64); clouds(ctx, t, 110, 4, 37, 10);
  canalStreet(ctx, 700, 1.0, 7); cobbles(ctx, 700, 450);
  crowd(ctx, t, { y: 780, n: 9, s: 0.5, mode: 'walk', dim: 0.45, seed: 191, speed: 50 });
  // Jan's shop stall with a striped awning
  ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(1180, 720, 520, 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1180, 720, 520, 180);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#6A994E'; ctx.fillRect(1160 + i * 70, 520, 70, 60); }
  ctx.strokeRect(1160, 520, 560, 60);
  ctx.beginPath(); ctx.moveTo(1180, 580); ctx.lineTo(1180, 720); ctx.moveTo(1700, 580); ctx.lineTo(1700, 720); ctx.stroke();
  ['#B84A5A', '#3E7CB1', '#E0B447', '#6A994E'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(1210 + i * 120, 630, 100, 90); ctx.strokeRect(1210 + i * 120, 630, 100, 90); });
  ctx.restore();
  if (t > q.shop) stick(ctx, { x: 1450, y: 900, s: 1.1, t, face: -1, hat: 'cap', arms: POSE.point, mouth: 'smile', seed: 12, shirt: '#E0A458', alpha: clamp(prog(t, q.shop, 0.5)) });
  stick(ctx, { x: 820, y: 900, s: 1.45, t, scarf: true, arms: t > q.sleep ? POSE.cheer : POSE.idle, mouth: t > q.fool && t < q.shop ? 'flat' : 'smile' });
  if (t > q.celebrate && t < q.shop) {
    const a = win(t, q.celebrate, q.shop);
    stick(ctx, { x: 300, y: 900, s: 0.8, t, hat: 'tall', arms: POSE.cheer, mouth: 'big', alpha: a, bob: Math.abs(Math.sin(t * 6)) * -12, seed: 3, shirt: '#3E7CB1' });
    pop(ctx, t, q.fool, q.shop - 0.2, 'feel like a fool... for a few weeks', 960, 420, { size: 60, font: FONT_SCRIPT });
  }
  pop(ctx, t, q.waited, q.celebrate, 'What if you chose B: WAIT?', 960, 160, { size: 84 });
  pop(ctx, t, q.missed, q.celebrate, 'You missed a chance.', 760, 300, { size: 64 });
  pop(ctx, t, q.future, q.celebrate, 'Not your future.', 1180, 380, { size: 74, color: C.gold });
  if (t > q.shop) {
    pop(ctx, t, q.shop, null, '✓ your shop', 600, 200, { size: 68, color: C.green });
    pop(ctx, t, q.savings, null, '✓ your savings', 960, 200, { size: 68, color: C.green });
    pop(ctx, t, q.sleep, null, '✓ your sleep', 1320, 200, { size: 68, color: C.green });
  }
  if (t > q.sometimes) {
    pop(ctx, t, q.sometimes, null, 'Sometimes the best investment decision', 960, 330, { size: 62 });
    pop(ctx, t, q.nothing, null, 'is doing NOTHING.', 960, 420, { size: 96, font: FONT_BIG, color: C.gold, letter: 6 });
  }
};

// ---------- S8: TODAY + OUTRO ----------
SCENES.s8 = function (ctx, t) {
  const q = CUES.s8;
  if (t < q.choose) {
    // modern city, everyone staring at a phone
    sky(ctx, '#9FD3F0', '#FDF4E4'); clouds(ctx, t, 90, 4, 43);
    skyline(ctx, 760);
    ctx.fillStyle = '#D6D2CA'; ctx.fillRect(-400, 760, 2720, 600);
    ctx.fillStyle = '#BDB8AE'; ctx.fillRect(-400, 920, 2720, 8);
    crowd(ctx, t, { y: 860, n: 12, s: 0.62, mode: 'phone', dim: 0.4, seed: 201, noHats: true });
    crowd(ctx, t, { y: 880, n: 4, s: 0.62, mode: 'walk', dim: 0.3, seed: 211, noHats: true });
    const m = easeInOut(prog(t, q.behavior, 1.0));
    stick(ctx, { x: 760, y: 920, s: 1.45, t, scarf: true, hat: m < 0.5 ? 'tall' : null, prop: m < 0.5 ? 'paper' : 'phone', arms: POSE.hold, mouth: 'o', shirt: m < 0.5 ? null : '#3E7CB1' });
    pop(ctx, t, q.changed, q.newTulip, 'The flower changed.', 960, 160, { size: 78 });
    pop(ctx, t, q.behavior, q.newTulip, "The behavior didn't.", 960, 250, { size: 78, color: C.gold });
    if (t > q.newTulip) {
      const p = easeBack(prog(t, q.newTulip, 0.6));
      ctx.save(); ctx.translate(1340, 560); ctx.scale(p, p);
      ctx.fillStyle = '#26262A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 8; roundRect(ctx, -200, -360, 400, 720, 40); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; roundRect(ctx, -176, -320, 352, 640, 20); ctx.fill();
      ctx.restore();
      if (p > 0.6) {
        const r = clamp((t - q.newTulip) / 5);
        text(ctx, '?', 1340, 450, { size: 260, font: FONT_BIG, color: 'rgba(42,36,32,0.12)', shadow: false, world: true });
        priceGraph(ctx, 1200, 820, 300, 500, x => 0.05 + 0.9 * Math.pow(x, 2.4), r, C.green, '???');
      }
      pop(ctx, t, q.paper, q.question - 0.2, 'a new paper promise', 560, 200, { size: 62, font: FONT_SCRIPT });
      if (t > q.voice && t < q.question) speech(ctx, 560, 330, 'Prices only go UP!', clamp(prog(t, q.voice, 0.3)), 52);
      pop(ctx, t, q.question, null, 'Without the crowd,', 560, 200, { size: 70 });
      pop(ctx, t, q.crowd + 0.6, null, 'what is it actually worth?', 560, 290, { size: 70, color: C.gold });
    }
  } else {
    const p1 = t < q.next ? 1 : 1 - easeInOut(prog(t, q.next, 0.6));
    if (p1 > 0) {
      sunburst(ctx, 960, 560, t, '#FFF1D2', '#FBE3B4');
      ctx.save(); ctx.globalAlpha = p1;
      crowd(ctx, t, { y: 1060, n: 14, s: 0.6, mode: 'talk', dim: 0.3, seed: 221 });
      text(ctx, 'What did YOU choose?', 960, 260, { size: 104, alpha: easeOut(prog(t, q.choose, 0.5)) });
      pop(ctx, t, q.aorb, null, 'A', 720, 560, { size: 300, font: FONT_BIG, color: C.gold });
      pop(ctx, t, q.aorb + 0.3, null, 'or', 960, 580, { size: 90, font: FONT_SCRIPT });
      pop(ctx, t, q.aorb + 0.6, null, 'B', 1200, 560, { size: 300, font: FONT_BIG, color: C.blue });
      pop(ctx, t, q.comments, null, '💬 tell me in the comments', 960, 830, { size: 62 });
      ctx.restore();
    }
    if (t > q.next) {
      const a = easeOut(prog(t, q.next, 0.6));
      ctx.save(); ctx.globalAlpha = a;
      sky(ctx, '#B5DDF2', '#FFF0D8'); sun(ctx, 300, 200, 50); clouds(ctx, t, 100, 4, 47);
      ctx.fillStyle = '#6FA8C8'; ctx.fillRect(-400, 860, 2720, 400);
      waves(ctx, 880, t, 0.35);
      ship(ctx, 1450, 880, 1.0, t);
      ctx.fillStyle = '#D9C7A3'; ctx.fillRect(-400, 940, 1500, 300);
      text(ctx, 'NEXT EPISODE', 960, 150, { size: 64, font: FONT_BIG, color: C.gold, letter: 10 });
      pop(ctx, t, q.london, null, 'LONDON · 1720', 960, 250, { size: 116, font: FONT_BIG, letter: 8 });
      pop(ctx, t, q.southSea, null, 'THE SOUTH SEA BUBBLE', 960, 370, { size: 94, font: FONT_BIG, color: C.blue, letter: 6 });
      if (t > q.newton) {
        stick(ctx, { x: 700, y: 940, s: 1.4, t, hat: 'wig', arms: POSE.headHands, mouth: 'frown', alpha: clamp(prog(t, q.newton, 0.5)), seed: 9, shirt: '#8C5E58' });
        pop(ctx, t, q.newton + 0.2, null, 'Isaac Newton?', 700, 560, { size: 64, font: FONT_SCRIPT, world: true });
      }
      ctx.restore();
    }
  }
};

// ---------- END CARD (YouTube end screen area) ----------
SCENES.end = function (ctx, t) {
  sunburst(ctx, 960, 540, t, '#FFF4DC', '#FBE8C2');
  const a = easeOut(prog(t, 0, 0.8));
  ctx.save(); ctx.globalAlpha = a;
  text(ctx, 'IF IT WERE YOU', 960, 150, { size: 110, font: FONT_BIG, letter: 10 });
  ctx.strokeStyle = C.green; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(700, 215); ctx.lineTo(1220, 215); ctx.stroke();
  ctx.setLineDash([18, 14]); ctx.strokeStyle = 'rgba(42,36,32,0.35)'; ctx.lineWidth = 4;
  roundRect(ctx, 260, 330, 820, 462, 20); ctx.stroke();
  ctx.beginPath(); ctx.arc(1440, 560, 170, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'NEXT: The South Sea Bubble', 670, 850, { size: 56 });
  text(ctx, 'Subscribe', 1440, 800, { size: 56, color: C.gold });
  stick(ctx, { x: 1440, y: 650, s: 0.9, t, scarf: true, arms: waveArm(t), mouth: 'smile' });
  text(ctx, 'Jan is fictional · prices approximate · sources in the description · not financial advice', 960, 1010, { size: 30, color: C.inkDim });
  ctx.restore();
};

// ---------- cameras: [time, zoom, centerX, centerY, moveDuration] per scene ----------
const TEXT_WORLD = { s6: true, s6b: true };
const CAMS = {
  s1: t => {
    const q = CUES.s1;
    if (t >= q.welcome) return camAt(t, [[q.welcome - 1, 1.25, 960, 640], [q.welcome, 1.04, 960, 560, 1.2], [q.choices, 1.1, 960, 600, 3]]);
    return camAt(t, [[-1.2, 1.3, 960, 540], [q.house, 1.1, 1020, 560], [q.neighbor, 1.22, 1380, 620], [q.y1636, 1.02, 960, 560], [q.decide, 1.12, 700, 600], [q.buy, 1.32, 560, 640, 0.8]]);
  },
  s2: t => {
    const q = CUES.s2;
    if (t < q.ships) return camAt(t, [[-1.6, 1.02, 960, 540], [q.ottoman - 0.4, 1.4, 1320, 660, 1.2], [q.ottoman + 0.6, 1.35, 760, 430, 2.4], [q.booming, 1.04, 960, 560, 1.2]]);
    if (t < q.want) return camAt(t, [[q.ships, 1.25, 620, 620, 0.1], [q.ships + 0.2, 1.08, 1100, 560, 2.5], [q.merchants, 1.15, 960, 640, 1.5]]);
    return camAt(t, [[q.want, 1.04, 960, 560, 0.1], [q.showoff, 1.18, 900, 620], [q.rare, 1.03, 960, 540, 0.8], [q.flames, 1.6, 1250, 470, 1.2], [q.virus, 1.35, 1150, 470], [q.rarity, 1.06, 900, 560]]);
  },
  s3: t => {
    const q = CUES.s3;
    if (t < q.winter) return camAt(t, [[-1.6, 1.08, 760, 560], [q.jan, 1.32, 820, 640], [q.cloth, 1.12, 1180, 600], [q.saved, 1.04, 960, 560], [q.years, 1.14, 900, 600, 3]]);
    if (t < q.neighbor) return camAt(t, [[q.winter, 1.25, 960, 640, 0.1], [q.winter + 0.2, 1.04, 960, 560, 2.5], [q.ground, 1.12, 960, 480], [q.paper, 1.25, 960, 470], [q.tenTimes, 1.03, 960, 540, 0.8], [q.windhandel, 1.12, 960, 420], [q.historians, 1.04, 960, 540]]);
    return camAt(t, [[q.neighbor, 1.1, 1180, 600, 0.1], [q.neighbor + 0.2, 1.18, 1160, 600], [q.sold3x, 1.25, 1150, 560, 0.6], [q.leans, 1.3, 980, 640], [q.onlyUp, 1.45, 1050, 600, 0.7], [q.decision, 1.0, 960, 540, 0.3]]);
  },
  s4: t => {
    const q = CUES.s4;
    if (t < q.top) return camAt(t, [[-1.2, 1.04, 900, 600], [q.two, 1.15, 1050, 560], [q.six, 1.32, 1250, 420, 1.0]]);
    if (t < q.everyone) return camAt(t, [[q.top, 1.04, 960, 540, 0.1], [q.five, 1.22, 1180, 600], [q.oneBulb, 1.04, 960, 540, 0.8]]);
    if (t < q.decision) {
      const c = camAt(t, [[q.everyone, 1.0, 960, 540, 0.1], [q.baker - 0.3, 1.45, 340, 720, 0.7], [q.carpenter - 0.2, 1.45, 690, 720, 0.5], [q.neighbor - 0.2, 1.45, 1240, 720, 0.6], [q.talking, 1.04, 960, 560, 1.0], [q.voice, 1.35, 1060, 620], [q.fomo, 1.04, 960, 540, 0.4]]);
      c[3] = t > q.fomo && t < q.fomo + 0.6 ? 12 : 0;
      return c;
    }
    return [1, 960, 540];
  },
  s5: t => {
    const q = CUES.s5;
    if (t < q.collapse) return camAt(t, [[-1.4, 1.04, 960, 560], [q.auction, 1.15, 960, 600], [q.price, 1.3, 960, 520], [q.nobodyBids, 1.55, 960, 520, 2.5], [q.news, 1.04, 960, 540, 1.0]]);
    const c = camAt(t, [[q.collapse - 0.3, 1.06, 960, 520, 0.1], [q.look + 0.3, 1.25, 900, 640, 0.1], [q.look + 0.5, 1.1, 1000, 600, 2.5], [q.courts, 1.04, 1100, 540], [q.pct, 1.2, 1250, 480, 0.6], [q.blown - 0.4, 1.06, 1000, 560, 1.5]]);
    c[3] = (t > q.collapse && t < q.collapse + 1.4) ? 22 * (1 - (t - q.collapse) / 1.4) : 0;
    return c;
  },
  s6: t => {
    const q = CUES.s6;
    return camAt(t, [[-1.6, 1.0, 960, 540], [q.book, 1.06, 960, 560], [q.houses, 1.03, 960, 580], [q.goldgar, 1.0, 960, 540, 0.8], [q.myth, 1.06, 860, 600], [q.fortunes, 1.05, 1060, 600], [q.real, 1.07, 1100, 620, 0.8]]);
  },
  s6b: t => {
    const q = CUES.s6b;
    if (t < q.e1637 - 0.3) return camAt(t, [[-1.6, 1.04, 960, 540], [q.st1, 1.15, 640, 660], [q.st2, 1.1, 860, 620], [q.st3, 1.08, 920, 540], [q.st4, 1.08, 960, 520], [q.st5, 1.06, 980, 600], [q.minsky, 1.03, 960, 540, 1.2]]);
    return camAt(t, [[q.e1637 - 0.3, 1.15, 840, 600, 0.1], [q.e1840, 1.15, 860, 600], [q.e1929, 1.15, 960, 600], [q.e2000, 1.15, 1060, 600], [q.e2008, 1.15, 1080, 600], [q.different, 1.03, 960, 540, 1.2]]);
  },
  s7: t => {
    const q = CUES.s7;
    return camAt(t, [[-1.6, 1.15, 960, 500], [q.waited, 1.04, 960, 560, 2], [q.celebrate, 1.22, 560, 640], [q.shop, 1.04, 1000, 560], [q.sometimes, 1.15, 960, 520, 2]]);
  },
  s8: t => {
    const q = CUES.s8;
    if (t < q.choose) return camAt(t, [[-1.6, 1.25, 760, 620], [q.newTulip, 1.04, 1000, 540], [q.question, 1.12, 860, 520, 2]]);
    if (t < q.next) return camAt(t, [[q.choose, 1.15, 960, 520, 0.1], [q.choose + 0.1, 1.03, 960, 540, 1.5]]);
    return camAt(t, [[q.next, 1.03, 960, 540, 0.1], [q.newton, 1.15, 820, 620]]);
  },
};

// ---------- global HUD state per absolute time ----------
function hudState(seg, t) {
  const st = { label: null, labelA: 0, wealth: null, wealthColor: C.gold, wealthLabel: "JAN'S WEALTH", shake: 0, source: null };
  const id = seg.id;
  if (id === 's2') { st.label = 'HISTORY'; if (t > CUES.s2.virus - 0.5 && t < CUES.s2.mix) st.source = 'Streaked "broken" tulips: caused by tulip breaking virus (spread by aphids)'; }
  if (id === 's3') {
    const q = CUES.s3;
    st.label = (t > q.historians && t < q.neighbor) ? 'HISTORY' : 'FICTION';
    if (t > q.saved && t < q.decision) st.wealth = 1000;
    if (t > q.windhandel && t < q.neighbor) st.source = 'Source: A. Goldgar, Tulipmania (2007)';
  }
  if (id === 's4') {
    const q = CUES.s4;
    st.label = (t > q.top && t < q.everyone) ? 'HISTORY' : 'FICTION';
    if (t < q.decision) {
      let v = 1000;
      if (t > q.two) v = lerp(1000, 2000, easeOut(prog(t, q.two, 0.8)));
      if (t > q.six) v = lerp(2000, 6000, easeOut(prog(t, q.six, 1.0)));
      if (t > q.six + 1) v = 6000 + (t - q.six - 1) * 14;
      st.wealth = v; st.wealthColor = C.green;
    }
    if (t > q.top && t < q.everyone) st.source = 'Prices: Goldgar (2007); Thompson (2007). Wages approximate.';
  }
  if (id === 's5') {
    const q = CUES.s5;
    st.label = (t > q.look && t < q.courts) ? 'FICTION' : 'HISTORY';
    let v = 6450, col = C.green, sh = 0;
    if (t > q.collapse - 0.3) { v = lerp(6450, 900, easeIn(prog(t, q.collapse - 0.3, 1.4))); col = C.red; sh = t < q.collapse + 1.4 ? 14 : 0; }
    if (t > q.pct) { v = lerp(900, 226, easeOut(prog(t, q.pct, 0.8))); sh = 0; }
    st.wealth = v; st.wealthColor = col; st.shake = sh;
    if (t > q.courts) st.source = 'Haarlem settlement, 1638: contracts voidable for 3.5% of price (Goldgar, 2007)';
  }
  if (id === 's6') { st.label = 'HISTORY'; st.source = 'C. Mackay (1841); A. Goldgar, Tulipmania (2007); E. Thompson, Public Choice (2007)'; }
  if (id === 's6b') { st.label = 'ECONOMICS'; st.source = 'C. Kindleberger, Manias, Panics, and Crashes (1978), after H. Minsky'; }
  if (id === 's7') { st.label = 'ALTERNATE ENDING'; st.wealth = 1000; st.wealthColor = C.blue; }
  if (id === 's8') { st.label = t < CUES.s8.choose ? 'TODAY' : null; }
  return st;
}

function drawFrame(ctx, T) {
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) { if (T >= s.from && T < s.to) { seg = s; break; } }
  const t = T - seg.start;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1920, 1080);
  // scene under its camera
  ctx.save();
  const cam = CAMS[seg.id] ? CAMS[seg.id](t) : null;
  if (cam) applyCamera(ctx, cam[0], cam[1], cam[2], cam[3] || 0, T);
  if (TEXT_WORLD[seg.id]) CAM.on = false;
  SCENES[seg.id](ctx, t);
  ctx.restore(); CAM.on = false;
  // HUD (screen space)
  const st = hudState(seg, t);
  const fadeIn = clamp((t + 0.2) / 0.5);
  labelBadge(ctx, st.label, st.label ? fadeIn : 0);
  if (st.wealth !== null) wealthCounter(ctx, st.wealth, fadeIn, st.wealthColor, st.wealthLabel, st.shake, T);
  sourceNote(ctx, st.source, 1);
  if (seg.chapter && t < 0) chapterCard(ctx, seg.chapter, (t + seg.gap) / seg.gap);
  if (!seg.chapter && seg.id === 's1' && t < 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(-t / seg.gap)})`; ctx.fillRect(0, 0, 1920, 1080); }
  finishFrame(ctx, T);
  if (T < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - T / 0.6})`; ctx.fillRect(0, 0, 1920, 1080); }
  if (T > TOTAL - 1.0) { ctx.fillStyle = `rgba(0,0,0,${clamp((T - (TOTAL - 1.0)) / 1.0)})`; ctx.fillRect(0, 0, 1920, 1080); }
  ctx.restore();
}
