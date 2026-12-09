// Drawing library: easing, background, stick figures, props, text, HUD.
const C = {
  ink: '#F3E9D2', inkDim: 'rgba(243,233,210,0.55)', bg1: '#1E1A17', bg2: '#0E0C0B',
  gold: '#E8B84A', red: '#E0503A', redDark: '#9E2B1F', green: '#3FA34D', blue: '#3D8BFF', orange: '#FF8A2B',
  purple: '#9B6BFF', petal: '#E24A3B', petalLight: '#F7E6C9', leaf: '#5E9B4A', wood: '#5A3B26', paper: '#EADCB9',
};
const FONT_HAND = '"PatrickHand"', FONT_BIG = '"Bebas"', FONT_SCRIPT = '"Caveat"';

// ---------- math / easing ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = t => Math.pow(clamp(t), 3);
const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const easeBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
// progress of an appear animation starting at time a, lasting d
const prog = (t, a, d = 0.5) => clamp((t - a) / d);
// visible window with fade in/out
const win = (t, a, b, f = 0.35) => clamp(Math.min((t - a) / f, (b - t) / f));
function rand(seed) { let x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

// ---------- background ----------
let grainCanvas = null;
function makeGrain() {
  grainCanvas = document.createElement('canvas');
  grainCanvas.width = grainCanvas.height = 256;
  const g = grainCanvas.getContext('2d');
  const id = g.createImageData(256, 256);
  for (let i = 0; i < id.data.length; i += 4) {
    const v = Math.random() * 255;
    id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0);
}
function background(ctx, tint = null, glowX = 960, glowY = 480) {
  const g = ctx.createRadialGradient(glowX, glowY, 50, 960, 540, 1250);
  g.addColorStop(0, tint ? tint[0] : '#2B241F');
  g.addColorStop(1, tint ? tint[1] : C.bg2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1920, 1080);
}
function finishFrame(ctx, t) {
  // vignette
  const v = ctx.createRadialGradient(960, 540, 500, 960, 540, 1150);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1920, 1080);
  // grain
  if (!grainCanvas) makeGrain();
  ctx.save(); ctx.globalAlpha = 0.05; ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  const ox = Math.floor(rand(Math.floor(t * 12)) * 256), oy = Math.floor(rand(Math.floor(t * 12) + 7) * 256);
  ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(0, 0, 1920 + 256, 1080 + 256);
  ctx.restore();
}

