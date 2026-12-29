// 画图的基本工具：颜色、文字、图片部件、小脸、颗粒
const INK = '#062f33', TEAL = '#0b4a4e', CREAM = '#f8e6bf', CREAM2 = '#e7c993', RED = '#e2321f', OCHRE = '#f5a31c', SKIN = '#f07f3c', DEEP = '#a81f14';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, outBack = (t, s = 1.7) => { t = clamp(t) - 1; return t * t * ((s + 1) * t + s) + 1; };
const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const vdc = (n) => { let v = 0, d = 0.5; while (n) { v += (n & 1) * d; n >>= 1; d /= 2; } return v; };
const FONT = 'MianUI,"PingFang SC","Microsoft YaHei",sans-serif';
const mk = (w, h) => { const a = document.createElement('canvas'); a.width = Math.max(1, Math.ceil(w)); a.height = Math.max(1, Math.ceil(h)); return a; };
const IMG = {}; let loaded = 0;
const ready = Promise.all(Object.keys(META).map((k) => new Promise((r) => { const i = new Image(); i.onload = () => { (i.decode ? i.decode() : Promise.resolve()).catch(() => {}).then(() => { loaded++; r(); }); }; let n = 0; i.onerror = () => { if (++n <= 3 && !window.IMGDATA) setTimeout(() => { i.src = `img/${k}.webp?r=${n}`; }, 250 * n); else { IMG[k] = mk(META[k][0], META[k][1]); loaded++; r(); } }; /* 网络差漏了图：重试三次，还不行就用空图顶上，不让游戏卡死 */ i.src = window.IMGDATA ? IMGDATA[k] : `img/${k}.webp`; IMG[k] = i; })));
// 原画坐标 → 裁切后图片里的坐标
const pt = (k, x, y) => { const m = META[k]; return [(x - m[2]) * m[6], (y - m[3]) * m[6]]; };

function txt(c, s, x, y, size, fill, o = {}) { // drop：右下错位的一层套色，像印刷没对准
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.sx) c.scale(o.sx, o.sy || 1);
  c.font = size + 'px ' + FONT; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const w = o.w ?? size * 0.2;
  if (o.drop) { const d = size * 0.07; c.lineWidth = w; c.strokeStyle = c.fillStyle = o.drop; c.strokeText(s, d, d * 1.1); c.fillText(s, d, d * 1.1); }
  if (w) { c.lineWidth = w; c.strokeStyle = o.ink || INK; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
}
// 用画好的美术字拼一个词：h 是字高，返回总宽
const wordW = (s, h, gap) => [...s].reduce((a, q) => a + (GLYPH[q] ? GLYPH[q][2] : 60) * h / 150 + gap, -gap);
function word(c, s, x, y, h, o = {}) {
  const k = h / 150, gap = (o.gap ?? -0.1) * h, W = wordW(s, h, gap); c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.sx) c.scale(o.sx, o.sy || 1); let p = o.align === 'left' ? 0 : -W / 2;
  for (const q of s) { const m = GLYPH[q]; if (!m) continue; const dy = q === '−' ? 0 : 0; c.drawImage(IMG.glyph, m[0], m[1], m[2], m[3], p, -m[3] * k / 2 + dy, m[2] * k, m[3] * k); p += m[2] * k + gap; } c.restore(); return W;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function paint(c, fill, lw, ink = INK) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = ink; c.lineJoin = c.lineCap = 'round'; c.stroke(); } }
