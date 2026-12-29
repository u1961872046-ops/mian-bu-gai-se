/* ---------- 画面 ---------- */
function pic(k, x, y, s, o = {}) { const i = IMG[k], m = META[k]; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(s * (o.sx ?? 1), s * (o.sy ?? 1)); c.drawImage(i, -m[0] * (o.ax ?? 0.5), -m[1] * (o.ay ?? 0.5)); c.restore(); }
const feverR = () => fever ? lerp(LY.k * 330, Math.hypot(WU, HU) * 1.05, smooth((time - feverT) / 0.42)) : 0;
function background(b) {
  const pw = wide ? 'platew' : 'plate', m = META[pw], s = Math.max((HU + 40) / m[1], (WU + 40) / m[0]) * 1.03, px = -cam.x.v * 0.3, py = -cam.y.v * 0.3, oy = -20 - ttlShift();
  c.drawImage(IMG[pw], -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);
  if (fever) { // 高潮：红色从师傅身后炸开，光芒跟着拍子转
    const R = feverR(); c.save(); c.beginPath(); c.arc(0, LY.head, Math.max(1, R), 0, TAU); c.clip(); const mr = wide ? 'platewr' : 'plater'; c.drawImage(IMG[mr], -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);
    c.translate(0, LY.head + 20); c.rotate(b * 0.045 * calm); const n = 14, far = Math.hypot(WU, HU); c.fillStyle = OCHRE; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = 0.1 + 0.075 * Math.exp(-(b % 1) * 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * far, Math.sin(a - w) * far); c.lineTo(Math.cos(a + w) * far, Math.sin(a + w) * far); c.fill(); }
    c.restore(); if (R < far) { c.beginPath(); c.arc(0, LY.head, Math.max(1, R), 0, TAU); c.lineWidth = 14; c.strokeStyle = CREAM; c.stroke(); }
  }
}
function lamps(b) {
  const L = wide ? [[-Math.min(WU * 0.42, 520), 0.3, 26], [-WU * 0.115, 0.17, 40], [WU * 0.115, 0.17, 40], [Math.min(WU * 0.42, 520), 0.3, 26]] : [[-WU / 2 + 34, 0.3, 36], [WU / 2 - 34, 0.3, 36]];
  L.forEach(([x, s, y], i) => { const a = Math.sin(b * Math.PI / 2 + i * 1.3) * (0.045 + heatV * 0.03) + body.tilt.v * 0.25; c.save(); c.translate(x - cam.x.v * 0.5, -30); c.rotate(a); if (cone && !fever) { const h = META.lamp[1] * s; c.globalAlpha = 0.85; c.drawImage(cone, -META.lamp[0] * s * 0.62, y + 22 + h, META.lamp[0] * s * 1.24, 190 * s / 0.3); c.globalAlpha = 1; } c.fillStyle = INK; c.fillRect(-2.6, 0, 5.2, y + 32); c.fillStyle = OCHRE; c.fillRect(-1.1, 0, 2.2, y + 34); pic('lamp', 0, y + 26, s, { ay: 0 }); c.restore(); });
}
function noren(b) { const k = 'noren', m = META[k], s = Math.min(0.4, (WU - 92) / 757) * lerp(0.9, 1, clamp((HU - 720) / 124)), n = 6, x0 = -m[0] * s / 2, top = m[1] * 0.2, y = LY.num - 32 - ttlShift() * 0.6; c.save(); c.translate(-cam.x.v * 0.4, y); c.drawImage(IMG[k], 0, 0, m[0], top, x0, 0, m[0] * s, top * s); for (let i = 0; i < n; i++) { const w = m[0] / n, sw = Math.sin(b * Math.PI / 2 - i * 0.7) * 0.07 + Math.sin(time * 1.3 + i) * 0.03; c.save(); c.translate(x0 + i * w * s, top * s - 0.5); c.transform(1, 0, sw, 1, 0, 0); c.drawImage(IMG[k], i * w, top, w, m[1] - top, 0, 0, w * s, (m[1] - top) * s); c.restore(); } c.restore(); }
let gst = [0, 0], gT = [-9, -9];
function guests(b) { // 食客跟着节拍低头吃面；翻倍时抬头叫好，高潮时两边轮流蹦
  const q = time - foldT, cheer = (foldOk && q < 1.15 && slammed && foldT > 0) || boomT > 0, s = wide ? 0.5 : 0.36, x = wide ? Math.min(WU * 0.28, 320) : WU / 2 - 44, y = wide ? HU * 0.3 : LY.head + 34;
  [['eat1', -1, 0], ['eat2', 1, 0.5]].forEach(([k, sx, ph], i) => {
    const up = cheer || (fever && Math.floor(b / 2 + i) % 2 === 0) || (state === 'play' && heat() === 2 && Math.floor(b / 2) % 4 === i * 2) || (state === 'play' && heat() === 3 && !fever && Math.floor(b / 2 + i) % 2 === 0) ? 1 : 0; /* 越热闹，抬头叫好越勤 */ if (up !== gst[i]) { gst[i] = up; gT[i] = time; } const e = time - gT[i], pop = up ? 1 - 0.3 * Math.exp(-e * 26) + 0.14 * Math.exp(-e * 7) * Math.sin(e * 26) : 1 - 0.16 * Math.exp(-e * 15), h = up ? Math.abs(Math.sin((b + ph * 0.5) * Math.PI)) * 9 : Math.max(0, Math.sin((b + ph) * Math.PI)) * 2.2;
    const amp = state === 'play' ? fever ? 0.13 : 0.03 + heatV * 0.026 : 0.015; pic(k + (up ? 'b' : 'a'), sx * x - cam.x.v * 0.6 + Math.sin((b + ph) * Math.PI) * amp * 70, y - h * (fever ? 1.7 : 1) + 6, s, { ay: 1, sy: pop, sx: 2 - pop, rot: Math.sin((b + ph) * Math.PI) * amp }); /* 食客跟着拍子左右摇，越往后越起劲 */ if (!up && !fever && !i) steam(-x + 92 * s / 0.36 * 0.6 - cam.x.v * 0.6, y - 26 * s / 0.36, 0, time * 0.8, 1, 0.3);
  });
}
function counter() {
  const y = wide ? HU * 0.3 : LY.head + 34, w = WU + 60, x = -w / 2 - cam.x.v * 0.6, one = (hot) => { c.fillStyle = hot ? '#7d150e' : '#04292d'; c.fillRect(x, y - 3, w, HU); c.fillStyle = hot ? OCHRE : RED; c.fillRect(x, y - 3, w, 10); c.fillStyle = INK; c.fillRect(x, y - 5.5, w, 3); c.fillRect(x, y + 7, w, 3); c.fillStyle = hot ? '#94201575' : 'rgba(27,96,99,.55)'; for (let i = -20; i <= 20; i++) c.fillRect(i * 46 - cam.x.v * 0.6, y + 10, 3, HU); }, R = feverR();
  if (R < Math.hypot(WU, HU)) one(0); if (R) { c.save(); c.beginPath(); c.arc(0, LY.head, R, 0, TAU); c.clip(); one(1); c.restore(); }
}
// 一根有粗有细的面：先算两边，再连成一片。rf(u) 是这一处的半径
const SEG = 60, PX = new Float32Array(SEG + 1), PY = new Float32Array(SEG + 1), NX = new Float32Array(SEG + 1), NY = new Float32Array(SEG + 1);
function sample(i, n) { strandLine(i, n, SEG, PX, PY); for (let k = 0; k <= SEG; k++) { const a = Math.max(0, k - 1), b = Math.min(SEG, k + 1), x = PX[b] - PX[a], y = PY[b] - PY[a], l = Math.hypot(x, y) || 1; NX[k] = -y / l; NY[k] = x / l; } }
function ribbon(lo, hi) { c.beginPath(); for (let k = 0; k <= SEG; k++) { const q = lo(k / SEG); k ? c.lineTo(PX[k] + NX[k] * q, PY[k] + NY[k] * q) : c.moveTo(PX[k] + NX[k] * q, PY[k] + NY[k] * q); } for (let k = SEG; k >= 0; k--) { const q = hi(k / SEG); c.lineTo(PX[k] + NX[k] * q, PY[k] + NY[k] * q); } c.closePath(); }
const trace = () => { c.moveTo(PX[0], PY[0]); for (let k = 1; k <= SEG; k++) c.lineTo(PX[k], PY[k]); };
function noodles() {
  const n = CNT(strands), r = ropeR = RAD(strands), l = Math.log2(Math.max(1, strands)), pull = clamp((hand.R.x.v - hand.L.x.v - LY.idle * 2) / (LY.edge * 2 - LY.idle * 2)); c.lineCap = c.lineJoin = 'round'; bumps.length = 0; placeFaces(n, r); const held = bumps.splice(0); _c.t = -1;
  sample((n - 1) / 2, n); c.save(); c.beginPath(); c.rect(-128, LY.sh + 14, 256, LY.table - LY.sh - 18); c.clip(); c.translate(0, 17); c.globalAlpha = 0.34; c.beginPath(); trace(); c.lineWidth = Math.min(96, 26 + n * 2.4); c.strokeStyle = INK; c.stroke(); c.restore(); // 落在围裙上的影子
  const thin = (u) => 1 - 0.34 * pull * Math.sin(u * Math.PI) + 0.12 * (1 - pull) * Math.sin(u * Math.PI);
  if (n < 7) { // 几根粗面：每根单画，下沿有颗粒阴影，拉开时中段变细
    for (let i = n - 1; i >= 0; i--) {
      sample(i, n); const R = (u) => r * thin(u), lw = clamp(r * 0.26, 2.4, 4.6); ribbon((u) => -R(u), R); paint(c, CREAM2, lw * 2); ribbon((u) => -R(u), R); paint(c, CREAM2); ribbon((u) => -R(u), (u) => R(u) * 0.42); paint(c, CREAM);
      c.beginPath(); for (let q = 0, m = Math.round(150 / Math.sqrt(n)); q < m; q++) { const u = 0.03 + 0.94 * hash(q * 1.7 + i * 31), kf = u * SEG, k = Math.floor(kf), fr = kf - k, v = (0.12 + 0.76 * Math.sqrt(hash(q * 2.9 + i * 7))) * R(u), z = r * 0.034 * (0.6 + hash(q * 5.1) * 0.9), x = lerp(PX[k], PX[k + 1], fr) + NX[k] * v, y = lerp(PY[k], PY[k + 1], fr) + NY[k] * v; c.moveTo(x + z, y); c.arc(x, y, z, 0, TAU); } c.fillStyle = '#a9803f'; c.fill();
      ribbon((u) => -R(u) * 0.72, (u) => -R(u) * (0.72 - 0.16 * Math.sin(u * Math.PI))); paint(c, '#fff8e6');
    }
  } else { // 一大把：整片轮廓，再一次画完所有丝纹
    if (l > 4.6) { const m = Math.min(9, Math.round((l - 4) * 1.5)); for (const ink of [1, 0]) { c.beginPath(); for (let q = 0; q < m; q++) { const amp = (9 + hash(q * 3.3) * 15) * (0.45 + l / 11) * (1 - pull * 0.5), u0 = 0.06 + hash(q * 5.9) * 0.3, u1 = 0.64 + hash(q * 8.1) * 0.3, wd = r * 0.75 + (ink ? 1.3 : 0), A = [], B = []; sample(n - 1, n); for (let k = 0; k <= 30; k++) { const e = k / 30, kf = lerp(u0, u1, e) * SEG, a = Math.min(SEG - 1, Math.floor(kf)), fr = kf - a, sn = Math.sin(e * Math.PI), v = -r + (amp + r * 2) * Math.pow(sn, 0.8) * (1 + 0.12 * Math.sin(time * 2.4 + q)), x = lerp(PX[a], PX[a + 1], fr) + lerp(NX[a], NX[a + 1], fr) * v, y = lerp(PY[a], PY[a + 1], fr) + lerp(NY[a], NY[a + 1], fr) * v, h = wd * (0.3 + 0.7 * sn); A.push([x - NX[a] * h, y - NY[a] * h]); B.push([x + NX[a] * h, y + NY[a] * h]); } A.concat(B.reverse()).forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); } c.fillStyle = ink ? INK : CREAM; c.fill(); } } // 散在下沿的细丝，画在面束后面
    bumps.push(...held); const lw = 2.6, W = (u) => r * thin(u), A = [], o = [0, 0]; sample(0, n); const ax = PX.slice(), ay = PY.slice(), anx = NX.slice(), any = NY.slice(); sample(n - 1, n); c.beginPath(); for (let k = 0; k <= SEG; k++) { const q = W(k / SEG); k ? c.lineTo(ax[k] - anx[k] * q, ay[k] - any[k] * q) : c.moveTo(ax[k] - anx[k] * q, ay[k] - any[k] * q); } for (let k = SEG; k >= 0; k--) { const q = W(k / SEG); c.lineTo(PX[k] + NX[k] * q, PY[k] + NY[k] * q); } c.closePath(); paint(c, CREAM, lw * 2); c.fillStyle = CREAM; c.fill();
    c.beginPath(); for (let i = Math.floor(n * 0.62); i < n; i += 2) { sample(i, n); trace(); } c.lineWidth = r * 1.5; c.strokeStyle = CREAM2; c.stroke(); // 靠下的几层暗一点
    const gap = hand.R.x.v - hand.L.x.v < 170 && n > 16 ? 3 : 1; c.beginPath(); for (let i = 0; i < n - 1; i += gap) { sample(i + 0.5, n); trace(); } c.lineWidth = clamp(r * 0.3, 0.85, 1.9); c.strokeStyle = INK; c.stroke();
  }
  bumps.length = 0; faces();
  for (const h of [hand.L, hand.R]) { if (h.y.v < LY.sh) continue; c.save(); c.globalAlpha = 0.4; ell(c, h.x.v, h.y.v + LY.ak * 128, LY.ak * 86, LY.ak * 40, INK); c.restore(); } // 拳头压在面上的影子
}
const FN = (n) => n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 8 ? 5 : n <= 16 ? 6 : n <= 64 ? 7 : n <= 200 ? 8 : 9;
let FD = []; // 这一帧小脸的位置
function placeFaces(n, r) {
  const near = clamp(1 - (hand.R.x.v - hand.L.x.v) / 130), m = Math.max(1, Math.round(FN(strands) * (1 - near * 0.6))), L = Math.log2(Math.max(1, strands)), pad = L > 2.6, size = L < 0.5 ? 25 : L < 1.5 ? 19 : 14, o = [0, 0], p = [0, 0], z = (pad ? 0.92 : 1) * (1 - near * 0.2) * (1 + 0.3 * Math.exp(-(time - hitT) * 9)); bumps.length = 0; FD = [];
  for (let j = 0; j < m; j++) { const row = pad ? (j * 0.618034 + 0.2) % 1 : m === 1 ? 0.5 : (j + 0.5) / m, i = Math.min(n - 1, Math.floor((pad ? 0.2 + row * 0.62 : row) * n)), u = m === 1 ? 0.5 : pad ? 0.17 + 0.66 * (j + 0.5) / m : 0.26 + 0.48 * ((j * 0.618034 + 0.31) % 1), h = hash(j * 7.7); strandAt(i, n, u, o); strandAt(i, n, u + 0.03, p); const a = Math.atan2(p[1] - o[1], p[0] - o[0]), q = pad ? z * (0.74 + h * 0.5) : z; FD.push([o[0], o[1], a, h, size, q, pad && near >= 0.12]); if (pad && near < 0.12) bumps.push([o[0], o[1], a, size * q * 0.98, Math.cos(a), Math.sin(a)]); }
}
function faces() {
  const f = beatNow() - foldB, lost = lossT > hitT; for (const [x, y, a, h, size, q, base] of FD) { if (base) ell(c, x, y + 1, size * q * 1.12, size * q * 1.04, CREAM);
    let k = 'worry'; if (state === 'title') k = h > 0.5 && time % 5 > 4.4 ? 'worry' : 'poker'; else if (boomT > 0) k = 'happy'; else if (lost && time - lossT < 0.45) k = h > 0.35 ? 'dizzy' : 'scream'; else if (state === 'play' && foldB < 1e8 && f > -0.62 && f < 0.3) k = foldOk ? 'scream' : 'worry'; else if (cur) k = h > 0.5 ? 'squint' : 'scream'; else if (time - hitT < 0.26) k = h > 0.6 ? 'squint' : 'scream'; else if (fever) k = 'angry'; else if (beatNow() < 4 && state === 'play') k = 'poker';
    sheet(size).put(c, k, Math.floor(time * 11 + h * 9) & 1, x, y, q, a);
  }
}
function arm(sd, h) { const hx = sd * h.x.v, hy = h.y.v, e = [sd * h.ex.v, h.ey.v], a = Math.atan2(hy - e[1], hx - e[0]); return { s: [LY.shx + sd * sway(), LY.sh + rise(LY.sh)], e, w: [hx - Math.cos(a) * 14, hy - Math.sin(a) * 14], h: [hx, hy] }; } // 右手原样，左手镜像
function upperArm(sd, q) { c.save(); c.scale(sd, 1); bone(c, 'upper', [430, 445], [1410, 505], q.s, q.e, LY.ak * 1.1, 0); c.restore(); }
function foreArm(sd, q) { c.save(); c.scale(sd, 1); bone(c, 'fore', [395, 505], [1050, 520], q.e, q.w, LY.ak * 1.04, q.w[0] < q.e[0]); c.restore(); }
function fist(sd, q, h) { c.save(); c.scale(sd, 1); const P = pt('fist', 1400, 470), v = clamp(h.x.s * sd * 0.00035 + (q.h[1] - LY.hand) * 0.0012, -0.45, 0.45); c.translate(q.h[0], q.h[1]); c.rotate(v); c.scale(LY.ak, LY.ak); c.drawImage(IMG.fist, -P[0], -P[1]); c.restore(); }
function chef(b) {
  const nod = Math.exp(-(b - Math.floor(b)) * 4.5) * (state === 'play' ? 7 : 2.5), br = Math.sin(time * 2.1) * 0.006, sq = body.sq.v * 0.035; const R = arm(1, hand.R), L = arm(-1, hand.L); 
  c.save(); c.translate(0, HU + 40); c.rotate(body.tilt.v * 0.05); c.scale(1 - sq * 0.4, 1 + sq + br); c.translate(0, -HU - 40); pic('torso', 0, LY.neck + nod * 0.4, LY.tk, { ay: 0 }); c.restore();
  upperArm(-1, L); upperArm(1, R);
  const e = expr === 'head' && blinkT < 0 ? 'h_blink' : expr, hp = headPop.v * 0.02; pic(e, sway() * 1.12 + body.hx.v * 3, LY.head + 738 * LY.k * 0.42 + nod + rise(LY.neck) + body.hy.v * 0.4, LY.k, { ay: 0.92, sy: 1 + hp, sx: 1 - hp * 0.7, rot: body.hr.v * 0.07 + body.tilt.v * 0.04 });
  return [L, R];
}
function pots(b) { if (!wide) return; for (const [x, s, i] of [[-Math.min(WU / 2 - 90, 330), 0.44, 0], [Math.min(WU / 2 - 90, 330), 0.44, 1]].concat(WU > 1050 ? [[-WU / 2 + 60, 0.34, 2], [WU / 2 - 60, 0.34, 3]] : [])) { const m = META.potd, X = x - cam.x.v * 0.2, j = Math.sin(time * 23 + i) * 0.5; steam(X, LY.table - m[1] * s + 8, 46 * s * 2, time + i * 1.7, 2, 0.75); pic('potd', X, LY.table + 10 + j * 0.4, s, { ay: 1 }); for (let k = 0; k < 4; k++) { const q = (time * 1.1 + k * 0.27 + i * 0.4) % 1, R = 9 * s * Math.sin(q * Math.PI); if (R > 0.6) ell(c, X + (hash(k + i * 7 + Math.floor(time * 1.1 + k * 0.27 + i * 0.4) * 3) - 0.5) * 190 * s, LY.table + 10 - m[1] * s * 0.86, R * 1.2, R * 0.7, OCHRE, 1.6); } } }
function board() { const m = META.table, w = Math.max(WU + 60, 560), s = w / m[0], h = HU - LY.table + 60; c.save(); c.translate(0, boardJump()); c.drawImage(IMG.table, 0, 0, m[0], Math.min(m[1], h / s), -w / 2, LY.table, w, Math.min(m[1], h / s) * s); c.fillStyle = INK; c.fillRect(-w / 2, LY.table - 4, w, 5); c.restore(); }