// ---------- text ----------
function text(ctx, str, x, y, o = {}) {
  const size = o.size || 60, font = o.font || FONT_HAND;
  ctx.save();
  ctx.globalAlpha *= (o.alpha === undefined ? 1 : o.alpha);
  ctx.translate(x, y);
  if (o.scale !== undefined) ctx.scale(o.scale, o.scale);
  if (o.rot) ctx.rotate(o.rot);
  ctx.font = `${o.weight || ''} ${size}px ${font}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.baseline || 'middle';
  if (o.letter) ctx.letterSpacing = o.letter + 'px';
  if (o.shadow !== false) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = o.glow || 12; }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeColor || C.bg2; ctx.strokeText(str, 0, 0); }
  ctx.fillStyle = o.color || C.ink; ctx.fillText(str, 0, 0);
  ctx.restore();
}
// text that pops in at time a (scale overshoot) and optionally fades at b
function pop(ctx, t, a, b, str, x, y, o = {}) {
  if (t < a || (b !== null && b !== undefined && t > b + 0.4)) return;
  const p = easeBack(prog(t, a, 0.45));
  const fade = (b !== null && b !== undefined) ? clamp((b + 0.4 - t) / 0.4) : 1;
  text(ctx, str, x, y, { ...o, scale: (o.scale || 1) * (0.6 + 0.4 * p), alpha: clamp(prog(t, a, 0.2)) * fade * (o.alpha === undefined ? 1 : o.alpha) });
}
function typewriter(ctx, t, a, str, x, y, o = {}, cps = 28) {
  if (t < a) return;
  const n = Math.min(str.length, Math.floor((t - a) * cps));
  text(ctx, str.slice(0, n), x, y, o);
}

// ---------- stick figure ----------
// o: x,y (feet), s scale, face (1 right / -1 left), color, walk (phase or null), bob,
//    arms: {l:[upper, lower], r:[upper, lower]} angles (rad) from straight down, + = forward
//    scarf, hat ('tall'|'baker'|'cap'|'wig'|null), prop ('paper'|'bag'|'hammer'|'phone'|'gavel'), mouth, lean, eye
function stick(ctx, o) {
  const s = o.s || 1, f = o.face || 1, col = o.color || C.ink;
  const t = o.t || 0;
  const bob = (o.bob === undefined ? Math.sin(t * 2.2 + (o.seed || 0)) * 2.5 : o.bob) * s;
  ctx.save();
  ctx.globalAlpha *= (o.alpha === undefined ? 1 : o.alpha);
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.lineWidth = (o.lw || 7) * s;
  const x = o.x, y = o.y;
  const legL = 74 * s, torso = 82 * s, headR = 25 * s, armU = 40 * s, armL2 = 38 * s;
  const lean = (o.lean || 0) * s * f;
  // legs
  let lA = 0.12, rA = -0.12, lK = 0, rK = 0;
  if (o.walk !== null && o.walk !== undefined) {
    const p = o.walk;
    lA = Math.sin(p) * 0.5; rA = -Math.sin(p) * 0.5;
    lK = Math.max(0, -Math.cos(p)) * 0.6; rK = Math.max(0, Math.cos(p)) * 0.6;
  }
  if (o.sit) { lA = 1.4; rA = 1.2; lK = -1.5; rK = -1.4; }
  const hip = { x: x, y: y - legL - bob + (o.sit ? legL * 0.45 : 0) };
  const leg = (a, k) => {
    const kx = hip.x + Math.sin(a) * legL / 2 * f, ky = hip.y + Math.cos(a) * legL / 2;
    const fx = kx + Math.sin(a + k) * legL / 2 * f, fy = ky + Math.cos(a + k) * legL / 2;
    ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
  };
  leg(lA, lK); leg(rA, rK);
  // torso
  const neck = { x: hip.x + lean, y: hip.y - torso };
  ctx.beginPath(); ctx.moveTo(hip.x, hip.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
  // arms
  const sh = { x: neck.x + (hip.x - neck.x) * 0.12, y: neck.y + torso * 0.12 };
  const arms = o.arms || { l: [0.25, 0.1], r: [-0.25, -0.1] };
  const hands = {};
  for (const side of ['l', 'r']) {
    let [u, lw] = arms[side];
    if (o.walk !== null && o.walk !== undefined && !o.arms) {
      u = (side === 'l' ? -1 : 1) * Math.sin(o.walk) * 0.5; lw = 0.25;
    }
    const ex = sh.x + Math.sin(u) * armU * f, ey = sh.y + Math.cos(u) * armU;
    const hx = ex + Math.sin(u + lw) * armL2 * f, hy = ey + Math.cos(u + lw) * armL2;
    ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    hands[side] = { x: hx, y: hy };
  }
  // head
  const hc = { x: neck.x + lean * 0.3 + (o.headX || 0) * s, y: neck.y - headR - 4 * s };
  ctx.save();
  ctx.fillStyle = o.headFill || '#1A1613';
  ctx.beginPath(); ctx.arc(hc.x, hc.y, headR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
  // face
  const ex = hc.x + 9 * s * f, eyY = hc.y - 4 * s;
  const blink = (Math.sin(t * 1.3 + (o.seed || 0) * 3) > 0.985) ? 0.25 : 1;
  ctx.save(); ctx.fillStyle = col;
  ctx.beginPath(); ctx.ellipse(ex - 7 * s * f, eyY, 3.2 * s, 3.6 * s * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex + 5 * s * f, eyY, 3.2 * s, 3.6 * s * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3.5 * s;
  const my = hc.y + 9 * s, mx = hc.x + 6 * s * f;
  ctx.beginPath();
  switch (o.mouth) {
    case 'smile': ctx.arc(mx, my - 4 * s, 7 * s, 0.2 * Math.PI, 0.8 * Math.PI); break;
    case 'big': ctx.arc(mx, my - 5 * s, 9 * s, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fill(); break;
    case 'o': ctx.arc(mx, my, 4.5 * s, 0, Math.PI * 2); break;
    case 'frown': ctx.arc(mx, my + 6 * s, 7 * s, 1.2 * Math.PI, 1.8 * Math.PI); break;
    case 'none': break;
    default: ctx.moveTo(mx - 5 * s, my); ctx.lineTo(mx + 5 * s, my);
  }
  ctx.stroke(); ctx.restore();
  // hat
  if (o.hat === 'tall') {
    ctx.save(); ctx.fillStyle = '#121010'; ctx.strokeStyle = col; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.ellipse(hc.x, hc.y - headR * 0.8, headR * 1.5, headR * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hc.x - headR * 0.85, hc.y - headR * 0.85); ctx.lineTo(hc.x - headR * 0.7, hc.y - headR * 2.2);
    ctx.lineTo(hc.x + headR * 0.7, hc.y - headR * 2.2); ctx.lineTo(hc.x + headR * 0.85, hc.y - headR * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (o.hat === 'baker') {
    ctx.save(); ctx.fillStyle = '#F7F3EA'; ctx.strokeStyle = col; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.rect(hc.x - headR * 0.8, hc.y - headR * 1.5, headR * 1.6, headR * 0.7); ctx.fill();
    for (const dx of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.arc(hc.x + dx * headR, hc.y - headR * 1.75, headR * 0.5, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  } else if (o.hat === 'cap') {
    ctx.save(); ctx.fillStyle = '#6B4A2E';
    ctx.beginPath(); ctx.arc(hc.x, hc.y - headR * 0.3, headR * 1.02, Math.PI, 0); ctx.fill();
    ctx.fillRect(hc.x + (f > 0 ? 0 : -headR * 1.6), hc.y - headR * 0.4, headR * 1.6, headR * 0.22);
    ctx.restore();
  } else if (o.hat === 'wig') {
    ctx.save(); ctx.fillStyle = '#E9E4DA';
    for (const dy of [0, 0.5, 1.0]) for (const dx of [-1, 1]) { ctx.beginPath(); ctx.arc(hc.x + dx * headR * 0.95, hc.y + dy * headR * 0.6, headR * 0.45, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath(); ctx.arc(hc.x, hc.y - headR * 0.35, headR * 1.05, Math.PI, 0); ctx.fill();
    ctx.restore();
  }
  // scarf (signature of YOU / Jan)
  if (o.scarf) {
    ctx.save(); ctx.strokeStyle = C.green; ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(neck.x - 14 * s, neck.y + 2 * s); ctx.lineTo(neck.x + 14 * s, neck.y + 2 * s); ctx.stroke();
    const flap = Math.sin(t * 5 + (o.seed || 0)) * 6 * s;
    ctx.lineWidth = 8 * s;
    ctx.beginPath(); ctx.moveTo(neck.x - 6 * s * f, neck.y + 4 * s);
    ctx.quadraticCurveTo(neck.x - 22 * s * f, neck.y + 18 * s, neck.x - 34 * s * f, neck.y + 30 * s + flap); ctx.stroke();
    ctx.restore();
  }
  // props in right hand
  const h = hands.r;
  if (o.prop === 'paper') paperSheet(ctx, h.x + 6 * s * f, h.y - 18 * s, 0.55 * s, -0.15 * f);
  else if (o.prop === 'bag') moneyBag(ctx, h.x, h.y + 14 * s, 0.6 * s);
  else if (o.prop === 'hammer') {
    ctx.save(); ctx.lineWidth = 6 * s; ctx.strokeStyle = C.wood;
    ctx.beginPath(); ctx.moveTo(h.x, h.y + 10 * s); ctx.lineTo(h.x, h.y - 30 * s); ctx.stroke();
    ctx.fillStyle = '#999'; ctx.fillRect(h.x - 14 * s, h.y - 40 * s, 28 * s, 12 * s); ctx.restore();
  } else if (o.prop === 'phone') {
    ctx.save(); ctx.fillStyle = '#111'; ctx.strokeStyle = col; ctx.lineWidth = 3 * s;
    roundRect(ctx, h.x - 10 * s, h.y - 34 * s, 22 * s, 38 * s, 4 * s); ctx.fill(); ctx.stroke();
    ctx.fillStyle = C.green; ctx.fillRect(h.x - 6 * s, h.y - 28 * s, 14 * s, 24 * s); ctx.restore();
  } else if (o.prop === 'gavel') {
    ctx.save(); ctx.lineWidth = 6 * s; ctx.strokeStyle = C.wood;
    ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + 8 * s * f, h.y - 34 * s); ctx.stroke();
    ctx.fillStyle = C.wood; ctx.save(); ctx.translate(h.x + 9 * s * f, h.y - 38 * s); ctx.rotate(0.25 * f);
    ctx.fillRect(-18 * s, -9 * s, 36 * s, 18 * s); ctx.restore(); ctx.restore();
  }
  ctx.restore();
  return { head: hc, hands, neck };
}
// convenience poses
const POSE = {
  idle: { l: [0.22, 0.1], r: [-0.22, -0.1] },
  hold: { l: [0.2, 0.1], r: [0.6, 1.2] },        // right hand forward, holding something
  point: { l: [0.2, 0.1], r: [1.5, 0.05] },
  cheer: { l: [2.35, 0.45], r: [-2.35, -0.45] },
  shrug: { l: [0.9, -1.9], r: [-0.9, 1.9] },
  think: { l: [0.2, 0.1], r: [0.5, 2.5] },
  headHands: { l: [2.4, 1.5], r: [-2.4, -1.5] },
  lean: { l: [0.4, 0.4], r: [0.9, 0.9] },
  wave: { l: [0.2, 0.1], r: [-2.6, -0.5] },
};
function waveArm(t, base = POSE.wave) { return { l: base.l, r: [base.r[0], base.r[1] + Math.sin(t * 9) * 0.45] }; }

// ---------- props ----------
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function paperSheet(ctx, x, y, s = 1, rot = 0, label = null) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = C.paper; ctx.strokeStyle = '#8A6E45'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-40, -52); ctx.lineTo(28, -52); ctx.lineTo(40, -40); ctx.lineTo(40, 52); ctx.lineTo(-40, 52); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(80,55,30,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-28, -34 + i * 13); ctx.lineTo(i === 5 ? 0 : 28, -34 + i * 13); ctx.stroke(); }
  // tiny tulip seal
  ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(22, 38, 8, 0, Math.PI * 2); ctx.fill();
  if (label) text(ctx, label, 0, 0, { size: 18, color: '#3A2A18', shadow: false });
  ctx.restore();
}
function moneyBag(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#B8894A'; ctx.strokeStyle = '#5E4220'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-12, -30); ctx.quadraticCurveTo(-45, 20, -30, 38); ctx.lineTo(30, 38); ctx.quadraticCurveTo(45, 20, 12, -30); ctx.closePath();
  ctx.fill(); ctx.stroke();
  coin(ctx, 0, 14, 12);
  ctx.restore();
}
function coin(ctx, x, y, r = 18) {
  ctx.save(); ctx.fillStyle = C.gold; ctx.strokeStyle = '#8C6A1E'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
}
function coinStack(ctx, x, y, n, r = 22) { for (let i = 0; i < n; i++) coin(ctx, x + (rand(i * 3.1) - 0.5) * 6, y - i * 9, r); }
function tulip(ctx, x, y, s = 1, sway = 0, striped = true, open = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(sway);
  ctx.strokeStyle = C.leaf; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -70, 0, -140); ctx.stroke();
  ctx.fillStyle = C.leaf;
  ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(-55, -60, -30, -110); ctx.quadraticCurveTo(-20, -60, 0, -40); ctx.fill();
  ctx.beginPath(); ctx.moveTo(2, -30); ctx.quadraticCurveTo(50, -60, 34, -100); ctx.quadraticCurveTo(18, -60, 2, -50); ctx.fill();
  // cup
  ctx.translate(0, -140);
  const w = 34 + open * 6;
  ctx.fillStyle = striped ? C.petalLight : C.petal;
  ctx.beginPath(); ctx.moveTo(-w, -10); ctx.quadraticCurveTo(-w, 34, 0, 36); ctx.quadraticCurveTo(w, 34, w, -10);
  ctx.lineTo(w * 0.6, -58); ctx.lineTo(w * 0.25, -20); ctx.lineTo(0, -64); ctx.lineTo(-w * 0.25, -20); ctx.lineTo(-w * 0.6, -58); ctx.closePath(); ctx.fill();
  if (striped) {
    ctx.save(); ctx.clip();
    ctx.strokeStyle = C.petal; ctx.lineWidth = 7;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 9, 40); ctx.quadraticCurveTo(i * 9 + 10 * Math.sin(i), -10, i * 7, -70); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
}
function bulb(ctx, x, y, s = 1, glow = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 220);
    g.addColorStop(0, `rgba(232,184,74,${0.45 * glow})`); g.addColorStop(1, 'rgba(232,184,74,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 220, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#C9A06A'; ctx.strokeStyle = '#6E4F2A'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -70); ctx.bezierCurveTo(18, -40, 62, -10, 52, 30); ctx.bezierCurveTo(44, 62, -44, 62, -52, 30);
  ctx.bezierCurveTo(-62, -10, -18, -40, 0, -70); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(110,79,42,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.bezierCurveTo(-20, -20, -28, 20, -18, 52); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -60); ctx.bezierCurveTo(20, -20, 28, 20, 18, 52); ctx.stroke();
  // roots
  ctx.strokeStyle = '#8A6A42'; ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8, 55); ctx.lineTo(i * 12, 72 + Math.abs(i) * 2); ctx.stroke(); }
  ctx.restore();
}
function house(ctx, x, y, s = 1) {
  // Dutch canal house with stepped gable
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#7A3E2A'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-60, -160); ctx.lineTo(-45, -160); ctx.lineTo(-45, -185); ctx.lineTo(-25, -185);
  ctx.lineTo(-25, -210); ctx.lineTo(25, -210); ctx.lineTo(25, -185); ctx.lineTo(45, -185); ctx.lineTo(45, -160); ctx.lineTo(60, -160); ctx.lineTo(60, 0); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F2D48A';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) ctx.fillRect(-38 + c * 48, -145 + r * 45, 28, 30);
  ctx.fillStyle = '#3A1E12'; ctx.fillRect(-14, -40, 28, 40);
  ctx.restore();
}
function ship(ctx, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 6 * s); ctx.rotate(Math.sin(t * 1.3) * 0.03); ctx.scale(s, s);
  ctx.fillStyle = C.wood; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(110, 0); ctx.lineTo(80, 40); ctx.lineTo(-85, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -170); ctx.moveTo(-55, 0); ctx.lineTo(-55, -120); ctx.moveTo(55, 0); ctx.lineTo(55, -130); ctx.stroke();
  ctx.fillStyle = '#EFE3C6';
  const sail = (sx, top, w, hgt) => { ctx.beginPath(); ctx.moveTo(sx - w, top); ctx.quadraticCurveTo(sx + 10, top + hgt / 2, sx - w, top + hgt); ctx.lineTo(sx + w, top + hgt); ctx.quadraticCurveTo(sx + w + 14, top + hgt / 2, sx + w, top); ctx.closePath(); ctx.fill(); };
  sail(0, -160, 40, 70); sail(0, -85, 46, 70); sail(-55, -110, 30, 80); sail(55, -120, 30, 85);
  ctx.fillStyle = C.orange; ctx.fillRect(0, -185, 26, 14);
  ctx.restore();
}
function waves(ctx, y, t, alpha = 0.6) {
  ctx.save(); ctx.strokeStyle = `rgba(120,170,200,${alpha})`; ctx.lineWidth = 4;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = -20; x <= 1940; x += 20) {
      const yy = y + row * 34 + Math.sin(x * 0.012 + t * 1.5 + row) * 8;
      if (x === -20) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function scale(ctx, x, y, tilt, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -260); ctx.moveTo(-80, 0); ctx.lineTo(80, 0); ctx.stroke();
  ctx.save(); ctx.translate(0, -260); ctx.rotate(tilt);
  ctx.beginPath(); ctx.moveTo(-220, 0); ctx.lineTo(220, 0); ctx.stroke();
  const pans = [];
  for (const sx of [-220, 220]) {
    ctx.save(); ctx.translate(sx, 0); ctx.rotate(-tilt);
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, 110); ctx.moveTo(0, 0); ctx.lineTo(60, 110); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-80, 110); ctx.quadraticCurveTo(0, 150, 80, 110); ctx.stroke();
    ctx.restore();
  }
  ctx.restore(); ctx.restore();
  // return pan centers in world coords
  const c = Math.cos(tilt), sn = Math.sin(tilt);
  return [-1, 1].map(d => ({ x: x + (d * 220 * c) * s, y: y + (-260 + d * 220 * sn + 120) * s }));
}
function book(ctx, x, y, s = 1, label = '1841') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#6B2E22'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  roundRect(ctx, -120, -80, 240, 160, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#EADCB9'; ctx.fillRect(-110, -70, 105, 140); ctx.fillRect(5, -70, 105, 140);
  ctx.strokeStyle = 'rgba(60,40,20,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(-98, -52 + i * 15); ctx.lineTo(-18, -52 + i * 15); ctx.moveTo(18, -52 + i * 15); ctx.lineTo(98, -52 + i * 15); ctx.stroke(); }
  text(ctx, label, 0, 110, { size: 44, font: FONT_BIG, color: C.gold });
  ctx.restore();
}
function magnifier(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = C.ink; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.fillStyle = 'rgba(160,200,230,0.18)'; ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 18; ctx.strokeStyle = C.wood; ctx.beginPath(); ctx.moveTo(52, 52); ctx.lineTo(120, 120); ctx.stroke();
  ctx.restore();
}
function virus(ctx, x, y, r, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.6);
  ctx.strokeStyle = '#7FD36B'; ctx.fillStyle = 'rgba(127,211,107,0.25)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
function lantern(ctx, x, y, t, s = 1) {
  const fl = 0.85 + 0.15 * Math.sin(t * 7 + x) * Math.sin(t * 3.3 + y);
  const g = ctx.createRadialGradient(x, y, 5, x, y, 260 * s);
  g.addColorStop(0, `rgba(255,190,90,${0.38 * fl})`); g.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 260 * s, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 90 * s); ctx.lineTo(x, y - 24 * s); ctx.stroke();
  ctx.fillStyle = `rgba(255,205,120,${fl})`; roundRect(ctx, x - 14 * s, y - 24 * s, 28 * s, 40 * s, 5); ctx.fill(); ctx.stroke(); ctx.restore();
}
function table(ctx, x, y, w = 260) {
  ctx.save(); ctx.strokeStyle = '#8B6440'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.stroke();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x - w / 2 + 25, y); ctx.lineTo(x - w / 2 + 35, y + 80); ctx.moveTo(x + w / 2 - 25, y); ctx.lineTo(x + w / 2 - 35, y + 80); ctx.stroke();
  // mug
  ctx.fillStyle = '#C88B3A'; ctx.fillRect(x - 60, y - 34, 24, 30); ctx.restore();
}
function ground(ctx, y, color = 'rgba(243,233,210,0.35)') {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1920, y); ctx.stroke(); ctx.restore();
}
function speech(ctx, x, y, str, a = 1, size = 44, w = null) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.font = `${size}px ${FONT_HAND}`;
  const tw = w || ctx.measureText(str).width + 60, th = size + 40;
  ctx.fillStyle = '#F7EEDB'; ctx.strokeStyle = '#1A1613'; ctx.lineWidth = 4;
  roundRect(ctx, x - tw / 2, y - th / 2, tw, th, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 30, y + th / 2 - 2); ctx.lineTo(x - 50, y + th / 2 + 34); ctx.lineTo(x - 2, y + th / 2 - 2); ctx.closePath(); ctx.fill();
  text(ctx, str, x, y + 2, { size, color: '#1A1613', shadow: false });
  ctx.restore();
}
function thought(ctx, x, y, str, a = 1, size = 40) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.font = `${size}px ${FONT_SCRIPT}`;
  const tw = ctx.measureText(str).width + 80, th = size + 60;
  ctx.fillStyle = 'rgba(247,238,219,0.95)';
  ctx.beginPath(); ctx.ellipse(x, y, tw / 2, th / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - tw / 3, y + th / 2 + 18, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x - tw / 3 - 26, y + th / 2 + 46, 8, 0, Math.PI * 2); ctx.fill();
  text(ctx, str, x, y, { size, color: '#1A1613', shadow: false, font: FONT_SCRIPT });
  ctx.restore();
}

// ---------- HUD ----------
function labelBadge(ctx, kind, a) {
  if (a <= 0 || !kind) return;
  const map = { HISTORY: C.blue, FICTION: C.orange, 'ALTERNATE ENDING': C.purple, TODAY: C.green, ECONOMICS: C.gold };
  const col = map[kind] || C.blue;
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `40px ${FONT_BIG}`; ctx.letterSpacing = '3px';
  const w = ctx.measureText(kind).width + 64;
  ctx.fillStyle = 'rgba(10,9,8,0.65)'; roundRect(ctx, 48, 44, w, 58, 10); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 3; roundRect(ctx, 48, 44, w, 58, 10); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(72, 73, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(kind, 92, 75);
  ctx.restore();
}
function wealthCounter(ctx, value, a, color = C.gold, label = "JAN'S WEALTH", shake = 0, t = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const sx = shake ? (rand(Math.floor(t * 30)) - 0.5) * shake : 0;
  ctx.translate(sx, 0);
  ctx.fillStyle = 'rgba(10,9,8,0.65)'; roundRect(ctx, 1460, 40, 412, 112, 14); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; roundRect(ctx, 1460, 40, 412, 112, 14); ctx.stroke();
  text(ctx, label, 1666, 68, { size: 26, font: FONT_BIG, color: C.inkDim, letter: 3, shadow: false });
  text(ctx, Math.round(value).toLocaleString('en-US') + ' GUILDERS', 1666, 115, { size: 58, font: FONT_BIG, color, letter: 2, shadow: false });
  ctx.restore();
}
function sourceNote(ctx, str, a) {
  if (a <= 0 || !str) return;
  text(ctx, str, 56, 1036, { size: 26, align: 'left', alpha: a * 0.75, color: C.ink, font: FONT_HAND });
}
function chapterCard(ctx, title, p) {
  // p: 0..1 over the gap; draws a dark card with title that wipes in and out
  const a = Math.min(easeOut(p * 3), easeOut((1 - p) * 3));
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,7,6,0.92)'; ctx.fillRect(0, 0, 1920, 1080);
  const lw = 520 * easeOut(p * 2.5);
  ctx.strokeStyle = C.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(960 - lw, 600); ctx.lineTo(960 + lw, 600); ctx.stroke();
  text(ctx, title, 960, 530, { size: 96, font: FONT_BIG, letter: 8, color: C.ink });
  text(ctx, 'TULIP MANIA · 1636–1637', 960, 650, { size: 34, font: FONT_BIG, letter: 6, color: C.gold });
  ctx.restore();
}
function decisionScreen(ctx, t, a0, opts, countFrom, countLen = 5, n = 1) {
  // a0: when the decision screen starts; options appear; countdown starts at countFrom
  if (t < a0) return;
  const a = easeOut(prog(t, a0, 0.6));
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,7,6,0.88)'; ctx.fillRect(0, 0, 1920, 1080);
  text(ctx, n === 1 ? 'DECISION #1' : 'DECISION #2', 960, 150, { size: 54, font: FONT_BIG, letter: 10, color: C.gold });
  text(ctx, 'PAUSE & CHOOSE', 960, 222, { size: 110, font: FONT_BIG, letter: 6, color: C.ink });
  const pa = easeBack(prog(t, opts.aAt, 0.5)), pb = easeBack(prog(t, opts.bAt, 0.5));
  const panel = (x, letter, str, col, p) => {
    if (p <= 0) return;
    ctx.save(); ctx.translate(x, 600); ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p); ctx.globalAlpha *= clamp(p);
    ctx.fillStyle = 'rgba(20,18,16,0.95)'; roundRect(ctx, -380, -230, 760, 460, 26); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 6; roundRect(ctx, -380, -230, 760, 460, 26); ctx.stroke();
    text(ctx, letter, 0, -100, { size: 200, font: FONT_BIG, color: col });
    const lines = str.split('\n');
    lines.forEach((ln, i) => text(ctx, ln, 0, 60 + i * 64 - (lines.length - 1) * 20, { size: 56, color: C.ink }));
    ctx.restore();
  };
  panel(520, 'A', opts.a, C.gold, pa);
  panel(1400, 'B', opts.b, C.blue, pb);
  if (t >= countFrom) {
    const left = Math.max(0, countLen - (t - countFrom));
    const n2 = Math.ceil(left);
    const frac = left - Math.floor(left);
    ctx.strokeStyle = 'rgba(243,233,210,0.2)'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(960, 950, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(960, 950, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / countLen)); ctx.stroke();
    if (n2 > 0) text(ctx, String(n2), 960, 955, { size: 84 * (1 + 0.15 * frac), font: FONT_BIG, color: C.ink });
    else text(ctx, '✓', 960, 955, { size: 80, color: C.green });
    text(ctx, 'Comment "A" or "B"', 960, 1040, { size: 34, color: C.inkDim });
  }
  ctx.restore();
}
// price graph helper: draws axes and a path defined by fn(x in 0..1) -> y in 0..1, revealed up to r
function priceGraph(ctx, gx, gy, gw, gh, fn, r, color = C.green, label = 'PRICE OF ONE BULB') {
  ctx.save();
  ctx.strokeStyle = 'rgba(243,233,210,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
  text(ctx, label, gx + 10, gy - gh - 30, { size: 32, font: FONT_BIG, align: 'left', color: C.inkDim, letter: 3 });
  ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  ctx.beginPath();
  const N = 140; let last = null;
  for (let i = 0; i <= N * r; i++) {
    const x = i / N, y = fn(x);
    const px = gx + x * gw, py = gy - y * gh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    last = { x: px, y: py };
  }
  ctx.stroke();
  if (last) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(last.x, last.y, 11, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  return last;
}
