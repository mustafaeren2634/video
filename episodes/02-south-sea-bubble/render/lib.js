// Drawing library: easing, background, stick figures, props, text, HUD.
const C = {
  ink: '#2A2420', inkDim: 'rgba(42,36,32,0.62)', bg1: '#1E1A17', bg2: '#0E0C0B',
  light: '#F7EEDB', lightDim: 'rgba(247,238,219,0.6)', coinGold: '#F0C24E',
  gold: '#C98A12', red: '#D2412C', redDark: '#9E2B1F', green: '#2E8B3E', blue: '#2F6FD6', orange: '#E8731A',
  purple: '#9B6BFF', petal: '#E24A3B', petalLight: '#F7E6C9', leaf: '#5E9B4A', wood: '#5A3B26', paper: '#EADCB9',
};
const BRIGHT = { '#C98A12': '#F2C14E', '#2E8B3E': '#5BCB6E', '#D2412C': '#FF6A50', '#2F6FD6': '#6AA5FF', '#E8731A': '#FF9A4A', '#9B6BFF': '#B794FF' };
const bright = c => BRIGHT[c] || c;
// camera: when on, text() is drawn in screen space unless o.world
const CAM = { on: false, inv: null };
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
  g.addColorStop(0, tint ? tint[0] : '#FFF8EA');
  g.addColorStop(1, tint ? tint[1] : '#EAD9B6');
  ctx.fillStyle = g; ctx.fillRect(-400, -300, 2720, 1680);
}
function finishFrame(ctx, t) {
  // vignette
  const v = ctx.createRadialGradient(960, 540, 500, 960, 540, 1150);
  v.addColorStop(0, 'rgba(60,40,20,0)'); v.addColorStop(1, 'rgba(60,40,20,0.22)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, 1920, 1080);
  // grain
  if (!grainCanvas) makeGrain();
  ctx.save(); ctx.globalAlpha = 0.06; ctx.globalCompositeOperation = 'soft-light';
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
  if (CAM.on && !o.world) ctx.setTransform(CAM.inv.multiply(ctx.getTransform()));
  ctx.translate(x, y);
  if (o.scale !== undefined) ctx.scale(o.scale, o.scale);
  if (o.rot) ctx.rotate(o.rot);
  ctx.font = `${o.weight || ''} ${size}px ${font}`;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.baseline || 'middle';
  if (o.letter) ctx.letterSpacing = o.letter + 'px';
  const col = o.color || C.ink;
  const lightText = o.dark || col === C.light || col === C.lightDim || col === '#FFFFFF';
  if (o.shadow !== false) {
    ctx.lineJoin = 'round';
    if (lightText) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = o.glow || 12; }
    else {
      // sticker outline for legibility over busy scenes
      ctx.lineWidth = Math.max(5, size * 0.13); ctx.strokeStyle = 'rgba(255,250,238,0.92)';
      ctx.shadowColor = 'rgba(80,50,20,0.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      ctx.strokeText(str, 0, 0); ctx.shadowColor = 'rgba(0,0,0,0)';
    }
  }
  if (o.stroke) { ctx.lineWidth = o.stroke; ctx.strokeStyle = o.strokeColor || C.bg2; ctx.strokeText(str, 0, 0); }
  ctx.fillStyle = col; ctx.fillText(str, 0, 0);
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
  if (o.shirt) { ctx.save(); ctx.strokeStyle = o.shirt; ctx.lineWidth = 15 * s; ctx.beginPath(); ctx.moveTo(hip.x + (neck.x - hip.x) * 0.15, hip.y - torso * 0.12); ctx.lineTo(neck.x + (hip.x - neck.x) * 0.12, neck.y + torso * 0.14); ctx.stroke(); ctx.restore(); }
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
  ctx.fillStyle = o.headFill || '#FFF8EC';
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
    ctx.save(); ctx.fillStyle = o.hatColor || '#2A2420'; ctx.strokeStyle = col; ctx.lineWidth = 4 * s;
    ctx.beginPath(); ctx.ellipse(hc.x, hc.y - headR * 0.8, headR * 1.5, headR * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hc.x - headR * 0.85, hc.y - headR * 0.85); ctx.lineTo(hc.x - headR * 0.7, hc.y - headR * 2.2);
    ctx.lineTo(hc.x + headR * 0.7, hc.y - headR * 2.2); ctx.lineTo(hc.x + headR * 0.85, hc.y - headR * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (o.hat === 'baker') {
    ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = col; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.rect(hc.x - headR * 0.8, hc.y - headR * 1.5, headR * 1.6, headR * 0.7); ctx.fill();
    ctx.stroke(); for (const dx of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.arc(hc.x + dx * headR, hc.y - headR * 1.75, headR * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  } else if (o.hat === 'cap') {
    ctx.save(); ctx.fillStyle = o.hatColor || '#8A5A32';
    ctx.beginPath(); ctx.arc(hc.x, hc.y - headR * 0.3, headR * 1.02, Math.PI, 0); ctx.fill();
    ctx.fillRect(hc.x + (f > 0 ? 0 : -headR * 1.6), hc.y - headR * 0.4, headR * 1.6, headR * 0.22);
    ctx.restore();
  } else if (o.hat === 'wig') {
    ctx.save(); ctx.fillStyle = '#F4F0E8'; ctx.strokeStyle = 'rgba(42,36,32,0.5)'; ctx.lineWidth = 2;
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
    ctx.save(); ctx.fillStyle = '#222'; ctx.strokeStyle = col; ctx.lineWidth = 3 * s;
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
  if (label) text(ctx, label, 0, 0, { size: 18, color: '#3A2A18', shadow: false, world: true });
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
  ctx.save(); ctx.fillStyle = C.coinGold; ctx.strokeStyle = '#8C6A1E'; ctx.lineWidth = 3;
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
  ctx.save(); ctx.strokeStyle = '#8E2A1E'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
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
function house(ctx, x, y, s = 1, color = '#B5523B', lit = false) {
  // Dutch canal house with stepped gable
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(-60, -160); ctx.lineTo(-45, -160); ctx.lineTo(-45, -185); ctx.lineTo(-25, -185);
  ctx.lineTo(-25, -210); ctx.lineTo(25, -210); ctx.lineTo(25, -185); ctx.lineTo(45, -185); ctx.lineTo(45, -160); ctx.lineTo(60, -160); ctx.lineTo(60, 0); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = lit ? '#F2D48A' : '#DDEBF2'; ctx.lineWidth = 3;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { ctx.fillRect(-38 + c * 48, -145 + r * 45, 28, 30); ctx.strokeRect(-38 + c * 48, -145 + r * 45, 28, 30); }
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-36, -205 + 32, 72, 6); ctx.fillRect(-56, -164, 112, 6);
  ctx.fillStyle = '#4A2A1A'; ctx.fillRect(-14, -40, 28, 40); ctx.strokeRect(-14, -40, 28, 40);
  ctx.restore();
}
function ship(ctx, x, y, s = 1, t = 0) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6) * 6 * s); ctx.rotate(Math.sin(t * 1.3) * 0.03); ctx.scale(s, s);
  ctx.fillStyle = C.wood; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-110, 0); ctx.lineTo(110, 0); ctx.lineTo(80, 40); ctx.lineTo(-85, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -170); ctx.moveTo(-55, 0); ctx.lineTo(-55, -120); ctx.moveTo(55, 0); ctx.lineTo(55, -130); ctx.stroke();
  ctx.fillStyle = '#EFE3C6';
  ctx.fillStyle = '#FFFDF6'; ctx.lineWidth = 3; const sail = (sx, top, w, hgt) => { ctx.beginPath(); ctx.moveTo(sx - w, top); ctx.quadraticCurveTo(sx + 10, top + hgt / 2, sx - w, top + hgt); ctx.lineTo(sx + w, top + hgt); ctx.quadraticCurveTo(sx + w + 14, top + hgt / 2, sx + w, top); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  sail(0, -160, 40, 70); sail(0, -85, 46, 70); sail(-55, -110, 30, 80); sail(55, -120, 30, 85);
  ctx.fillStyle = C.orange; ctx.fillRect(0, -185, 26, 14);
  ctx.restore();
}
function waves(ctx, y, t, alpha = 0.6) {
  ctx.save(); ctx.strokeStyle = `rgba(40,100,150,${alpha})`; ctx.lineWidth = 4;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = -420; x <= 2340; x += 20) {
      const yy = y + row * 34 + Math.sin(x * 0.012 + t * 1.5 + row) * 8;
      if (x === -420) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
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
  text(ctx, label, 0, 110, { size: 44, font: FONT_BIG, color: C.gold, world: true });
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
  ctx.strokeStyle = '#3E9A2E'; ctx.fillStyle = 'rgba(110,190,90,0.3)'; ctx.lineWidth = 5;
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
function ground(ctx, y, color = 'rgba(42,36,32,0.45)') {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(2320, y); ctx.stroke(); ctx.restore();
}
function speech(ctx, x, y, str, a = 1, size = 44, w = null) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.font = `${size}px ${FONT_HAND}`;
  const tw = w || ctx.measureText(str).width + 60, th = size + 40;
  ctx.fillStyle = '#F7EEDB'; ctx.strokeStyle = '#1A1613'; ctx.lineWidth = 4;
  roundRect(ctx, x - tw / 2, y - th / 2, tw, th, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 30, y + th / 2 - 2); ctx.lineTo(x - 50, y + th / 2 + 34); ctx.lineTo(x - 2, y + th / 2 - 2); ctx.closePath(); ctx.fill();
  text(ctx, str, x, y + 2, { size, color: '#1A1613', shadow: false, world: true });
  ctx.restore();
}
function thought(ctx, x, y, str, a = 1, size = 40) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.font = `${size}px ${FONT_SCRIPT}`;
  const tw = ctx.measureText(str).width + 80, th = size + 60;
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#1A1613'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(x, y, tw / 2, th / 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x - tw / 3, y + th / 2 + 18, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(x - tw / 3 - 26, y + th / 2 + 46, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, str, x, y, { size, color: '#1A1613', shadow: false, font: FONT_SCRIPT, world: true });
  ctx.restore();
}

