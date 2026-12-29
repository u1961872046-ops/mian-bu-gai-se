// 中段逐级热闹（16 根起热气、32 根食客站起来、64 根全店沸腾）、圈边的判定字、连击越多越亮的声音、满 1024 根的小脸烟花
let heatV = 0, judge = null, shards = [];
const heat = () => state !== 'play' ? 0 : fever ? 3 : N >= 64 ? 3 : N >= 32 ? 2 : N >= 16 ? 1 : 0;
function heatStep(dt) { heatV += (heat() - heatV) * (1 - Math.exp(-dt * 5)); if (judge && (judge.t += dt) > 0.42) judge = null; for (const s of shards) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 620 * dt; } shards = shards.filter((s) => s.t < 0.34); }
function say(a, col, bad = 0) { judge = { a, col, bad, t: 0 }; }
function shatter(e) { const n = e.gold ? 22 : e.end ? 6 : 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random() * 0.5, v = (e.gold ? 260 : 150) * (0.6 + Math.random() * 0.7); shards.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: (e.gold ? 6 : 4) * (0.6 + Math.random() * 0.7), col: e.end || e.gold ? OCHRE : RED, t: 0 }); } } // 音符按中就碎开
function heatBack(b) { // 背景：光芒慢慢转起来
  if (heatV < 1.05 || fever) return; const u = clamp(heatV - 1, 0, 2) / 2, far = FAR(); c.save(); c.globalAlpha = 0.3 + u * 0.35; c.translate(0, LY.head + 20); c.rotate(b * 0.03 * calm); c.fillStyle = '#165558'; c.beginPath(); const w = 0.09 + 0.04 * Math.exp(-(b % 1) * 5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * far, Math.sin(a - w) * far); c.lineTo(Math.cos(a + w) * far, Math.sin(a + w) * far); } c.fill(); c.restore();
}
function heatFront() { // 柜台后面冒热气
  if (heatV < 0.3 || fever || state !== 'play') return; const y = (wide ? HU * 0.3 : LY.head + 34) + 30, z = clamp(heatV / 2, 0.3, 1.1); for (const s of [-1, 1]) steam(s * (WU / 2 - 26) - cam.x.v * 0.5, y + 70, 30, time * (0.9 + heatV * 0.25) + (s > 0 ? 1.7 : 0), heatV > 1.5 ? 2 : 1, z);
}
function hitTone(n, r, end) { bell(now(), end ? [n + KEY + 12, n + KEY + 19] : [n + KEY + 12], end ? 0.12 : 0.03 + Math.min(r, 24) * 0.0032); } // 音高跟着旋律走，越连越亮
function party() { for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.3, v = 520 + Math.random() * 560; parts.push({ k: 'face', x: (Math.random() - 0.5) * 120, y: LY.table - 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180, r: Math.random() * TAU, vr: (Math.random() - 0.5) * 9, s: 0.75 + Math.random() * 0.6, t: -Math.random() * 0.12, life: 1.7 }); } }