// 节奏条：音符从右往左走，到圈里就按。红圆点点一下，黄长条按住
function lane(b) {
  const T = raw(), w = Math.min(WU - 22, 500), l = -w / 2, ln = l + 56, y = LY.lane, R = 19, X = (t) => ln + (t - T) / spb * CFG.lane, warm = time - lossT < 0.22, beat = Math.exp(-(b - Math.floor(b)) * 6);
  rr(c, l + 4, y - 33 + 6, w, 66, 19); paint(c, 'rgba(6,47,51,.35)'); rr(c, l, y - 33, w, 66, 19); paint(c, warm ? '#7a1710' : INK, 4); rr(c, l + 5, y - 28, w - 10, 56, 14); paint(c, 0, 1.5, 'rgba(248,230,191,.35)');
  const p = clamp(1 - (time - laneT) * 4.6);
  if (p > 0.1) { const m = laneG ? 10 : 6, col = laneG ? OCHRE : CREAM; for (let i = 0; i < m; i++) { const a = i / m * TAU + 0.2, q = R + 12 + (1 - p) * (laneG ? 28 : 15), L = (laneG ? 15 : 8) * p; c.beginPath(); c.moveTo(ln + Math.cos(a) * q, y + Math.sin(a) * q); c.lineTo(ln + Math.cos(a) * (q + L), y + Math.sin(a) * (q + L)); c.lineCap = 'round'; c.lineWidth = 6.5 * p + 3; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6.5 * p; c.strokeStyle = col; c.stroke(); } if (laneG) { c.globalAlpha = p * 0.28; ell(c, ln, y, R + 4, R + 4, OCHRE); c.globalAlpha = 1; } }
  c.save(); rr(c, l + 3, y - 31, w - 6, 62, 17); c.clip();
  for (let k = 4; k <= END * 4; k++) { const x = X(t0 + k * spb); if (x < ln + 30 || x > w / 2 + 10) continue; const one = k % 4 === 0; c.fillStyle = one ? 'rgba(248,230,191,.8)' : 'rgba(248,230,191,.42)'; const h = one ? 11 : 6, w3 = one ? 3.4 : 2.4; c.fillRect(x - w3 / 2, y - 28, w3, h); c.fillRect(x - w3 / 2, y + 28 - h, w3, h); const x2 = x + CFG.lane / 2; if (x2 < w / 2) { c.fillStyle = 'rgba(248,230,191,.2)'; c.fillRect(x2 - 1, y - 28, 2, 4); c.fillRect(x2 - 1, y + 24, 2, 4); } } /* 拍线画在上下两边，不会被音符盖住：长的是每小节第一拍，短的是其余的拍，最短的是半拍 */
  const sh = sheet(14), rr0 = R + 5.5 + beat * 2 - (hold ? 5 : 0);
  if (hold) ell(c, ln, y, rr0, rr0, 'rgba(248,230,191,.25)'); c.beginPath(); c.arc(ln, y, rr0, 0, TAU); c.lineWidth = 5; c.strokeStyle = CREAM; c.stroke(); // 圈在音符下面，进圈时脸不会被切
  for (let i = evs.length - 1; i >= 0; i--) {
    const e = evs[i], a = X(e.t), z = e.end ? X(e.end) : 0, mine = e === cur; if (Math.max(a, z) < l - 40 || a > w / 2 + 40 || (e.hit && !mine)) continue;
    const x = mine ? ln : a, dead = e.done && !mine, near = clamp(1 - Math.abs(a - ln) / 90), r = (e.small ? 15.5 : R) * (1 + near * 0.08), face = r / 19.5;
    if (e.end) { const zz = Math.max(x, z), wob = mine ? Math.sin(time * 60) * 1.4 : 0; rr(c, x - r, y - r + wob, zz - x + r * 2, r * 2, r); paint(c, dead ? '#5d6f68' : OCHRE, 3.5, CREAM); c.save(); rr(c, x - r, y - r + wob, zz - x + r * 2, r * 2, r); c.clip(); c.strokeStyle = dead ? '#43544f' : '#c9710f'; c.lineWidth = 2; for (const q of [-7, 7]) { c.beginPath(); c.moveTo(x + r * 0.9, y + q + wob); c.lineTo(zz - r * 0.4, y + q + wob); c.stroke(); } c.restore(); if (!dead) { rr(c, zz - 3, y - 13 + wob, 8, 26, 4); paint(c, CREAM, 3); } } // 尾巴上的竖线：走到圈里就松手
    else if (e.gold) { const g = 25 + beat * 3; c.save(); c.translate(x, y); c.rotate(time * 1.3); c.beginPath(); for (let j = 0; j < 20; j++) { const q = j / 20 * TAU, z2 = j % 2 ? g * 0.98 : g * 1.28; j ? c.lineTo(Math.cos(q) * z2, Math.sin(q) * z2) : c.moveTo(Math.cos(q) * z2, Math.sin(q) * z2); } c.closePath(); paint(c, CREAM, 3); c.restore(); ell(c, x, y, g * 0.92, g * 0.92, OCHRE, 3.5); } // 最后一击：金色大面团
    else ell(c, x, y, r, r, dead ? '#5d6f68' : RED, 3.5, CREAM);
    if (e.gold) sh.put(c, 'happy', Math.floor(time * 11) & 1, x, y + 1, 1.15, 0); else if (TEACH[e.bar] && !dead && !mine) txt(c, e.end ? '按住' : '点', e.end ? (x + z) / 2 - 6 : x, y + 1, 25, e.end ? INK : CREAM, { w: 0 }); else if (!dead) sh.put(c, mine ? 'squint' : near > 0.5 ? 'scream' : 'poker', Math.floor(time * 11) & 1, x, y + 1, 0.72 * face, 0); else sh.put(c, 'dizzy', 0, x, y, 0.72 * face, 0);
  }
  c.restore();
}
function laneTop() { // 盖在节奏条上面的：音符碎片、圈边的判定字
  const l = -Math.min(WU - 22, 500) / 2 + 56, y = LY.lane; for (const s of shards) { const r = s.r * (1 - s.t / 0.34); if (r > 0.4) ell(c, l + s.x, y + s.y, r, r, s.col, 2); }
  if (judge) { const q = judge.t / 0.42, z = q < 0.18 ? lerp(1.55, 1, q / 0.18) : q > 0.75 ? 1 - (q - 0.75) / 0.25 : 1; if (z > 0.03) { c.save(); c.translate(Math.max(l, -WU / 2 + (judge.bad ? 44 : 34)), y - 51 - q * 6); c.scale(z, z); const w = [...judge.a].length * 27 + 16; rr(c, -w / 2, -18, w, 36, 9); paint(c, judge.bad ? DEEP : INK, 2.5, judge.col); txt(c, judge.a, 0, 1, 29, judge.col, { w: 0 }); c.restore(); } }
}
function pips() { const n = LINES, g = 17, y = LY.lane + 48; rr(c, -n * g / 2 - 7, y - 10, n * g + 14, 20, 10); paint(c, 'rgba(6,47,51,.82)'); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * g, m = marks[i], on = i === line - 1 && state === 'play'; if (m === undefined) ell(c, x, y, on ? 4.6 : 3.6, on ? 4.6 : 3.6, on ? CREAM : '#3f6d6b', 0); else if (m) ell(c, x, y, 5, 5, RED, 2, CREAM); else { c.beginPath(); c.moveTo(x - 4, y - 4); c.lineTo(x + 4, y + 4); c.moveTo(x + 4, y - 4); c.lineTo(x - 4, y + 4); paint(c, 0, 2.6, '#8fa39a'); } } }
function strays() {
  for (const q of loose) {  const P = q.P; c.beginPath(); c.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i].x, P[i].y, (P[i].x + P[i + 1].x) / 2, (P[i].y + P[i + 1].y) / 2); c.lineCap = 'round'; c.lineWidth = q.h * 2 + 4; c.strokeStyle = INK; c.stroke(); c.lineWidth = q.h * 2; c.strokeStyle = CREAM; c.stroke(); sheet(10.5).put(c, 'dizzy', 0, P[2].x, P[2].y, 0.9, Math.atan2(P[3].y - P[2].y, P[3].x - P[2].x)); }
}
function flour(front) { const pf = (p, S) => { const q = p.t / p.life, s = q < 0.3 ? 0 : q < 0.6 ? 1 : 2, r = p.r * (0.7 + 0.8 * Math.sqrt(q)) * 3.4, i = p.v * 3 + s; if (S[i]) c.drawImage(S[i], p.x - r / 2, p.y - r / 2, r, r); }, L = parts.filter((p) => p.k === 'puff' && p.front === front); for (const p of L) if (p.t / p.life < 0.6) pf(p, puffInk); for (const p of L) pf(p, puffs); }
function particles() {
  for (const p of parts) { const q = p.t / p.life; if (p.k === 'dust') { const r = p.r * (1 - q * q); if (r > 0.3) ell(c, p.x, p.y, r, r, '#fbeecb'); } else if (p.k === 'puff') continue; else { c.save(); c.translate(p.x, p.y); c.rotate(p.r); ell(c, 0, 0, 15 * p.s, 13 * p.s, CREAM, 2.5); sheet(10.5).put(c, 'happy', 0, 0, 0, p.s, 0); c.restore(); } }
  strays();
}
function floats() {
  for (const f of flo) {
    const q = f.t / f.life; let z = f.t < 0.06 ? lerp(1.3, 0.92, f.t / 0.06) : f.t < 0.12 ? lerp(0.92, 1, (f.t - 0.06) / 0.06) : 1, x = f.x, y = f.y - 14 * smooth(q);
    if (f.fly) { const m = smooth((q - 0.6) / 0.4); y = lerp(f.y, LY.num, m * m); z *= lerp(1, 0.25, m); } else if (q > 0.8) z *= 1 - (q - 0.8) / 0.2; // 翻倍的字飞进门帘上的根数里
    if (z > 0.02) { c.save(); c.translate(x, y); c.rotate(f.rot); c.scale(z, z); if (f.plate) { const W2 = wordW(f.a, f.size, -f.size * 0.1) + 22, H2 = f.size + 9; rr(c, -W2 / 2, -H2 / 2, W2, H2, 10); paint(c, RED, 7, INK); paint(c, RED, 2.5, CREAM); } word(c, f.a, 0, 0, f.size); c.restore(); }
  }
}
function hud(b) {
  const str = String(N), s = Math.min(lerp(62, 74, clamp((HU - 720) / 124)), (WU - 120) / (wordW(str, 1, -0.1) + wordW('根', 0.62, 0))), z = Math.min(clamp(num.v, 0.75, 1.24), Math.max(1, (WU - 26) / (wordW(str, s, -s * 0.1) + wordW('根', s * 0.62, 0)))), hot = clamp(1 - (time - lossT) * 4), gw = s * 0.62, nw = wordW(str, s, -s * 0.1), x0 = -(nw + wordW('根', gw, 0)) / 2 + 2; { const q = (time - foldT - 0.24) / 0.5; if (foldT > 0 && foldOk && slammed && q > 0 && q < 1 && b < END * 4 + 2) fxStar(0, LY.num, s * 0.92, q); } c.save(); c.translate(Math.sin(time * 90) * hot * 5, LY.num); c.scale(z, z); if (b >= 3.9) { word(c, str, x0, 0, s, { align: 'left' }); word(c, '根', x0 + nw - s * 0.02, s * 0.1, gw, { align: 'left' }); } c.restore();
  const bar = Math.floor(b / 4), py = Math.min(HU - 17, LY.lane + 80); let tip = ''; if (b < 4) { if (b >= 0) { const q = b % 1; word(c, String(4 - Math.floor(b)), 0, LY.num + 2, 66 * (1 + 0.35 * Math.exp(-q * 14)) * (q > 0.86 ? (1 - q) / 0.14 : 1), { rot: -0.05 }); } tip = '跟着节奏拉面'; } else if (idle > 3) tip = '点屏幕！'; else if (TEACH[bar]) tip = TEACH[bar]; else if (bar === 3 || bar === 4) tip = '按对一句，面翻一倍';
  if (tip) txt(c, tip, 0, py, 28, CREAM, { w: 6 });
}
const mute = () => ({ x: WU / 2 - 28, y: HU - 26, r: 16 });
function muteBtn() { const m = mute(); c.save(); c.translate(m.x, m.y); c.globalAlpha = 0.9; ell(c, 0, 0, m.r, m.r, INK, 2.5, CREAM); c.beginPath(); c.moveTo(-8, -3.5); c.lineTo(-4, -3.5); c.lineTo(1, -8); c.lineTo(1, 8); c.lineTo(-4, 3.5); c.lineTo(-8, 3.5); c.closePath(); paint(c, CREAM); c.beginPath(); if (muted) { c.moveTo(4.5, -3.5); c.lineTo(10, 3.5); c.moveTo(10, -3.5); c.lineTo(4.5, 3.5); } else { c.arc(2, 0, 5, -0.8, 0.8); c.moveTo(2 + Math.cos(-0.8) * 9, Math.sin(-0.8) * 9); c.arc(2, 0, 9, -0.8, 0.8); } paint(c, 0, 2.2, CREAM); c.restore(); }
function button(q) { const p = q.down ? 4 : 0, w = q.w, h = q.h; c.save(); c.translate(q.x + w / 2, q.y + h / 2); c.rotate(Math.sin(time * 2.4) * 0.012); rr(c, -w / 2 + 4, -h / 2 + 8, w, h, 20); paint(c, INK, 4); rr(c, -w / 2, -h / 2 + p, w, h, 20); paint(c, q.col, 5); rr(c, -w / 2 + 6, -h / 2 + 6 + p, w - 12, h - 12, 15); paint(c, 0, 2, 'rgba(248,230,191,.55)'); txt(c, q.a, 0, p + 1, 44, CREAM, { w: 7 }); c.restore(); }
function mkBtns() { const w = 236, y = HU - lerp(88, 112, clamp((HU - 720) / 124)); btns = state === 'title' ? [{ x: -w / 2, y, w, h: 68, a: '开拉', col: RED }] : state === 'result' ? [{ x: -w / 2, y, w, h: 68, a: '再来一碗', col: RED }] : []; }
let grainCv = null; function grain() { if (!grainCv) { grainCv = mk(256, 256); const g = grainCv.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0.5 ? 255 : 0; d.data[i + 3] = Math.random() ** 3 * 26; } g.putImageData(d, 0, 0); } c.setTransform(DPR, 0, 0, DPR, 0, 0); c.fillStyle = c.createPattern(grainCv, 'repeat'); c.fillRect(0, 0, W, H); }
function render() {
  const k = S * DPR; fxPrep(S * DPR); if (state === 'load') { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#023a3e'; c.fillRect(0, 0, cvs.width, cvs.height); return; }
  const show = state === 'result' || (state === 'out' && wipe && wipe.to === null) ? 'result' : 'stage'; if (state === 'result') resultScene(k); else stage(k);
  if (wipe) wipeDraw(k); grain();
}
function stage(k) {
  const b = beatNow(), ttl = ttlV, sh = shake * calm, z = 1 + (cam.z.v - 1) * calm, cy = LY.hand;
  c.setTransform(k * z, 0, 0, k * z, cvs.width / 2 + (Math.sin(time * 71) * sh - cam.x.v * calm) * k, (cy * (1 - z) + Math.cos(time * 83) * sh * 0.8 + ttlShift() + cam.y.v * 0.2 * calm) * k);
  background(b); heatBack(b); fxBehind(); noren(b); lamps(b); guests(b); counter(); heatFront(); fxRings('burst'); fxBack(b); pots(b); const A = chef(b); board(); fxRings('ring'); foreArm(-1, A[0]); foreArm(1, A[1]); flour(false); noodles(); fist(-1, A[0], hand.L); fist(1, A[1], hand.R); flour(true); particles(); fxFront(b); if (state !== 'title') floats();
  c.setTransform(k, 0, 0, k, cvs.width / 2, 0); if (state === 'play' || state === 'out') { lane(b); pips(); laneTop(); hud(b); } /* 节奏条不跟镜头晃，保证看得清 */
  if (ttl > 0.01) { const s = Math.min(lerp(0.27, 0.32, clamp((HU - 720) / 124)), (WU - 60) / 861) * (0.97 + 0.03 * Math.sin(time * 2)), y = lerp(-190, lerp(84, 108, clamp((HU - 720) / 124)), outBack(Math.min(ttl, clamp(st * 1.8) || (state === 'title' ? 0 : 1)))); pic('logo', 0, y, s, { rot: -0.03 + Math.sin(time * 1.3) * 0.008 }); if (state === 'title') { txt(c, best ? `最多拉过 ${best} 根` : '跟着节奏，把一根面拉成 1024 根', 0, btns[0].y - 26, 24, CREAM, { w: 6 }); for (const q of btns) button(q); } }
  if (state === 'title') muteBtn();
}
let ttlV = 1; const ttlShift = () => ttlV * lerp(74, 84, clamp((HU - 720) / 124)); // 标题页把人往下挪，给标题让位
function wipeDraw(k) {
  c.setTransform(k, 0, 0, k, cvs.width / 2, 0); const n = wide ? 12 : 6, w2 = WU / n + 1, t = wipe.t;
  for (let i = 0; i < n; i++) {
    const o = Math.abs(i - (n - 1) / 2) / n * 0.13, dn = clamp((t - o) / 0.24), up = clamp((t - 0.37 - o * 0.7) / 0.3), y1 = (HU + 40) * (dn < 1 ? dn * dn : 1), y0 = up > 0 ? -(HU + 90) * up * up : 0, x = -WU / 2 + i * WU / n; if (y1 <= 0) continue;
    const sway = Math.sin(t * 16 + i) * 5 * (1 - dn) + up * 8 * (i % 2 ? 1 : -1); c.save(); c.translate(0, y0); c.beginPath(); c.moveTo(x, -10); c.lineTo(x + w2, -10); c.lineTo(x + w2 + sway, y1); c.quadraticCurveTo(x + w2 / 2 + sway, y1 + 16, x + sway, y1); c.closePath(); paint(c, RED, 5);
    c.beginPath(); for (const [u, v] of [[0.22, 0.7], [0.55, 0.5], [0.8, 0.85]]) { c.moveTo(x + w2 * u, 0); c.quadraticCurveTo(x + w2 * u + 7, y1 * v * 0.5, x + w2 * u + sway * 0.6, y1 * v); } paint(c, 0, 3, DEEP); c.restore();
  }
}
function enterResult() { flo = []; parts = []; loose = []; freeze = 0; res.k = res.N >= 1024 ? 'r_win' : res.N >= 64 ? 'r_mid' : 'r_low'; res.n = 0; if (AC && fake === null) setTimeout(() => state === 'result' && loopOn(1), 700); }
function rays(cx, cy, a, col, n, w) { const far = Math.hypot(WU, HU) * 1.2; c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = col; for (let i = 0; i < n; i++) { const q = i / n * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(q - w) * far, Math.sin(q - w) * far); c.lineTo(Math.cos(q + w) * far, Math.sin(q + w) * far); c.fill(); } c.restore(); }
function resultScene(k) { // 结局：主图弹出来，根数滚上去，热气往上飘
  const z = clamp((HU - 720) / 124), win = res.k === 'r_win', low = res.k === 'r_low', t = st, cy = HU * lerp(0.5, 0.525, z); c.setTransform(k, 0, 0, k, cvs.width / 2, 0);
  c.fillStyle = win ? RED : low ? '#0a4347' : OCHRE; c.fillRect(-WU, 0, WU * 2, HU); rays(0, cy, t * (win ? 0.16 : 0.05) * calm, win ? OCHRE : low ? '#0d5257' : '#f9b843', win ? 14 : 12, win ? 0.11 : 0.13);
  const m = META[res.k], w = Math.min(WU * 0.94, 392, HU * lerp(0.43, 0.47, z)), s = w / Math.max(m[0], m[1]), q = clamp((t + 0.02) / 0.42), pop = lerp(0.72, 1, outBack(q, 2.6)), br = Math.sin(t * 2.2) * 0.008, hop = win ? Math.abs(Math.sin(t * 4.6)) * 5 : 0;
  if (t > 0.55) for (const q of [-1, 1]) steam(q * w * 0.43, cy - m[1] * s * 0.12, 0, t - 0.55 + (q > 0 ? 1.5 : 0), 2, 1.15);
  if (shade && pop > 0.01) c.drawImage(shade, -w * 0.42 * pop, cy + m[1] * s * 0.5 - 15 * pop, w * 0.84 * pop, 30 * pop); if (pop > 0.01) pic(res.k, 0, cy + m[1] * s * 0.5 - hop, s * pop, { ay: 1, sx: 1 - br, sy: 1 + br, rot: low ? 0 : Math.sin(t * 1.6) * 0.012 });
  const cnt = clamp((t - 0.35) / 0.75), v = Math.round(res.N * smooth(cnt)), ns = lerp(74, 90, z), y = HU * lerp(0.095, 0.115, z), str = String(Math.max(cnt > 0 ? 1 : 0, v)), hit = Math.exp(-Math.max(0, t - 1.1) * 9) * (t > 1.1 ? 1 : 0), nz = 1 + hit * 0.35; if (cnt >= 1 && !res.dinged) { res.dinged = 1; if (AC && fake === null) bell(now(), (win ? [69, 72, 76, 81, 84] : low ? [57] : [69, 76]).map((v) => v + KEY), 0.16); }
  if (t > 0.3) { c.save(); c.translate(0, y); c.scale(nz, nz); const H1 = Math.min(ns * 1.35, (WU - 40) / (wordW(str, 1, -0.1) + wordW('根', 0.58, 0))), gw = H1 * 0.58, nw = wordW(str, H1, -H1 * 0.1), x0 = -(nw + wordW('根', gw, 0)) / 2 + 2; word(c, str, x0, 0, H1, { align: 'left' }); word(c, '根', x0 + nw, H1 * 0.14, gw, { align: 'left' }); c.restore(); }
  if (t > 1.1) { const a = outBack((t - 1.1) / 0.28, 2.2), nm = res.name, tw = nm.length * 34 + 44; c.save(); c.translate(0, y + ns * 0.98); c.rotate(-0.035); c.scale(a, a); rr(c, -tw / 2, -25, tw, 50, 9); paint(c, win ? INK : RED, 4, win ? CREAM : INK); txt(c, nm, 0, 1, 38, CREAM, { w: 0 }); c.restore(); }
  if (t > 1.5) { const a = smooth((t - 1.5) / 0.25), Y = btns[0].y - lerp(58, 66, z), left = Math.ceil(Math.log2(1024 / Math.max(1, res.N)) - 1e-6); c.save(); c.globalAlpha = a; txt(c, res.all ? '一下没错，师傅服了' : low ? res.N === 1 ? '忙活半天，还是一根' : '师傅看了，沉默了' : broke ? `你拉断了 ${broke} 根，它们都记着` : '满满一碗，热乎的', 0, Y, 27, CREAM, { w: 7 }); txt(c, res.best && res.was ? '新纪录！' : res.N >= 1024 ? '1024，拉到头了！' : left > 0 && left <= 4 ? `再翻 ${left} 番就满 1024` : best > res.N ? `最高 ${best} 根` : '满分是 1024 根', 0, Y + 34, 24, win ? CREAM : low ? OCHRE : CREAM, { w: 7 }); c.restore(); }
  c.save(); c.translate(0, lerp(170, 0, outBack((t - 1.25) / 0.4, 1.2))); for (const b of btns) button(b); c.restore(); muteBtn();
}
// 热气：几股会扭的带子，头上卷一下，和背景一个画法
function steam(x, y, w, t, n, z = 1) { // z 大小
  c.fillStyle = CREAM; for (let i = 0; i < n; i++) {
    const life = 3.6, q = ((t + i * life / n) % life) / life, x0 = x + (i - (n - 1) / 2) * w * 0.85, fat = 11 * z * Math.sin(q * Math.PI) ** 0.7, rise = q * 74 * z, h = (86 + q * 30) * z; if (fat < 0.6) continue;
    for (let k = 0; k <= 46; k++) { const u = k / 46, r = fat * Math.sin(Math.PI * Math.pow(u, 0.8)) * (1 - u * 0.25), a = u * 5.2 - t * 1.4 + i * 2.1; if (r < 0.4) continue; c.beginPath(); c.arc(x0 + Math.sin(a) * (6 + u * 17) * z, y - rise - u * h, r, 0, TAU); c.fill(); }
  }
}