// ---------- HUD ----------
function labelBadge(ctx, kind, a) {
  if (a <= 0 || !kind) return;
  const map = { HISTORY: C.blue, FICTION: C.orange, 'ALTERNATE ENDING': C.purple, TODAY: C.green, ECONOMICS: C.gold, 'MYTH OR FACT?': C.red };
  const col = map[kind] || C.blue;
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = `40px ${FONT_BIG}`; ctx.letterSpacing = '3px';
  const w = ctx.measureText(kind).width + 64;
  ctx.fillStyle = 'rgba(20,16,12,0.82)'; roundRect(ctx, 48, 44, w, 58, 10); ctx.fill();
  ctx.strokeStyle = bright(col); ctx.lineWidth = 3; roundRect(ctx, 48, 44, w, 58, 10); ctx.stroke();
  ctx.fillStyle = bright(col); ctx.beginPath(); ctx.arc(72, 73, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bright(col); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(kind, 92, 75);
  ctx.restore();
}
function wealthCounter(ctx, value, a, color = C.gold, label = "JAN'S WEALTH", shake = 0, t = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const sx = shake ? (rand(Math.floor(t * 30)) - 0.5) * shake : 0;
  ctx.translate(sx, 0);
  ctx.fillStyle = 'rgba(20,16,12,0.82)'; roundRect(ctx, 1460, 40, 412, 112, 14); ctx.fill();
  ctx.strokeStyle = bright(color); ctx.lineWidth = 3; roundRect(ctx, 1460, 40, 412, 112, 14); ctx.stroke();
  text(ctx, label, 1666, 68, { size: 26, font: FONT_BIG, color: C.lightDim, letter: 3, shadow: false });
  text(ctx, Math.round(value).toLocaleString('en-US') + ' GUILDERS', 1666, 115, { size: 58, font: FONT_BIG, color: bright(color), letter: 2, shadow: false });
  ctx.restore();
}
function sourceNote(ctx, str, a) {
  if (a <= 0 || !str) return;
  ctx.save(); ctx.font = `26px ${FONT_HAND}`; const w = ctx.measureText(str).width + 36; ctx.globalAlpha = a; ctx.fillStyle = 'rgba(255,250,238,0.85)'; roundRect(ctx, 40, 1014, w, 44, 10); ctx.fill(); ctx.restore();
  text(ctx, str, 58, 1036, { size: 26, align: 'left', alpha: a * 0.85, color: C.ink, font: FONT_HAND, shadow: false });
}
function chapterCard(ctx, title, p) {
  // p: 0..1 over the gap; draws a dark card with title that wipes in and out
  const a = Math.min(easeOut(p * 3), easeOut((1 - p) * 3));
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(8,7,6,0.92)'; ctx.fillRect(0, 0, 1920, 1080);
  const lw = 520 * easeOut(p * 2.5);
  ctx.strokeStyle = bright(C.gold); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(960 - lw, 600); ctx.lineTo(960 + lw, 600); ctx.stroke();
  text(ctx, title, 960, 530, { size: 96, font: FONT_BIG, letter: 8, color: C.light });
  text(ctx, (typeof EP_SUB !== 'undefined' ? EP_SUB : ''), 960, 650, { size: 34, font: FONT_BIG, letter: 6, color: bright(C.gold), dark: true });
  ctx.restore();
}
function decisionScreen(ctx, t, a0, opts, countFrom, countLen = 5, n = 1) {
  // a0: when the decision screen starts; options appear; countdown starts at countFrom
  if (t < a0) return;
  const a = easeOut(prog(t, a0, 0.6));
  const camWas = CAM.on; CAM.on = false;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(14,11,9,0.9)'; ctx.fillRect(0, 0, 1920, 1080);
  if (t > countFrom) { const z = 1 + 0.07 * easeInOut((t - countFrom) / countLen); ctx.translate(960, 560); ctx.scale(z, z); ctx.translate(-960, -560); }
  text(ctx, 'DECISION #' + n, 960, 150, { size: 54, font: FONT_BIG, letter: 10, color: bright(C.gold), dark: true });
  text(ctx, 'PAUSE & CHOOSE', 960, 222 + Math.sin(t * 3) * 4, { size: 110, font: FONT_BIG, letter: 6, color: C.light });
  const pa = easeBack(prog(t, opts.aAt, 0.5)), pb = easeBack(prog(t, opts.bAt, 0.5));
  const panel = (x, letter, str, col, p) => {
    if (p <= 0) return;
    ctx.save(); ctx.translate(x, 600); ctx.scale(0.7 + 0.3 * p, 0.7 + 0.3 * p); ctx.globalAlpha *= clamp(p);
    ctx.fillStyle = 'rgba(20,18,16,0.95)'; roundRect(ctx, -380, -230, 760, 460, 26); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 6; roundRect(ctx, -380, -230, 760, 460, 26); ctx.stroke();
    text(ctx, letter, 0, -100, { size: 200, font: FONT_BIG, color: col, dark: true });
    const lines = str.split('\n');
    lines.forEach((ln, i) => text(ctx, ln, 0, 60 + i * 64 - (lines.length - 1) * 20, { size: 56, color: C.light }));
    ctx.restore();
  };
  panel(520, 'A', opts.a, bright(C.gold), pa);
  panel(1400, 'B', opts.b, bright(C.blue), pb);
  if (t >= countFrom) {
    const left = Math.max(0, countLen - (t - countFrom));
    const n2 = Math.ceil(left);
    const frac = left - Math.floor(left);
    ctx.strokeStyle = 'rgba(247,238,219,0.2)'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(960, 950, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = bright(C.red); ctx.beginPath(); ctx.arc(960, 950, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / countLen)); ctx.stroke();
    if (n2 > 0) text(ctx, String(n2), 960, 955, { size: 84 * (1 + 0.15 * frac), font: FONT_BIG, color: C.light });
    else text(ctx, '✓', 960, 955, { size: 80, color: bright(C.green), dark: true });
    text(ctx, 'Comment "A" or "B"', 960, 1040, { size: 34, color: C.lightDim });
  }
  ctx.restore(); CAM.on = camWas;
}
// price graph helper: draws axes and a path defined by fn(x in 0..1) -> y in 0..1, revealed up to r
function priceGraph(ctx, gx, gy, gw, gh, fn, r, color = C.green, label = 'PRICE OF ONE BULB') {
  ctx.save();
  ctx.strokeStyle = 'rgba(42,36,32,0.6)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(gx, gy - gh); ctx.lineTo(gx, gy); ctx.lineTo(gx + gw, gy); ctx.stroke();
  text(ctx, label, gx + 10, gy - gh - 30, { size: 32, font: FONT_BIG, align: 'left', color: C.inkDim, letter: 3, world: true });
  // light grid
  ctx.save(); ctx.strokeStyle = 'rgba(42,36,32,0.08)'; ctx.lineWidth = 2; for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(gx, gy - gh * i / 4); ctx.lineTo(gx + gw, gy - gh * i / 4); ctx.stroke(); } ctx.restore();
  ctx.strokeStyle = color; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.18)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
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

