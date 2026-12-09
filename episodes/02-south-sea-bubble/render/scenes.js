// Episode 2: The South Sea Bubble. Each scene gets (ctx, t), t = seconds relative to that scene's audio start.
const EP_SUB = 'THE SOUTH SEA BUBBLE · 1720';
const SCENES = {};
const DARK = '#0E0C0B';

// ---------- the 1720 price path (month 0 = 1 Jan) ----------
const PRICE_PTS = [[0, 128], [1, 160], [2, 185], [3, 240], [3.97, 350], [4.97, 600], [5.97, 950], [6.3, 1000], [7.1, 900], [7.97, 775], [8.5, 520], [9.5, 200], [10.5, 170], [11.5, 124], [12, 124]];
function priceAt(m) {
  for (let i = 1; i < PRICE_PTS.length; i++) if (m <= PRICE_PTS[i][0]) { const [a, pa] = PRICE_PTS[i - 1], [b, pb] = PRICE_PTS[i]; return lerp(pa, pb, (m - a) / (b - a)); }
  return 124;
}
// month reached as a function of a list of [t, month] keys (eased between)
function monthAt(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return lerp(keys[i - 1][1], keys[i][1], easeInOut((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
}
const MONTHS = 'JFMAMJJASOND';
// draws the stock chart up to month m; returns tip in world coords
function stockChart(ctx, gx, gy, gw, gh, m, color, o = {}) {
  const maxP = 1150, X = mm => gx + mm / 12 * gw, Y = p => gy - p / maxP * gh;
  ctx.save();
  ctx.strokeStyle = 'rgba(42,36,32,0.08)'; ctx.lineWidth = 2;
  for (const p of [250, 500, 750, 1000]) { ctx.beginPath(); ctx.moveTo(gx, Y(p)); ctx.lineTo(gx + gw, Y(p)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(42,36,32,0.6)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 12; i++) text(ctx, MONTHS[i], X(i + 0.5), gy + 30, { size: 30, font: FONT_BIG, color: C.inkDim, shadow: false, world: true });
  for (const p of [250, 500, 750, 1000]) text(ctx, '£' + p, gx - 16, Y(p), { size: 28, font: FONT_BIG, color: C.inkDim, align: 'right', shadow: false, world: true });
  text(ctx, o.label || 'SOUTH SEA STOCK · 1720', gx + 10, gy - gh - 28, { size: 34, font: FONT_BIG, color: C.inkDim, align: 'left', letter: 3, shadow: false, world: true });
  if (o.baseline) {
    ctx.save(); ctx.setLineDash([14, 12]); ctx.strokeStyle = 'rgba(47,111,214,0.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(gx, Y(128)); ctx.lineTo(gx + gw, Y(128)); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  ctx.beginPath(); let tip = null;
  const N = Math.max(1, Math.ceil(m * 14));
  for (let i = 0; i <= N; i++) { const mm = m * i / N, px = X(mm); let py = Y(priceAt(mm)); if (o.fall && mm > 8.4) py += o.fall * 900 * (mm - 8.4) / 3.6; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); tip = { x: px, y: py }; }
  ctx.stroke(); ctx.restore();
  if (tip) { ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(tip.x, tip.y, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  return { tip, X, Y };
}
// "YOUR £100" coin pile, height grows with value
function yourPile(ctx, x, y, value, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  const n = Math.max(1, Math.round(value / 22));
  for (let i = 0; i < n; i++) coin(ctx, x + (rand(i * 2.1) - 0.5) * 8, y - i * 10, 34);
  ctx.restore();
  text(ctx, 'YOUR £100', x, y + 46, { size: 34, font: FONT_BIG, color: C.ink, letter: 2, world: true, alpha: a });
  text(ctx, '≈ £' + Math.round(value / 10) * 10, x, y - n * 10 - 46, { size: 48, font: FONT_BIG, color: C.green, world: true, alpha: a });
}
function newton(ctx, x, y, s, t, o = {}) { return stick(ctx, { x, y, s, t, hat: 'wig', shirt: '#5B4A7A', seed: 9, ...o }); }
function edmund(ctx, x, y, s, t, o = {}) { return stick(ctx, { x, y, s, t, scarf: true, shirt: '#B84A5A', seed: 1, ...o }); }
function spotlight(ctx, x, y, r, a = 1) {
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, `rgba(255,236,190,${0.55 * a})`); g.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function londonStreet(ctx, t, seed = 5, grey = false) {
  sky(ctx, grey ? '#B9C2CC' : '#9CCBEA', grey ? '#EDE6DA' : '#FFF2DA'); clouds(ctx, t, 90, 5, seed, grey ? 40 : 14);
  stPauls(ctx, 1560, 640, 0.9);
  canalStreet(ctx, 720, 1.1, seed); cobbles(ctx, 720, 420, grey ? '#CFC2A8' : '#D9C7A3');
  if (grey) { ctx.fillStyle = 'rgba(120,130,150,0.18)'; ctx.fillRect(-400, -300, 2720, 1680); }
}
function carriage(ctx, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.fillStyle = '#7A2E3A'; roundRect(ctx, -110, -170, 220, 110, 18); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#CDE8F5'; ctx.fillRect(-80, -150, 60, 50); ctx.strokeRect(-80, -150, 60, 50); ctx.fillRect(20, -150, 60, 50); ctx.strokeRect(20, -150, 60, 50);
  ctx.fillStyle = C.coinGold; ctx.fillRect(-110, -176, 220, 8);
  for (const wx of [-70, 70]) { ctx.fillStyle = '#5A3B26'; ctx.beginPath(); ctx.arc(wx, -40, 40, 0, Math.PI * 2); ctx.stroke(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI + t * 3; ctx.beginPath(); ctx.moveTo(wx - Math.cos(a) * 40, -40 - Math.sin(a) * 40); ctx.lineTo(wx + Math.cos(a) * 40, -40 + Math.sin(a) * 40); ctx.stroke(); } }
  ctx.restore();
}

// ---------- S1: COLD OPEN ----------
SCENES.s1 = function (ctx, t) {
  const q = CUES.s1;
  if (t < q.welcome) {
    ctx.fillStyle = DARK; ctx.fillRect(-400, -300, 2720, 1680);
    const swing = easeInOut(prog(t, q.step, 1.6));           // spotlight moves from Newton to Edmund
    const nx = lerp(960, 560, swing);
    // a point of light becomes Newton
    const born = easeOut(prog(t, 0.2, 1.8));
    spotlight(ctx, nx, 640, 120 + 520 * born, 1 - 0.65 * swing);
    if (t < q.newton) { ctx.save(); ctx.fillStyle = '#FFF4D6'; ctx.beginPath(); ctx.arc(960, 600, 6 + 20 * prog(t, 0.2, 1.4), 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    const na = clamp(prog(t, q.newton - 0.3, 0.8)) * (1 - 0.6 * swing);
    const holding = (t > q.makes && t < q.sells) || (t > q.buysBack);
    if (na > 0) newton(ctx, nx, 900, 1.5, t, { alpha: na, color: '#F7EEDB', headFill: '#2A2420', arms: t > q.fortune && t < q.step ? POSE.headHands : (t > q.watches && t < q.buysBack ? POSE.think : (holding ? POSE.hold : POSE.idle)), prop: holding && !(t > q.fortune && t < q.step) ? 'paper' : null, mouth: t > q.fortune ? 'frown' : (t > q.makes && t < q.watches ? 'smile' : 'flat') });
    // profit coins after selling
    if (t > q.sells && t < q.fortune) { const p = easeBack(prog(t, q.sells, 0.5)); ctx.save(); ctx.globalAlpha = clamp(p); coinStack(ctx, nx + 200, 900, Math.floor(4 + 6 * p), 30); ctx.restore(); pop(ctx, t, q.sells + 0.2, q.watches, '+ PROFIT', nx + 200, 700, { size: 70, font: FONT_BIG, color: bright(C.green), dark: true, world: true }); }
    // a glowing price line keeps climbing behind him
    if (t > q.watches && t < q.fortune + 0.3) {
      const r = easeInOut(prog(t, q.watches, 2.6));
      ctx.save(); ctx.strokeStyle = '#F2C14E'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.shadowColor = '#F2C14E'; ctx.shadowBlur = 20; ctx.beginPath();
      for (let i = 0; i <= 40 * r; i++) { const u = i / 40; const x = 1150 + u * 600, y = 820 - Math.pow(u, 2.2) * 600; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.restore();
    }
    pop(ctx, t, q.makes, q.sells, 'He makes money.', 960, 180, { size: 66, color: C.light });
    pop(ctx, t, q.sells, q.watches, 'He sells. Smart.', 960, 180, { size: 66, color: C.light });
    pop(ctx, t, q.buysBack, q.fortune, '...and buys back in. At almost twice the price.', 960, 180, { size: 62, color: bright(C.gold), dark: true });
    if (t > q.fortune - 0.05 && t < q.line) {
      const fl = clamp(1 - (t - q.fortune) / 0.5); ctx.fillStyle = `rgba(200,30,20,${0.35 * fl})`; ctx.fillRect(-400, -300, 2720, 1680);
    }
    stamp(ctx, 1320, 470, '−£20,000', prog(t, q.fortune, 0.35) * (t < q.line + 0.2 ? 1 : clamp(1 - (t - q.line - 0.2) / 0.4)), bright(C.red), -0.1, 120);
    // open loop: the famous (censored) quote
    if (t > q.line - 0.2 && t < q.step + 0.3) {
      const a = win(t, q.line - 0.2, q.step + 0.3);
      ctx.save(); ctx.globalAlpha = a;
      text(ctx, '"I can calculate the motions of', 1240, 400, { size: 54, font: FONT_SCRIPT, color: C.light });
      text(ctx, 'the heavenly bodies, but not ████████████"', 1240, 470, { size: 54, font: FONT_SCRIPT, color: C.light });
      text(ctx, '— Isaac Newton?', 1300, 545, { size: 44, font: FONT_SCRIPT, color: C.lightDim });
      ctx.restore();
      pop(ctx, t, q.why, q.step + 0.1, '?', 1640, 330, { size: 220, font: FONT_BIG, color: bright(C.red), dark: true });
      pop(ctx, t, q.line, q.step + 0.1, 'answer at the end', 1240, 640, { size: 40, font: FONT_BIG, color: bright(C.gold), dark: true, letter: 4 });
    }
    // the spotlight finds Edmund
    if (t > q.step) {
      const ea = clamp(prog(t, q.step + 0.5, 0.8));
      spotlight(ctx, 1320, 640, 560 * ea, ea);
      edmund(ctx, 1320, 900, 1.5, t, { alpha: ea, color: '#F7EEDB', headFill: '#2A2420', prop: 'bag', arms: POSE.hold, mouth: t > q.you ? 'o' : 'flat' });
      pop(ctx, t, q.deciding, null, "This time, Newton isn't deciding.", 960, 170, { size: 60, color: C.light });
      pop(ctx, t, q.you, null, 'YOU ARE.', 1320, 420, { size: 150, font: FONT_BIG, color: bright(C.gold), dark: true, letter: 10, world: true });
    }
  } else {
    const lt = t - q.welcome;
    sunburst(ctx, 960, 700, t);
    crowd(ctx, t, { y: 860, n: 12, s: 0.62, mode: 'cheer', dim: 0.35, seed: 31, gap: [560, 1360] });
    const a = easeOut(prog(lt, 0, 0.6));
    ctx.save(); ctx.globalAlpha = a;
    edmund(ctx, 960, 840, 1.25, t, { arms: waveArm(t), mouth: 'smile' });
    newton(ctx, 700, 850, 1.0, t, { arms: POSE.shrug, mouth: 'smile' });
    coinStack(ctx, 1230, 850, 7, 30);
    text(ctx, 'IF IT WERE YOU', 960, 250, { size: 170, font: FONT_BIG, letter: 12, color: C.ink, scale: 0.9 + 0.1 * easeBack(prog(lt, 0, 0.6)) });
    ctx.restore();
    pop(ctx, t, q.welcome + 0.6, null, "history's biggest money stories", 960, 400, { size: 58, color: C.gold });
    pop(ctx, t, q.choices, null, 'You make the choices.', 640, 990, { size: 52 });
    pop(ctx, t, q.history, null, 'History tells you how it ends.', 1280, 990, { size: 52, color: C.gold });
  }
};

// ---------- S2: KNOW YOUR WORLD [HISTORY, cool blue] ----------
SCENES.s2 = function (ctx, t) {
  const q = CUES.s2;
  if (t < q.company) {
    ctx.fillStyle = '#C7DDEB'; ctx.fillRect(-400, -300, 2720, 1680);
    waves(ctx, 200, t, 0.18); waves(ctx, 900, t, 0.18);
    britain(ctx, 900, 600, 1.35);
    ctx.save(); ctx.fillStyle = C.redDark; ctx.beginPath(); ctx.arc(1010, 820, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    text(ctx, 'LONDON', 1010, 860, { size: 40, font: FONT_BIG, color: '#3A2A18', letter: 3, world: true });
    stPauls(ctx, 1300, 860, 0.55);
    // the debt pile falls onto the island
    const h = 760 * easeOut(prog(t, q.debt, 3.2));
    if (h > 0) { const drop = (1 - easeOut(prog(t, q.debt, 0.6))) * -400; ctx.save(); ctx.translate(0, drop); debtPile(ctx, 980, 830, h, t); ctx.restore(); }
    pop(ctx, t, -0.3, q.debt, 'BRITAIN · 1720', 960, 150, { size: 110, font: FONT_BIG, letter: 10 });
    pop(ctx, t, q.millions, q.card - 0.1, 'NATIONAL DEBT: TENS OF MILLIONS OF £', 960, 140, { size: 72, font: FONT_BIG, color: C.red, letter: 3 });
    if (t > q.card) {
      // a giant overdue credit card
      const p = easeBack(prog(t, q.card, 0.5));
      ctx.save(); ctx.translate(1500, 360); ctx.rotate(-0.1); ctx.scale(p, p);
      ctx.fillStyle = '#1F4E79'; roundRect(ctx, -230, -140, 460, 280, 26); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = C.coinGold; roundRect(ctx, -180, -70, 70, 52, 8); ctx.fill();
      ctx.restore();
      text(ctx, 'KINGDOM OF GREAT BRITAIN', 1500, 450, { size: 30, font: FONT_BIG, color: C.light, letter: 2, shadow: false, rot: -0.1, alpha: clamp(p) });
      text(ctx, '**** **** **** 1720', 1490, 400, { size: 40, font: FONT_BIG, color: C.light, letter: 2, shadow: false, rot: -0.1, alpha: clamp(p) });
      stamp(ctx, 1520, 330, 'OVERDUE', prog(t, q.card + 0.9, 0.35), C.red, 0.15, 70);
    }
  } else if (t < q.offer) {
    sky(ctx, '#A9CBE4', '#F1F2EC'); clouds(ctx, t, 100, 4, 9, 12);
    cobbles(ctx, 820, 400, '#D3CBB8');
    companyHouse(ctx, 960, 820, 1.0);
    text(ctx, 'est. 1711', 960, 300, { size: 40, font: FONT_SCRIPT, color: C.ink, alpha: prog(t, q.company, 0.5), world: true });
    const dx = lerp(960, 640, easeOut(prog(t, q.company + 0.6, 1.2)));
    stick(ctx, { x: dx, y: 920, s: 1.3, t, hat: 'tall', shirt: '#1F4E79', arms: t > q.paper && t < q.slave ? POSE.point : POSE.idle, mouth: t < q.slave ? 'smile' : 'flat', face: 1, seed: 21 });
    if (t > q.paper && t < q.slave + 0.3) {
      const a = win(t, q.paper, q.slave + 0.3);
      ctx.save(); ctx.globalAlpha = a; ship(ctx, 1520, 760, 0.9, t); ctx.restore();
      text(ctx, 'ON PAPER: TRADE WITH SPANISH AMERICA', 960, 150, { size: 64, font: FONT_BIG, color: C.blue, letter: 3, alpha: a });
    }
    if (t > q.slave) {
      // sober beat: no jokes, no animation flourish
      const a = clamp(prog(t, q.slave, 0.6));
      ctx.save(); ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#2A2420'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
      text(ctx, 'In reality: its main promised business', 960, 300, { size: 62, color: C.light, alpha: a });
      text(ctx, 'was the slave trade (the "Asiento").', 960, 380, { size: 62, color: C.light, alpha: a });
      text(ctx, 'And even that barely made money.', 960, 480, { size: 52, color: C.lightDim, alpha: clamp(prog(t, q.slave + 3.5, 0.6)) });
    }
  } else {
    interior(ctx, '#E3E9EE', 920, '#B9A27E');
    windowPane(ctx, 160, 160, 240, 300, '#D7EAF5');
    ctx.save(); ctx.fillStyle = '#C8553D'; ctx.fillRect(1540, 120, 160, 260); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1540, 120, 160, 260); ctx.restore();
    if (t < q.how) {
      table(ctx, 960, 760, 520);
      stick(ctx, { x: 620, y: 920, s: 1.35, t, hat: 'tall', shirt: '#1F4E79', arms: POSE.point, mouth: 'smile', face: 1, seed: 21 });
      const gov = stick(ctx, { x: 1300, y: 920, s: 1.35, t, hat: 'wig', shirt: '#6A3A2A', face: -1, arms: POSE.idle, mouth: t > q.give + 1.6 ? 'o' : 'flat', seed: 22 });
      const slide = easeInOut(prog(t, q.offer + 0.3, 1.2));
      paperSheet(ctx, lerp(760, 1120, slide), 730, 0.8, -0.2 + slide * 0.3);
      text(ctx, 'GOVERNMENT', 1300, 580, { size: 40, font: FONT_BIG, color: C.inkDim, letter: 3, world: true });
      text(ctx, 'SOUTH SEA CO.', 620, 580, { size: 40, font: FONT_BIG, color: C.inkDim, letter: 3, world: true });
      if (t > q.give) speech(ctx, 700, 440, 'Give us your debt.', clamp(prog(t, q.give, 0.3)), 54);
      if (t > q.give + 1.4) speech(ctx, 1360, 360, '...You WANT it?', clamp(prog(t, q.give + 1.4, 0.3)), 54);
    } else {
      // how the swap works
      const swap = easeInOut(prog(t, q.swap, 1.6));
      text(ctx, 'THE DEAL', 960, 130, { size: 90, font: FONT_BIG, letter: 8, alpha: prog(t, q.how, 0.4) });
      crowd(ctx, t, { y: 900, n: 5, s: 0.95, mode: 'idle', seed: 61, x0: 120, x1: 760, noHats: false });
      text(ctx, 'PEOPLE THE GOVERNMENT OWES', 440, 560, { size: 38, font: FONT_BIG, color: C.inkDim, letter: 2, world: true });
      for (let i = 0; i < 5; i++) {
        const x0 = 180 + i * 130, x1 = 1220 + (i % 3) * 120, y0 = 700, y1 = 420 + Math.floor(i / 3) * 140;
        const x = lerp(x0, x1, swap), y = lerp(y0, y1, swap) - Math.sin(swap * Math.PI) * 120;
        paperSheet(ctx, x, y, 0.6, -0.2 + i * 0.1, swap < 0.5 ? 'IOU' : 'SHARE');
      }
      if (t > q.swap) { ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(820, 600); ctx.lineTo(1080, 600); ctx.lineTo(1050, 575); ctx.moveTo(1080, 600); ctx.lineTo(1050, 625); ctx.stroke(); ctx.restore(); }
      text(ctx, 'IOUs  →  SOUTH SEA SHARES', 960, 240, { size: 60, font: FONT_BIG, color: C.blue, letter: 3, alpha: prog(t, q.swap, 0.4) });
      if (t > q.catch) {
        // the catch: price up → fewer shares to hand out → more left to sell
        const a = clamp(prog(t, q.catch, 0.4));
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#FBF4E4'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
        pop(ctx, t, q.catch, null, 'THE CATCH', 960, 130, { size: 100, font: FONT_BIG, color: C.red, letter: 8 });
        const k = clamp(prog(t, q.higher, 3.0));
        const price = lerp(128, 500, easeInOut(k));
        // price bar
        const bar = (x, h, col, label) => { ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.fillRect(x - 70, 860 - h, 140, h); ctx.strokeRect(x - 70, 860 - h, 140, h); ctx.restore(); text(ctx, label, x, 900, { size: 38, font: FONT_BIG, color: C.ink, letter: 2, world: true }); };
        if (t > q.higher) {
          bar(520, price * 0.9, C.green, 'SHARE PRICE');
          bar(960, 460 * 128 / price, C.blue, 'SHARES HANDED OUT');
          text(ctx, '£' + Math.round(price), 520, 820 - price * 0.9, { size: 50, font: FONT_BIG, color: C.green, world: true });
        }
        if (t > q.keeps) {
          const kp = easeOut(prog(t, q.keeps, 1.5));
          bar(1400, 460 * (1 - 128 / price) * kp + 10, C.gold, 'LEFT FOR THE COMPANY');
          text(ctx, '$$$', 1400, 820 - 460 * (1 - 128 / price) * kp, { size: 60, font: FONT_BIG, color: C.gold, world: true });
        }
      }
      if (t > q.goal) {
        const a = clamp(prog(t, q.goal, 0.3));
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#FBF4E4'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
        text(ctx, 'ONE GOAL:', 960, 280, { size: 80, font: FONT_BIG, letter: 6, alpha: a });
        pop(ctx, t, q.push, null, 'PUSH.', 400, 520, { size: 190, font: FONT_BIG, color: C.ink, letter: 6 });
        pop(ctx, t, q.push + 0.55, null, 'THE PRICE.', 960, 520, { size: 190, font: FONT_BIG, color: C.ink, letter: 6 });
        pop(ctx, t, q.push + 1.15, null, 'UP.', 1540, 520, { size: 230, font: FONT_BIG, color: C.green, letter: 6 });
        if (t > q.push + 1.15) { const r = easeOut(prog(t, q.push + 1.2, 0.8)); ctx.save(); ctx.strokeStyle = C.green; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1560, 900); ctx.lineTo(1560, 900 - 220 * r); ctx.moveTo(1510, 900 - 170 * r); ctx.lineTo(1560, 900 - 220 * r); ctx.lineTo(1610, 900 - 170 * r); ctx.stroke(); ctx.restore(); }
      }
    }
  }
};

// ---------- S3: EDMUND · EXCHANGE ALLEY · DECISION 1 ----------
SCENES.s3 = function (ctx, t) {
  const q = CUES.s3;
  if (t < q.jan) {
    interior(ctx, '#F5E4C6', 900, '#C99A66');
    // family portrait
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 12; ctx.strokeRect(300, 190, 300, 230); ctx.fillStyle = '#FFF6E2'; ctx.fillRect(306, 196, 288, 218); ctx.restore();
    stick(ctx, { x: 390, y: 400, s: 0.55, t: 0, scarf: true, mouth: 'smile', bob: 0, arms: POSE.idle });
    stick(ctx, { x: 480, y: 400, s: 0.55, t: 0, mouth: 'smile', bob: 0, arms: POSE.idle, shirt: '#C8553D', hat: null, seed: 3 });
    stick(ctx, { x: 540, y: 400, s: 0.35, t: 0, mouth: 'smile', bob: 0, arms: POSE.cheer, shirt: '#E0A458', seed: 4 });
    if (t > q.family) { const p = easeBack(prog(t, q.family, 0.5)); ctx.save(); ctx.translate(560, 220); ctx.scale(p, p); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(-40, -20, -10, -40, 0, -18); ctx.bezierCurveTo(10, -40, 40, -20, 0, 12); ctx.fill(); ctx.restore(); }
    // silk shop counter
    ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(1180, 720, 560, 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1180, 720, 560, 180);
    ['#B84A5A', '#5B4A9A', '#E0B447', '#2E8B8B', '#D97AA6'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(1200 + i * 106, 590, 90, 130); ctx.strokeRect(1200 + i * 106, 590, 90, 130); ctx.beginPath(); ctx.moveTo(1245 + i * 106, 720); ctx.quadraticCurveTo(1260 + i * 106 + Math.sin(t * 2 + i) * 8, 800, 1240 + i * 106, 880); ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; });
    ctx.restore();
    const ex = lerp(-100, 860, easeOut(prog(t, q.edmund - 1.2, 1.6)));
    edmund(ctx, ex, 900, 1.4, t, { walk: t < q.edmund + 0.4 ? t * 9 : null, arms: t > q.saved ? POSE.hold : null, prop: t > q.saved ? 'bag' : null, mouth: 'smile' });
    pop(ctx, t, -0.4, q.edmund - 0.3, 'FICTIONAL CHARACTER', 960, 560, { size: 94, font: FONT_BIG, color: C.orange, letter: 8 });
    pop(ctx, t, 1.8, q.edmund - 0.3, '· real world ·', 960, 660, { size: 68, font: FONT_SCRIPT, color: C.blue });
    if (t > q.edmund) {
      const p = easeBack(prog(t, q.edmund, 0.5));
      ctx.save(); ctx.globalAlpha = clamp(p); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4; roundRect(ctx, ex - 140, 520, 280, 80, 12); ctx.fill(); ctx.stroke(); ctx.restore();
      text(ctx, 'EDMUND', ex, 562, { size: 62, font: FONT_BIG, color: '#1A1613', shadow: false, letter: 6, world: true, alpha: clamp(p) });
    }
    pop(ctx, t, q.silk, null, 'Silk merchant · near Cheapside', 1460, 520, { size: 54, font: FONT_SCRIPT, world: true });
    pop(ctx, t, q.saved, null, 'SAVINGS: £500 (10 YEARS)', 960, 170, { size: 86, font: FONT_BIG, color: C.gold, letter: 4 });
    if (t > q.house) { const p = easeBack(prog(t, q.house, 0.5)); ctx.save(); ctx.globalAlpha = clamp(p); house(ctx, 600, 880, 0.6 * p, '#E0A458'); ctx.restore(); text(ctx, '≈ a house', 600, 660, { size: 46, font: FONT_SCRIPT, alpha: clamp(p), world: true }); }
  } else if (t < q.decision - 0.3) {
    const hist = t > q.true && t < q.decision;
    if (t < q.coffee) {
      // Exchange Alley outside
      sky(ctx, '#B7D3E8', '#FBF0DC');
      ctx.fillStyle = '#C9B48E'; ctx.fillRect(-400, 700, 2720, 600);
      for (let i = 0; i < 2; i++) { const x = i ? 1280 : -200; ctx.fillStyle = i ? '#B5838D' : '#8C5E58'; ctx.fillRect(x, 80, 840, 640); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(x, 80, 840, 640); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = '#F2D48A'; ctx.fillRect(x + 80 + c * 180, 140 + r * 140, 70, 90); ctx.strokeRect(x + 80 + c * 180, 140 + r * 140, 70, 90); } }
      crowd(ctx, t, { y: 860, n: 10, s: 0.75, mode: 'walk', seed: 71, speed: 80, x0: 500, x1: 1420 });
      crowd(ctx, t, { y: 1000, n: 8, s: 1.0, mode: 'talk', seed: 77, papers: true });
      signboard(ctx, 960, 200, 'EXCHANGE ALLEY', prog(t, q.alley, 0.5), 0, '#1F4E79');
      signboard(ctx, 400, 420, "JONATHAN'S", prog(t, q.alley + 2.2, 0.5), -0.05);
      signboard(ctx, 1520, 420, "GARRAWAY'S", prog(t, q.alley + 3.0, 0.5), 0.05);
      pop(ctx, t, q.jan, q.alley - 0.2, 'LONDON · JANUARY 1720', 960, 330, { size: 100, font: FONT_BIG, letter: 8 });
      pop(ctx, t, q.noExchange, q.alley - 0.2, 'no stock exchange building yet', 960, 440, { size: 58, font: FONT_SCRIPT });
    } else {
      coffeeHouse(ctx, t, ['SOUTH SEA  128', 'BANK  150', 'E. INDIA  200'], t > q.talking);
      crowd(ctx, t, { y: 820, n: 12, s: 0.7, mode: 'talk', dim: 0.45, seed: 81, gap: [700, 1220] });
      cupTable(ctx, 420, 780); cupTable(ctx, 1500, 780);
      steam(ctx, 360, 740, t); steam(ctx, 1550, 740, t);
      crowd(ctx, t, { y: 930, n: 4, s: 1.0, mode: 'papers', seed: 91, x0: 1250, x1: 1900 });
      edmund(ctx, 820, 930, 1.3, t, { arms: t > q.leans ? POSE.think : POSE.hold, mouth: t > q.whisper ? 'o' : 'smile', prop: t < q.leans ? 'paper' : null });
      const lean = t > q.leans ? 14 * easeOut(prog(t, q.leans, 0.6)) : 0;
      stick(ctx, { x: 560, y: 930, s: 1.3, t, face: 1, hat: 'tall', lean, shirt: '#3E7CB1', arms: POSE.hold, mouth: t > q.whisper ? 'smile' : 'flat', seed: 12 });
      pop(ctx, t, q.coffee, q.talking, '1 coffee = a seat at the market', 960, 520, { size: 60 });
      if (t > q.talking && t < q.leans) ['SOUTH SEA!', 'Did you hear?', 'It will DOUBLE!', 'South Sea...'].forEach((s, i) => { const a = clamp(prog(t, q.talking + i * 0.6, 0.3)); if (a > 0) speech(ctx, 300 + i * 440, 560 - (i % 2) * 80, s, a, 40); });
      if (t > q.whisper && t < q.true) speech(ctx, 500, 470, t < q.ministers ? '"If Parliament approves, it will FLY."' : '"I hear even ministers are buying."', clamp(prog(t, q.whisper, 0.3)), 46);
      if (hist) {
        const a = clamp(prog(t, q.true, 0.5));
        ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#E4ECF2'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
        ctx.save(); ctx.globalAlpha = a;
        ['wig', 'tall', 'wig', 'tall'].forEach((h, i) => stick(ctx, { x: 980 + i * 220, y: 880, s: 1.05, t, hat: h, shirt: ['#6A3A2A', '#1F4E79', '#5B4A7A', '#2E5E4E'][i], face: -1, arms: POSE.hold, prop: 'paper', mouth: 'smile', seed: 40 + i }));
        stick(ctx, { x: 520, y: 880, s: 1.2, t, hat: 'tall', shirt: '#1F4E79', arms: POSE.point, mouth: 'smile', seed: 21 });
        ctx.restore();
        text(ctx, 'SOUTH SEA CO.', 520, 560, { size: 40, font: FONT_BIG, color: C.inkDim, letter: 3, alpha: a, world: true });
        text(ctx, 'POLITICIANS & COURTIERS', 1310, 560, { size: 44, font: FONT_BIG, color: C.blue, letter: 3, alpha: a, world: true });
        pop(ctx, t, q.shares + 1.5, null, 'PAID UPFRONT: £0', 1310, 470, { size: 64, font: FONT_BIG, color: C.red, letter: 3, world: true });
        if (t > q.inquiry) { const p = clamp(prog(t, q.inquiry, 0.5)); ctx.save(); ctx.globalAlpha = p; scroll(ctx, 960, 270, 560, 240); ctx.restore(); text(ctx, 'PARLIAMENTARY INQUIRY · 1721', 960, 200, { size: 44, font: FONT_BIG, color: '#3A2A18', letter: 3, alpha: p, world: true, shadow: false }); stamp(ctx, 960, 300, 'EXPOSED', prog(t, q.inquiry + 0.8, 0.35), C.red, -0.08, 70); }
      }
    }
  }
  if (t >= q.decision - 0.3) {
    coffeeHouse(ctx, t);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'Put part of my savings\ninto South Sea shares', b: 'Wait and watch', aAt: q.optA, bAt: q.optB }, q.aorb + 1.0, 5, 1);
  }
};

// ---------- S4: THE RISE · DECISION 2 (gold → grey) ----------
SCENES.s4 = function (ctx, t) {
  const q = CUES.s4;
  const mKeys = [[0, 0.3], [q.april, 3.0], [q.endApril, 3.97], [q.endMay, 4.97], [q.endJune, 5.97]];
  if (t < q.packed) {
    paperBg(ctx, '#FFF6E2');
    const m = monthAt(t, mKeys);
    const { tip } = stockChart(ctx, 200, 920, 1500, 700, m, C.green);
    if (tip) { ctx.save(); ctx.globalAlpha = 0.8; for (let i = 0; i < 5; i++) { const a = t * 3 + i * 1.3; coin(ctx, tip.x - 20 - i * 18 + Math.cos(a) * 14, tip.y + 40 + i * 22, 13); } ctx.restore(); }
    pop(ctx, t, q.endApril, q.endMay - 0.2, '≈ £350', tip ? tip.x + 90 : 0, tip ? tip.y - 30 : 0, { size: 60, font: FONT_BIG, color: C.green, world: true });
    pop(ctx, t, q.endMay, q.endJune - 0.2, '≈ £600', tip ? tip.x + 90 : 0, tip ? tip.y - 30 : 0, { size: 64, font: FONT_BIG, color: C.green, world: true });
    pop(ctx, t, q.endJune, null, '≈ £950', tip ? tip.x + 100 : 0, tip ? tip.y - 10 : 0, { size: 70, font: FONT_BIG, color: C.green, world: true });
    pop(ctx, t, q.april, q.endApril, 'APRIL: PARLIAMENT SAYS YES', 760, 160, { size: 70, font: FONT_BIG, color: C.blue, letter: 4 });
    const val = 100 * priceAt(m) / 119; // ≈ £800 at the end of June, as narrated
    yourPile(ctx, 1650, 860, val, clamp(prog(t, q.hundred - 0.6, 0.6)));
    edmund(ctx, 1450, 920, 1.2, t, { arms: t > q.endMay ? POSE.cheer : POSE.hold, mouth: t > q.endApril ? 'big' : 'smile', bob: t > q.endMay ? -Math.abs(Math.sin(t * 6)) * 14 : undefined, alpha: clamp(prog(t, q.hundred - 0.6, 0.6)) });
    pop(ctx, t, q.eight, null, '× 8', 1650, 300, { size: 160, font: FONT_BIG, color: C.gold, world: true });
  } else if (t < q.newton) {
    // packed Exchange Alley
    sky(ctx, '#B7D3E8', '#FFF0D2');
    for (let i = 0; i < 2; i++) { const x = i ? 1380 : -300; ctx.fillStyle = i ? '#C8553D' : '#5B8E7D'; ctx.fillRect(x, 60, 840, 660); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(x, 60, 840, 660); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { ctx.fillStyle = '#F2D48A'; ctx.fillRect(x + 80 + c * 180, 120 + r * 140, 70, 90); ctx.strokeRect(x + 80 + c * 180, 120 + r * 140, 70, 90); } }
    ctx.fillStyle = '#C9B48E'; ctx.fillRect(-400, 700, 2720, 600);
    massCrowd(ctx, t, { rows: 9, cols: 26, yFar: 760, yNear: 1100, sFar: 0.7, sNear: 1.6, seed: 3, jump: true });
    if (t > q.dukes && t < q.paris) {
      const a = win(t, q.dukes, q.paris);
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,248,232,0.55)'; ctx.fillRect(560, 380, 800, 620); ctx.restore();
      stick(ctx, { x: 780, y: 960, s: 1.35, t, hat: 'wig', shirt: '#5B4A9A', arms: POSE.hold, prop: 'paper', mouth: 'big', alpha: a, seed: 51 });
      stick(ctx, { x: 1140, y: 960, s: 1.35, t, hat: 'cap', shirt: '#E0A458', face: -1, arms: POSE.hold, prop: 'paper', mouth: 'big', alpha: a, seed: 52 });
      text(ctx, 'DUKE', 780, 640, { size: 52, font: FONT_BIG, color: C.purple, letter: 4, alpha: a, world: true });
      text(ctx, 'SHOPKEEPER', 1140, 640, { size: 52, font: FONT_BIG, color: C.orange, letter: 4, alpha: a, world: true });
    }
    if (t > q.fortunes) for (let i = 0; i < 16; i++) { const x = (i * 139) % 2000 - 40, y = ((t - q.fortunes) * 340 + i * 97) % 1150 - 80; coin(ctx, x, y, 16); }
    pop(ctx, t, q.packed, q.dukes - 0.2, 'EXCHANGE ALLEY · SUMMER 1720', 960, 150, { size: 84, font: FONT_BIG, letter: 6 });
    pop(ctx, t, q.fortunes, q.paris - 0.2, 'Fortunes made over a cup of coffee', 960, 160, { size: 62 });
    if (t > q.paris) {
      const a = clamp(prog(t, q.paris, 0.5));
      ctx.save(); ctx.globalAlpha = a * 0.92; ctx.fillStyle = '#FFF6E2'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
      ctx.save(); ctx.globalAlpha = a; britain(ctx, 600, 520, 0.8); ctx.fillStyle = '#E6CF98'; ctx.strokeStyle = '#9A7A50'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(900, 640); ctx.quadraticCurveTo(1300, 560, 1500, 760); ctx.quadraticCurveTo(1450, 1000, 1000, 1000); ctx.quadraticCurveTo(880, 860, 900, 640); ctx.fill(); ctx.stroke(); ctx.restore();
      text(ctx, 'LONDON', 680, 560, { size: 40, font: FONT_BIG, color: '#3A2A18', alpha: a, world: true });
      text(ctx, 'PARIS', 1160, 780, { size: 46, font: FONT_BIG, color: '#3A2A18', alpha: a, world: true });
      pop(ctx, t, q.paris + 1.0, null, 'Paris (1719): "millionnaire"', 1180, 880, { size: 50, font: FONT_SCRIPT, world: true });
      pop(ctx, t, q.millionaire, null, 'MILLIONAIRE', 960, 250, { size: 190, font: FONT_BIG, color: C.gold, letter: 12 });
    }
  } else if (t < q.decision - 0.3) {
    // Newton on the chart
    paperBg(ctx, '#FFF6E2');
    const m = t < q.stop ? 4.5 : monthAt(t, [[q.stop, 4.5], [q.watching, 5.97], [q.june, 5.97]]);
    const { X, Y } = stockChart(ctx, 200, 920, 1500, 700, m, C.green);
    // sell marker (Apr–May)
    if (t > q.sells) { const p = easeBack(prog(t, q.sells, 0.5)); ctx.save(); ctx.globalAlpha = clamp(p); ctx.fillStyle = C.blue; ctx.beginPath(); ctx.arc(X(4.3), Y(priceAt(4.3)), 16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); text(ctx, 'NEWTON SELLS', X(4.3), Y(priceAt(4.3)) - 60, { size: 46, font: FONT_BIG, color: C.blue, letter: 2, world: true, alpha: clamp(p) }); }
    if (t > q.june) { const p = easeBack(prog(t, q.june, 0.5)); const mx = 5.45; ctx.save(); ctx.globalAlpha = clamp(p); ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(X(mx), Y(700), 16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); text(ctx, 'BUYS BACK ≈ £700', X(mx) - 40, Y(700) - 60, { size: 46, font: FONT_BIG, color: C.red, letter: 2, world: true, alpha: clamp(p), align: 'right' }); }
    const watching = t > q.watching;
    newton(ctx, 1560, 920, 1.35, t, { arms: t > q.june ? POSE.hold : (watching ? POSE.think : (t > q.sells ? POSE.hold : POSE.idle)), prop: t > q.sells && t < q.stop ? 'bag' : (t > q.june ? 'paper' : null), mouth: t > q.june ? 'o' : (t < q.stop ? 'smile' : 'flat'), face: -1 });
    text(ctx, 'NEWTON · SPRING 1720', 1560, 560, { size: 44, font: FONT_BIG, color: C.purple, letter: 3, alpha: prog(t, q.newton, 0.4), world: true });
    pop(ctx, t, q.smart, q.stop, 'SMART.', 960, 180, { size: 140, font: FONT_BIG, color: C.blue, letter: 8 });
    if (t > q.friends && t < q.june) crowd(ctx, t, { y: 920, n: 4, s: 0.8, mode: 'cheer', seed: 101, x0: 1130, x1: 1430 });
    pop(ctx, t, q.friends, q.watching, 'His friends keep getting richer...', 760, 170, { size: 58 });
    pop(ctx, t, q.twice, null, '2×', 960, 200, { size: 170, font: FONT_BIG, color: C.red });
    if (t > q.turn) {
      const a = clamp(prog(t, q.turn, 0.6));
      edmund(ctx, 300, 920, 1.25, t, { arms: POSE.think, mouth: 'flat', alpha: a });
      text(ctx, 'YOUR TURN', 300, 560, { size: 60, font: FONT_BIG, color: C.orange, letter: 4, alpha: a, world: true });
    }
  }
  if (t >= q.decision - 0.3) {
    paperBg(ctx, '#FFF6E2'); stockChart(ctx, 200, 920, 1500, 700, 5.97, C.green);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'SELL\nlock in the profit', b: 'HOLD\nit could go higher', aAt: q.optA, bAt: q.optB }, q.optB + 2.0, 5, 2);
  }
};

// ---------- S5: THE MADNESS · DECISION 3 ----------
const BUBBLE_SIGNS = ['INSURING SHIPS', 'FISHERIES', 'BUILDING HOUSES', 'TRADING IN HAIR', 'INSURING HORSES', 'FISHING FOR WRECKS', 'IMPROVING SOAP', 'SALT FROM THE SEA', 'BUYING ESTATES', 'FURNISHING FUNERALS'];
SCENES.s5 = function (ctx, t) {
  const q = CUES.s5;
  if (t < q.famous) {
    londonStreet(ctx, t, 37);
    crowd(ctx, t, { y: 790, n: 12, s: 0.5, mode: 'walk', dim: 0.4, seed: 111, speed: 120 });
    crowd(ctx, t, { y: 1020, n: 9, s: 0.95, mode: 'papers', seed: 117 });
    const n = t < q.companies ? 0 : Math.min(BUBBLE_SIGNS.length, Math.floor((t - q.companies) * 1.6) + 1);
    for (let i = 0; i < n; i++) {
      const x = 200 + (i % 5) * 380, y = 200 + Math.floor(i / 5) * 190 + (i % 2) * 30;
      signboard(ctx, x, y, BUBBLE_SIGNS[i], prog(t, q.companies + i / 1.6, 0.4), (rand(i) - 0.5) * 0.12, ['#8A5A36', '#1F4E79', '#2E5E4E', '#7A2E3A'][i % 4]);
    }
    if (t > q.wheel) {
      const a = clamp(prog(t, q.wheel, 0.4));
      ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#FFF6E2'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
      ctx.save(); ctx.globalAlpha = a; ctx.translate(960, 600); ctx.rotate(t * 2.5); ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, 200, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 8; k++) { const ang = k / 8 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 200, Math.sin(ang) * 200); ctx.stroke(); ctx.fillStyle = C.coinGold; ctx.beginPath(); ctx.arc(Math.cos(ang) * 200, Math.sin(ang) * 200, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      ctx.restore();
      signboard(ctx, 960, 230, 'A WHEEL FOR PERPETUAL MOTION', prog(t, q.wheel, 0.5), 0, '#7A2E3A');
      pop(ctx, t, q.wheel + 1.2, null, '(perpetual motion is impossible)', 960, 900, { size: 46, font: FONT_SCRIPT, color: C.inkDim });
    }
  } else if (t < q.act) {
    // MYTH OR FACT? the mystery company
    interior(ctx, '#EADCC0', 920, '#A8784A');
    windowPane(ctx, 1500, 170, 240, 300, '#CDE8F5');
    const gone = t > q.vanish;
    table(ctx, 760, 760, 360);
    if (!gone) stick(ctx, { x: 760, y: 920, s: 1.25, t, hat: 'tall', shirt: '#2A2420', arms: t > q.sells ? POSE.hold : POSE.shrug, prop: t > q.sells ? 'bag' : null, mouth: 'smile', seed: 61 });
    if (gone && t < q.vanish + 1.2) { const p = prog(t, q.vanish, 1.2); ctx.save(); ctx.globalAlpha = 1 - p; for (let k = 0; k < 7; k++) cloud(ctx, 760 + Math.cos(k) * 80 * (1 + p), 700 + Math.sin(k * 2) * 60 * (1 + p), 0.8 + p); ctx.restore(); }
    signboard(ctx, 760, 330, 'AN UNDERTAKING OF GREAT ADVANTAGE', prog(t, q.advert, 0.5), -0.03, '#2A2420');
    signboard(ctx, 760, 430, 'BUT NOBODY TO KNOW WHAT IT IS', prog(t, q.advert + 1.6, 0.5), 0.03, '#2A2420');
    // queue of buyers
    for (let i = 0; i < 6; i++) {
      const x = 1000 + i * 150 - (t > q.sells && !gone ? ((t - q.sells) * 40) % 150 : 0);
      stick(ctx, { x, y: 920, s: 1.0, t, face: -1, hat: HATS[i % HATS.length], shirt: SHIRTS[i], arms: gone ? POSE.shrug : POSE.hold, prop: gone ? null : 'bag', mouth: gone ? 'o' : 'smile', seed: 70 + i });
    }
    if (gone) pop(ctx, t, q.vanish + 0.4, null, '?', 1300, 560, { size: 160, font: FONT_BIG, color: C.red, world: true });
    if (t > q.myth) {
      const a = clamp(prog(t, q.myth, 0.4));
      ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = '#FBF4E4'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
      text(ctx, 'MYTH  OR  FACT?', 960, 260, { size: 140, font: FONT_BIG, color: C.red, letter: 8, alpha: a });
      if (t > q.vague) {
        stamp(ctx, 700, 560, 'PROBABLY A MYTH...', prog(t, q.vague - 1.6, 0.35), C.red, -0.1, 80);
        const p = clamp(prog(t, q.vague, 0.5));
        ctx.save(); ctx.globalAlpha = p; for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(1280 + i * 150, 620 + (i % 2) * 40); ctx.rotate((i - 1) * 0.12); ctx.fillStyle = '#F4ECD8'; ctx.strokeStyle = '#8A6E45'; ctx.lineWidth = 3; ctx.fillRect(-90, -120, 180, 240); ctx.strokeRect(-90, -120, 180, 240); ctx.strokeStyle = 'rgba(60,40,20,0.5)'; for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.moveTo(-70, -90 + k * 22); ctx.lineTo(70, -90 + k * 22); ctx.stroke(); } ctx.restore(); } ctx.restore();
        text(ctx, '...but real 1720 adverts were almost as vague', 1100, 840, { size: 50, alpha: p });
      }
    }
  } else if (t < q.neighbour) {
    // THE BUBBLE ACT
    paperBg(ctx, '#EEF3F6');
    scroll(ctx, 960, 560, 700, 520);
    text(ctx, 'THE BUBBLE ACT', 960, 400, { size: 80, font: FONT_BIG, color: '#3A2A18', letter: 6, world: true, shadow: false });
    text(ctx, '11 JUNE 1720', 960, 470, { size: 50, font: FONT_BIG, color: '#3A2A18', letter: 4, world: true, shadow: false });
    text(ctx, 'No new companies', 960, 560, { size: 50, color: '#3A2A18', world: true, shadow: false });
    text(ctx, 'without a royal charter.', 960, 620, { size: 50, color: '#3A2A18', world: true, shadow: false });
    seal(ctx, 1180, 740, 70, prog(t, q.act + 1.5, 0.35));
    if (t > q.twist) {
      const a = clamp(prog(t, q.twist, 0.5));
      stick(ctx, { x: 1550, y: 960, s: 1.3, t, hat: 'tall', shirt: '#1F4E79', face: -1, arms: POSE.cheer, mouth: 'big', alpha: a, seed: 21 });
      text(ctx, 'SOUTH SEA CO.', 1550, 600, { size: 44, font: FONT_BIG, color: C.blue, letter: 3, alpha: a, world: true });
      pop(ctx, t, q.twist + 0.4, null, 'THE TWIST', 960, 140, { size: 100, font: FONT_BIG, color: C.red, letter: 8 });
      ['FISHERIES', 'INSURING HORSES', 'TRADING IN HAIR'].forEach((s, i) => { signboard(ctx, 330, 360 + i * 200, s, 1, -0.05, '#8A5A36'); if (t > q.kill + i * 0.4) { const p = easeOut(prog(t, q.kill + i * 0.4, 0.3)); ctx.save(); ctx.strokeStyle = C.red; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, 330 + i * 200); ctx.lineTo(150 + 360 * p, 330 + i * 200 + 60 * p); ctx.moveTo(510, 330 + i * 200); ctx.lineTo(510 - 360 * p, 330 + i * 200 + 60 * p); ctx.stroke(); ctx.restore(); } });
      pop(ctx, t, q.kill, null, 'to kill off the competition', 960, 960, { size: 60, color: C.red });
    }
  } else if (t < q.decision - 0.3) {
    // the neighbours
    londonStreet(ctx, t, 41);
    ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(760, 720, 420, 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(760, 720, 420, 180); ctx.restore();
    edmund(ctx, 960, 920, 1.4, t, { arms: POSE.think, mouth: 'flat' });
    const slide = easeOut(prog(t, q.neighbour - 0.2, 1.0));
    stick(ctx, { x: lerp(-100, 380, slide), y: 940, s: 1.3, t, hat: 'tall', shirt: '#3E7CB1', arms: { l: [0.2, 0.1], r: [-2.4, -0.4] }, prop: 'bag', mouth: 'big', seed: 2 });
    stick(ctx, { x: lerp(2020, 1560, slide), y: 940, s: 1.2, t, face: -1, hat: 'cap', shirt: '#6A994E', arms: POSE.cheer, mouth: 'big', seed: 3 });
    if (t > q.carriage) { const cx = lerp(2300, 1790, easeOut(prog(t, q.carriage, 1.6))); carriage(ctx, cx, 1010, 1.0, t); }
    pop(ctx, t, q.neighbour, q.decision - 0.4, 'Neighbour: borrowed to buy MORE', 960, 160, { size: 70, color: C.ink });
    pop(ctx, t, q.carriage + 0.3, q.decision - 0.4, '...and already bought a carriage', 960, 250, { size: 58, font: FONT_SCRIPT });
  }
  if (t >= q.decision - 0.3) {
    londonStreet(ctx, t, 41);
    decisionScreen(ctx, t, q.decision - 0.3, { a: 'BORROW MONEY\nand buy more', b: 'STICK WITH\nwhat you have', aAt: q.optA, bAt: q.optB }, q.optB + 1.5, 5, 3);
  }
};

