// Scene drawing. Each scene gets (ctx, t) with t = seconds relative to that scene's audio start.
const SCENES = {};

// ---------- S1: HOOK ----------
SCENES.s1 = function (ctx, t) {
  const q = CUES.s1;
  background(ctx, ['#2E2620', '#0B0908'], 960, 520);
  const intro = t < q.welcome;
  if (intro) {
    // glowing bulb in the center, slow push-in
    const z = 1 + 0.04 * (t + 1);
    ctx.save(); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560);
    const bulbX = t < q.house ? 960 : lerp(960, 700, easeInOut(prog(t, q.house, 0.8)));
    bulb(ctx, bulbX, 520, 1.6, 0.7 + 0.3 * Math.sin(t * 2));
    // "=" house
    if (t > q.house) {
      const p = easeBack(prog(t, q.house + 0.4, 0.5));
      text(ctx, '=', 960, 520, { size: 160, font: FONT_BIG, alpha: clamp(p), color: C.gold });
      ctx.save(); ctx.globalAlpha = clamp(p); house(ctx, 1230, 640, 1.2 * (0.6 + 0.4 * p)); ctx.restore();
    }
    ctx.restore();
    // YOU walking in from left, stops and stares
    const walkT = clamp((t + 1) / 2.2);
    const yx = lerp(-80, 330, easeOut(walkT));
    ground(ctx, 900);
    stick(ctx, { x: yx, y: 900, s: 1.3, t, walk: walkT < 1 ? t * 9 : null, scarf: true, arms: walkT < 1 ? null : POSE.think, mouth: t > q.buy ? 'o' : 'flat' });
    // neighbor with money bag
    if (t > q.neighbor && t < q.y1636 + 0.5) {
      const a = win(t, q.neighbor, q.y1636 + 0.3);
      stick(ctx, { x: 1660, y: 900, s: 1.2, t, face: -1, hat: 'tall', prop: 'bag', arms: POSE.cheer, mouth: 'big', alpha: a, seed: 2 });
      pop(ctx, t, q.wages, q.y1636, '+1 YEAR OF WAGES', 1660, 470, { size: 64, font: FONT_BIG, color: C.gold, letter: 3 });
    }
    // place/time card
    if (t > q.y1636) {
      pop(ctx, t, q.y1636, q.buy - 0.2, '1636', 960, 170, { size: 150, font: FONT_BIG, color: C.ink, letter: 10 });
      pop(ctx, t, q.amsterdam, q.buy - 0.2, 'AMSTERDAM', 960, 270, { size: 64, font: FONT_BIG, color: C.gold, letter: 14 });
    }
    if (t > q.buy) pop(ctx, t, q.buy, q.welcome - 0.3, 'Would YOU buy?', 960, 190, { size: 120, color: C.ink });
  } else {
    // channel ident
    const lt = t - q.welcome;
    const a = easeOut(prog(lt, 0, 0.6));
    ctx.save(); ctx.globalAlpha = a;
    // ring of three figures: YOU in the middle
    stick(ctx, { x: 960, y: 820, s: 1.25, t, scarf: true, arms: POSE.wave && waveArm(t), mouth: 'smile' });
    tulip(ctx, 700, 830, 1.1, Math.sin(t * 1.5) * 0.05, true);
    coinStack(ctx, 1230, 830, 7, 30);
    text(ctx, 'IF IT WERE YOU', 960, 250, { size: 170, font: FONT_BIG, letter: 12, color: C.ink, scale: 0.9 + 0.1 * easeBack(prog(lt, 0, 0.6)) });
    ctx.strokeStyle = C.green; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(960 - 380 * a, 345); ctx.lineTo(960 + 380 * a, 345); ctx.stroke();
    pop(ctx, t, q.stories, null, "history's biggest money stories", 960, 410, { size: 54, color: C.gold });
    pop(ctx, t, q.choices, null, 'You make the choices.', 700, 980, { size: 50 });
    pop(ctx, t, q.history, null, 'History tells you how it ends.', 1260, 980, { size: 50, color: C.gold });
    ctx.restore();
  }
};

