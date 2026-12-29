/* ---------- 画质分档：0 最好，3 给很老的手机。只影响画面，判定和声音不变 ---------- */
const TIERS = [{ dpr: 2, grain: 1, bake: 0, cam: 1, seg: 46, gap: 1, dust: 1, rays: 34 }, { dpr: 1.5, grain: 0, bake: 0, cam: 1, seg: 34, gap: 1, dust: 0.7, rays: 20 }, { dpr: 1, grain: 0, bake: 1, cam: 0, seg: 24, gap: 2, dust: 0.45, rays: 12 }, { dpr: 0.75, grain: 0, bake: 1, cam: 0, seg: 18, gap: 3, dust: 0.25, rays: 0, half: 1 }];
let tier = 0, Q = TIERS[0], BK = {};
function bakeBack(hot) { // 背景、门帘、灯、柜台合成一张不透明的图，每帧只贴一次；上面多画 90，标题页整体下移时不露边
  const key = hot ? 'hot' : 'cold'; if (BK[key]) return BK[key]; const k = S * DPR, mp = Math.ceil(90 * k), cv = mk(cvs.width, cvs.height + mp), old = [c, TOPU, FHU, ttlV, fever, feverT, cam.x.v, cam.y.v, body.tilt.v, heatV];
  c = cv.getContext('2d'); TOPU += mp / k; FHU += mp / k; ttlV = 0; fever = hot ? 1 : 0; feverT = -99; cam.x.v = cam.y.v = body.tilt.v = heatV = 0;
  c.setTransform(k, 0, 0, k, cvs.width / 2, TOPU * k); background(0); noren(0); lamps(0); counter(); if (hot) { c.globalAlpha = 0.2; c.fillStyle = INK; c.fillRect(-WU, -TOPU - 20, WU * 2, FHU + 40); c.globalAlpha = 1; }
  [c, TOPU, FHU, ttlV, fever, feverT, cam.x.v, cam.y.v, body.tilt.v, heatV] = old; return BK[key] = { cv, mp };
}
function backBaked(b) { // 贴背景，食客照样动，再把柜台边补在他们前面
  const k = S * DPR, B = bakeBack(fever), y = Math.round(ttlShift() * k) - B.mp; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(B.cv, 0, y); c.setTransform(k, 0, 0, k, cvs.width / 2, OYP + ttlShift() * k); guests(b);
  const y0 = Math.floor(OYP + ttlShift() * k + (LY.head + 28) * k), h = Math.ceil(26 * k); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(B.cv, 0, y0 - y, cvs.width, h, 0, y0, cvs.width, h);
}
const speckle = (g, w, h) => { if (!Q.grain) return; const z = 256 * DPR; for (let y = 0; y < h; y += z) for (let x = 0; x < w; x += z) g.drawImage(IMG.grain, x, y, z, z); }; // 颗粒直接印在底图上，不再每帧盖满全屏
function plateDraw(k, x, y, w, h) { // 底图先缩到屏幕大小存好，每帧原样贴
  let q = BK['p' + k]; if (!q) { const z = S * DPR; q = BK['p' + k] = mk(w * z, h * z); const g = q.getContext('2d'); g.drawImage(IMG[k], 0, 0, q.width, q.height); speckle(g, q.width, q.height); } c.drawImage(q, x, y, w, h);
}
function board() {
  const k = S * DPR, w = WU + 80, h = HU - LY.table + 70 + BOTU; if (!BK.table) { const cv = mk(w * k, h * k), old = [c, foldT]; c = cv.getContext('2d'); foldT = -9; c.setTransform(k, 0, 0, k, cv.width / 2, (6 - LY.table) * k); boardDraw(); [c, foldT] = old; if (Q.grain) speckle(cv.getContext('2d'), cv.width, cv.height); BK.table = cv; }
  if (Q.cam) { c.drawImage(BK.table, -w / 2, LY.table - 6 + boardJump(), w, h); return; } c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(BK.table, Math.round((cvs.width - BK.table.width) / 2), Math.round(OYP + (ttlShift() + LY.table - 6 + boardJump()) * k)); c.restore();
}
// 抖音不会告诉我们画布内容丢了（显卡重启、后台被清）。所以自己抽查：案板图正中间本该是实心的，读出来是空的就全部重画
let probe = null, probeT = 0, probeOk = null;
function solid() { const t = BK.table; if (!probe) probe = mk(1, 1).getContext('2d', { willReadFrequently: true }); probe.clearRect(0, 0, 1, 1); probe.drawImage(t, t.width >> 1, t.height >> 1, 1, 1, 0, 0, 1, 1); return probe.getImageData(0, 0, 1, 1).data[3] > 0; }
function lookLost() { // 刚画好时先试一次，这台手机要是连好的图都读不准，就不再抽查，免得误判
  if (!BK.table || probeOk === false) return; const n = performance.now(); if (probeOk !== null && n - probeT < 1500) return; probeT = n;
  try { const ok = solid(); if (probeOk === null) probeOk = ok; else if (!ok) { console.warn('[画面] 预先画好的图丢了，重画'); rebuildAll(); } } catch (e) { probeOk = false; console.warn('[画面] 不能抽查', e); }
}
const setTier = (t) => { tier = clamp(t, 0, TIERS.length - 1); Q = TIERS[tier]; BK = {}; DT = Q.bake ? 1 / 120 : 1 / 240; return Q.dpr; };