// ---------- S6: THE FALL (red) ----------
SCENES.s6 = function (ctx, t) {
  const q = CUES.s6;
  if (t < q.sept + 1.4) {
    paperBg(ctx, '#FFF3EC');
    const m = monthAt(t, [[-1, 6.3], [q.slip, 6.3], [q.slow + 0.8, 7.97], [q.sept, 7.97], [q.sept + 1.2, 9.5]]);
    const fall = clamp(prog(t, q.sept + 0.3, 1.0));
    const { tip } = stockChart(ctx, 200, 920, 1500, 700, m, t > q.slip ? C.red : C.green, { fall });
    pop(ctx, t, -0.3, q.slip, 'SUMMER 1720 · THE TOP', 960, 140, { size: 84, font: FONT_BIG, letter: 6 });
    if (t > q.top && t < q.slip + 0.3) {
      const a = win(t, q.top, q.slip + 0.3);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(1420, 330); ctx.rotate(Math.sin(t * 2) * 0.05); ctx.fillStyle = C.coinGold; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-70, 60); ctx.quadraticCurveTo(-70, -80, 0, -80); ctx.quadraticCurveTo(70, -80, 70, 60); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      stamp(ctx, 1420, 330, 'NO BELL', prog(t, q.top + 0.8, 0.3), C.red, -0.15, 60);
    }
    pop(ctx, t, q.slow, q.sept, 'August: slowly...', 760, 200, { size: 66, font: FONT_SCRIPT, color: C.red });
  } else if (t < q.sword) {
    // sudden pull-back: thousands of sellers
    londonStreet(ctx, t, 47, true);
    massCrowd(ctx, t, { rows: 16, cols: 46, yFar: 700, yNear: 1080, sFar: 0.4, sNear: 1.3, seed: 9, jump: true });
    edmund(ctx, 960, 1000, 1.25, t, { arms: { l: [0.3, 0.1], r: [2.3, 0.4] }, prop: 'paper', mouth: 'o' });
    if (t > q.sell) ['SELL!', 'SELL!!', 'SELL!', 'Anyone?!'].forEach((s, i) => { const a = clamp(prog(t, q.sell + i * 0.35, 0.25)); if (a > 0) speech(ctx, 300 + i * 450, 520 + (i % 2) * 90, s, a, 48); });
    pop(ctx, t, q.buy, null, 'BUYERS: 0', 960, 220, { size: 130, font: FONT_BIG, color: C.red, letter: 8 });
    pop(ctx, t, q.nobody, null, 'NOBODY.', 960, 350, { size: 90, font: FONT_BIG, color: C.ink, letter: 8 });
  } else if (t < q.silent) {
    paperBg(ctx, '#FFF3EC');
    if (t < q.december) {
      companyHouse(ctx, 960, 900, 0.95, 'SWORD BLADE COMPANY');
      const crack = easeOut(prog(t, q.sword + 1.2, 0.8));
      ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(960, 450); ctx.lineTo(960 - 40 * crack, 450 + 140 * crack); ctx.lineTo(960 + 30 * crack, 450 + 260 * crack); ctx.lineTo(960 - 20 * crack, 450 + 420 * crack); ctx.stroke(); ctx.restore();
      text(ctx, "THE COMPANY'S OWN BANK", 960, 160, { size: 64, font: FONT_BIG, color: C.ink, letter: 4, alpha: prog(t, q.sword, 0.4) });
      stamp(ctx, 960, 620, 'COLLAPSED · SEPT 1720', prog(t, q.sword + 1.6, 0.35), C.red, -0.08, 76);
    } else {
      const m = monthAt(t, [[q.december, 9.5], [q.december + 2.2, 11.5]]);
      stockChart(ctx, 200, 920, 1500, 700, m, C.red, { baseline: t > q.less - 0.6 });
      pop(ctx, t, q.december + 1.2, null, 'DECEMBER: ≈ £124', 1350, 280, { size: 90, font: FONT_BIG, color: C.red, letter: 4 });
      if (t > q.less - 0.6) text(ctx, 'January: £128', 1560, 760, { size: 44, font: FONT_BIG, color: C.blue, letter: 2, world: true, alpha: prog(t, q.less - 0.6, 0.4) });
      pop(ctx, t, q.less, null, 'LESS THAN IN JANUARY', 1350, 380, { size: 64, font: FONT_BIG, color: C.ink, letter: 3 });
    }
  } else if (t < q.held) {
    coffeeHouse(ctx, t, ['SOUTH SEA  124', 'BANK  ...', 'E. INDIA  ...'], 0);
    ctx.save(); ctx.fillStyle = 'rgba(80,90,110,0.25)'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
    cupTable(ctx, 420, 780); cupTable(ctx, 1500, 780);
    // a tipped chair
    ctx.save(); ctx.translate(820, 900); ctx.rotate(1.2); ctx.strokeStyle = '#6E4A2A'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.moveTo(0, -60); ctx.lineTo(70, -60); ctx.lineTo(70, 0); ctx.stroke(); ctx.restore();
    pop(ctx, t, q.silent, q.carriages - 0.2, 'June: packed. Now: silent.', 960, 560, { size: 66 });
    if (t > q.carriages) { carriage(ctx, 1200, 1000, 1.0, 0); signboard(ctx, 1200, 760, 'FOR SALE', prog(t, q.carriages, 0.4), 0.1, C.red); }
    if (t > q.millionaires) { stick(ctx, { x: 560, y: 960, s: 1.3, t, hat: 'wig', shirt: '#5B4A9A', arms: { l: [0.3, 0.1], r: [2.3, 0.4] }, prop: 'paper', mouth: 'frown', seed: 51 }); speech(ctx, 640, 520, 'Buyers? Anyone?', clamp(prog(t, q.millionaires, 0.3)), 48); }
  } else {
    // Edmund's two endings
    interior(ctx, '#EAD9C2', 900, '#B08A5E');
    ctx.save(); ctx.fillStyle = 'rgba(80,90,110,0.15)'; ctx.fillRect(-400, -300, 2720, 1680); ctx.restore();
    // door
    ctx.save(); ctx.fillStyle = '#6E4A2A'; ctx.fillRect(1500, 420, 240, 480); ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.strokeRect(1500, 420, 240, 480); ctx.fillStyle = C.coinGold; ctx.beginPath(); ctx.arc(1530, 670, 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const shrink = easeInOut(prog(t, q.held + 1.0, 3.0));
    if (t < q.borrowed) yourPile(ctx, 520, 860, lerp(800, 97, shrink));
    edmund(ctx, 960, 900, 1.45, t, { arms: t > q.borrowed + 2 ? POSE.headHands : POSE.hold, prop: t < q.borrowed + 2 ? 'paper' : null, mouth: 'frown' });
    pop(ctx, t, q.held + 0.5, q.borrowed - 0.2, 'IF YOU HELD: BACK TO START', 960, 170, { size: 84, font: FONT_BIG, color: C.ink, letter: 4 });
    if (t > q.borrowed) {
      const k = Math.sin((t - q.borrowed - 0.6) * 18) * (t > q.borrowed + 0.6 && t < q.borrowed + 1.6 ? 6 : 0);
      ctx.save(); ctx.translate(k, 0); stick(ctx, { x: 1880, y: 900, s: 1.3, t, face: -1, hat: 'tall', shirt: '#2A2420', arms: POSE.point, prop: 'paper', mouth: 'flat', seed: 81 }); ctx.restore();
      pop(ctx, t, q.borrowed + 0.6, null, 'KNOCK KNOCK', 1620, 360, { size: 70, font: FONT_BIG, color: C.ink, letter: 6, world: true });
      pop(ctx, t, q.borrowed + 1.6, null, 'LOAN · DUE', 1700, 470, { size: 80, font: FONT_BIG, color: C.red, letter: 4, world: true });
      pop(ctx, t, q.borrowed, q.gone - 0.1, 'IF YOU BORROWED...', 760, 170, { size: 84, font: FONT_BIG, color: C.red, letter: 4 });
      pop(ctx, t, q.gone, null, 'GONE.', 760, 200, { size: 200, font: FONT_BIG, color: C.red, letter: 10 });
    }
  }
};

