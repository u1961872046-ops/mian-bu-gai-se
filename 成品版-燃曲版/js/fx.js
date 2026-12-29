// 打击特效：冲击帧、集中线、震波、甩线、蓄力压暗。颜色只用 draw.js 顶上那几个
let FXL = [], impT = -9, impBig = 0, pulseT = -9, fxBeat = -1;
const FAR = () => Math.hypot(WU, HU);
function fxStep(dt, b) {
  for (const f of FXL) f.t += dt; FXL = FXL.filter((f) => f.t < f.life);
  const bi = Math.floor(b); if (state !== 'play' || bi === fxBeat) return; fxBeat = bi; if (bi < 4 || bi >= END * 4) return;
  if (fever) { cam.z.s += bi % 4 ? 0.8 : 1.3; cam.y.s += 70; for (const s of [-1, 1]) dust(s * (WU / 2 - 16), LY.table, 5, 420, -1.5); } // 高潮：镜头跟着每一拍顶一下
  else if (bi >= 28 && bi < 60) cam.z.s += 0.22; else if (bi >= 60) cam.z.s += 0.15 + (bi - 60) * 0.06;
}
function fxHit(g, k) { // 按准：两个拳头往外甩线，身后亮一下
  pulseT = time; const n = g ? 5 : 3, L = (g ? 40 : 22) * (1 + k * 0.7); for (const [h, s] of [[hand.L, -1], [hand.R, 1]]) FXL.push({ k: 'slash', x: h.x.v + s * 34, y: h.y.v + 6, s, n, L, col: g ? (fever ? CREAM : OCHRE) : CREAM, seed: time * 60 | 0, t: 0, life: g ? 0.17 : 0.12 });
}
function fxSlam(n) { // 砸案板：n 是第几次翻倍，越往后越狠
  impBig = time - impT < 0.05 ? Math.max(impBig, n) : n; impT = time; FXL.push({ k: 'ring', x: 0, y: LY.table + 8, r: 40, R: WU * (0.5 + n * 0.05), w: 9 + n, t: 0, life: 0.34 }); if (n > 3) FXL.push({ k: 'ring', x: 0, y: LY.table + 8, r: 10, R: WU * (0.32 + n * 0.04), w: 6, t: -0.07, life: 0.36 });
}
function fxDrop() { impT = time; impBig = 12; FXL.push({ k: 'burst', x: 0, y: LY.head, r: 60, R: FAR(), w: 34, t: 0, life: 0.5 }, { k: 'burst', x: 0, y: LY.head, r: 20, R: FAR(), w: 16, t: -0.1, life: 0.55 }); }
const tense = (b) => state === 'play' && !fever ? clamp((b - 60) / 7) : 0; // 高潮前两小节的紧张程度
function focus(cx, cy, inner, n, col, seed, thick = 1) { // 漫画集中线：从四周往中间扎
  const far = FAR() * 1.1; c.beginPath(); for (let i = 0; i < n; i++) { const a = (i + hash(i * 3.7 + seed) * 0.9) / n * TAU, w = (0.007 + hash(i * 5.3 + seed) * 0.026) * thick, r = inner * (0.86 + hash(i * 9.1 + seed) * 0.55); c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); c.lineTo(cx + Math.cos(a - w) * far, cy + Math.sin(a - w) * far); c.lineTo(cx + Math.cos(a + w) * far, cy + Math.sin(a + w) * far); c.closePath(); } c.fillStyle = col; c.fill();
}
function fxBehind() { // 紧贴背景：按准时一圈光从师傅身后亮起
  const p = 1 - (time - pulseT) / 0.16; if (p <= 0 || fever || state !== 'play') return; c.save(); c.globalAlpha = p * 0.5; c.translate(0, LY.head + 20); c.fillStyle = '#1b6063'; const far = FAR(); c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, w = 0.06 + p * 0.07; c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * far, Math.sin(a - w) * far); c.lineTo(Math.cos(a + w) * far, Math.sin(a + w) * far); } c.fill(); c.restore();
}
function fxBack(b) { // 食客和柜台之前、师傅之后
  if (fever && state === 'play') { c.globalAlpha = 0.2; c.fillStyle = INK; c.fillRect(-WU, -80, WU * 2, HU + 160); c.globalAlpha = 1; } /* 高潮背景压暗一点，人和面才跳得出来 */
  const u = tense(b); if (u > 0) { const last = b >= 67 ? 1 : 0; c.globalAlpha = last ? 0.95 : u * 0.74; c.fillStyle = INK; c.fillRect(-WU, -80, WU * 2, HU + 160); c.globalAlpha = 1; if (!last) { c.globalAlpha = 0.25 + u * 0.5; focus(0, LY.hand - 40, lerp(FAR() * 0.62, 190, u), 46, TEAL, Math.floor(time * 14 * calm), 1.1); c.globalAlpha = 1; } }
  const e = time - impT, hold = 0.018 + impBig * 0.0022; if (e >= 0 && e < hold) { const top = impBig > 11, hot = top || fever; /* 米白大闪只留给高潮开头和最后一击 */ c.fillStyle = top ? CREAM : OCHRE; c.fillRect(-WU, -80, WU * 2, HU + 160); focus(0, LY.hand + 20, 170, 60, hot ? RED : INK, impBig, 1.7); }
  else if (e >= 0 && e < 0.15) { c.globalAlpha = 1 - e / 0.15; focus(0, LY.hand + 20, 200 + e * 1500, 44, CREAM, impBig + 5); c.globalAlpha = 1; }
}
function fxRings(kind) {
  for (const f of FXL) if (f.k === kind && f.t > 0) { const q = f.t / f.life, r = lerp(f.r, f.R, 1 - (1 - q) ** 3), w = f.w * (1 - q), fl = kind === 'ring' ? 0.17 : 1; if (w < 0.4) continue; c.beginPath(); c.ellipse(f.x, f.y, r, r * fl, 0, 0, TAU); c.lineWidth = w + 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = w; c.strokeStyle = CREAM; c.stroke(); }
}
function fxFront(b) {
  for (const f of FXL) if (f.k === 'slash') { const q = f.t / f.life, a0 = f.s > 0 ? 0 : Math.PI, d = 10 + q * 34; c.lineCap = 'round'; for (const ink of [1, 0]) { c.beginPath(); for (let i = 0; i < f.n; i++) { const a = a0 + ((i + 0.5) / f.n - 0.5) * 1.9, L = f.L * (0.6 + hash(i * 3.1 + f.seed) * 0.7) * (1 - q * 0.6); c.moveTo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); c.lineTo(f.x + Math.cos(a) * (d + L), f.y + Math.sin(a) * (d + L)); } c.lineWidth = 5.5 * (1 - q) + (ink ? 4.5 : 0.5); c.strokeStyle = ink ? INK : f.col; c.stroke(); } }
  if (fever && state === 'play' && b < END * 4) { const p = Math.exp(-(b - Math.floor(b)) * 4); c.globalAlpha = 0.35 + p * 0.55; focus(0, HU * 0.46, Math.min(WU * 0.62, HU * 0.5) + (1 - p) * 90 + 60, 34, CREAM, Math.floor(time * 12 * calm), 0.8); c.globalAlpha = 1; } // 高潮四周的速度线
}
function fxStar(x, y, r, q) { // 根数翻倍时背后的爆炸星
  const n = 14, z = outBack(q / 0.35, 2.4) * (q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1); if (z <= 0.02) return; c.save(); c.translate(x, y); c.rotate(-0.06); c.scale(z * 1.75, z * 0.86); c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, R = r * (i % 2 ? 0.68 : 1 + hash(i) * 0.16); i ? c.lineTo(Math.cos(a) * R, Math.sin(a) * R) : c.moveTo(Math.cos(a) * R, Math.sin(a) * R); } c.closePath(); paint(c, fever ? CREAM : OCHRE, 5); c.restore();
}
const boardJump = () => { const e = time - foldT; return foldT > 0 && foldOk && e < 0.4 ? Math.cos(e * 46) * 9 * Math.exp(-e * 12) * calm : 0; };
