/* ===== 数字都在这里改 ===== */
const CFG = {
  bpm: 112,
  good: 0.06, ok: 0.13, early: 0.2,     // 误差多少秒以内算“准”、算“对”；早到 early 以内按了算“早了”，再早算空按
  rel: 0.2,                             // 长条最多能早松多少秒；按过头不罚
  allow: 0.36, lose: 0.08, stray: 1,      // 一句里错几成以内还能翻倍（至少许错 1 个）；每错一个掉几成；一句里白按几下不罚
  lane: 86,                             // 节奏条一拍走多少，越大走得越快
  cal: { keep: 10, min: 3, mad: 0.045, step: 0.5, max: 0.025, lo: -0.04, hi: 0.2 }, // 自动校准：看最近几下，每小节最多挪多少秒
  vol: { all: 0.77, music: 0.95, sfx: [0.66, 0.52, 1], loop: 0.5, boom: 0.8, hit: 0.5, pong: 0.42, final: 0.95, sparkle: 0.1, tap: 0.56, stretch: 0.2, release: 0.36, slap: 1, crack: 0.7, suck: 0.32, snap: 1, squeak: 0.2, gong: 0.4, kid: 0.17, flop: 0.8, cheer: 0.34, bowl: 0.8, shout: 0.8 }, // 各种声音多响，0 就是不要
};
// 谱面：一行一小节，一小节 4 拍。d 点，g 按住，后面是第几拍，冒号后是音高；两小节一句，一共 10 句
const CHART = ['',
  'd1:84 d3:81', 'd1:84 d3:76', 'd1:84 d2:79 d3:81', 'd1:74 d2:79 d3:81',                                       // 教点
  'g2-4:81', 'g1-3:84',                                                                                          // 教按住
  'd1:84 d2:79 g3-4:81', 'd1:84 d2:81 g3-4:76', 'd1:84 d2:79 d3:81 d4:76', 'd1:74 d2:76 g3-4:81',                // 招牌句
  'd1:84 d2:81 d2.5:79 d3:81', 'd1:84 d1.5:84 d2:81 d3:76', 'd1:84 d2:81 d3:79 d3.5:81 d4:79', 'd1:74 d2:76 d3:79 d3.5:81 d4:84', // 加半拍
  'g2-4:76', 'g1-3:79 d4:81',                                                                                    // 收住，蓄力
  'd1:84 d2:81 d2.5:79 g3-4:81', 'd1:84 d1.5:84 d2:81 g3-4:76', 'd1:84 d2:81 d2.5:79 d3:81 d3.5:79 d4:76', 'd1:74 d1.5:76 d2:79 g3-4:81', // 高潮：一问一答
  'd1:81'];                                                                                                      // 收尾，不计对错