// ---------- S7: MYTH vs RECORD (cool blue) ----------
SCENES.s7 = function (ctx, t) {
  const q = CUES.s7;
  if (t < q.surprise) {
    interior(ctx, '#DCE6EE', 920, '#9C8A70');
    ctx.save(); ctx.fillStyle = '#2E5E4E'; ctx.fillRect(-400, 760, 2720, 160); ctx.restore();
    crowd(ctx, t, { y: 800, n: 16, s: 0.6, mode: 'talk', dim: 0.4, seed: 121 });
    if (t < q.tower) {
      stick(ctx, { x: 960, y: 940, s: 1.4, t, hat: 'wig', shirt: '#6A3A2A', arms: POSE.headHands, mouth: 'frown', seed: 131 });
      text(ctx, 'JOHN AISLABIE', 960, 560, { size: 64, font: FONT_BIG, color: C.ink, letter: 4, alpha: prog(t, q.aislabie, 0.4), world: true });
      text(ctx, 'Chancellor of the Exchequer', 960, 620, { size: 44, color: C.inkDim, alpha: prog(t, q.aislabie, 0.4), world: true });
      pop(ctx, t, q.inquiry, null, 'PARLIAMENT OPENS AN INQUIRY', 960, 150, { size: 80, font: FONT_BIG, color: C.blue, letter: 4 });
      magnifier(ctx, 400 + Math.sin(t) * 80, 420, 0.9);
    } else if (t < q.walpole) {
      sky(ctx, '#BFD3E2', '#EEF1EF'); cobbles(ctx, 900, 300, '#CFC7B5');
      tower(ctx, 1200, 900, 1.2);
      const wx = lerp(300, 1100, easeInOut(prog(t, q.tower, 1.8)));
      stick(ctx, { x: wx, y: 960, s: 1.2, t, hat: 'wig', shirt: '#6A3A2A', walk: t * 7, arms: POSE.headHands, mouth: 'frown', seed: 131 });
      text(ctx, 'EXPELLED · LOCKED IN THE TOWER', 960, 160, { size: 76, font: FONT_BIG, color: C.red, letter: 4, alpha: prog(t, q.tower, 0.4) });
    } else {
      stick(ctx, { x: 960, y: 940, s: 1.4, t, hat: 'wig', shirt: '#2E5E4E', arms: { l: [0.6, 0.6], r: [0.9 + Math.sin(t * 6) * 0.4, 0.6] }, mouth: 'smile', seed: 141 });
      ctx.save(); ctx.strokeStyle = '#8A5A36'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1010, 820); ctx.lineTo(1100 + Math.sin(t * 6) * 30, 930); ctx.stroke(); ctx.restore();
      text(ctx, 'ROBERT WALPOLE', 960, 560, { size: 64, font: FONT_BIG, color: C.ink, letter: 4, world: true, alpha: prog(t, q.walpole, 0.4) });
      pop(ctx, t, q.walpole + 2.5, null, "→ Britain's first prime minister", 960, 160, { size: 66, color: C.blue });
    }
  } else if (t < q.newton) {
    paperBg(ctx, '#EEF3F6');
    if (t < q.artists) {
      pop(ctx, t, q.surprise, null, "BRITAIN DIDN'T COLLAPSE", 960, 170, { size: 100, font: FONT_BIG, color: C.blue, letter: 6 });
      const row = (y, str, mark, col, at) => { if (t < at) return; const p = easeBack(prog(t, at, 0.45)); text(ctx, mark, 520, y, { size: 80, color: col, alpha: clamp(p) }); text(ctx, str, 1000, y, { size: 58, alpha: clamp(p), scale: 0.8 + 0.2 * p }); };
      row(420, 'Investors & some banks: badly hurt', '✓', C.green, q.surprise + 1.2);
      row(560, 'The whole economy: collapsed', '✗', C.red, q.collapse + 1.0);
      pop(ctx, t, q.collapse + 4.0, null, 'a painful shock, not the end', 960, 740, { size: 64, font: FONT_SCRIPT, color: C.blue });
    } else {
      // a satirical print + the word "bubble"
      ctx.save(); ctx.strokeStyle = '#6E4A2A'; ctx.lineWidth = 16; ctx.strokeRect(260, 200, 640, 640); ctx.fillStyle = '#F4ECD8'; ctx.fillRect(268, 208, 624, 624); ctx.restore();
      ctx.save(); ctx.translate(580, 520); ctx.rotate(t * 0.8); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.stroke();
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 220, Math.sin(a) * 220); ctx.stroke(); }
      ctx.restore();
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + t * 0.8; stick(ctx, { x: 580 + Math.cos(a) * 220, y: 520 + Math.sin(a) * 220 + 40, s: 0.35, t, arms: POSE.cheer, mouth: 'o', bob: 0, seed: k }); }
      text(ctx, 'satire, 1720s', 580, 880, { size: 44, font: FONT_SCRIPT, world: true });
      if (t > q.stuck) {
        const life = t - q.stuck; const popT = 3.6;
        if (life < popT) {
          const r = 60 + 150 * easeOut(clamp(life / 1.5));
          ctx.save(); ctx.strokeStyle = 'rgba(47,111,214,0.8)'; ctx.lineWidth = 6; ctx.fillStyle = 'rgba(160,210,255,0.25)'; ctx.beginPath(); ctx.arc(1360, 520 - life * 20, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.arc(1360 - r * 0.4, 520 - life * 20 - r * 0.4, r * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          text(ctx, '"BUBBLE"', 1360, 520 - life * 20, { size: 90, font: FONT_BIG, color: C.blue, letter: 4, world: true });
        } else {
          const p = clamp((life - popT) / 0.4);
          ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 6; for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.moveTo(1360 + Math.cos(a) * (60 + 200 * p), 448 + Math.sin(a) * (60 + 200 * p)); ctx.lineTo(1360 + Math.cos(a) * (100 + 240 * p), 448 + Math.sin(a) * (100 + 240 * p)); ctx.stroke(); } ctx.restore();
          pop(ctx, t, q.stuck + popT, null, 'POP.', 1360, 450, { size: 150, font: FONT_BIG, color: C.red, letter: 8 });
        }
        pop(ctx, t, q.stuck, null, 'ever since 1720:', 1360, 200, { size: 60, font: FONT_SCRIPT });
      }
    }
  } else if (t < q.line) {
    paperBg(ctx, '#EEF3F6');
    spotlight(ctx, 960, 700, 520, 0.8);
    ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.strokeStyle = C.ink; ctx.lineWidth = 5; ctx.fillRect(860, 800, 220, 26); ctx.strokeRect(860, 800, 220, 26); ctx.fillRect(880, 826, 18, 110); ctx.fillRect(1042, 826, 18, 110); ctx.restore();
    newton(ctx, 960, 935, 1.8, t, { sit: true, arms: POSE.headHands, mouth: 'frown' });
    pop(ctx, t, q.niece, null, '≈ −£20,000', 960, 300, { size: 150, font: FONT_BIG, color: C.red, letter: 6 });
    pop(ctx, t, q.niece + 0.6, null, '(according to his niece)', 960, 410, { size: 56, font: FONT_SCRIPT });
    pop(ctx, t, q.argue, null, 'historians still argue about the exact figure', 960, 1000, { size: 46, color: C.inkDim });
  } else {
    paperBg(ctx, '#F7F1E3');
    ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 10; ctx.strokeRect(240, 220, 1440, 560); ctx.restore();
    typewriter(ctx, t, q.quote, '"I can calculate the motions of the heavenly bodies...', 960, 400, { size: 72, font: FONT_SCRIPT }, 26);
    typewriter(ctx, t, q.madness - 0.4, '...but not the madness of people."', 960, 520, { size: 80, font: FONT_SCRIPT, color: C.red }, 22);
    text(ctx, '— attributed to Isaac Newton', 1300, 600, { size: 48, font: FONT_SCRIPT, color: C.inkDim, alpha: prog(t, q.madness + 1.2, 0.5) });
    stamp(ctx, 960, 705, 'PROBABLY NOT HIS WORDS', prog(t, q.problem, 0.35), C.red, -0.06, 80);
    pop(ctx, t, q.problem + 1.2, null, 'first written down ~30 years after his death · second-hand', 960, 900, { size: 46, color: C.ink });
    pop(ctx, t, q.fits, null, '...but it fits the story perfectly', 960, 990, { size: 56, font: FONT_SCRIPT, color: C.blue });
  }
};

