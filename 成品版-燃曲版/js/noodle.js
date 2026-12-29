// 面：一把面看成上沿、下沿两条弧线，中间的按比例插进去。
// 每条弧线的最低点像挂在两手之间的一个重物：手一动，它慢半拍跟上，再晃几下停住。这样永远圆润，又有甩动的惯性。
function Sag(f, z) { this.f = f; this.z = z; this.x = this.y = this.vx = this.vy = 0; this.t = 0; this.vt = 0; } // f 每秒晃几下，z 阻尼，t 是一头高一头低的扭动
Sag.prototype.rest = function (a, b, len) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + Math.sqrt(Math.max(0, len * len - d * d)) * 0.47]; };
Sag.prototype.set = function (a, b, len) { [this.x, this.y] = this.rest(a, b, len); this.vx = this.vy = this.t = this.vt = 0; };
Sag.prototype.step = function (dt, a, b, len, taut, floor, dv) {
  const r = this.rest(a, b, len), w = TAU * this.f * (1 + taut * 1.6), k = w * w, c = 2 * this.z * w * (1 + taut * 0.6);
  this.vx += (k * 0.55 * (r[0] - this.x) - c * this.vx) * dt; this.vy += (k * (r[1] - this.y) - c * this.vy) * dt; this.x += this.vx * dt; this.y += this.vy * dt;
  this.vt += (-k * 1.7 * this.t - c * 1.2 * this.vt + dv * 26) * dt; this.t = clamp(this.t + this.vt * dt, -46, 46);
  const lim = (a[1] + b[1]) / 2 - len * 0.42; if (this.y < lim) { this.y = lim; this.vy *= 0.5; } if (this.y < ropeTop) { this.y = ropeTop; this.vy = Math.max(0, this.vy); } if (this.y > floor + 40) { this.y = floor + 40; this.vy = 0; }
};
Sag.prototype.kick = function (v) { this.vy += v; };
const top_ = new Sag(3.1, 0.2), bot_ = new Sag(2.35, 0.17);
const _p = [0, 0], _q = [0, 0], _r = [0, 0];
let ropeTop = 0, ropeR = 10; // 每根的半径
let ropeA = [0, 0], ropeB = [0, 0], ropeLen = 300, ropeFloor = 9999, performanceT = 0;
// 第 i 根（共 n 根）在 u（0 左手，1 右手）处的位置
function strandAt(i, n, u, o) {
  const t0 = n > 1 ? i / (n - 1) : 0.5, h = hash(i * 3.7 + 1.3), w = Math.sin(u * Math.PI), t = clamp(t0 + (h - 0.5) * 0.9 / Math.max(2, n) * w), d = Math.abs(ropeB[0] - ropeA[0]), nar = clamp(1 - d / 190);
  const gx = lerp(top_.x, bot_.x, t), gy = lerp(top_.y, bot_.y, t), tw = lerp(top_.t, bot_.t, t), mx = (ropeA[0] + ropeB[0]) / 2, my = (ropeA[1] + ropeB[1]) / 2;
  // 先算这把面的中线，再沿着和它垂直的方向散开：手里攥成一束，中间蓬成一大把
  const mid = (v, q) => { const p = 4 * v * (1 - v), s = Math.pow(Math.max(0, p), lerp(0.74, 0.6, nar)), cx = (top_.x + bot_.x) / 2, cy = (top_.y + bot_.y) / 2; q[0] = lerp(ropeA[0], ropeB[0], v) + (cx - mx) * s - Math.sin(v * TAU) * nar * 27; q[1] = lerp(ropeA[1], ropeB[1], v) + (cy - my) * s + (top_.t + bot_.t) / 2 * Math.sin(v * TAU); };
  mid(u, _p); mid(Math.max(0, u - 0.02), _q); mid(Math.min(1, u + 0.02), _r); const tx = _r[0] - _q[0], ty = _r[1] - _q[1], tl = Math.hypot(tx, ty) || 1, p = 4 * u * (1 - u), full = n * ropeR * 2.15, endW = Math.min(30, full * 0.72), midW = lerp(Math.max(endW, Math.min(full, 34 + Math.log2(Math.max(1, n)) * 15.5 + Math.max(0, n - 26) * 1.5) + (bot_.y - top_.y - ropeLen * 0.06) * 0.35), endW * 1.15, nar), wd = lerp(endW, midW, Math.pow(p, 0.8)), k = (t - 0.5) * wd * (n > 1 ? 1 : 0), lagx = (gx - (top_.x + bot_.x) / 2) * p, lagt = (tw - (top_.t + bot_.t) / 2) * Math.sin(u * TAU);
  let x = _p[0] - ty / tl * k + lagx, y = _p[1] + tx / tl * k + lagt + (h - 0.5) * 6 * Math.min(1, n / 8) * Math.sin(u * 6.2 + i * 1.7) * w;
  const fl = ropeFloor - 12 + t * 34; if (y > fl) { const q = Math.min(130, y - fl); x += (u - 0.5) * q * 1.5; y = fl + Math.sin(u * 15 + i * 0.6) * 2.4; } // 碰到案板就摊开
  o[0] = x; o[1] = y; return o;
}
// 一次算整根。中线、法线和各处的宽度每帧只算一遍，几十根共用
const _c = { t: -1, a: [] }, bumps = []; // bumps 是小脸的位置 [x, y, 方向, 半径]，面丝到这里会绕开
function strandLine(i, n, seg, X, Y) {
  const key = performanceT * 1e4 + n + ropeA[0] + ropeB[1] * 0.37 + ropeR; if (_c.t !== key) { _c.t = key; _c.a.length = 0; for (let k = 0; k <= seg; k++) { const u = k / seg, o = strandAt((n - 1) / 2, n, u, [0, 0], 1), p = strandAt((n - 1) / 2, n, Math.min(1, u + 0.012), [0, 0], 1), q = strandAt((n - 1) / 2, n, Math.max(0, u - 0.012), [0, 0], 1), x = p[0] - q[0], y = p[1] - q[1], l = Math.hypot(x, y) || 1, e = strandAt(0, n, u, [0, 0]), z = strandAt(n - 1, n, u, [0, 0]); _c.a.push([o[0], o[1], -y / l, x / l, e[0], e[1], z[0], z[1], Math.sin(u * Math.PI)]); } }
  const t = n > 1 ? i / (n - 1) : 0.5, h = (hash(Math.round(i) * 3.7 + 1.3) - 0.5) * 0.7 / Math.max(2, n);
  const ew = clamp(Math.min(t, 1 - t) * 5.5); // 越靠边越不绕，外轮廓才平顺
  for (let k = 0; k <= seg; k++) { const q = _c.a[k], v = clamp(t + h * q[8]); let x = v < 0.5 ? lerp(q[4], q[0], v * 2) : lerp(q[0], q[6], v * 2 - 1), y = v < 0.5 ? lerp(q[5], q[1], v * 2) : lerp(q[1], q[7], v * 2 - 1);
    for (const b of bumps) { const dx = x - b[0], dy = y - b[1], a = dx * b[4] + dy * b[5]; if (a > b[3] * 3 || a < -b[3] * 3) continue; const c = -dx * b[5] + dy * b[4], z = b[3] * Math.exp(-((a / (b[3] * 1.35)) ** 2)), m = (Math.sqrt(c * c + z * z) - Math.abs(c)) * ew, s = c < 0 ? -m : m; x -= b[5] * s; y += b[4] * s; }
    X[k] = x; Y[k] = y; }
}