// ---------- S2: KNOW YOUR WORLD ----------
SCENES.s2 = function (ctx, t) {
  const q = CUES.s2;
  if (t < q.ships) {
    // parchment map
    background(ctx, ['#3A3025', '#14100C']);
    ctx.save();
    ctx.fillStyle = '#CDB88E'; roundRect(ctx, 200, 140, 1520, 800, 24); ctx.fill();
    ctx.strokeStyle = '#7A6040'; ctx.lineWidth = 6; roundRect(ctx, 200, 140, 1520, 800, 24); ctx.stroke();
    // stylised landmasses (abstract Europe)
    ctx.fillStyle = '#B49C6E';
    const blob = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const p = pts[i], pr = pts[i - 1]; ctx.quadraticCurveTo(pr[0], pr[1], (pr[0] + p[0]) / 2, (pr[1] + p[1]) / 2); } ctx.closePath(); ctx.fill(); };
    blob([[420, 300], [700, 240], [900, 300], [1150, 280], [1400, 360], [1600, 520], [1580, 760], [1350, 820], [1180, 720], [1000, 780], [820, 700], [650, 760], [470, 640], [430, 480]]);
    ctx.fillStyle = '#CDB88E'; blob([[1000, 640], [1200, 620], [1330, 700], [1200, 760], [1040, 740]]); // a sea
    ctx.restore();
    // compass
    text(ctx, 'N', 1620, 210, { size: 44, font: FONT_BIG, color: '#5A4428', shadow: false });
    const am = { x: 640, y: 380 }, ist = { x: 1440, y: 720 };
    const dot = (p, label, a) => { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = C.redDark; ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.restore(); text(ctx, label, p.x, p.y + 48, { size: 40, font: FONT_BIG, color: '#3A2A18', alpha: a, shadow: false, letter: 3 }); };
    dot(ist, 'CONSTANTINOPLE (OTTOMAN EMPIRE)', clamp(prog(t, q.ottoman - 0.2, 0.4)));
    dot(am, 'AMSTERDAM', clamp(prog(t, q.europe, 0.4)));
    // travelling tulip along arc
    if (t > q.ottoman) {
      const p = easeInOut(prog(t, q.ottoman + 0.2, 2.6));
      ctx.save(); ctx.strokeStyle = C.redDark; ctx.lineWidth = 5; ctx.setLineDash([16, 14]);
      ctx.beginPath();
      const cx = 1000, cy = 300;
      for (let i = 0; i <= 60 * p; i++) { const u = i / 60; const x = (1 - u) * (1 - u) * ist.x + 2 * (1 - u) * u * cx + u * u * am.x; const y = (1 - u) * (1 - u) * ist.y + 2 * (1 - u) * u * cy + u * u * am.y; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
      const u = p, x = (1 - u) * (1 - u) * ist.x + 2 * (1 - u) * u * cx + u * u * am.x, y = (1 - u) * (1 - u) * ist.y + 2 * (1 - u) * u * cy + u * u * am.y;
      tulip(ctx, x, y + 40, 0.45, 0, true);
    }
    pop(ctx, t, q.notDutch, q.europe + 1.2, "Tulips aren't Dutch.", 960, 95, { size: 70 });
    pop(ctx, t, q.europe + 0.2, null, 'Late 1500s', 1000, 250, { size: 56, color: '#5A2A18', shadow: false, font: FONT_SCRIPT });
    pop(ctx, t, q.booming, null, 'THE DUTCH REPUBLIC IS BOOMING', 960, 1000, { size: 62, font: FONT_BIG, color: C.gold, letter: 4 });
  } else if (t < q.want) {
    // harbour with ships
    background(ctx, ['#2B3540', '#0C1014'], 960, 300);
    waves(ctx, 760, t, 0.5);
    ship(ctx, 520, 760, 1.4, t); ship(ctx, 1150, 770, 1.1, t + 2); ship(ctx, 1600, 765, 0.9, t + 4);
    pop(ctx, t, q.ships + 0.3, null, 'SPICES FROM ASIA', 960, 180, { size: 80, font: FONT_BIG, color: C.orange, letter: 6 });
    if (t > q.merchants) {
      for (let i = 0; i < 6; i++) {
        const cx = 300 + i * 260, cy = 980 - ((t - q.merchants) * 260 + i * 70) % 600;
        coin(ctx, cx, Math.max(400, cy), 26);
      }
      pop(ctx, t, q.merchants, null, 'Merchants get rich. Fast.', 960, 290, { size: 64 });
    }
  } else {
    // rich merchant interior with a striped tulip in a vase
    background(ctx, ['#3B2A22', '#100B09'], 1100, 420);
    ground(ctx, 900);
    // painting frame on wall
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 12; ctx.strokeRect(260, 180, 340, 250);
    ctx.fillStyle = '#2A3A2E'; ctx.fillRect(266, 186, 328, 238); ctx.restore();
    // pedestal + vase + tulip
    ctx.save(); ctx.fillStyle = '#5A3B26'; ctx.fillRect(1170, 700, 160, 200); ctx.restore();
    ctx.save(); ctx.fillStyle = '#2D5FA8'; ctx.beginPath(); ctx.moveTo(1205, 700); ctx.quadraticCurveTo(1170, 620, 1215, 580); ctx.lineTo(1285, 580); ctx.quadraticCurveTo(1330, 620, 1295, 700); ctx.closePath(); ctx.fill(); ctx.restore();
    const zoom = t > q.flames ? 1 + 0.6 * easeInOut(prog(t, q.flames, 1.2)) * (t < q.rarity ? 1 : 1 - easeInOut(prog(t, q.rarity, 0.8))) : 1;
    ctx.save(); ctx.translate(1250, 500); ctx.scale(zoom, zoom); ctx.translate(-1250, -500);
    tulip(ctx, 1250, 590, 1.35, Math.sin(t * 1.2) * 0.04, true);
    ctx.restore();
    // rich merchant showing off
    stick(ctx, { x: 820, y: 900, s: 1.35, t, hat: 'tall', arms: t < q.showoff ? POSE.idle : POSE.point, mouth: 'smile', seed: 4 });
    pop(ctx, t, q.want, q.perfect - 0.2, 'What do the rich want?', 960, 120, { size: 70 });
    pop(ctx, t, q.showoff, q.perfect - 0.2, 'Something to SHOW OFF.', 960, 205, { size: 70, color: C.gold });
    pop(ctx, t, q.rare, q.flames - 0.1, 'RARE.', 600, 160, { size: 110, font: FONT_BIG, color: C.ink });
    pop(ctx, t, q.beautiful, q.flames - 0.1, 'BEAUTIFUL.', 960, 160, { size: 110, font: FONT_BIG, color: C.petal });
    pop(ctx, t, q.newx, q.flames - 0.1, 'NEW.', 1320, 160, { size: 110, font: FONT_BIG, color: C.gold });
    pop(ctx, t, q.flames + 0.3, q.virus - 0.2, 'Petals streaked like flames', 600, 150, { size: 62, font: FONT_SCRIPT, color: C.ink });
    if (t > q.virus - 0.4 && t < q.rarity) {
      const a = win(t, q.virus - 0.4, q.rarity);
      ctx.save(); ctx.globalAlpha = a; virus(ctx, 1520, 330, 46, t); virus(ctx, 1600, 470, 28, t + 1); virus(ctx, 1450, 480, 22, t + 2); ctx.restore();
      pop(ctx, t, q.virus, q.rarity - 0.3, 'Cause: a VIRUS', 560, 150, { size: 80, font: FONT_BIG, color: '#7FD36B', letter: 4 });
      pop(ctx, t, q.sick, q.rarity - 0.3, 'The most beautiful flowers were sick.', 560, 240, { size: 48 });
    }
    if (t > q.rarity) {
      pop(ctx, t, q.rarity, null, 'RARITY', 560, 170, { size: 100, font: FONT_BIG, color: C.ink, letter: 6 });
      pop(ctx, t, q.prestige - 0.25, null, '+', 560, 260, { size: 80, font: FONT_BIG, color: C.gold });
      pop(ctx, t, q.prestige, null, 'PRESTIGE', 560, 350, { size: 100, font: FONT_BIG, color: C.gold, letter: 6 });
      pop(ctx, t, q.mix, null, '= a dangerous mix', 560, 450, { size: 60, color: C.red, font: FONT_SCRIPT });
    }
  }
};