// ---------- S8: ALTERNATE ENDING (purple) ----------
SCENES.s8 = function (ctx, t) {
  const q = CUES.s8;
  sky(ctx, '#C9B8EE', '#FFF0E0'); sun(ctx, 1600, 260 - easeOut(prog(t, -1.5, 8)) * 100, 60); clouds(ctx, t, 110, 4, 53, 10);
  canalStreet(ctx, 700, 1.0, 59); cobbles(ctx, 700, 450);
  crowd(ctx, t, { y: 780, n: 8, s: 0.5, mode: 'walk', dim: 0.45, seed: 231, speed: 50 });
  ctx.save(); ctx.fillStyle = '#8A5A36'; ctx.fillRect(1180, 720, 520, 180); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.strokeRect(1180, 720, 520, 180);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#5B4A9A'; ctx.fillRect(1160 + i * 70, 520, 70, 60); }
  ctx.strokeRect(1160, 520, 560, 60); ctx.beginPath(); ctx.moveTo(1180, 580); ctx.lineTo(1180, 720); ctx.moveTo(1700, 580); ctx.lineTo(1700, 720); ctx.stroke();
  ['#B84A5A', '#5B4A9A', '#E0B447', '#2E8B8B'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(1210 + i * 120, 630, 100, 90); ctx.strokeRect(1210 + i * 120, 630, 100, 90); });
  ctx.restore();
  stick(ctx, { x: 560, y: 920 - Math.abs(Math.sin(t * 5)) * 30, s: 0.6, t, arms: POSE.cheer, mouth: 'big', shirt: '#E0A458', bob: 0, seed: 4 });
  edmund(ctx, 860, 900, 1.45, t, { arms: t > q.stopping ? POSE.cheer : POSE.idle, mouth: 'smile' });
  pop(ctx, t, 0.2, q.hardest - 0.1, 'SOLD AT DECISION 2. NEVER WENT BACK.', 960, 160, { size: 74, font: FONT_BIG, color: C.purple, letter: 3 });
  if (t > q.smart && t < q.hardest) thought(ctx, 1300, 380, 'what even Newton couldn\'t do', clamp(prog(t, q.smart, 0.4)), 48);
  pop(ctx, t, q.hardest, null, 'The hardest move:', 960, 170, { size: 74 });
  pop(ctx, t, q.stopping, null, 'STOPPING.', 960, 290, { size: 140, font: FONT_BIG, color: C.purple, letter: 10 });
};