// ---------- scenery (light theme) ----------
const HOUSE_COLORS = ['#C8553D', '#E0A458', '#5B8E7D', '#3E7CB1', '#B5838D', '#D9AE61', '#8C5E58', '#6A994E'];
function sky(ctx, top = '#8FC8EE', bottom = '#FFF4DC') {
  const g = ctx.createLinearGradient(0, -300, 0, 1080);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(-400, -300, 2720, 1680);
}
function sun(ctx, x, y, r = 70, t = 0) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3);
  g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFD45E'; ctx.strokeStyle = '#E0A030'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function cloud(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = 'rgba(42,36,32,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(-50, 10, 38, 0, Math.PI * 2); ctx.arc(0, -10, 52, 0, Math.PI * 2); ctx.arc(55, 8, 40, 0, Math.PI * 2); ctx.arc(10, 22, 40, 0, Math.PI * 2);
  ctx.fill(); ctx.restore();
}
function clouds(ctx, t, y = 150, n = 5, seed = 1, speed = 14) {
  for (let i = 0; i < n; i++) {
    const x = ((i * 520 + rand(seed + i) * 300 + t * speed * (0.6 + rand(seed + i * 3) * 0.6)) % 2900) - 500;
    cloud(ctx, x, y + rand(seed + i * 7) * 120, 0.7 + rand(seed + i * 5) * 0.6);
  }
}
// a street of colorful canal houses whose bases sit on y
function canalStreet(ctx, y, s = 1, seed = 3, x0 = -300, x1 = 2220, lit = false) {
  let x = x0, i = 0;
  while (x < x1) {
    const ss = s * (0.9 + rand(seed + i) * 0.35);
    house(ctx, x, y, ss, HOUSE_COLORS[Math.floor(rand(seed + i * 2.3) * HOUSE_COLORS.length)], lit);
    x += 124 * ss; i++;
  }
}
function canal(ctx, y, t, h = 120) {
  ctx.save(); ctx.fillStyle = '#6FA8C8'; ctx.fillRect(-400, y, 2720, h);
  ctx.fillStyle = '#9A8166'; ctx.fillRect(-400, y - 12, 2720, 14);
  ctx.restore();
  waves(ctx, y + 30, t, 0.35);
}
function cobbles(ctx, y, h = 200, color = '#D9C7A3') {
  ctx.save(); ctx.fillStyle = color; ctx.fillRect(-400, y, 2720, h);
  ctx.strokeStyle = 'rgba(42,36,32,0.12)'; ctx.lineWidth = 3;
  for (let r = 0; r < h / 28; r++) for (let c = -12; c < 80; c++) { const xx = c * 40 + (r % 2) * 20, yy = y + r * 28; ctx.strokeRect(xx, yy, 40, 28); }
  ctx.restore();
}
// interior: wall color, wainscot and wooden floor starting at floorY
function interior(ctx, wall = '#F4E3C3', floorY = 900, floor = '#C89A66') {
  ctx.fillStyle = wall; ctx.fillRect(-400, -300, 2720, floorY + 300);
  ctx.fillStyle = 'rgba(120,80,40,0.12)'; ctx.fillRect(-400, floorY - 160, 2720, 160);
  ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-400, floorY - 160); ctx.lineTo(2320, floorY - 160); ctx.stroke();
  ctx.fillStyle = floor; ctx.fillRect(-400, floorY, 2720, 600);
  ctx.strokeStyle = 'rgba(90,55,25,0.3)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-400, floorY + 18 + i * i * 9); ctx.lineTo(2320, floorY + 18 + i * i * 9); ctx.stroke(); }
}
function windowPane(ctx, x, y, w = 220, h = 280, view = '#BFE3F5') {
  ctx.save(); ctx.fillStyle = view; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#6B4A2E'; ctx.lineWidth = 12; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  ctx.restore();
}
function paperBg(ctx, base = '#FBF4E4') {
  ctx.fillStyle = base; ctx.fillRect(-400, -300, 2720, 1680);
  ctx.save(); ctx.strokeStyle = 'rgba(47,111,214,0.08)'; ctx.lineWidth = 2;
  for (let x = -400; x < 2320; x += 60) { ctx.beginPath(); ctx.moveTo(x, -300); ctx.lineTo(x, 1380); ctx.stroke(); }
  for (let y = -300; y < 1380; y += 60) { ctx.beginPath(); ctx.moveTo(-400, y); ctx.lineTo(2320, y); ctx.stroke(); }
  ctx.restore();
}