// ---------- S3: JAN + THE WIND TRADE + DECISION 1 ----------
SCENES.s3 = function (ctx, t) {
  const q = CUES.s3;
  if (t < q.winter) {
    // Jan's cloth shop
    background(ctx, ['#33291F', '#0E0B09'], 900, 420);
    ground(ctx, 900);
    // shop counter with cloth rolls
    ctx.save(); ctx.fillStyle = '#5A3B26'; ctx.fillRect(1180, 720, 520, 180);
    const cols = ['#8E3B46', '#3E6E8E', '#C9A447', '#5E8B4A'];
    cols.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(1260 + i * 120, 690, 50, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(1210 + i * 120, 600, 100, 90); });
    ctx.restore();
    const jx = lerp(-100, 820, easeOut(prog(t, q.jan - 0.8, 1.6)));
    stick(ctx, { x: jx, y: 900, s: 1.4, t, scarf: true, walk: t < q.jan + 0.8 ? t * 9 : null, arms: t > q.saved ? POSE.hold : null, prop: t > q.saved ? 'bag' : null, mouth: 'smile' });
    pop(ctx, t, -0.4, q.jan - 0.3, 'FICTIONAL CHARACTER', 960, 420, { size: 90, font: FONT_BIG, color: C.orange, letter: 8 });
    pop(ctx, t, q.world, q.jan - 0.3, '· real world ·', 960, 520, { size: 64, font: FONT_SCRIPT, color: C.blue });
    if (t > q.jan) {
      // name tag
      const p = easeBack(prog(t, q.jan, 0.5));
      ctx.save(); ctx.globalAlpha = clamp(p);
      ctx.fillStyle = '#F7EEDB'; roundRect(ctx, jx - 110, 520, 220, 80, 12); ctx.fill();
      text(ctx, 'JAN', jx, 562, { size: 64, font: FONT_BIG, color: '#1A1613', shadow: false, letter: 6 });
      ctx.restore();
    }
    pop(ctx, t, q.cloth, null, 'Cloth merchant', 1440, 520, { size: 56, font: FONT_SCRIPT });
    pop(ctx, t, q.saved, null, 'SAVINGS: 1,000 GUILDERS', 960, 170, { size: 84, font: FONT_BIG, color: C.gold, letter: 4 });
    pop(ctx, t, q.years, null, '≈ 3+ years of a craftsman\'s pay', 960, 260, { size: 54 });
  } else if (t < q.neighbor) {
    // the tavern
    background(ctx, ['#3A2A1C', '#0D0A07'], 960, 300);
    // beams
    ctx.save(); ctx.strokeStyle = '#4A3220'; ctx.lineWidth = 26; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(i * 480 - 100, 0); ctx.lineTo(i * 480 + 60, 120); ctx.stroke(); } ctx.restore();
    lantern(ctx, 420, 200, t); lantern(ctx, 1500, 200, t, 1.1);
    ground(ctx, 920);
    table(ctx, 420, 760); table(ctx, 1500, 760);
    // crowd waving papers
    const crowd = [[260, 0], [560, 1], [1340, 2], [1660, 3]];
    crowd.forEach(([x, i]) => {
      const up = Math.sin(t * 4 + i * 1.7) > 0;
      stick(ctx, { x, y: 920, s: 1.05, t, face: x < 960 ? 1 : -1, seed: i, hat: i % 2 ? 'cap' : 'tall', prop: 'paper', arms: up ? { l: [0.3, 0.1], r: [2.3, 0.4] } : POSE.hold, mouth: up ? 'big' : 'flat' });
    });
    // Jan in the middle
    stick(ctx, { x: 960, y: 920, s: 1.25, t, scarf: true, arms: t > q.paper ? POSE.hold : POSE.shrug, prop: t > q.paper ? 'paper' : null, mouth: 'o' });
    pop(ctx, t, q.winter, q.ground + 1.5, 'WINTER 1636 · HOLLAND\'S TAVERNS', 960, 120, { size: 70, font: FONT_BIG, letter: 5 });
    if (t > q.ground && t < q.paper + 0.3) {
      // bulbs underground cutaway
      const a = win(t, q.ground, q.paper + 0.3);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(60,40,24,0.95)'; roundRect(ctx, 610, 300, 700, 260, 20); ctx.fill();
      ctx.fillStyle = '#EDE3D1'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(650 + i * 120, 360 + (i % 2) * 8, 6, 0, Math.PI * 2); ctx.fill(); }
      for (let i = 0; i < 4; i++) bulb(ctx, 720 + i * 160, 460, 0.55);
      text(ctx, 'still in the ground', 960, 330, { size: 46, font: FONT_SCRIPT });
      ctx.restore();
    }
    if (t > q.paper && t < q.historians) {
      // big contract
      const p = easeBack(prog(t, q.paper, 0.5));
      const fly = t > q.tenTimes ? easeInOut(prog(t, q.tenTimes, 3.2)) : 0;
      const hopX = t > q.tenTimes ? 960 + Math.sin(fly * Math.PI * 9) * 560 * (1 - fly * 0.2) : 960;
      const hopY = t > q.tenTimes ? 430 - Math.abs(Math.sin(fly * Math.PI * 9)) * 120 : 430;
      if (t < q.windhandel) {
        paperSheet(ctx, hopX, hopY, 2.1 * p, Math.sin(t * 2) * 0.05);
        if (t > q.promise && t < q.tenTimes) text(ctx, '"When spring comes,', 960, 230, { size: 52, font: FONT_SCRIPT, alpha: prog(t, q.promise, 0.4) });
        if (t > q.spring && t < q.tenTimes) text(ctx, 'I\'ll deliver this bulb."', 960, 290, { size: 52, font: FONT_SCRIPT, alpha: prog(t, q.spring, 0.4) });
        if (t > q.tenTimes) {
          const n = Math.min(10, 1 + Math.floor(fly * 10));
          text(ctx, `SOLD ×${n}`, 960, 230, { size: 96, font: FONT_BIG, color: C.gold, letter: 4 });
        }
      }
    }
    if (t > q.windhandel && t < q.neighbor) {
      // wind lines + word
      ctx.save(); ctx.strokeStyle = 'rgba(200,220,235,0.55)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const y = 260 + i * 46, off = ((t * 700 + i * 260) % 2400) - 300;
        ctx.beginPath(); ctx.moveTo(off, y); ctx.bezierCurveTo(off + 120, y - 30, off + 220, y + 30, off + 360, y); ctx.stroke();
      }
      ctx.restore();
      pop(ctx, t, q.windhandel, null, 'WINDHANDEL', 960, 300, { size: 170, font: FONT_BIG, color: C.ink, letter: 10 });
      pop(ctx, t, q.windTrade, null, '"the wind trade"', 960, 420, { size: 70, font: FONT_SCRIPT, color: C.gold });
      pop(ctx, t, q.air, null, 'trading in air', 960, 500, { size: 56, color: C.inkDim });
      // papers flying in wind
      for (let i = 0; i < 5; i++) {
        const px = ((t - q.windhandel) * 380 + i * 420) % 2200 - 140, py = 600 + Math.sin(t * 2 + i) * 40 - i * 10;
        paperSheet(ctx, px, py, 0.5, t * 2 + i);
      }
      if (t > q.historians) pop(ctx, t, q.historians, null, '≈ an early FUTURES CONTRACT', 960, 200, { size: 64, font: FONT_BIG, color: C.blue, letter: 3 });
    }
  } else if (t < q.decision) {
    // the neighbor leans in
    background(ctx, ['#3A2A1C', '#0D0A07'], 960, 300);
    lantern(ctx, 960, 180, t, 1.2);
    ground(ctx, 920);
    stick(ctx, { x: 760, y: 920, s: 1.45, t, scarf: true, arms: POSE.think, mouth: t > q.onlyUp ? 'o' : 'flat' });
    const lean = t > q.leans ? 12 * easeOut(prog(t, q.leans, 0.6)) : 0;
    stick(ctx, { x: 1180, y: 920, s: 1.45, t, face: -1, hat: 'tall', lean, prop: 'paper', arms: t > q.sold3x ? POSE.cheer : POSE.hold, mouth: 'big', seed: 2 });
    pop(ctx, t, q.neighbor, q.leans, 'Bought 2 weeks ago...', 1180, 300, { size: 58, font: FONT_SCRIPT });
    pop(ctx, t, q.sold3x, q.leans, 'SOLD FOR 3×', 1180, 400, { size: 110, font: FONT_BIG, color: C.gold, letter: 4 });
    if (t > q.fool) speech(ctx, 1240, 330, t > q.onlyUp ? 'Prices only go UP.' : "Don't be a fool, Jan.", clamp(prog(t, q.fool, 0.3)), 56);
  }
  if (t >= q.decision) {
    background(ctx, ['#3A2A1C', '#0D0A07']);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'Put part of my savings\ninto tulip contracts', b: 'Wait', aAt: q.optA, bAt: q.optB }, CUES.s3.aorb + 1.0, 5, 1);
  }
};