const TEACH = { 1: '圆点进圈，点一下', 2: '圆点进圈，点一下', 5: '长条进圈，按住别放', 6: '长条进圈，按住别放' }, FEVER = 17, KEY = 3.31; /* 新配乐比谱面写的音高 3.31 个半音，跟着唱的声音都要加上它 */
const spb = 60 / CFG.bpm, END = CHART.length - 1, LINES = (END - 1) / 2;
const at = (bar, b) => t0 + (bar * 4 + b) * spb;
const cvs = document.getElementById('c'), c = cvs.getContext('2d');
const store = { get(k) { try { return JSON.parse(localStorage.getItem('mian.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('mian.' + k, JSON.stringify(v)); } catch {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.25 : 1;
const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
muted = !!store.get('muted');

/* ---------- 版面 ---------- */
let W, H, DPR, S, WU, HU, wide, LY = {}, sheets = {};
function resize() {
  W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); if (W * H * DPR * DPR > 6e6) DPR = Math.max(1, Math.sqrt(6e6 / (W * H)));
  cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR); S = Math.min(W / 390, H / 720); WU = W / S; HU = H / S; wide = WU > 620;
  const z = clamp((HU - 720) / 124); // 0 是矮屏，1 是长屏
  LY.k = lerp(0.285, 0.318, z); LY.head = lerp(212, 262, z); LY.neck = LY.head + 738 * LY.k * 0.5 - 30; LY.tk = lerp(0.37, 0.4, z); LY.sh = LY.neck + 118 * LY.tk; LY.shx = 205 * LY.tk;
  LY.hand = LY.sh + lerp(62, 78, z); LY.table = HU - lerp(162, 206, z); LY.lane = LY.table + lerp(70, 88, z); LY.gap = lerp(90, 116, z); LY.x2 = lerp(34, 50, z); LY.tip = LY.lane + 58; LY.ak = LY.tk * 0.66; LY.edge = Math.min(WU / 2 - 38, 176); LY.num = lerp(46, 56, z); LY.len = lerp(300, 330, z); LY.idle = Math.min(108, WU * 0.27);
  sheets = {}; if (FL.r) for (const r of FL.r) sheet(r); if (state === 'title' || state === 'result') mkBtns();
}
const sheet = (r) => sheets[r] || (sheets[r] = faceSheet(r, S * DPR * 1.15));

/* ---------- 状态 ---------- */
let state = 'load', st = 0, t0 = 0, time = 0, hold = false, pid = null, holdKey = null;
let evs = [], N = 1, line = 1, lineBad = 0, stray = 0, broke = 0, run = 0, maxRun = 0, miss = 0, goodN = 0, okN = 0, calBar = 1, idle = 0, nice = 0, cur = null, res = null, marks = [];
let cal = store.get('cal') || 0, samp = [], best = store.get('best') || 0;
let lossT = -9, hitT = -9, laneT = -9, tapT = -9, foldT = -9, foldB = 1e9, foldOk = false, slammed = true, boomT = -9, freeze = 0, fever = 0, feverT = -9, sync = 0;
let laneG = true, btns = [], flo = [], parts = [], loose = [], wipe = null;
const FL = { r: [4.6, 5.6, 6.8, 8.4, 10.5, 14, 19, 25] };
// 会弹的数：k 越大越快，c 越大越不晃
const spring = (v, k, d) => ({ v, t: v, s: 0, k, d, step(dt) { this.s += ((this.t - this.v) * this.k - this.s * this.d) * dt; this.v += this.s * dt; } });
const hand = { L: { x: spring(-92, 900, 44), y: spring(0, 900, 44), ex: spring(-168, 700, 46), ey: spring(0, 700, 46) }, R: { x: spring(92, 900, 44), y: spring(0, 900, 44), ex: spring(168, 700, 46), ey: spring(0, 700, 46) } };
const cam = { x: spring(0, 160, 20), y: spring(0, 160, 20), z: spring(1, 220, 22), r: spring(0, 200, 16) }, body = { sq: spring(0, 420, 20), tilt: spring(0, 260, 18), hx: spring(0, 200, 13), hy: spring(0, 240, 15), hr: spring(0, 180, 12) }, num = spring(1, 380, 18), headPop = spring(0, 520, 20);
let shake = 0, len = 330, expr = 'head', exprT = 0, blinkT = 2, strands = 1;

/* ---------- 玩法 ---------- */
const raw = () => now() - lag(), heard = () => raw() - cal; // raw 是歌放到哪，节奏条看它；heard 再减去自动校准，只用来判定
const beatNow = () => state === 'play' ? (raw() - t0) / spb : time / spb;
async function start() {
  if (state === 'play' || state === 'wait') return; const from = state; state = 'wait'; if (fake === null) { try { await audioInit(); } catch {} } play('squeak', now(), 0.8, 1.4);
  state = 'play'; st = 0; lastT = 0; t0 = now() + (from === 'result' ? 0.5 : 0.35); hold = false; cur = null; N = line = calBar = 1; lineBad = stray = broke = run = maxRun = miss = goodN = okN = idle = nice = 0; samp = []; marks = []; flo = []; loose = []; btns = []; lossT = hitT = laneT = tapT = foldT = boomT = feverT = -9; foldB = 1e9; slammed = true; fever = 0; res = null; shoutT = -99; strands = 1;
  evs = CHART.flatMap((str, bar) => str.split(' ').filter(Boolean).map((w, i) => { const [p, n] = w.slice(1).split(':'), [a, e] = p.split('-'); return { bar, t: at(bar, a - 1), end: w[0] === 'g' ? at(bar, e - 1) : 0, n: +n, first: !i, free: bar === END, gold: bar === END }; })); evs.forEach((e, i) => { const p = evs[i - 1], q = evs[i + 1]; e.small = !e.end && ((p && !p.end && e.t - p.t < spb * 0.6) || (q && !q.end && q.t - e.t < spb * 0.6)); });
  if (AC && fake === null) { songPlay(t0); sfxCurve(t0, spb); shout('start', at(0, 1)); } judge = null; shards = []; heatV = 0; mv = null; mvN = 0; for (const o in body) body[o].t = 0; FXL = []; impT = pulseT = -9; fxBeat = -1; resetRopes();
}
const flt = (a, col, size, x, y, o = {}) => { const key = o.key || Math.sign(x); flo = flo.filter((f) => f.key !== key); const half = wordW(a, size, -size * 0.1) / 2 * 1.2 + 6; x = clamp(x, -WU / 2 + half, WU / 2 - half); flo.push({ a, col, size, x, y, t: 0, rot: (hash(time * 97) - 0.5) * 0.24, life: 0.6, key, ...o }); };
const SAY = ['弹！', '筋道！', '好面！', '带劲！'];
function good(d, e) { // d 是偏了多少秒，早是负的
  run++; maxRun = Math.max(maxRun, run); idle = 0; e.good = 1; const g = Math.abs(d) <= CFG.good, k = Math.min(1, run / 26), sd = run % 2 ? 1 : -1; g ? goodN++ : okN++;
  hitT = laneT = time; laneG = g; leadOn(1); buzz(g ? 15 : 8); if (g) freeze = 0.028; fxHit(g, k); dip(); say(g ? '准' : '对', g ? OCHRE : CREAM); if (!e.end) shatter(e); hitTone(e.n, run); play('hit', now(), 0.94 + k * 0.16, g ? 1 : 0.6); if (g) play('sparkle', now(), 0.9 + k * 0.2, 0.5 + k); if (beatNow() - foldB > 0.5 || beatNow() - foldB < -0.66) { if (expr !== 'h_strain') headPop.s += 4.2; expr = 'h_strain'; exprT = 0; }
  const pw = (g ? 1 : 0.6) * (1 + k * 0.5); hand.L.x.s -= 620 * pw; hand.R.x.s += 620 * pw; bot_.kick(-520 * pw); top_.kick(-620 * pw);
  body.sq.s -= 1.5 * pw; if (!e.end) moveHit(e, g); cam.z.s += 0.5 * pw; shake = Math.max(shake, 1.5 + k * 4);
  if (Math.abs(d) > 0.035) cam.x.s += clamp(d / CFG.ok, -1, 1) * 60; for (const h of [hand.L, hand.R]) dust(h.x.v, h.y.v + 44, 3 + k * 3, 170, 0.1);
  const ex = Math.min(WU / 2 - 52, 172); if (!g || run % 4 === 1) flt(g ? SAY[(run >> 2) % 4] : '行！', 0, g ? 35 + k * 6 : 30, (mv && mv.k === 'swing' && !e.end ? -mv.s : sd) * ex, LY.head - 94);
}
function bad(e, why) { // 错一个：当场掉一成，这一句的错数加一
  run = 0; if (e) { e.done = 1; if (e.free) return; miss++; idle++; } lineBad++; lossT = time; say(why, CREAM, 1); leadOn(0); shake = Math.max(shake, 7); play('snap', now(), 0.95 + Math.random() * 0.2); twang(now()); duck(now(), 0.6, 0.18); body.hr.s += (Math.random() - 0.5) * 3; headPop.s += 5;
  const v = N < 8 ? 0 : Math.max(1, Math.round(N * CFG.lose)); /* 根数少的时候不掉，不然刚起步就卡住 */ N -= v; broke += v; flt(v ? `${why}−${v}` : why, 0, LY.x2 * 0.6, 0, LY.gap - 1, { life: 0.8, key: 'x2', plate: 1 }); num.s -= 6;
  for (let i = 0, m = v ? Math.min(6, 1 + Math.ceil(v / 6)) : 0; i < m; i++) snapStrand(i);
}
function press() {
  if (hold) return; hold = true; if (state !== 'play') return; const T = heard(), n = now(); tick(n); tapT = time; // 按下必有一声，不等判定
  let e = null, m = CFG.early; for (const a of evs) if (!a.done && Math.abs(T - a.t) < m) { m = Math.abs(T - a.t); e = a; }
  if (e && e.first) { samp.push(T - e.t + cal); if (samp.length > CFG.cal.keep) samp.shift(); } // 判错的也收，不然越偏越学不到
  if (!e) { if (raw() > at(1, 0) && raw() < at(END, -0.5) && ++stray > CFG.stray) bad(null, '按多了'); return; } // 乱按蒙不过去
  if (m > CFG.ok) { bad(e, T < e.t ? '早了' : '晚了'); return; }
  const d = T - e.t, s = Math.max(n, n - d), g = Math.abs(d) <= CFG.good; good(d, e); e.done = e.hit = 1; if (e.free) boom();
  kid(s, (e.n > 86 ? e.n - 12 : e.n) + KEY, g ? 1 : 0.6);
  if (e.end) { cur = e; e.v = play('stretch', n, 0.9, 1, 1.2, e.end - e.t); } else play(['tap', 'tap2', 'tap3'][Math.floor(Math.random() * 3)], n, 0.95 + Math.min(run, 26) * 0.011 + Math.random() * 0.05, 1 + Math.min(run, 26) * 0.012, 0, 1, (run % 2 ? 0.25 : -0.25));
}
function letGo() { cur.v.stop(now()); play('release', now(), 0.95 + Math.random() * 0.15); play('pong', now(), 1, 1); hitTone(cur.n, run, 1); shatter(cur); say('准', OCHRE); laneT = hitT = time; hand.L.x.s += 2100; hand.R.x.s -= 2100; bot_.kick(700); top_.kick(520); body.sq.s -= 16; fxHit(1, 0.5); cam.z.s -= 0.25; cur = null; }
function release() { if (!hold) return; hold = false; if (!cur || state !== 'play') return; if (cur.end - heard() <= CFG.rel) letGo(); else { cur.v.stop(now()); const e = cur; cur = null; e.good = 0; bad(e, '松早了'); } }
function endLine() { // 一句唱完，决定翻不翻倍；真正摔下去在下一小节第 1 拍
  const n = evs.filter((e) => e.bar === line * 2 - 1 || e.bar === line * 2).length; foldOk = lineBad <= Math.max(1, Math.round(n * CFG.allow)); foldB = (line * 2 + 1) * 4; slammed = false; marks.push(foldOk ? lineBad ? 1 : 2 : 0);
  if (foldOk && AC && fake === null) { const q = Math.max(now(), at(line * 2 + 1, 0)), N2 = N * 2; suck(now(), q - 0.015); play('slap', q, 0.95); play('crack', q, line % 2 ? 0.92 + line * 0.02 : 0.74 + line * 0.02); play('boom', q, 1.06 - line * 0.022, 0.85 + line * 0.05); bell(q + 0.03, [72, 79, 84].map((v) => v + KEY), 0.11); duck(q, 0.8, 0.14); if (N2 >= 8) play('squeak', q + 0.05, 0.95); if (N2 >= 32) play('cheer', q + 0.05, 1.12, 0.35 + line * 0.05); if (line >= 8) play('gong', q, 1 + (line - 8) * 0.12, 1); }
  line++; lineBad = stray = 0;
}
function slam() { // 摔在案板上的那一刻
  slammed = true; foldT = time; if (!foldOk && foldB < END * 4) { play('flop', now()); flt('没翻成', 0, 54, 0, LY.hand - 40, { life: 1.05, key: 'fold' }); body.hy.s += 160; return; }
  if (foldOk) N *= 2; strands = N; num.v = 1.5; num.s = 5; const n = line - 1; shake = 11 + n; freeze = 0.05 + n * 0.005; buzz(30 + n * 4); cam.z.s += 2.2 + n * 0.16; cam.y.s += 260 + n * 20; fxSlam(n); mv = null; for (const s of [-1, 1]) dust(s * 120, LY.table + 6, 6 + n * 2, 520 + n * 30, -1.5); body.sq.s -= 14; headPop.s -= 6; if (foldOk) flt('×2', 0, LY.x2, 0, LY.gap + 15, { life: 0.4, fly: 1, key: 'x2', rot: -0.06 });
  for (let i = 0; i < 44; i++) dust((hash(i + time) - 0.5) * 250, LY.table + 12, 2, 620, -0.85); for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; const e = Math.abs(u) * 2; puff(u * 250 + (Math.random() - 0.5) * 18, LY.table + 20 - (1 - e) * 10 + (Math.random() - 0.5) * 12, 1.15 - e * 0.35, e > 0.72); }
}
function boom() { if (boomT > 0) return; boomT = time; if (N >= 64) party(); shake = 24; num.v = 1.6; cam.z.s += 3.6; freeze = 0.13; fxDrop(); body.sq.s -= 5; buzz(70); if (AC && fake === null) { const t = Math.max(now(), at(END, 0)); play('slap', t, 0.8, 1); play('crack', t, 0.85); play('final', t, 1, 1); play('cheer', t + 0.06); play('bowl', at(END, 4.2) + 0.42); shout(N >= 1024 ? 'full' : 'serve', at(END, 4.2) + 1.15, 0); } for (let i = 0; i < 46; i++) dust((hash(i) - 0.5) * 300, LY.hand + 90, 1, 760, -0.7);  }
function calibrate() { // 每小节挪一小步：手机声音晚到，或者你总是偏一点，判定都会慢慢跟过来
  const C = CFG.cal; if (samp.length < C.min || cur) return; const med = (a) => { const s = [...a].sort((x, y) => x - y), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }, m = med(samp); if (med(samp.map((v) => Math.abs(v - m))) > C.mad) return;
  cal = clamp(cal + clamp((m - cal) * C.step, -C.max, C.max), C.lo, C.hi);
}
const NAMES = [[1024, '龙须面'], [512, '细拉面'], [128, '韭叶宽'], [32, '裤带面'], [4, '疙瘩汤'], [0, '一根独苗']];
function rules() {
  const T = heard(), b = (raw() - t0) / spb;
  for (const e of evs) if (!e.done && T > e.t + CFG.ok) bad(e, '漏了');
  if (cur && T >= cur.end + 0.03) letGo(); // 按过头不罚，到点自动算对
  if (line <= LINES) { const due = (line * 2 + 1) * 4, left = evs.some((e) => (e.bar === line * 2 || e.bar === line * 2 - 1) && !e.done) || (cur && cur.bar <= line * 2); if ((b > due - 0.86 && !left) || b > due - 0.3) endLine(); }
  if (!slammed && b >= foldB) slam();
  if (b > calBar * 4 + 4.5) { calBar++; calibrate(); } if (!fever && b >= FEVER * 4 - 0.02) { fever = 1; feverT = time; shake = 22; freeze = 0.12; buzz(60); cam.z.s += 3.6; fxDrop(); } if (b >= END * 4) boom();
  if (b >= END * 4 + 4.2) { const was = best; res = { N, was, best: N > was, all: !miss && N === 1024, name: NAMES.find((q) => N >= q[0])[1] }; if (N > best) { best = N; store.set('best', best); } store.set('cal', cal); goto('result'); }
}
function goto(s) { wipe = { t: 0, to: s }; state = 'out'; hold = false; }

/* ---------- 会动的东西 ---------- */
function resetRopes() { ropeA = [hand.L.x.v, hand.L.y.v]; ropeB = [hand.R.x.v, hand.R.y.v]; top_.set(ropeA, ropeB, 260); bot_.set(ropeA, ropeB, 320); }
function dust(x, y, n, v, up = -0.4) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = (0.25 + Math.random()) * v; parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 14, y: y + (Math.random() - 0.5) * 10, vx: Math.cos(a) * q, vy: Math.sin(a) * q * 0.55 + up * v * 0.7, r: 0.7 + Math.random() ** 3 * 3.6, t: 0, life: 0.35 + Math.random() * 0.55 }); } }
function puff(x, y, z = 1, front = false) { const a = -Math.PI / 2 + x / 105 + (Math.random() - 0.5) * 0.5, v = 190 + Math.random() * 260; parts.push({ k: 'puff', front, x, y, vx: Math.cos(a) * v * 2.6, vy: Math.sin(a) * v * 0.8, r: (30 + Math.random() * 14) * z, v: Math.floor(Math.random() * 3), t: Math.random() * 0.05, life: 0.17 + Math.random() * 0.12 }); } // 面粉团
function snapStrand(i) { const u = 0.3 + Math.random() * 0.4, sd = Math.random() < 0.5 ? -1 : 1, P = [], m = 8, o = [0, 0], n = CNT(strands), row = Math.floor(Math.random() * n); for (let k = 0; k < m; k++) { strandAt(row, n, clamp(u + sd * k * 0.045, 0.02, 0.98), o); P.push({ x: o[0], y: o[1], px: o[0] - sd * (6 - k * 0.5) * (0.5 + Math.random()), py: o[1] + 5 + Math.random() * 5 }); } loose.push({ P, t: 0, h: Math.max(3, RAD(strands) * 0.9), seg: 13 }); }
const CNT = (n) => { const l = Math.log2(Math.max(1, n)); return Math.round([1, 2, 4, 7, 11, 16, 22, 28, 34, 41, 48].reduce((a, v, i, A) => i <= l && l < i + 1 ? lerp(v, A[Math.min(10, i + 1)], l - i) : a, 48)); };
const RAD = (n) => { const l = clamp(Math.log2(Math.max(1, n)), 0, 10), A = [21, 14.5, 10.4, 7.2, 5.5, 4.4, 3.7, 3.2, 2.8, 2.45, 2.2], i = Math.min(9, Math.floor(l)); return lerp(A[i], A[i + 1], l - i); };
function pose(b) { // 两只手、两个肘各该去哪。el、er 是左右肘（到身体中线的距离，高度）
  const L = hand.L, R = hand.R, y0 = LY.hand, bob = Math.exp(-(b - Math.floor(b)) * 4) * 7, f = b - foldB, sh = LY.sh; let k = 900, d = 44, lx = -LY.idle, rx = LY.idle, ly = y0 + bob, ry = y0 + bob, ln = LY.len * (1 - 0.017 * Math.log2(Math.max(1, strands))), el = [LY.idle + 58, lerp(sh, y0, 0.5) + bob * 0.5], er = el;
  if (state === 'play' && time - hitT < 0.075 && !cur) { lx -= 20; rx += 20; k = 1800; d = 62; }
  if (state === 'play' && f > -0.66 && f < 0.55 && foldB < 1e8) {
    if (!foldOk && foldB < END * 4) { if (f < 0) { lx = -64; rx = 64; ly = ry = y0 - 26; } else { lx = -74; rx = 74; ly = ry = y0 + 46; k = 500; el = er = [128, y0 - 8]; } }
    else if (f < -0.17) { const up = smooth((f + 0.66) / 0.5); lx = -12 - up * 8; ly = y0 + 2 - up * 34; rx = 40 + up * 10; ry = y0 - 60 - up * 34; k = 1300; d = 58; ln = LY.len * 1.12; el = [112, y0 + 16]; er = [158, sh + 26 - up * 26]; } // 一手高高提着面头，另一手往下捋
    else if (f < 0.2) { lx = -74; rx = 74; ly = ry = LY.table - 58; k = 4600; d = 100; ln = LY.len * 1.12; el = er = [112, lerp(sh, LY.table - 58, 0.52)]; }
    else { lx = -LY.edge * 0.86; rx = LY.edge * 0.86; ly = ry = y0 - 14; k = 1300; d = 50; ln = LY.len * 1.05; el = er = [LY.edge + 18, lerp(sh, y0, 0.32)]; }
  } else if (cur) { const q = clamp((raw() - cur.t) / 0.3); lx = -LY.edge; rx = LY.edge; ly = ry = y0 - 20 - q * 8; k = 760; d = 42; ln = LY.edge * 2 * 1.085; const j = Math.sin(time * 74) * 1.6 * q * calm, pu = Math.exp(-(b - Math.floor(b)) * 6) * 9 * q, cr = clamp((raw() - cur.t) / (cur.end - cur.t)) * 7; ly += j + pu; ry += pu - j; lx -= cr; rx += cr; el = er = [LY.edge + 26, sh + 6]; }
  else if (boomT > 0) { lx = -LY.edge * 0.98; rx = LY.edge * 0.98; ly = ry = sh - 6; k = 420; d = 24; ln = LY.edge * 2 * 1.34; el = er = [LY.edge + 6, y0 + 4]; }
  else if (state === 'title') { const w = Math.sin(time * 1.7); lx = -LY.idle - w * 5; rx = LY.idle + w * 5; ly = y0 + Math.sin(time * 2.1) * 4; ry = y0 + Math.sin(time * 2.1 + 0.5) * 4; ln = LY.len * 0.86; }
  ({ lx, rx, ly, ry, el, er, ln, k, d } = movePose({ lx, rx, ly, ry, el, er, ln, k, d }, b));
  for (const [h, x, y, e, s] of [[L, lx, ly, el, -1], [R, rx, ry, er, 1]]) { h.x.t = x; h.y.t = y; h.x.k = h.y.k = k; h.x.d = h.y.d = d; h.ex.t = s * e[0]; h.ey.t = e[1]; h.ex.k = h.ey.k = k * 0.8; h.ex.d = h.ey.d = d * 0.95; } return ln;
}
const DT = 1 / 240; let acc = 0;
function tickSim(dt) { // 固定小步长，和屏幕刷新率无关
  const b = beatNow(), ln = pose(b); len += (ln - len) * (1 - Math.exp(-dt * 26)); performanceT = time;
  for (const h of [hand.L, hand.R]) { h.x.step(dt); h.y.step(dt); h.ex.step(dt); h.ey.step(dt); h.x.v = clamp(h.x.v, -LY.edge - 26, LY.edge + 26); h.y.v = Math.min(h.y.v, LY.table - 20); }
  for (const o of [cam, body]) for (const k in o) o[k].step(dt); num.step(dt); headPop.step(dt);
  const l = clamp(Math.log2(Math.max(1, strands)) / 10), sp = 0.02 + l * 0.24, taut = clamp(((hand.R.x.v - hand.L.x.v) / LY.edge - 1.15) / 0.8), dv = (hand.R.y.s - hand.L.y.s) * -0.5;
  ropeA = [hand.L.x.v + 5, hand.L.y.v + 10]; ropeB = [hand.R.x.v - 5, hand.R.y.v + 10]; ropeFloor = LY.table + 16; ropeLen = len; ropeTop = LY.sh + 34 + l * 74; { const f2 = b - foldB; if (state === 'play' && (foldOk || foldB >= END * 4) && f2 > -0.13 && f2 < 0.2) for (const o of [top_, bot_]) { o.t *= 0.86; o.vt *= 0.8; o.x += ((ropeA[0] + ropeB[0]) / 2 - o.x) * 0.12; } } // 落案板前把面摆正，左右一起着地
  top_.step(dt, ropeA, ropeB, len * (1 - sp * (1 - taut * 0.55)), taut, ropeFloor, dv); bot_.step(dt, ropeA, ropeB, len * (1 + sp * 0.5 * (1 - taut * 0.6)), taut, ropeFloor, dv);
  for (const q of loose) { q.t += dt; const P = q.P; for (const p of P) { const vx = (p.x - p.px) * 0.998, vy = (p.y - p.py) * 0.998; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + 1900 * dt * dt; } for (let it = 0; it < 3; it++) for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], x = B.x - A.x, y = B.y - A.y, d2 = Math.hypot(x, y) || 1e-3, z = (d2 - q.seg) / d2 / 2; A.x += x * z; A.y += y * z; B.x -= x * z; B.y -= y * z; } }
}
function update(dt) {
  if (wipe) { wipe.t += dt; if (wipe.to && wipe.t > 0.35) { state = wipe.to; st = -0.2; if (state === 'result') enterResult(); mkBtns(); wipe.to = null; } if (wipe.t > 0.84) wipe = null; }
  if (state === 'play') { rules(); const q = beatNow() - END * 4; if (q >= 0 && q < 1.3) dt *= 0.32; /* 最后一击放慢 */ } if (freeze > 0) { freeze -= dt; return; } // 顿帧只停画面，歌和判定照走
  acc = Math.min(acc + dt, 0.06); while (acc >= DT) { time += DT; tickSim(DT); acc -= DT; } st += dt; shake *= Math.exp(-dt * 10); fxStep(dt, beatNow()); heatStep(dt);
  if (strands > N) strands = Math.max(N, strands - Math.max(1, strands) * dt * 1.2); else strands = N;
  for (const a of flo) a.t += dt; flo = flo.filter((a) => a.t < a.life); loose = loose.filter((q) => q.t < 1.6);
  for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'puff') { p.vx *= Math.exp(-dt * 7); p.vy *= Math.exp(-dt * 6); } else if (p.k === 'dust') { p.vx *= Math.exp(-dt * 4.2); p.vy = p.vy * Math.exp(-dt * 4.2) + 190 * dt; } else if (p.k === 'face') { p.vy += 1300 * dt; p.r += p.vr * dt; } } parts = parts.filter((p) => p.t < p.life);
  // 表情：换的时候弹一下，至少撑一小会儿，不闪
  const b = beatNow(), f = b - foldB; let w = 'head';
  if (state === 'title') { const q = st % 7; w = q > 5.4 && q < 6.4 ? 'h_smug' : 'head'; } else if (boomT > 0) w = time - boomT < 0.5 ? 'h_shout' : 'h_happy'; else if (state === 'play' && foldB < END * 4 && !foldOk && f > -0.66 && f < 1.4) w = 'h_shock'; else if (lossT > hitT && time - lossT < 0.55) w = 'h_shock'; else if (state === 'play' && foldB < 1e8 && f > -0.66 && f < 0.1) w = f < -0.1 ? 'h_strain' : 'h_shout'; else if (state === 'play' && foldB < 1e8 && f >= 0.1 && f < 0.6 && foldOk) w = 'h_shout'; else if (cur) w = 'h_strain'; else if (time - hitT < 0.34) w = 'h_strain'; else if (fever) w = 'h_strain'; else if (run > 10) w = 'h_smug';
  exprT += dt; if (w !== expr && (exprT > 0.13 || w === 'h_shock' || w === 'h_shout' || time - hitT < 0.03)) { expr = w; exprT = 0; headPop.s += 4.2; } blinkT -= dt; if (blinkT < -0.11) blinkT = 1.6 + Math.random() * 2.6;
}
