/* ---------- 给两个场景用的接口 ---------- */
function rebuildAll() { dropLayers(); BK = {}; sheets = {}; FXK = 0; resize(); } // 画布内容丢了：预先合成的图全部重画
const setMode = (m) => { mode = m; resize(); };
const at2 = (x, y) => [(x - W / 2) / S, y / S - TOPU];
const hitBtn = (x, y) => btns.find((a) => x > a.x - 8 && x < a.x + a.w + 8 && y > a.y - 8 && y < a.y + a.h + 14);
function fresh() { evs = []; N = line = calBar = 1; lineBad = stray = broke = run = maxRun = miss = goodN = okN = idle = nice = 0; samp = []; marks = []; flo = []; loose = []; parts = []; btns = []; lossT = hitT = laneT = tapT = foldT = boomT = feverT = -9; foldB = 1e9; foldOk = false; slammed = true; fever = 0; res = null; cur = null; hold = false; strands = 1; freeze = 0; wipe = null; judge = null; shards = []; heatV = 0; mv = null; mvN = 0; FXL = []; impT = pulseT = -9; fxBeat = -1; for (const o in body) body[o].t = 0; }
function step(dt) { if (state === 'load') return; if (mode === 'feed') loopT += dt; update(dt); const t = state === 'title' || state === 'wait' ? 1 : 0; ttlV += (t - ttlV) * (1 - Math.exp(-dt * (t ? 30 : 9))); if (ttlV < 0.004) ttlV = 0; }
let loopT = 0, warm = null, hook = '', feedTip = '';
function feedTop() { // 推荐流：最上面一句大字
  if (!hook) return; const z = 1 + 0.05 * Math.exp(-(beatNow() % 1) * 5), most = q0w / S - 8; c.font = '40px ' + FONT; const size = Math.min(42, 40 * most / Math.max(1, c.measureText(hook).width)); c.save(); c.translate(0, -30); c.rotate(-0.025); c.scale(z, z); txt(c, hook, 0, 0, size, CREAM, { w: size * 0.3, drop: RED }); c.restore();
}
function feedButton(q) { // 按钮跟着拍子一胀一缩，外面一圈往外扩
  const p = beatNow() % 2 / 2, x = q.x + q.w / 2, y = q.y + q.h / 2, z = 1 + 0.06 * Math.exp(-(beatNow() % 1) * 5); if (!boomT || slammed) { const g = p * 20; c.globalAlpha = 1 - p; rr(c, q.x - g, q.y - g * 0.7, q.w + g * 2, q.h + g * 1.4, 20 + g); paint(c, 0, 5, CREAM); c.globalAlpha = 1; } c.save(); c.translate(x, y); c.scale(z, z); c.translate(-x, -y); button(q); c.restore();
}
return {
  rebuild: rebuildAll, step, render() { lookLost(); render(); }, resize, setMode, setTier, get tier() { return tier; }, get half() { return !!Q.half; }, get cap() { return Q.dpr; }, ready, warm: () => warm || (warm = Promise.all([loadMore(), audioInit(1)])), openAudio, holdClock, freeClock, audioInit, wake, at: at2, hitBtn, press, release, start, sound: { play, bell, now, shout, suck, duck },
  get state() { return state; }, get N() { return N; }, get busy() { return !slammed || (foldT > 0 && time - foldT < 0.16) || freeze > 0; }, get full() { return boomT > 0; }, get info() { return { state, N, evs, T: heard(), miss, goodN, okN, cal, line }; },
  title() { songStop(); loopOn(0); fresh(); state = 'title'; st = 0; mkBtns(); resetRopes(); },
  toss() { fresh(); state = 'play'; loopT = 8 * spb; ttlV = 0; resetRopes(); }, // 推荐流用：没有谱面，只有师傅和一根面
  setFeed(h, t, a) { hook = h; feedTip = t; this.setButton(a); }, setN(n) { N = strands = n; marks = Array(Math.round(Math.log2(n))).fill(2); if (n >= 256) { fever = 1; feverT = time - 9; } if (n >= 1024) boomT = time; },
  setButton(a) { btns = [{ x: -136, y: LY.table + 38, w: 272, h: 80, a, col: RED }]; },
  music: feedMusic, stopMusic: () => loopOn(0),
  phase() { const m = musicBeat(); if (m >= 0) { let d = (m - beatNow()) % 1; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; loopT += d * spb; } return ((beatNow() % 1) + 1) % 1; }, // 和小曲对齐，返回这一拍走到几成
  fold(w = 0.62) { foldOk = true; foldB = beatNow() + w; slammed = false; marks.push(2); line = marks.length + 1; mv = null; },
  restore() { best = Math.max(best, store.get('best') || 0); const v = store.get('cal'); if (typeof v === 'number' && !cal) cal = clamp(v, CFG.cal.lo, CFG.cal.hi); },
};