// ---------- crowds ----------
// o: y, x0, x1, n, s, seed, mode ('idle'|'cheer'|'papers'|'walk'|'panic'|'talk'|'back'), gap:[a,b] (skip x range), dim (0..1 depth fade), speed
const HATS = ['tall', 'cap', null, 'cap', 'tall', 'baker', null];
const SHIRTS = ['#C8553D', '#3E7CB1', '#6A994E', '#E0A458', '#8C5E58', '#B5838D', null, null];
function crowd(ctx, t, o) {
  const n = o.n || 8, x0 = o.x0 === undefined ? -100 : o.x0, x1 = o.x1 === undefined ? 2020 : o.x1;
  const seed = o.seed || 1, s0 = o.s || 1, mode = o.mode || 'idle', W = x1 - x0;
  const col = o.dim ? `rgba(42,36,32,${1 - o.dim * 0.55})` : C.ink;
  for (let i = 0; i < n; i++) {
    const r = rand(seed + i * 1.37), r2 = rand(seed + i * 2.71), r3 = rand(seed + i * 4.13);
    let x = x0 + (i + 0.5) / n * W + (r - 0.5) * W / n * 0.7, face = r2 > 0.5 ? 1 : -1;
    const s = s0 * (0.88 + r3 * 0.22);
    let walk = null, arms = POSE.idle, mouth = 'flat', prop = null, bob, y = o.y;
    if (mode === 'walk' || mode === 'panic') {
      const dir = mode === 'panic' ? (o.dir || 1) : (r2 > 0.5 ? 1 : -1), sp = (o.speed || (mode === 'panic' ? 300 : 70)) * (0.75 + r * 0.5);
      x = x0 + (((x - x0) + dir * t * sp) % W + W) % W; face = dir; walk = t * (mode === 'panic' ? 14 : 8) + i * 1.3;
      arms = mode === 'panic' ? { l: [2.2, 0.5], r: [-2.2, -0.5] } : null; mouth = mode === 'panic' ? 'o' : 'flat';
    } else if (mode === 'cheer') {
      const up = Math.sin(t * 5 + i * 1.9) > -0.2;
      arms = up ? POSE.cheer : POSE.idle; mouth = 'big'; bob = 0; y = o.y - Math.abs(Math.sin(t * 5 + i * 1.9)) * 16 * s;
      if (o.papers && i % 2 === 0) prop = 'paper';
    } else if (mode === 'papers') {
      const up = Math.sin(t * 4 + i * 1.7) > 0;
      prop = 'paper'; arms = up ? { l: [0.3, 0.1], r: [2.3, 0.4] } : POSE.hold; mouth = up ? 'big' : 'smile';
    } else if (mode === 'talk') {
      arms = Math.sin(t * 2 + i) > 0.3 ? POSE.shrug : POSE.idle; mouth = Math.sin(t * 6 + i * 2) > 0 ? 'o' : 'smile';
      face = (i % 2 === 0) ? 1 : -1;
    } else if (mode === 'back') { mouth = 'none'; bob = 0; face = x < 960 ? 1 : -1; }
    else if (mode === 'worried') { arms = Math.sin(t + i) > 0.5 ? POSE.headHands : POSE.think; mouth = 'frown'; }
    else if (mode === 'phone') { prop = 'phone'; arms = POSE.hold; mouth = Math.sin(t * 3 + i) > 0.6 ? 'o' : 'flat'; }
    if (o.gap && x > o.gap[0] && x < o.gap[1]) continue;
    stick(ctx, { x, y, s, t: t + i, face, walk, arms, mouth, prop, bob, color: col, hat: o.noHats ? null : HATS[Math.floor(r3 * HATS.length)], shirt: o.dim > 0.5 ? null : SHIRTS[Math.floor(r * SHIRTS.length)], seed: seed + i, alpha: o.alpha });
  }
}

