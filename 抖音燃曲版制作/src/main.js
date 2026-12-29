/// <reference path="./.dy/dy.d.ts" />
// 入口：画布、安全区、切场景、首屏上报、生命周期。玩法在 core.js（由网页版源码生成），两个场景各一个文件。
import { createProgress } from './progress.js';
import { isPointInteractive, resolveSafeRegions, safeBox } from './safe-layout.js';
import { getGame } from './core.js';
import { createScene as createFeed } from './scenes/feed.js';

const ready = dy.deferFeedReady();
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
let cap = 2, W = 0, H = 0, dpr = 0, snapshot = null, regions = null, box = null, wanted = 'feed', active = null, activeName = '', loading = false, failed = false, readyDone = false, paused = true, raf = null, last = 0;
function size() {
  const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight), d = Math.min(window.devicePixelRatio || 1, cap), cw = Math.round(w * d), ch = Math.round(h * d);
  if (W === w && H === h && dpr === d) return; W = w; H = h; dpr = d; if (canvas.width !== cw) canvas.width = cw; if (canvas.height !== ch) canvas.height = ch;
}
size(); const ctx = canvas.getContext('2d');
const progress = createProgress(() => active && active.onRestore());
let vib = 0, font = null; try { font = dy.loadFont('fonts/mian.ttf'); } catch (e) { console.warn('[字体] 用系统字体', e); }
const app = {
  env: { canvas, font, store: progress, feedSlam: (n) => { if (active) active.onSlam(n); },
    layout(mode) { // 人和文字待在安全区里，背景铺满整屏
      const r = regions ? regions.safe : { left: W * 0.1, right: W * 0.9, top: H * 0.13, bottom: H * 0.75 }, b = box || r, feed = mode === 'feed', half = Math.max(60, Math.min(W / 2 - b.left, b.right - W / 2)), top = feed ? b.top : r.top, bottom = feed ? b.bottom : Math.min(r.bottom, H * 0.97);
      const head = feed ? (bottom - top) * 0.085 : 0; // 推荐流最上面留一条放大字
      return { W, H, dpr, top: top + head, h: Math.max(120, bottom - top - head), w: feed ? half * 2 : W, need: feed ? 330 : 390, tall: 720 };
    },
    vibrate(ms) { if (active && active.quiet) return; const n = performance.now(); if (n - vib < 60 || typeof dy.vibrateShort !== 'function') return; vib = n; dy.vibrateShort({}); } },
  enterDetail: () => (typeof dy.enterDetail === 'function' ? dy.enterDetail() : Promise.reject(new Error('没有切页接口'))).catch((e) => { console.warn('[入口] 换成平台自带的按钮', e); if (typeof dy.setBtnVisibility === 'function') return dy.setBtnVisibility(true); }),
  inside: (x, y) => !regions || isPointInteractive({ x, y }, regions, snapshot, wanted),
};
const game = getGame(app.env); let loadedAll = false; game.ready.then(() => { loadedAll = true; });
function relayout() {
  size(); regions = resolveSafeRegions({ left: 0, top: 0, right: W, bottom: H }, snapshot, wanted); box = safeBox(regions, snapshot, wanted, { minWidth: 88, minHeight: 132 });
  if (active) { active.onLayout(); draw(); }
}
function draw() {
  if (paused) return; if (active && loadedAll) active.render(); else { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b4a4e'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#f8e6bf'; ctx.font = Math.round(20 * dpr) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(failed ? '没加载出来，点一下重试' : '师傅正在和面…', canvas.width / 2, canvas.height / 2); }
  if (!readyDone && active && loadedAll && activeName === wanted && box) { readyDone = true; ready(); setTimeout(() => { progress.start(); if (wanted === 'feed') import('./scenes/detail.js').catch(() => {}); }, 0); }
}
const scenes = { feed: createFeed };
function show(name) {
  if (name !== wanted) failed = false; wanted = name; if (activeName === name || loading || failed) { relayout(); return; }
  if (active) { active.unmount(); active = null; activeName = ''; } relayout();
  if (scenes[name]) { const s = scenes[name](); s.mount(app); active = s; activeName = name; draw(); return; }
  loading = true; draw();
  import('./scenes/detail.js').then((m) => { scenes.detail = m.createScene; }).catch((e) => { console.warn('[场景] 加载失败', e); failed = true; }).then(() => { loading = false; if (failed) draw(); else show(wanted); });
}
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => {
  if (paused) return; const r = canvas.getBoundingClientRect(); if (!r.width) return; const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  if (!loadedAll) return; if (failed && type === 'pointerup') { failed = false; show(wanted); } else if (active && activeName === wanted) active.onPointer(type, x, y, e);
});
// 自动换档：连续几十帧都慢就降一档画质；降到底也没变快，说明不是画面的问题（比如省电模式锁 30 帧），恢复最好画质不再折腾
let gaps = [], odd = 0, before = 0, settled = false;
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
function change(t) { cap = game.setTier(t); relayout(); gaps = []; }
function watchSpeed(ms) {
  if (settled || !readyDone || ms > 400) return; gaps.push(ms); if (gaps.length < 36) return; const m = mid(gaps.slice(6)); gaps = [];
  if (m <= 21) return; if (game.tier === 0) before = m;
  if (game.tier < 3) { change(m > 45 ? 3 : game.tier + 1); return; } // 特别慢就直接到底
  settled = true; if (m > before * 0.9) change(0);
}
function frame(now) { raf = null; if (paused) return; const ms = now - last, dt = Math.min(0.05, Math.max(0, ms / 1000)); last = now; watchSpeed(ms); if (active && loadedAll) active.step(dt); if (!game.half || (odd ^= 1)) draw(); raf = requestAnimationFrame(frame); }
if (typeof dy.setPreferredFramesPerSecond === 'function') dy.setPreferredFramesPerSecond(60);
const sub = dy.watchSafeArea((s) => { snapshot = s; relayout(); });
canvas.addEventListener('contextrestored', () => { game.rebuild(); draw(); });
window.addEventListener('resize', () => { if (!sub.supportsChanges) snapshot = dy.refreshSafeArea(); relayout(); });
dy.onLifecycleChange((s) => {
  paused = !s.visible; if (paused) { if (active) active.cancelPress(); if (active) active.pause(); if (raf !== null) cancelAnimationFrame(raf); raf = null; return; }
  if (active) active.resume(); if (s.type === 'show' && readyDone) game.rebuild(); if (s.type === 'show' && readyDone) progress.start(); show(s.scene || 'feed'); if (raf === null) { last = performance.now(); raf = requestAnimationFrame(frame); }
});