// ---------- S9: TODAY + OUTRO ----------
SCENES.s9 = function (ctx, t) {
  const q = CUES.s9;
  if (t < q.choose) {
    sky(ctx, '#9FD3F0', '#FDF4E4'); clouds(ctx, t, 90, 4, 43);
    skyline(ctx, 760);
    ctx.fillStyle = '#D6D2CA'; ctx.fillRect(-400, 760, 2720, 600);
    crowd(ctx, t, { y: 860, n: 12, s: 0.62, mode: 'phone', dim: 0.4, seed: 201, noHats: true });
    stick(ctx, { x: 760, y: 920, s: 1.45, t, scarf: true, prop: 'phone', arms: POSE.hold, mouth: t > q.feeling ? 'frown' : 'o', shirt: '#3E7CB1' });
    // phone with an unnamed rising chart
    const p = easeBack(prog(t, -0.6, 0.6));
    ctx.save(); ctx.translate(1340, 560); ctx.scale(p, p);
    ctx.fillStyle = '#26262A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 8; roundRect(ctx, -200, -360, 400, 720, 40); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; roundRect(ctx, -176, -320, 352, 640, 20); ctx.fill(); ctx.restore();
    if (p > 0.6) { text(ctx, '???', 1340, 300, { size: 60, font: FONT_BIG, color: C.inkDim, shadow: false, world: true }); priceGraph(ctx, 1200, 820, 300, 440, x => 0.05 + 0.9 * Math.pow(x, 2.4), clamp((t + 0.5) / 8), C.green, ''); }
    pop(ctx, t, q.change, q.feeling - 0.1, 'The companies change.', 760, 170, { size: 74 });
    if (t > q.feeling && t < q.ask) thought(ctx, 600, 330, "everyone's getting rich except me", clamp(prog(t, q.feeling, 0.4)), 50);
    pop(ctx, t, q.ask, null, 'What does it actually DO?', 600, 170, { size: 70 });
    pop(ctx, t, q.worth, null, 'What is it worth without the crowd?', 600, 260, { size: 62, color: C.gold });
  } else if (t < q.next) {
    sunburst(ctx, 960, 560, t, '#FFF1D2', '#FBE3B4');
    crowd(ctx, t, { y: 1060, n: 14, s: 0.6, mode: 'talk', dim: 0.3, seed: 221 });
    text(ctx, 'What did YOU choose?', 960, 220, { size: 104, alpha: easeOut(prog(t, q.choose, 0.5)) });
    ['#1', '#2', '#3'].forEach((d, i) => { pop(ctx, t, q.choose + 0.5 + i * 0.3, null, 'DECISION ' + d, 520 + i * 440, 470, { size: 60, font: FONT_BIG, letter: 4 }); pop(ctx, t, q.choose + 0.7 + i * 0.3, null, 'A / B', 520 + i * 440, 590, { size: 110, font: FONT_BIG, color: [C.gold, C.blue, C.red][i] }); });
    pop(ctx, t, q.choose + 1.4, null, '💬 tell me in the comments', 960, 820, { size: 62 });
  } else {
    sky(ctx, '#B5DDF2', '#FFF0D8'); sun(ctx, 300, 200, 50); clouds(ctx, t, 100, 4, 47);
    canalStreet(ctx, 760, 0.6, 61);
    ctx.fillStyle = '#6FA8C8'; ctx.fillRect(-400, 760, 2720, 500); waves(ctx, 800, t, 0.35);
    ship(ctx, 700, 880, 1.2, t); ship(ctx, 1450, 870, 1.0, t + 2);
    text(ctx, 'NEXT EPISODE', 960, 150, { size: 64, font: FONT_BIG, color: C.gold, letter: 10 });
    pop(ctx, t, q.amsterdam, null, 'AMSTERDAM · 1602', 960, 250, { size: 116, font: FONT_BIG, letter: 8 });
    pop(ctx, t, q.amsterdam + 1.2, null, 'THE FIRST SHARES', 960, 370, { size: 94, font: FONT_BIG, color: C.blue, letter: 6 });
    pop(ctx, t, q.subscribe, null, 'SUBSCRIBE', 960, 1000, { size: 70, font: FONT_BIG, color: C.red, letter: 8 });
  }
};