function ell(c, x, y, rx, ry, fill, lw, ink) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, TAU); paint(c, fill, lw, ink); }
// 把图片的 A 点钉在 a，B 点对准 b。thick 是另一方向的缩放，flip 上下翻
function bone(c, k, ja, jb, a, b, thick, flip) {
  const A = pt(k, ja[0], ja[1]), B = pt(k, jb[0], jb[1]), L0 = Math.hypot(B[0] - A[0], B[1] - A[1]), a0 = Math.atan2(B[1] - A[1], B[0] - A[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  c.save(); c.translate(a[0], a[1]); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); c.scale(L / L0, flip ? -thick : thick); c.rotate(-a0); c.drawImage(IMG[k], -A[0], -A[1]); c.restore();
}

/* ---------- 面粉团、灯光、影子：预先画好的网点图 ---------- */
let FXK = 0, puffs = [], puffInk = [], cone = null, shade = null;
function fxPrep(k) {
  if (FXK === k) return; FXK = k; const R = 40; puffs = []; puffInk = [];
  for (let v = 0; v < 3; v++) for (let s = 0; s < 3; s++) { // v 三种样子，s 三个阶段：成团、散开、碎掉
    const z = Math.ceil(R * 3.4 * k), cv = mk(z, z), c = cv.getContext('2d'), H = (i) => hash(i * 3.1 + v * 77 + s * 13); c.translate(z / 2, z / 2); c.scale(k, k);
    const m = 9, rad = [0.78, 1.0, 1.08][s] * R; c.fillStyle = INK; for (let i = 0; i < m; i++) { const a = i / m * TAU + H(i), q = rad * (0.34 + 0.2 * H(i + 20)); c.beginPath(); c.arc(Math.cos(a) * rad * 0.52, Math.sin(a) * rad * 0.4, q + 1.8, 0, TAU); c.fill(); } { const b = mk(z, z); b.getContext('2d').drawImage(cv, 0, 0); puffInk.push(b); c.clearRect(-z, -z, z * 2, z * 2); }
    c.fillStyle = '#fbeecb'; for (let i = 0; i < m; i++) { const a = i / m * TAU + H(i), q = rad * (0.34 + 0.2 * H(i + 20)); c.beginPath(); c.arc(Math.cos(a) * rad * 0.52, Math.sin(a) * rad * 0.4, q, 0, TAU); c.fill(); } c.beginPath(); c.arc(0, 0, rad * 0.5, 0, TAU); c.fill();
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#b98d49'; for (let i = 0; i < 420; i++) { const x = (H(i + 100) * 2 - 1) * R * 1.3, y = (H(i + 900) * 2 - 1) * R * 1.2, low = clamp((x * 0.35 + y) / R * 0.7 + 0.1); if (H(i + 1700) < low) { c.beginPath(); c.arc(x, y, 0.5 + H(i + 2500) * 0.9, 0, TAU); c.fill(); } }
    if (s) { c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < (s === 1 ? 26 : 95); i++) { const a = H(i + 40) * TAU, q = Math.sqrt(H(i + 60)) * R * 1.1; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q * 0.9, (s === 1 ? 2.6 : 5.4) * (0.4 + H(i + 80)), 0, TAU); c.fill(); } }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#fbeecb'; for (let i = 0; i < 26 + s * 16; i++) { const a = H(i + 300) * TAU, q = R * (0.95 + H(i + 340) * 0.6); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q * 0.85, 0.6 + H(i + 380) * 1.5, 0, TAU); c.fill(); } puffs.push(cv); }
  const cw = 150, ch = 210; cone = mk(cw * k, ch * k); const g = cone.getContext('2d'); g.scale(k, k); g.fillStyle = 'rgba(247,196,94,.5)'; for (let i = 0; i < 2600; i++) { const y = Math.pow(hash(i * 1.3), 1.5) * ch, half = 24 + y * 0.24, x = cw / 2 + (hash(i * 2.7) * 2 - 1) * half, edge = 1 - Math.abs(x - cw / 2) / half; if (hash(i * 4.1) < edge * 1.6 * (1 - y / ch)) { g.beginPath(); g.arc(x, y, 0.45 + hash(i * 7.3) * 0.75, 0, TAU); g.fill(); } }
  shade = mk(300 * k, 60 * k); const h = shade.getContext('2d'); h.scale(k, k); h.fillStyle = INK; for (let i = 0; i < 2400; i++) { const t = hash(i * 1.9) * TAU, q = Math.sqrt(hash(i * 3.3)), x = Math.cos(t) * q, y = Math.sin(t) * q; if (hash(i * 5.7) > q * q * 0.95) { h.beginPath(); h.arc(150 + x * 146, 30 + y * 27, 0.6 + hash(i * 8.9) * 1.1, 0, TAU); h.fill(); } }
}