/* ---------- 输入和主循环 ---------- */
const hitBtn = (e) => { const x = (e.clientX - W / 2) / S, y = e.clientY / S, m = mute(); if ((state === 'title' || state === 'result') && Math.hypot(x - m.x, y - m.y) < m.r + 10) return 'mute'; /* 玩的时候不放静音键，免得拇指误触 */ return btns.find((a) => x > a.x - 8 && x < a.x + a.w + 8 && y > a.y - 8 && y < a.y + a.h + 14); };
function toggleMute() { muted = !muted; store.set('muted', muted); if (AC) master.gain.setTargetAtTime(muted ? 0 : CFG.vol.all, AC.currentTime, 0.02); }
cvs.addEventListener('pointerdown', (e) => { e.preventDefault(); const q = hitBtn(e); if (q === 'mute') { toggleMute(); return; } if (state === 'play') { if (AC && AC.state !== 'running') AC.resume(); if (pid === null) { pid = e.pointerId; try { cvs.setPointerCapture(pid); } catch {} press(); } return; } if (q && st > 0.25) { q.down = 1; audioInit(); } });
addEventListener('pointerup', (e) => { if (e.pointerId === pid) { pid = null; release(); } const q = btns.find((a) => a.down); if (q) { q.down = 0; if (hitBtn(e) === q) start(); } });
addEventListener('pointercancel', (e) => { if (e.pointerId === pid) { pid = null; release(); } for (const q of btns) q.down = 0; });
addEventListener('keydown', (e) => { if (e.code === 'KeyM') { toggleMute(); return; } if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault(); if (e.repeat) return; if (state === 'play') press(); else if (st > 0.25) start(); });
addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'Enter') release(); });
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) { pid = null; release(); AC.suspend(); } else AC.resume(); });
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('resize', resize);
function step(dt) { update(dt); const t = state === 'title' || state === 'wait' || state === 'load' ? 1 : 0; ttlV += (t - ttlV) * (1 - Math.exp(-dt * (t ? 30 : 9))); if (ttlV < 0.004) ttlV = 0; }
let lt = 0; function frame(ts) { requestAnimationFrame(frame); const dt = Math.min(0.05, (ts - lt) / 1000 || 0); lt = ts; if (fake !== null) return; step(dt); render(); }
resize(); hand.L.y.v = hand.R.y.v = LY.hand; resetRopes(); requestAnimationFrame(frame);
Promise.all([ready, document.fonts ? document.fonts.load('30px MianUI', '面') : 0]).catch(() => {}).then(() => { state = 'title'; st = 0; mkBtns(); });
window.__t = { get s() { return { state, N, line, bar: (raw() - t0) / spb / 4, evs, T: heard(), Tr: raw(), cal, res, goodN, okN, miss, broke, time }; }, ac: () => AC, press, release, start, step, render, fake(v) { fake = v; }, set(o) { if ('cal' in o) cal = o.cal; }, go: goto, toTitle() { state = 'title'; st = 1; wipe = null; }, buf: BUF, mark: MARK, comp: () => master };