// ---------- END CARD ----------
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
  text(ctx, 'WATCH NEXT', 670, 850, { size: 56 });
  text(ctx, 'Subscribe', 1440, 800, { size: 56, color: C.gold });
  edmund(ctx, 1440, 650, 0.9, t, { arms: waveArm(t), mouth: 'smile' });
  text(ctx, 'Edmund is fictional · prices approximate · sources in the description · not financial advice', 960, 1010, { size: 30, color: C.inkDim });
  ctx.restore();
};

// ---------- cameras ----------
const SEGS = {}; for (const s of SEGMENTS) SEGS[s.id] = s;
const TEXT_WORLD = {};
const CAMS = {
  s1: t => {
    const q = CUES.s1;
    if (t >= q.welcome) return camAt(t, [[q.welcome - 1, 1.2, 960, 640], [q.welcome, 1.04, 960, 560, 1.2], [q.choices, 1.1, 960, 600, 3]]);
    const c = camAt(t, [[-0.6, 1.0, 960, 560], [0.2, 1.05, 960, 600, 1], [q.newton, 1.38, 960, 640, q.fortune - q.newton], [q.fortune, 1.12, 1060, 560, 0.25], [q.line, 1.08, 1100, 540, 1.5], [q.step, 1.25, 1320, 620, 2.0], [q.you, 1.38, 1320, 600, 1.2]]);
    c[3] = t > q.fortune && t < q.fortune + 0.5 ? 26 * (1 - (t - q.fortune) / 0.5) : 0;
    return c;
  },
  s2: t => {
    const q = CUES.s2;
    if (t < q.company) return camAt(t, [[-1.6, 1.05, 960, 560], [q.debt, 1.45, 980, 640, 1.2], [q.millions, 1.0, 960, 540, 0.7], [q.card, 1.18, 1250, 480]]);
    if (t < q.offer) return camAt(t, [[q.company, 1.0, 960, 540, 0.1], [q.company + 0.2, 1.12, 900, 560, 3], [q.slave, 1.03, 960, 540, 2]]);
    if (t < q.how) return camAt(t, [[q.offer, 1.08, 960, 600, 0.1], [q.give, 1.25, 760, 560, 0.8], [q.give + 1.4, 1.25, 1250, 520, 0.6]]);
    return camAt(t, [[q.how, 1.03, 960, 540, 0.1], [q.swap, 1.08, 960, 560], [q.catch, 1.03, 960, 540, 0.6], [q.keeps, 1.1, 1100, 600], [q.goal, 1.0, 960, 540, 0.4]]);
  },
  s3: t => {
    const q = CUES.s3;
    if (t < q.jan) return camAt(t, [[-1.6, 1.06, 900, 560], [q.edmund, 1.28, 860, 620], [q.silk, 1.12, 1180, 600], [q.saved, 1.04, 960, 560], [q.family, 1.6, 450, 320, 1.6]]);
    if (t < q.coffee) return camAt(t, [[q.jan, 1.15, 960, 520, 0.1], [q.jan + 0.2, 1.03, 960, 540, 2.5], [q.alley, 1.15, 960, 380, 1.2], [q.alley + 3.5, 1.04, 960, 540, 1.2]]);
    if (t < q.true) return camAt(t, [[q.coffee, 1.15, 960, 400, 0.1], [q.coffee + 0.2, 1.05, 900, 560, 2], [q.talking, 1.0, 960, 540, 0.8], [q.leans, 1.25, 700, 640, 1.6], [q.whisper, 1.42, 680, 620, 4]]);
    return camAt(t, [[q.true, 1.03, 960, 540, 0.1], [q.shares, 1.12, 1150, 620, 2], [q.inquiry, 1.05, 960, 480]]);
  },
  s4: t => {
    const q = CUES.s4;
    if (t < q.packed) {
      // follow the tip of the line while it climbs, then pull back to show the pile
      const m = monthAt(t, [[0, 0.3], [q.april, 3.0], [q.endApril, 3.97], [q.endMay, 4.97], [q.endJune, 5.97]]);
      const tx = 200 + m / 12 * 1500, ty = 920 - priceAt(m) / 1150 * 700;
      const follow = t < q.hundred - 0.4;
      if (follow) return [1.42, tx, ty + 60, 0];
      return camAt(t, [[q.hundred - 0.4, 1.42, 200 + 5.97 / 12 * 1500, 920 - 950 / 1150 * 700 + 60, 0.1], [q.hundred - 0.3, 1.0, 960, 540, 1.0], [q.eight, 1.18, 1350, 560, 1.2]]);
    }
    if (t < q.newton) return camAt(t, [[q.packed, 1.25, 960, 700, 0.1], [q.packed + 0.2, 1.02, 960, 540, 2.0], [q.dukes, 1.2, 960, 720], [q.fortunes, 1.04, 960, 560], [q.paris, 1.1, 1000, 640], [q.millionaire, 1.0, 960, 540, 0.5]]);
    return camAt(t, [[q.newton, 1.05, 1100, 560, 0.1], [q.sells, 1.2, 1000, 560], [q.stop, 1.05, 1000, 520], [q.watching, 1.55, 1560, 640, q.june - q.watching], [q.june, 1.2, 1150, 520, 0.8], [q.turn, 1.04, 900, 560, 1.2]]);
  },
  s5: t => {
    const q = CUES.s5;
    if (t < q.famous) return camAt(t, [[-1.4, 1.02, 960, 540], [q.companies, 1.12, 960, 380, 3], [q.real, 1.04, 960, 520], [q.wheel, 1.2, 960, 560]]);
    if (t < q.act) return camAt(t, [[q.famous, 1.05, 960, 540, 0.1], [q.advert, 1.18, 760, 440], [q.sells, 1.05, 1050, 600], [q.vanish, 1.22, 900, 640, 0.5], [q.myth, 1.0, 960, 540, 0.6]]);
    if (t < q.neighbour) return camAt(t, [[q.act, 1.15, 960, 560, 0.1], [q.act + 0.2, 1.02, 960, 540, 2], [q.twist, 1.05, 1000, 540], [q.kill, 1.12, 700, 560]]);
    return camAt(t, [[q.neighbour, 1.04, 960, 560, 0.1], [q.carriage, 1.1, 1100, 640], [q.decision - 1, 1.3, 960, 640, 1.5]]);
  },
  s6: t => {
    const q = CUES.s6;
    if (t < q.sept + 1.4) {
      const c = camAt(t, [[-1.6, 1.35, 200 + 6.3 / 12 * 1500, 920 - 1000 / 1150 * 700 + 80], [q.slip, 1.3, 200 + 7.97 / 12 * 1500, 600, 3], [q.sept, 1.0, 960, 540, 0.4]]);
      c[3] = t > q.sept && t < q.sept + 0.6 ? 26 * (1 - (t - q.sept) / 0.6) : 0;
      return c;
    }
    if (t < q.sword) return camAt(t, [[q.sept + 1.4, 2.4, 960, 860, 0.1], [q.sept + 1.6, 1.0, 960, 540, 0.9], [q.buy, 1.04, 960, 520]]);
    if (t < q.silent) return camAt(t, [[q.sword, 1.04, 960, 540, 0.1], [q.sword + 1.2, 1.15, 960, 560, 2], [q.december, 1.03, 960, 540, 0.6], [q.less, 1.15, 1300, 560]]);
    if (t < q.held) return camAt(t, [[q.silent, 1.1, 960, 560, 0.1], [q.silent + 0.2, 1.02, 960, 540, 3], [q.millionaires, 1.18, 700, 600]]);
    const c = camAt(t, [[q.held, 1.04, 800, 560, 0.1], [q.held + 1, 1.18, 760, 600, 3], [q.borrowed, 1.05, 1200, 560, 0.8], [q.gone, 1.2, 1150, 600, 1.5]]);
    c[3] = t > q.borrowed + 0.6 && t < q.borrowed + 1.0 ? 10 : 0;
    return c;
  },
  s7: t => {
    const q = CUES.s7;
    if (t < q.surprise) return camAt(t, [[-1.6, 1.04, 960, 540], [q.aislabie, 1.2, 960, 640], [q.tower, 1.05, 960, 560, 0.1], [q.tower + 0.2, 1.15, 1100, 600, 2], [q.walpole, 1.05, 960, 560, 0.1], [q.walpole + 0.2, 1.2, 960, 640, 3]]);
    if (t < q.newton) return camAt(t, [[q.surprise, 1.04, 960, 540, 0.1], [q.collapse, 1.08, 960, 520], [q.artists, 1.15, 580, 540, 0.8], [q.stuck, 1.12, 1200, 480]]);
    if (t < q.line) return camAt(t, [[q.newton, 1.0, 960, 540, 0.1], [q.niece, 1.25, 960, 600, q.line - q.niece]]);
    return camAt(t, [[q.line, 1.04, 960, 520, 0.1], [q.quote, 1.12, 960, 470, 4], [q.problem, 1.0, 960, 540, 0.3]]);
  },
  s8: t => { const q = CUES.s8; return camAt(t, [[-1.6, 1.15, 960, 500], [0.2, 1.04, 960, 560, 2], [q.hardest, 1.12, 960, 480, 2]]); },
  s9: t => {
    const q = CUES.s9;
    if (t < q.choose) return camAt(t, [[-1.2, 1.2, 800, 600], [q.change + 0.3, 1.04, 1000, 540, 2], [q.ask, 1.12, 860, 520, 2]]);
    if (t < q.next) return camAt(t, [[q.choose, 1.15, 960, 520, 0.1], [q.choose + 0.1, 1.03, 960, 540, 1.5]]);
    return camAt(t, [[q.next, 1.03, 960, 540, 0.1], [q.amsterdam, 1.12, 960, 500, 4]]);
  },
};