// ---------- S4: PRICES FLY + DECISION 2 ----------
SCENES.s4 = function (ctx, t) {
  const q = CUES.s4;
  const priceFn = x => 0.05 + 0.9 * Math.pow(x, 2.6);
  if (t < q.top) {
    background(ctx, ['#2A2A1C', '#0C0C07'], 960, 700);
    const r = clamp((t + 0.5) / q.top);
    priceGraph(ctx, 220, 900, 1100, 660, priceFn, r, C.green);
    stick(ctx, { x: 1580, y: 940, s: 1.4, t, scarf: true, prop: 'paper', arms: t > q.six ? POSE.cheer : POSE.hold, mouth: t > q.incredible ? 'big' : 'smile' });
    // paper stack grows in front of Jan
    const n = 1 + Math.floor(clamp(t / q.top) * 6);
    for (let i = 0; i < n; i++) paperSheet(ctx, 1380 + i * 10, 880 - i * 16, 0.55, -0.2 + i * 0.07);
    pop(ctx, t, q.incredible, null, 'The first weeks are INCREDIBLE', 760, 140, { size: 64 });
  } else if (t < q.everyone) {
    background(ctx, ['#2C241A', '#0C0A07'], 960, 400);
    pop(ctx, t, q.semper - 0.4, null, 'SEMPER AUGUSTUS', 960, 120, { size: 104, font: FONT_BIG, color: C.petal, letter: 8 });
    pop(ctx, t, q.semper + 0.5, null, 'the most famous tulip of all', 960, 210, { size: 52, font: FONT_SCRIPT });
    // scale: bulb vs coins (coins heavier → tilt down on coin side... we show bulb side heavier! )
    const tilt = t > q.five ? -0.18 * easeOut(prog(t, q.five, 1.2)) : 0;
    const pans = scale(ctx, 960, 960, tilt, 1.15);
    bulb(ctx, pans[0].x, pans[0].y - 50, 0.75, 0.6);
    const coinsN = t > q.five ? Math.floor(4 + 22 * easeOut(prog(t, q.five, 1.5))) : 4;
    for (let i = 0; i < coinsN; i++) coin(ctx, pans[1].x + ((i % 5) - 2) * 26, pans[1].y - 10 - Math.floor(i / 5) * 12, 20);
    pop(ctx, t, q.five, null, '5,000+ GUILDERS', 1440, 340, { size: 96, font: FONT_BIG, color: C.gold, letter: 4 });
    pop(ctx, t, q.craftsman, null, 'Craftsman: ~300 guilders / year', 480, 340, { size: 54 });
    if (t > q.oneBulb) {
      pop(ctx, t, q.oneBulb, null, 'ONE BULB =', 960, 460, { size: 80, font: FONT_BIG, letter: 4 });
      pop(ctx, t, q.seventeen, null, '17 YEARS OF WORK', 960, 560, { size: 110, font: FONT_BIG, color: C.red, letter: 4 });
    }
  } else if (t < q.decision) {
    background(ctx, ['#2C281A', '#0C0B07'], 960, 400);
    ground(ctx, 940);
    const crowd = [
      { x: 330, hat: 'baker', at: q.baker, label: 'BAKER' },
      { x: 700, hat: 'cap', prop: 'hammer', at: q.carpenter, label: 'CARPENTER' },
      { x: 1220, hat: 'tall', prop: 'bag', at: q.neighbor, label: 'NEIGHBOR' },
      { x: 1590, hat: 'cap', prop: 'paper', at: q.everyone, label: '' },
    ];
    crowd.forEach((c, i) => {
      const p = clamp(prog(t, c.at - 0.2, 0.4));
      if (p <= 0) return;
      stick(ctx, { x: c.x, y: 940 - Math.abs(Math.sin(t * 5 + i)) * 18, s: 1.1, t, face: c.x < 960 ? 1 : -1, hat: c.hat, prop: c.prop, arms: POSE.cheer, mouth: 'big', bob: 0, alpha: p, seed: i });
      if (c.label && t < q.voice) pop(ctx, t, c.at, q.voice - 0.3, c.label, c.x, 640, { size: 46, font: FONT_BIG, color: C.gold, letter: 3 });
    });
    // money rain
    for (let i = 0; i < 14; i++) { const x = (i * 137) % 1920, y = ((t - q.everyone) * 300 + i * 113) % 1100 - 60; coin(ctx, x, y, 16); }
    stick(ctx, { x: 960, y: 940, s: 1.3, t, scarf: true, arms: POSE.think, mouth: t > q.voice ? 'frown' : 'flat' });
    pop(ctx, t, q.talking, q.voice - 0.2, 'Everyone is talking about tulips.', 960, 140, { size: 66 });
    if (t > q.voice && t < q.fomo) thought(ctx, 1180, 560, '...should have bought more', clamp(prog(t, q.voice, 0.4)), 50);
    pop(ctx, t, q.fomo, null, 'F.O.M.O.', 960, 230, { size: 200, font: FONT_BIG, color: C.red, letter: 16 });
    pop(ctx, t, q.fomo + 0.4, null, 'fear of missing out', 960, 360, { size: 54, font: FONT_SCRIPT });
    pop(ctx, t, q.years400, null, 'same feeling, 400 years ago', 960, 440, { size: 50, color: C.inkDim });
  }
  if (t >= q.decision) {
    background(ctx, ['#2C281A', '#0C0B07']);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'SELL NOW\ntake the profit', b: 'BORROW MONEY\nand buy more', aAt: q.optA, bAt: q.optB }, CUES.s4.optB + 2.6, 5, 2);
  }
};