/* ---------- 小脸：直接长在面上，没有底 ---------- */
const FACES = ['calm', 'worry', 'scream', 'squint', 'dizzy', 'happy', 'angry', 'poker'];
function face(c, kind, r, f) { // r 是半径，f 是第几帧（0/1）
  const lw = Math.max(0.7, r * 0.115), eye = (x, y, a, b, px, py, pr) => { ell(c, x * r, y * r, a * r, b * r, '#fffaf0', lw); if (pr) ell(c, (x + px) * r, (y + py) * r, pr * r, pr * r, INK); };
  const line = (P, w = lw * 1.25) => { c.beginPath(); P.forEach(([x, y], i) => i ? c.lineTo(x * r, y * r) : c.moveTo(x * r, y * r)); c.lineWidth = w; c.strokeStyle = INK; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const arc = (x, y, a, b, s, e) => { c.beginPath(); c.ellipse(x * r, y * r, a * r, b * r, 0, s, e); c.lineWidth = lw * 1.25; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); };
  const mouth = (x, y, a, b, tongue = 1) => { ell(c, x * r, y * r, a * r, b * r, INK, lw); if (tongue) { c.save(); c.beginPath(); c.ellipse(x * r, y * r, a * r, b * r, 0, 0, TAU); c.clip(); ell(c, x * r, (y + b * 0.75) * r, a * 0.85 * r, b * 0.62 * r, RED); c.restore(); } };
  const cheek = (y = 0.18) => { for (const s of [-1, 1]) ell(c, s * 0.86 * r, y * r, 0.2 * r, 0.15 * r, RED); }, q = f ? 0.05 : 0;
  if (kind === 'calm') { cheek(); eye(-0.42, -0.2, 0.25, 0.27, 0, 0.05, 0.12); eye(0.42, -0.2, 0.25, 0.27, 0, 0.05, 0.12); arc(0, 0.32, 0.17, 0.1, 0.15, Math.PI - 0.15); }
  if (kind === 'poker') { cheek(); for (const s of [-1, 1]) { eye(s * 0.42, -0.16, 0.26, 0.2, 0, 0.02, 0.12); line([[s * 0.42 - 0.28, -0.28], [s * 0.42 + 0.28, -0.28]], lw * 1.6); } line([[-0.18, 0.4], [0.18, 0.4]]); }
  if (kind === 'worry') { cheek(); eye(-0.42, -0.16, 0.28, 0.31, 0.03, -0.06, 0.1); eye(0.42, -0.16, 0.28, 0.31, -0.03, -0.06, 0.1); line([[-0.74, -0.52], [-0.3, -0.7]]); line([[0.74, -0.52], [0.3, -0.7]]); line([[-0.2, 0.46], [-0.07, 0.38], [0.07, 0.46], [0.2, 0.38]]); }
  if (kind === 'scream') { cheek(0.1); eye(-0.45, -0.28, 0.33, 0.36, 0, 0.02, 0.08); eye(0.45, -0.28, 0.33, 0.36, 0, 0.02, 0.08); line([[-0.8, -0.72], [-0.34, -0.88 - q]]); line([[0.8, -0.72], [0.34, -0.88 - q]]); mouth(0, 0.52 + q, 0.3 - q, 0.36 + q); }
  if (kind === 'squint') { cheek(0.1); for (const s of [-1, 1]) line([[s * 0.72, -0.5 + q], [s * 0.3, -0.26], [s * 0.72, -0.04 - q]], lw * 1.6); mouth(0, 0.46, 0.4 + q, 0.34 - q); ell(c, 0, 0.27 * r, 0.24 * r, 0.06 * r, '#fffaf0'); ell(c, (0.95 + q) * r, -0.62 * r, 0.09 * r, 0.14 * r, '#fffaf0', lw * 0.7); }
  if (kind === 'dizzy') { for (const s of [-1, 1]) { line([[s * 0.42 - 0.2, -0.4], [s * 0.42 + 0.2, 0]], lw * 1.6); line([[s * 0.42 + 0.2, -0.4], [s * 0.42 - 0.2, 0]], lw * 1.6); } mouth(0, 0.42, 0.18, 0.2); }
  if (kind === 'happy') { cheek(0.12); for (const s of [-1, 1]) arc(s * 0.44, -0.14, 0.24, 0.24, Math.PI + 0.2, TAU - 0.2); c.beginPath(); c.moveTo(-0.32 * r, 0.22 * r); c.quadraticCurveTo(0, 0.95 * r + q * r, 0.32 * r, 0.22 * r); c.closePath(); paint(c, INK, lw); c.save(); c.clip(); ell(c, 0, 0.66 * r, 0.2 * r, 0.16 * r, RED); c.restore(); }
  if (kind === 'angry') { cheek(0.16); for (const s of [-1, 1]) { eye(s * 0.42, -0.12, 0.26, 0.24, -s * 0.06, 0.02, 0.12); line([[s * 0.74, -0.56], [s * 0.2, -0.3]], lw * 1.8); } arc(0, 0.54, 0.2, 0.14, Math.PI + 0.15, TAU - 0.15); }
}
function faceSheet(r, k) { // 预先画好各种表情，贴的时候快
  const s = Math.ceil(r * 2.7 * k), cv = mk(s * FACES.length, s * 2), g = cv.getContext('2d');
  FACES.forEach((n, i) => { for (const f of [0, 1]) { g.save(); g.translate(s * (i + 0.5), s * (f + 0.5)); g.scale(k, k); face(g, n, r, f); g.restore(); } });
  return { r, put(c, n, f, x, y, z, rot) { const i = FACES.indexOf(n), d = s / k * z; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(cv, i * s, f * s, s, s, -d / 2, -d / 2, d, d); c.restore(); } };
}