// ---------- HUD + colour per absolute time ----------
function hudState(seg, t) {
  const st = { label: null, price: null, priceColor: C.green, shake: 0, source: null, grade: { gold: 0, doubt: 0, red: 0, vignette: 0 } };
  const id = seg.id, q = CUES[id];
  const inDecision = q && q.decision !== undefined && t > q.decision - 0.3;
  if (id === 's2') { st.label = 'HISTORY'; if (t > q.higher) st.price = 128; if (t > q.slave && t < q.offer) st.source = 'The Asiento contract (1713): rights to the slave trade with Spanish America'; else st.source = 'Sources: Britannica; The National Archives'; }
  if (id === 's3') {
    st.label = (t > q.true && t < q.decision) ? 'HISTORY' : 'FICTION'; st.price = 128;
    if (t > q.true && t < q.decision) st.source = 'Committee of Secrecy report to Parliament (1721)';
  }
  if (id === 's4') {
    st.label = (t > q.april && t < q.packed) || (t > q.newton && t < q.turn) ? 'HISTORY' : 'FICTION';
    let m = monthAt(t, [[0, 0.3], [q.april, 3.0], [q.endApril, 3.97], [q.endMay, 4.97], [q.endJune, 5.97], [q.decision, 6.1]]);
    st.price = priceAt(m);
    st.grade.gold = clamp(prog(t, q.april, 2)) * (1 - clamp(prog(t, q.june, q.turn - q.june)));
    st.grade.doubt = clamp(prog(t, q.june, q.turn - q.june)) * 0.85;
    st.source = t > q.newton ? 'Newton: A. Odlyzko, Physics Today (2020)' : 'Prices: The National Archives; Yale SOM (approximate)';
  }
  if (id === 's5') {
    st.label = t < q.famous ? 'HISTORY' : t < q.act ? 'MYTH OR FACT?' : t < q.neighbour ? 'HISTORY' : 'FICTION';
    st.price = lerp(960, 1000, clamp(t / q.decision));
    st.grade.gold = (t < q.famous || (t > q.neighbour)) ? 0.8 : 0.35;
    st.grade.vignette = clamp(prog(t, q.decision - 2, 2)) * 0.5;
    if (t > q.famous && t < q.act) st.source = 'A. Odlyzko (2017); Financial History no. 132 (2020)';
    if (t > q.act && t < q.neighbour) st.source = 'Bubble Act, 11 June 1720';
  }
  if (id === 's6') {
    st.label = t > q.held ? 'FICTION' : 'HISTORY';
    const m = monthAt(t, [[-1, 6.3], [q.slip, 6.3], [q.slow + 0.8, 7.97], [q.sept, 7.97], [q.sept + 1.2, 9.5], [q.december, 9.5], [q.december + 2.2, 11.5]]);
    st.price = priceAt(m); st.priceColor = t > q.slip ? C.red : C.green;
    st.shake = t > q.sept && t < q.sept + 1.2 ? 14 : 0;
    st.grade.red = clamp(prog(t, q.top, q.sept - q.top)) * 0.9;
    st.source = 'Prices: The National Archives (≈£124 in Dec 1720)';
  }
  if (id === 's7') { st.label = 'HISTORY'; st.source = t < q.surprise ? 'Aislabie expelled from the Commons, 8 March 1721' : t > q.line ? 'J. Spence, notebook (1756), publ. 1820' : t > q.newton ? 'A. Odlyzko, Physics Today (2020); Oxford "Newton and the Mint"' : null; }
  if (id === 's8') st.label = 'ALTERNATE ENDING';
  if (id === 's9') st.label = t < q.choose ? 'TODAY' : null;
  if (inDecision) { st.grade = { gold: 0, doubt: 0, red: 0, vignette: 0 }; st.source = null; }
  return st;
}