// ---------- S5: THE CRASH ----------
SCENES.s5 = function (ctx, t) {
  const q = CUES.s5;
  if (t < q.collapse) {
    background(ctx, ['#2A2420', '#0B0908'], 960, 300);
    lantern(ctx, 400, 160, t * 0.5); lantern(ctx, 1520, 160, t * 0.5);
    ground(ctx, 940);
    // podium + auctioneer
    ctx.save(); ctx.fillStyle = '#4A3020'; ctx.fillRect(820, 700, 280, 240); ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.strokeRect(820, 700, 280, 240); ctx.restore();
    const raise = t > q.price && t < q.nobody + 1;
    stick(ctx, { x: 960, y: 700, s: 1.2, t, hat: 'tall', prop: 'gavel', arms: raise ? { l: [0.2, 0.1], r: [-2.5, -0.3] } : POSE.hold, mouth: t > q.nobody ? 'o' : 'flat', seed: 5 });
    // silent crowd (backs to camera = no faces, small)
    for (let i = 0; i < 6; i++) {
      const x = 200 + i * 300 + (i > 2 ? 120 : 0);
      if (Math.abs(x - 960) < 200) continue;
      stick(ctx, { x, y: 1010, s: 1.0, t: t * 0.2, face: x < 960 ? 1 : -1, hat: i % 2 ? 'tall' : 'cap', mouth: 'none', arms: POSE.idle, seed: i, bob: 0 });
    }
    pop(ctx, t, q.feb, q.price, 'FEBRUARY 1637', 960, 140, { size: 110, font: FONT_BIG, letter: 8 });
    pop(ctx, t, q.haarlem, q.price, 'HAARLEM · AN AUCTION', 960, 250, { size: 64, font: FONT_BIG, color: C.gold, letter: 6 });
    if (t > q.price && t < q.news) speech(ctx, 1150, 480, 'Who bids?', clamp(prog(t, q.price, 0.3)), 56);
    if (t > q.nobodyBids && t < q.news + 0.5) {
      const a = win(t, q.nobodyBids, q.news + 0.5);
      text(ctx, '. . .', 960, 300, { size: 160, font: FONT_BIG, alpha: a, letter: 20 });
      pop(ctx, t, q.nobody, q.news + 0.2, 'NOBODY.', 960, 180, { size: 130, font: FONT_BIG, color: C.red, letter: 10 });
    }
    if (t > q.news) {
      pop(ctx, t, q.news, null, 'News spreads tavern to tavern', 960, 160, { size: 64 });
      pop(ctx, t, q.refuse, null, 'Buyers refuse to pay', 960, 250, { size: 64, color: C.red });
    }
  } else {
    // crash graph + Jan with worthless papers
    const crashFn = x => x < 0.62 ? 0.05 + 0.9 * Math.pow(x / 0.62, 2.6) : Math.max(0.02, 0.95 * Math.exp(-(x - 0.62) * 14));
    const r = 0.62 + 0.38 * easeIn(prog(t, q.collapse - 0.3, 1.0));
    const redA = clamp(prog(t, q.collapse, 0.8));
    background(ctx, [`rgb(${lerp(42, 70, redA)},${lerp(36, 18, redA)},${lerp(28, 14, redA)})`, '#0A0606'], 960, 500);
    if (t < q.look + 0.3) {
      priceGraph(ctx, 260, 900, 1400, 660, crashFn, r, r > 0.64 ? C.red : C.green);
      pop(ctx, t, q.collapse, q.look, 'PRICES COLLAPSE', 960, 150, { size: 120, font: FONT_BIG, color: C.red, letter: 8 });
    } else {
      ground(ctx, 920, 'rgba(243,233,210,0.25)');
      const blowing = t > q.blown - 0.4;
      stick(ctx, { x: 820, y: 920, s: 1.5, t, scarf: true, arms: t > q.borrow ? POSE.headHands : POSE.hold, prop: t < q.borrow ? 'paper' : null, mouth: 'frown' });
      pop(ctx, t, q.who, q.courts, 'Who will buy them now?', 1300, 330, { size: 64 });
      pop(ctx, t, q.noBuyers, q.courts, 'NO BUYERS', 1300, 440, { size: 110, font: FONT_BIG, color: C.red, letter: 6 });
      pop(ctx, t, q.borrow, q.courts, '(and if you borrowed... you still owe)', 1300, 540, { size: 46, color: C.inkDim });
      if (t > q.courts) {
        pop(ctx, t, q.courts, null, 'Courts & councils argue for months', 1300, 230, { size: 56 });
        pop(ctx, t, q.pct, null, '3.5%', 1300, 420, { size: 230, font: FONT_BIG, color: C.gold, letter: 6 });
        pop(ctx, t, q.pct + 0.3, null, 'of the agreed price (Haarlem)', 1300, 560, { size: 50 });
      }
      // papers blowing away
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
  background(ctx, ['#1E2630', '#090B0E'], 960, 300);
  text(ctx, 'MYTH  vs.  RECORD', 960, 110, { size: 110, font: FONT_BIG, letter: 10, alpha: easeOut(prog(t, -0.4, 0.6)) });
  if (t < q.goldgar) {
    book(ctx, 960, 520, 1.6 * easeBack(prog(t, q.book - 0.6, 0.6)), '1841');
    pop(ctx, t, q.pamphlets, null, 'moral pamphlets', 450, 330, { size: 60, font: FONT_SCRIPT, rot: -0.08 });
    pop(ctx, t, q.book, null, 'written 200 years later', 1460, 330, { size: 60, font: FONT_SCRIPT, rot: 0.06 });
    pop(ctx, t, q.houses, null, '"They sold their houses!"', 520, 820, { size: 56, color: C.red });
    pop(ctx, t, q.collapsing, null, '"The economy collapsed!"', 1400, 820, { size: 56, color: C.red });
    magnifier(ctx, 960 + Math.sin(t * 1.2) * 160, 560 + Math.cos(t * 0.9) * 40, 0.9);
  } else {
    // two columns
    const colX = [540, 1380];
    text(ctx, 'MYTH', colX[0], 230, { size: 80, font: FONT_BIG, color: C.red, letter: 8 });
    text(ctx, 'RECORD', colX[1], 230, { size: 80, font: FONT_BIG, color: C.blue, letter: 8 });
    ctx.save(); ctx.strokeStyle = 'rgba(243,233,210,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(960, 200); ctx.lineTo(960, 960); ctx.stroke(); ctx.restore();
    const row = (col, i, str, at, mark, col2) => {
      if (t < at) return;
      const p = easeBack(prog(t, at, 0.45));
      const y = 340 + i * 120;
      text(ctx, str, colX[col] + 40, y, { size: 48, alpha: clamp(p), scale: 0.8 + 0.2 * p });
      text(ctx, mark, colX[col] - (col ? 340 : 330), y, { size: 70, color: col2, alpha: clamp(p) });
    };
    row(0, 0, 'Families sold their homes', q.goldgar, '✗', C.red);
    row(0, 1, 'The economy collapsed', q.goldgar + 0.6, '✗', C.red);
    row(0, 2, 'Everyone lost everything', q.losing, '✗', C.red);
    row(1, 0, 'Wealthy merchants & craftsmen', q.wealthy, '✓', C.green);
    row(1, 1, 'Very few bankruptcies found', q.bankruptcies, '✓', C.green);
    row(1, 2, 'The economy kept growing', q.growing, '✓', C.green);
    row(1, 3, 'Fortunes paid for paper', q.fortunes, '✓', C.green);
    pop(ctx, t, q.records, null, 'Historian Anne Goldgar · archives', 960, 980, { size: 48, color: C.gold });
    if (t > q.myth) {
      ctx.save(); ctx.translate(colX[0] + 20, 760); ctx.rotate(-0.12);
      const p = easeBack(prog(t, q.myth, 0.4));
      ctx.globalAlpha = clamp(p); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      ctx.strokeStyle = C.red; ctx.lineWidth = 10; roundRect(ctx, -230, -80, 460, 160, 16); ctx.stroke();
      text(ctx, 'PROBABLY A MYTH', 0, 6, { size: 74, font: FONT_BIG, color: C.red, letter: 4, shadow: false });
      ctx.restore();
    }
    if (t > q.real) {
      ctx.save(); ctx.translate(colX[1], 850); ctx.rotate(0.12);
      const p = easeBack(prog(t, q.real, 0.4));
      ctx.globalAlpha = clamp(p); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      ctx.strokeStyle = C.green; ctx.lineWidth = 10; roundRect(ctx, -170, -70, 340, 140, 16); ctx.stroke();
      text(ctx, 'REAL', 0, 6, { size: 90, font: FONT_BIG, color: C.green, letter: 8, shadow: false });
      ctx.restore();
    }
  }
};

// ---------- S6b: THE BUBBLE PATTERN ----------
SCENES.s6b = function (ctx, t) {
  const q = CUES.s6b;
  background(ctx, ['#22201C', '#0A0908'], 960, 500);
  if (t < q.e1637 - 0.3) {
    // bubble curve with 5 stages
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
      text(ctx, s.title, px + (i === 4 ? 40 : 0), ty, { size: 46, font: FONT_BIG, color: C.ink, letter: 2, alpha: clamp(p) });
      text(ctx, s.sub, px + (i === 4 ? 40 : 0), ty + 46, { size: 34, color: C.inkDim, alpha: clamp(p) });
    });
    pop(ctx, t, q.bubble, q.st1 - 0.2, 'A BUBBLE', 960, 380, { size: 200, font: FONT_BIG, color: C.gold, letter: 14 });
    pop(ctx, t, q.five, q.st1 - 0.2, 'always the same 5 steps', 960, 540, { size: 66, font: FONT_SCRIPT });
    if (t > q.minsky) {
      pop(ctx, t, q.minsky, null, 'Hyman Minsky · economist', 560, 130, { size: 52, color: C.gold });
      pop(ctx, t, q.kindle, null, 'Charles Kindleberger · historian', 1360, 130, { size: 52, color: C.gold });
    }
    // running crowd at panic
    if (t > q.exit) {
      for (let i = 0; i < 5; i++) {
        const x = 1900 - ((t - q.exit) * 380 + i * 120) % 900;
        stick(ctx, { x, y: 1060, s: 0.7, t, face: 1, walk: t * 14 + i, mouth: 'o', seed: i });
      }
    }
  } else {
    // timeline of bubbles
    const eras = [
      { at: q.e1637, y: '1637', what: 'TULIPS', icon: 'tulip' },
      { at: q.e1840, y: '1840s', what: 'RAILWAYS', icon: 'rail' },
      { at: q.e1929, y: '1929', what: 'STOCKS', icon: 'stock' },
      { at: q.e2000, y: '2000', what: 'DOT-COMS', icon: 'web' },
      { at: q.e2008, y: '2008', what: 'HOUSES', icon: 'house' },
    ];
    ctx.save(); ctx.strokeStyle = 'rgba(243,233,210,0.45)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(160, 640); ctx.lineTo(160 + 1600 * easeOut(prog(t, q.e1637 - 0.3, 1.0)), 640); ctx.stroke(); ctx.restore();
    eras.forEach((e, i) => {
      if (t < e.at) return;
      const p = easeBack(prog(t, e.at, 0.5)); const x = 280 + i * 340;
      ctx.save(); ctx.globalAlpha = clamp(p);
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(x, 640, 16, 0, Math.PI * 2); ctx.fill();
      ctx.translate(x, 470); ctx.scale(0.6 + 0.4 * p, 0.6 + 0.4 * p);
      if (e.icon === 'tulip') tulip(ctx, 0, 90, 0.75, 0, true);
      if (e.icon === 'rail') { ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.fillStyle = '#444'; roundRect(ctx, -80, -40, 120, 70, 8); ctx.fill(); ctx.stroke(); ctx.fillRect(30, -70, 26, 40); for (const wx of [-55, -5, 40]) { ctx.beginPath(); ctx.arc(wx, 45, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
      if (e.icon === 'stock') { ctx.strokeStyle = C.red; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(-30, -50); ctx.lineTo(10, -20); ctx.lineTo(40, -80); ctx.lineTo(90, 70); ctx.stroke(); }
      if (e.icon === 'web') { ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 26, 60, 0, 0, Math.PI * 2); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.stroke(); text(ctx, '.com', 0, 100, { size: 40, font: FONT_BIG, color: C.blue }); }
      if (e.icon === 'house') house(ctx, 0, 80, 0.6);
      ctx.restore();
      text(ctx, e.y, x, 720, { size: 70, font: FONT_BIG, color: C.gold, alpha: clamp(p), letter: 3 });
      text(ctx, e.what, x, 790, { size: 50, font: FONT_BIG, alpha: clamp(p), letter: 4 });
    });
    pop(ctx, t, q.different, null, 'Different century.', 700, 200, { size: 80 });
    pop(ctx, t, q.same, null, 'Same five steps.', 1250, 200, { size: 80, color: C.gold });
  }
};

// ---------- S7: ALTERNATE ENDING ----------
SCENES.s7 = function (ctx, t) {
  const q = CUES.s7;
  background(ctx, ['#1C2738', '#080B10'], 960, 420);
  ground(ctx, 900);
  // shop again, calm
  ctx.save(); ctx.fillStyle = '#4A3628'; ctx.fillRect(1180, 720, 520, 180);
  ['#8E3B46', '#3E6E8E', '#C9A447', '#5E8B4A'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(1210 + i * 120, 600, 100, 90); });
  ctx.restore();
  stick(ctx, { x: 820, y: 900, s: 1.45, t, scarf: true, arms: t > q.sleep ? POSE.cheer : POSE.idle, mouth: t > q.fool && t < q.shop ? 'flat' : 'smile' });
  // neighbor celebrating far away, small
  if (t > q.celebrate && t < q.shop) {
    const a = win(t, q.celebrate, q.shop);
    stick(ctx, { x: 300, y: 900, s: 0.8, t, hat: 'tall', arms: POSE.cheer, mouth: 'big', alpha: a, bob: Math.abs(Math.sin(t * 6)) * -12, seed: 3 });
    pop(ctx, t, q.fool, q.shop - 0.2, 'feel like a fool... for a few weeks', 960, 420, { size: 56, font: FONT_SCRIPT });
  }
  pop(ctx, t, q.waited, q.celebrate, 'What if you chose B: WAIT?', 960, 160, { size: 80 });
  pop(ctx, t, q.missed, q.celebrate, 'You missed a chance.', 760, 300, { size: 60 });
  pop(ctx, t, q.future, q.celebrate, 'Not your future.', 1180, 380, { size: 70, color: C.gold });
  if (t > q.shop) {
    pop(ctx, t, q.shop, null, '✓ your shop', 600, 200, { size: 64, color: C.green });
    pop(ctx, t, q.savings, null, '✓ your savings', 960, 200, { size: 64, color: C.green });
    pop(ctx, t, q.sleep, null, '✓ your sleep', 1320, 200, { size: 64, color: C.green });
  }
  if (t > q.sometimes) {
    pop(ctx, t, q.sometimes, null, 'Sometimes the best investment decision', 960, 330, { size: 58 });
    pop(ctx, t, q.nothing, null, 'is doing NOTHING.', 960, 420, { size: 90, font: FONT_BIG, color: C.gold, letter: 6 });
  }
};

// ---------- S8: TODAY + OUTRO ----------
SCENES.s8 = function (ctx, t) {
  const q = CUES.s8;
  background(ctx, ['#1E2620', '#080A08'], 960, 450);
  if (t < q.choose) {
    ground(ctx, 920);
    // morph: Jan (hat) -> modern figure with phone
    const m = easeInOut(prog(t, q.behavior, 1.0));
    stick(ctx, { x: 760, y: 920, s: 1.45, t, scarf: true, hat: m < 0.5 ? 'tall' : null, prop: m < 0.5 ? 'paper' : 'phone', arms: POSE.hold, mouth: 'o', alpha: 1 });
    pop(ctx, t, q.changed, q.newTulip, 'The flower changed.', 960, 160, { size: 74 });
    pop(ctx, t, q.behavior, q.newTulip, "The behavior didn't.", 960, 250, { size: 74, color: C.gold });
    if (t > q.newTulip) {
      // giant phone with chart and question mark
      const p = easeBack(prog(t, q.newTulip, 0.6));
      ctx.save(); ctx.translate(1340, 560); ctx.scale(p, p);
      ctx.fillStyle = '#0E0E0E'; ctx.strokeStyle = C.ink; ctx.lineWidth = 8; roundRect(ctx, -200, -360, 400, 720, 40); ctx.fill(); ctx.stroke();
      ctx.restore();
      if (p > 0.6) {
        const r = clamp((t - q.newTulip) / 5);
        priceGraph(ctx, 1170, 820, 340, 520, x => 0.05 + 0.9 * Math.pow(x, 2.4), r, C.green, '???');
        text(ctx, '?', 1340, 450, { size: 260, font: FONT_BIG, color: 'rgba(243,233,210,0.18)' });
      }
      pop(ctx, t, q.paper, q.question - 0.2, 'a new paper promise', 560, 200, { size: 58, font: FONT_SCRIPT });
      if (t > q.voice && t < q.question) speech(ctx, 560, 320, 'Prices only go UP!', clamp(prog(t, q.voice, 0.3)), 52);
      pop(ctx, t, q.question, null, 'Without the crowd,', 560, 200, { size: 66 });
      pop(ctx, t, q.crowd + 0.6, null, 'what is it actually worth?', 560, 290, { size: 66, color: C.gold });
    }
  } else {
    // outro: A or B? + next episode teaser
    const p1 = t < q.next ? 1 : 1 - easeInOut(prog(t, q.next, 0.6));
    if (p1 > 0) {
      ctx.save(); ctx.globalAlpha = p1;
      text(ctx, 'What did YOU choose?', 960, 260, { size: 100, alpha: easeOut(prog(t, q.choose, 0.5)) });
      pop(ctx, t, q.aorb, null, 'A', 720, 560, { size: 300, font: FONT_BIG, color: C.gold });
      pop(ctx, t, q.aorb + 0.3, null, 'or', 960, 580, { size: 90, font: FONT_SCRIPT });
      pop(ctx, t, q.aorb + 0.6, null, 'B', 1200, 560, { size: 300, font: FONT_BIG, color: C.blue });
      pop(ctx, t, q.comments, null, '💬 tell me in the comments', 960, 830, { size: 60 });
      ctx.restore();
    }
    if (t > q.next) {
      const a = easeOut(prog(t, q.next, 0.6));
      ctx.save(); ctx.globalAlpha = a;
      text(ctx, 'NEXT EPISODE', 960, 150, { size: 60, font: FONT_BIG, color: C.gold, letter: 10 });
      pop(ctx, t, q.london, null, 'LONDON · 1720', 960, 250, { size: 110, font: FONT_BIG, letter: 8 });
      pop(ctx, t, q.southSea, null, 'THE SOUTH SEA BUBBLE', 960, 370, { size: 90, font: FONT_BIG, color: C.blue, letter: 6 });
      ground(ctx, 940);
      waves(ctx, 860, t, 0.35);
      ship(ctx, 1450, 860, 1.0, t);
      if (t > q.newton) {
        stick(ctx, { x: 700, y: 940, s: 1.4, t, hat: 'wig', arms: POSE.headHands, mouth: 'frown', alpha: clamp(prog(t, q.newton, 0.5)), seed: 9 });
        pop(ctx, t, q.newton + 0.2, null, 'Isaac Newton?', 700, 560, { size: 60, font: FONT_SCRIPT });
      }
      ctx.restore();
    }
  }
};

// ---------- END CARD (YouTube end screen area) ----------
SCENES.end = function (ctx, t) {
  background(ctx, ['#1C1915', '#080706'], 960, 500);
  const a = easeOut(prog(t, 0, 0.8));
  ctx.save(); ctx.globalAlpha = a;
  text(ctx, 'IF IT WERE YOU', 960, 150, { size: 110, font: FONT_BIG, letter: 10 });
  ctx.strokeStyle = C.green; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(700, 215); ctx.lineTo(1220, 215); ctx.stroke();
  // placeholders for end-screen elements (video + subscribe)
  ctx.setLineDash([18, 14]); ctx.strokeStyle = 'rgba(243,233,210,0.35)'; ctx.lineWidth = 4;
  roundRect(ctx, 260, 330, 820, 462, 20); ctx.stroke();
  ctx.beginPath(); ctx.arc(1440, 560, 170, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'NEXT: The South Sea Bubble', 670, 850, { size: 54 });
  text(ctx, 'Subscribe', 1440, 800, { size: 54, color: C.gold });
  stick(ctx, { x: 1440, y: 650, s: 0.9, t, scarf: true, arms: waveArm(t), mouth: 'smile' });
  text(ctx, 'Jan is fictional · prices approximate · sources in the description · not financial advice', 960, 1010, { size: 30, color: C.inkDim });
  ctx.restore();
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

let _labelPrev = { kind: null, at: -10 };
function drawFrame(ctx, T) {
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) { if (T >= s.from && T < s.to) { seg = s; break; } }
  const t = T - seg.start;
  ctx.save();
  ctx.clearRect(0, 0, 1920, 1080);
  SCENES[seg.id](ctx, t);
  // HUD
  const st = hudState(seg, t);
  const fadeIn = clamp((t + 0.2) / 0.5);
  labelBadge(ctx, st.label, st.label ? fadeIn : 0);
  if (st.wealth !== null) wealthCounter(ctx, st.wealth, fadeIn, st.wealthColor, st.wealthLabel, st.shake, T);
  sourceNote(ctx, st.source, 1);
  // chapter card during the gap before audio
  if (seg.chapter && t < 0) chapterCard(ctx, seg.chapter, (t + seg.gap) / seg.gap);
  // brief dip between scenes without a chapter card
  if (!seg.chapter && seg.id === 's1' && t < 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(-t / seg.gap)})`; ctx.fillRect(0, 0, 1920, 1080); }
  finishFrame(ctx, T);
  // global fade-in at very start, fade-out at very end
  if (T < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - T / 0.6})`; ctx.fillRect(0, 0, 1920, 1080); }
  if (T > TOTAL - 1.0) { ctx.fillStyle = `rgba(0,0,0,${clamp((T - (TOTAL - 1.0)) / 1.0)})`; ctx.fillRect(0, 0, 1920, 1080); }
  ctx.restore();
}