// ---------- camera ----------
// keys: [[time, zoom, cx, cy, dur?], ...]; moves ease over dur after each key time, then hold with slow drift
function camAt(t, keys) {
  let cur = keys[0].slice(1, 4), prev = cur;
  let i = 0;
  for (let k = 0; k < keys.length; k++) if (t >= keys[k][0]) i = k;
  cur = keys[i].slice(1, 4); prev = i > 0 ? keys[i - 1].slice(1, 4) : cur;
  const d = keys[i][4] || 1.4;
  const p = easeInOut((t - keys[i][0]) / d);
  let z = lerp(prev[0], cur[0], p), x = lerp(prev[1], cur[1], p), y = lerp(prev[2], cur[2], p);
  // slow push while holding + gentle drift
  const hold = Math.max(0, t - keys[i][0] - d);
  z *= 1 + Math.min(0.05, hold * 0.006);
  x += Math.sin(t * 0.23) * 14; y += Math.sin(t * 0.19 + 1) * 9;
  return [z, x, y];
}
function applyCamera(ctx, z, cx, cy, shake = 0, t = 0) {
  z = Math.max(1, z);
  const hw = 960 / z, hh = 540 / z;
  cx = clamp(cx, hw, 1920 - hw); cy = clamp(cy, hh, 1080 - hh);
  let sx = 0, sy = 0;
  if (shake) { sx = (rand(Math.floor(t * 30)) - 0.5) * shake; sy = (rand(Math.floor(t * 30) + 11) - 0.5) * shake; }
  ctx.translate(960 + sx, 540 + sy); ctx.scale(z, z); ctx.translate(-cx, -cy);
  CAM.on = true; CAM.inv = ctx.getTransform().inverse();
}
function sunburst(ctx, x, y, t, c1 = '#FFF1D2', c2 = '#FBE3B4', n = 18) {
  ctx.save(); ctx.fillStyle = c1; ctx.fillRect(-400, -300, 2720, 1680);
  ctx.translate(x, y); ctx.rotate(t * 0.05); ctx.fillStyle = c2;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 2600, a, a + Math.PI / n); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function halo(ctx, x, y, r, color = 'rgba(255,255,255,0.85)') {
  const g = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function skyline(ctx, y, seed = 5) {
  const cols = ['#9DB4C7', '#B8C9D6', '#8AA3B8', '#C9D5DE', '#A7BCCB'];
  let x = -300, i = 0;
  while (x < 2250) {
    const w = 120 + rand(seed + i) * 140, h = 220 + rand(seed + i * 3) * 380;
    ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(x, y - h, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let wy = y - h + 24; wy < y - 30; wy += 42) for (let wx = x + 18; wx < x + w - 24; wx += 36) ctx.fillRect(wx, wy, 18, 24);
    x += w + 14; i++;
  }
}

// ===================== Episode 2 additions =====================
// share price ticker (top right)
function ticker(ctx, value, a, color, t, shake = 0, label = 'SOUTH SEA STOCK') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const sx = shake ? (rand(Math.floor(t * 30)) - 0.5) * shake : 0;
  ctx.translate(sx, 0);
  ctx.fillStyle = 'rgba(20,16,12,0.85)'; roundRect(ctx, 1480, 40, 392, 118, 14); ctx.fill();
  ctx.strokeStyle = bright(color); ctx.lineWidth = 3; roundRect(ctx, 1480, 40, 392, 118, 14); ctx.stroke();
  text(ctx, label, 1676, 68, { size: 26, font: FONT_BIG, color: C.lightDim, letter: 3, shadow: false });
  text(ctx, '£' + Math.round(value).toLocaleString('en-US'), 1660, 118, { size: 70, font: FONT_BIG, color: bright(color), letter: 2, shadow: false });
  // arrow
  const up = color === C.green || color === C.gold;
  ctx.fillStyle = bright(color); ctx.beginPath();
  if (up) { ctx.moveTo(1830, 98); ctx.lineTo(1848, 126); ctx.lineTo(1812, 126); } else if (color === C.red) { ctx.moveTo(1830, 128); ctx.lineTo(1848, 100); ctx.lineTo(1812, 100); }
  ctx.fill();
  ctx.restore();
}
// colour grade over the whole frame: gold (0..1), doubt (0..1), red (0..1)
function grade(ctx, g) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (g.gold > 0) { ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.45 * g.gold; ctx.fillStyle = '#FFAA33'; ctx.fillRect(0, 0, 1920, 1080); }
  if (g.doubt > 0) {
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.75 * g.doubt; ctx.fillStyle = 'hsl(0,0%,50%)'; ctx.fillRect(0, 0, 1920, 1080);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.35 * g.doubt; ctx.fillStyle = '#8EA6C2'; ctx.fillRect(0, 0, 1920, 1080);
  }
  if (g.red > 0) {
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.55 * g.red; ctx.fillStyle = '#F0A08C'; ctx.fillRect(0, 0, 1920, 1080);
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const vig = Math.max(g.red || 0, g.vignette || 0);
  if (vig > 0) {
    const v = ctx.createRadialGradient(960, 540, 380, 960, 540, 1100);
    v.addColorStop(0, 'rgba(30,0,0,0)'); v.addColorStop(1, `rgba(30,0,0,${0.7 * vig})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, 1920, 1080);
  }
  ctx.restore();
}
// cheap mass crowd from pre-rendered sprites (thousands of figures)
let _sprites = null;
function crowdSprites() {
  if (_sprites) return _sprites;
  _sprites = [];
  for (let k = 0; k < 8; k++) {
    const c = document.createElement('canvas'); c.width = 60; c.height = 120; const g = c.getContext('2d');
    const arms = k % 4 === 0 ? POSE.cheer : k % 4 === 1 ? { l: [0.3, 0.1], r: [2.3, 0.4] } : k % 4 === 2 ? POSE.idle : POSE.headHands;
    stick(g, { x: 30, y: 116, s: 0.42, t: 0, face: k % 2 ? 1 : -1, arms, hat: HATS[k % HATS.length], shirt: SHIRTS[k % SHIRTS.length], mouth: 'o', bob: 0, prop: k % 4 === 1 ? 'paper' : null });
    _sprites.push(c);
  }
  return _sprites;
}
function massCrowd(ctx, t, o) {
  const sp = crowdSprites(); const rows = o.rows || 14, cols = o.cols || 60;
  for (let r = 0; r < rows; r++) {
    const depth = r / (rows - 1);           // 0 far .. 1 near
    const sc = lerp(o.sFar || 0.35, o.sNear || 1.2, depth);
    const y = lerp(o.yFar || 500, o.yNear || 1080, depth);
    const n = Math.round(cols * lerp(1.6, 0.6, depth));
    ctx.globalAlpha = lerp(0.55, 1, depth);
    for (let i = 0; i < n; i++) {
      const rr = rand(r * 131 + i * 7.7 + (o.seed || 0));
      const x = lerp(o.x0 === undefined ? -300 : o.x0, o.x1 === undefined ? 2220 : o.x1, (i + rr) / n);
      const k = Math.floor(rand(r * 17 + i * 3.1) * sp.length);
      const jump = o.jump ? Math.abs(Math.sin(t * 6 + i * 1.3 + r)) * 8 * sc : 0;
      ctx.drawImage(sp[k], x - 30 * sc, y - 120 * sc - jump, 60 * sc, 120 * sc);
    }
  }
  ctx.globalAlpha = 1;
}
// stack of coins/papers growing into a "debt pile"
function debtPile(ctx, x, y, h, t) {
  const n = Math.floor(h / 14);
  for (let i = 0; i < n; i++) {
    const w = 260 * (1 - i / (n + 6) * 0.6);
    const off = (rand(i * 3.3) - 0.5) * 30;
    if (i % 3 === 0) { ctx.fillStyle = '#F7EEDB'; ctx.strokeStyle = '#8A6E45'; ctx.lineWidth = 2; ctx.fillRect(x - w / 2 + off, y - i * 14 - 12, w, 12); ctx.strokeRect(x - w / 2 + off, y - i * 14 - 12, w, 12); }
    else { ctx.fillStyle = C.coinGold; ctx.strokeStyle = '#8C6A1E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + off, y - i * 14 - 6, w / 2, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  }
  if (h > 100) text(ctx, 'IOU', x, y - h * 0.55, { size: 60 + h * 0.05, font: FONT_BIG, color: C.red, world: true, rot: -0.1 });
}
// classical company building
function companyHouse(ctx, x, y, s = 1, sign = 'SOUTH SEA COMPANY') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#EDE3CF'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.fillRect(-300, -360, 600, 360); ctx.strokeRect(-300, -360, 600, 360);
  ctx.beginPath(); ctx.moveTo(-330, -360); ctx.lineTo(0, -480); ctx.lineTo(330, -360); ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 6; i++) { const cx = -250 + i * 100; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(cx - 18, -330, 36, 300); ctx.strokeRect(cx - 18, -330, 36, 300); }
  ctx.fillStyle = '#4A2A1A'; ctx.fillRect(-40, -110, 80, 110); ctx.strokeRect(-40, -110, 80, 110);
  ctx.fillStyle = '#1F4E79'; roundRect(ctx, -230, -420, 460, 50, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, sign, x, y - 395 * s, { size: 34 * s, font: FONT_BIG, color: C.light, letter: 3, shadow: false, world: true });
}
function signboard(ctx, x, y, str, p, rot = 0, color = '#8A5A36') {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const sc = 0.5 + 0.5 * easeBack(p); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(p * 2);
  ctx.font = `40px ${FONT_BIG}`; ctx.letterSpacing = '2px'; const w = ctx.measureText(str).width + 60;
  ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-w / 3, -60); ctx.lineTo(-w / 3, -36); ctx.moveTo(w / 3, -60); ctx.lineTo(w / 3, -36); ctx.stroke();
  ctx.fillStyle = color; roundRect(ctx, -w / 2, -36, w, 72, 10); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(ctx, str, x, y + 2, { size: 40 * (0.5 + 0.5 * easeBack(p)), font: FONT_BIG, color: C.light, letter: 2, shadow: false, world: true, rot, alpha: clamp(p * 2) });
}
function seal(ctx, x, y, r, p) {
  if (p <= 0) return;
  ctx.save(); ctx.translate(x, y); const sc = 2 - easeOut(p); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(p * 3);
  ctx.fillStyle = '#B22D20'; ctx.beginPath();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, rr = r * (i % 2 ? 0.9 : 1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#7A1A10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function scroll(ctx, x, y, w, h) {
  ctx.save(); ctx.fillStyle = '#F4E7C6'; ctx.strokeStyle = '#8A6E45'; ctx.lineWidth = 4;
  ctx.fillRect(x - w / 2, y - h / 2, w, h); ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  for (const yy of [y - h / 2, y + h / 2]) { ctx.beginPath(); ctx.ellipse(x, yy, w / 2 + 16, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(80,55,30,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + 40, y - h / 2 + 50 + i * ((h - 100) / 8)); ctx.lineTo(x + w / 2 - 40 - (i === 7 ? 120 : 0), y - h / 2 + 50 + i * ((h - 100) / 8)); ctx.stroke(); }
  ctx.restore();
}
// coffee house: interior + price board + tables with cups
function coffeeHouse(ctx, t, prices = ['SOUTH SEA  128', 'BANK  150', 'E. INDIA  200'], hot = 0) {
  interior(ctx, '#EBCFA0', 930, '#9C6B3E');
  ctx.save(); ctx.strokeStyle = '#6E4A2A'; ctx.lineWidth = 24; for (let i = -1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(i * 460 - 120, -40); ctx.lineTo(i * 460 + 40, 110); ctx.stroke(); } ctx.restore();
  // price board
  ctx.save(); ctx.fillStyle = '#26332B'; ctx.strokeStyle = '#6E4A2A'; ctx.lineWidth = 14; roundRect(ctx, 700, 150, 520, 300, 10); ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, 'PRICES TODAY', 960, 195, { size: 40, font: FONT_BIG, color: C.light, letter: 4, shadow: false, world: true });
  prices.forEach((pr, i) => text(ctx, pr, 960, 260 + i * 62, { size: 46, font: FONT_HAND, color: i === 0 && hot ? '#FFD45E' : C.light, shadow: false, world: true }));
  windowPane(ctx, 220, 170, 240, 280, '#CDE8F5'); windowPane(ctx, 1460, 170, 240, 280, '#CDE8F5');
  lantern(ctx, 560, 150, t); lantern(ctx, 1360, 150, t);
}
function cupTable(ctx, x, y, w = 240) {
  table(ctx, x, y, w);
  ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
  for (const dx of [-w / 4, w / 5]) { ctx.beginPath(); ctx.ellipse(x + dx, y - 4, 22, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); roundRect(ctx, x + dx - 12, y - 30, 24, 24, 4); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
function steam(ctx, x, y, t) {
  ctx.save(); ctx.strokeStyle = 'rgba(120,100,80,0.35)'; ctx.lineWidth = 4;
  for (let i = 0; i < 2; i++) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const yy = y - k * 6; const xx = x + i * 10 + Math.sin(t * 3 + k * 0.6 + i) * 5; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); }
  ctx.restore();
}
// Britain-ish island blob for the map
function britain(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#E6CF98'; ctx.strokeStyle = '#9A7A50'; ctx.lineWidth = 4;
  const pts = [[0, -330], [60, -280], [40, -200], [90, -120], [110, -20], [160, 60], [140, 140], [190, 210], [80, 250], [-60, 270], [-150, 250], [-80, 190], [-120, 120], [-60, 60], [-110, -20], [-60, -90], [-100, -170], [-40, -240], [-60, -300]];
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i <= pts.length; i++) { const p = pts[i % pts.length], pr = pts[i - 1]; ctx.quadraticCurveTo(pr[0], pr[1], (pr[0] + p[0]) / 2, (pr[1] + p[1]) / 2); }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}
function stPauls(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#C9CFD6'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.fillRect(-160, -160, 320, 160); ctx.strokeRect(-160, -160, 320, 160);
  ctx.fillRect(-90, -230, 180, 70); ctx.strokeRect(-90, -230, 180, 70);
  ctx.beginPath(); ctx.arc(0, -230, 90, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillRect(-12, -360, 24, 50); ctx.strokeRect(-12, -360, 24, 50);
  ctx.beginPath(); ctx.moveTo(0, -390); ctx.lineTo(0, -360); ctx.stroke();
  ctx.restore();
}
function tower(ctx, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#D8D2C4'; ctx.strokeStyle = C.ink; ctx.lineWidth = 4;
  ctx.fillRect(-150, -260, 300, 260); ctx.strokeRect(-150, -260, 300, 260);
  for (const tx of [-150, 150]) { ctx.fillRect(tx - 30, -320, 60, 320); ctx.strokeRect(tx - 30, -320, 60, 320); ctx.beginPath(); ctx.arc(tx, -320, 30, Math.PI, 0); ctx.fill(); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { ctx.fillRect(-150 + i * 55, -280, 30, 20); ctx.strokeRect(-150 + i * 55, -280, 30, 20); }
  ctx.fillStyle = '#4A3A2A'; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-40, -90); ctx.arc(0, -90, 40, Math.PI, 0); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function stamp(ctx, x, y, str, p, color = C.red, rot = -0.12, size = 80) {
  if (p <= 0) return;
  const sc = 1.8 - 0.8 * easeOut(p);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha *= clamp(p * 3);
  ctx.font = `${size}px ${FONT_BIG}`; ctx.letterSpacing = '4px'; const w = ctx.measureText(str).width + 70, h = size + 40;
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; roundRect(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 10; roundRect(ctx, -w / 2, -h / 2, w, h, 14); ctx.stroke();
  ctx.restore();
  text(ctx, str, x, y + 4, { size: size * sc, font: FONT_BIG, color, letter: 4, shadow: false, rot, alpha: clamp(p * 3), world: true });
}