function drawFrame(ctx, T) {
  let seg = SEGMENTS[SEGMENTS.length - 1];
  for (const s of SEGMENTS) { if (T >= s.from && T < s.to) { seg = s; break; } }
  const t = T - seg.start;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1920, 1080);
  ctx.save();
  const cam = CAMS[seg.id] ? CAMS[seg.id](t) : null;
  if (cam) applyCamera(ctx, cam[0], cam[1], cam[2], cam[3] || 0, T);
  if (TEXT_WORLD[seg.id]) CAM.on = false;
  SCENES[seg.id](ctx, t);
  ctx.restore(); CAM.on = false;
  const st = hudState(seg, t);
  grade(ctx, st.grade);
  const fadeIn = clamp((t + 0.2) / 0.5);
  labelBadge(ctx, st.label, st.label ? fadeIn : 0);
  if (st.price !== null) ticker(ctx, st.price, fadeIn, st.priceColor, T, st.shake);
  sourceNote(ctx, st.source, 1);
  if (seg.chapter && t < 0) chapterCard(ctx, seg.chapter, (t + seg.gap) / seg.gap);
  finishFrame(ctx, T);
  if (T < 0.6) { ctx.fillStyle = `rgba(0,0,0,${1 - T / 0.6})`; ctx.fillRect(0, 0, 1920, 1080); }
  if (T > TOTAL - 1.0) { ctx.fillStyle = `rgba(0,0,0,${clamp((T - (TOTAL - 1.0)) / 1.0)})`; ctx.fillRect(0, 0, 1920, 1080); }
  ctx.restore();
}
