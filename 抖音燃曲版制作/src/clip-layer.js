// 抖音画布合同里没有裁剪接口。这里包一层：遇到裁剪就把后面的内容画到离屏小画布，
// 结束时用同一个形状抠出来，再贴回去。画法代码因此不用改。离屏画布按层级复用。
const PROPS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineJoin', 'lineCap', 'font', 'textAlign', 'textBaseline', 'globalAlpha'];
const layers = [];
const masks = []; // 遮罩和图层一样大，从 (0,0) 整张合成，真机上才不会在形状外露边
export function dropLayers() { layers.length = masks.length = 0; }
function layerCanvas(i, w, h, pool) {
  let q = pool[i]; if (!q) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; q = pool[i] = { cv, x: cv.getContext('2d') }; }
  const W = Math.max(q.cv.width, Math.ceil(w / 128) * 128), H = Math.max(q.cv.height, Math.ceil(h / 128) * 128);
  if (W !== q.cv.width || H !== q.cv.height) { q.cv.width = W; q.cv.height = H; } else { q.x.setTransform(1, 0, 0, 1, 0, 0); q.x.clearRect(0, 0, W, H); }
  return q;
}
export function layered(root, width, height) {
  let t = root, m = [1, 0, 0, 1, 0, 0], ox = 0, oy = 0, depth = 0; const stack = [], path = []; let x0, y0, x1, y1;
  const reset = () => { path.length = 0; x0 = y0 = 1e9; x1 = y1 = -1e9; };
  const pt = (x, y) => { const X = m[0] * x + m[2] * y + m[4], Y = m[1] * x + m[3] * y + m[5]; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; };
  const box = (x, y, w, h) => { pt(x, y); pt(x + w, y); pt(x, y + h); pt(x + w, y + h); };
  const put = () => t.setTransform(m[0], m[1], m[2], m[3], m[4] - ox, m[5] - oy);
  const mul = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; put(); };
  reset();
  const api = {
    beginPath() { reset(); t.beginPath(); }, closePath() { path.push(['closePath']); t.closePath(); },
    save() { stack.push({ m, layer: null }); t.save(); },
    restore() {
      const s = stack.pop(); if (!s) return; const l = s.layer;
      if (l) { // 收起这一层：按形状抠图，贴回上一层
        const k = layerCanvas(depth - 1, l.q.cv.width, l.q.cv.height, masks), y = l.q.x, x = k.x; x.setTransform(l.m[0], l.m[1], l.m[2], l.m[3], l.m[4] - ox, l.m[5] - oy); x.fillStyle = '#000'; x.beginPath(); for (const p of l.path) x[p[0]](...p.slice(1)); if (l.rule) x.fill(l.rule); else x.fill();
        y.setTransform(1, 0, 0, 1, 0, 0); y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.drawImage(k.cv, 0, 0); y.globalCompositeOperation = 'source-over';
        t = l.t; t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = l.alpha; t.drawImage(l.q.cv, 0, 0, l.w, l.h, ox - l.ox, oy - l.oy, l.w, l.h); ox = l.ox; oy = l.oy; depth--;
      }
      t.restore(); m = s.m; put();
    },
    cut(rule) { // 按当前路径裁剪（离屏合成，不是画布自带的 clip）
      const s = stack[stack.length - 1]; if (!s || s.layer) throw new Error('每次 save 之后只能裁剪一次');
      const L = Math.max(0, Math.floor(x0) - 1), T = Math.max(0, Math.floor(y0) - 1), w = Math.max(1, Math.min(width(), Math.ceil(x1) + 1) - L), h = Math.max(1, Math.min(height(), Math.ceil(y1) + 1) - T), q = layerCanvas(depth++, w, h, layers);
      s.layer = { q, w, h, t, ox, oy, m, rule, path: path.slice(), alpha: 1 }; for (const k of PROPS) q.x[k] = t[k]; t = q.x; ox = L; oy = T; put();
    },
    setTransform(a, b, c, d, e, f) { m = [a, b, c, d, e, f]; put(); }, transform(a, b, c, d, e, f) { mul(a, b, c, d, e, f); }, translate(x, y) { mul(1, 0, 0, 1, x, y); }, scale(x, y) { mul(x, 0, 0, y, 0, 0); }, rotate(a) { const c = Math.cos(a), s = Math.sin(a); mul(c, s, -s, c, 0, 0); },
    fill(r) { if (r) t.fill(r); else t.fill(); }, stroke() { t.stroke(); }, fillRect(...a) { t.fillRect(...a); }, fillText(s, x, y) { t.fillText(s, x, y); }, strokeText(s, x, y) { t.strokeText(s, x, y); }, measureText: (s) => t.measureText(s), drawImage(...a) { t.drawImage(...a); },
    moveTo(x, y) { pt(x, y); path.push(['moveTo', x, y]); t.moveTo(x, y); }, lineTo(x, y) { pt(x, y); path.push(['lineTo', x, y]); t.lineTo(x, y); },
    quadraticCurveTo(a, b, x, y) { pt(a, b); pt(x, y); path.push(['quadraticCurveTo', a, b, x, y]); t.quadraticCurveTo(a, b, x, y); }, bezierCurveTo(a, b, c, d, x, y) { pt(a, b); pt(c, d); pt(x, y); path.push(['bezierCurveTo', a, b, c, d, x, y]); t.bezierCurveTo(a, b, c, d, x, y); },
    arc(x, y, r, a, b, w = false) { box(x - r, y - r, r * 2, r * 2); path.push(['arc', x, y, r, a, b, w]); t.arc(x, y, r, a, b, w); }, ellipse(x, y, p, q, r, a, b, w = false) { const R = Math.max(p, q); box(x - R, y - R, R * 2, R * 2); path.push(['ellipse', x, y, p, q, r, a, b, w]); t.ellipse(x, y, p, q, r, a, b, w); },
    rect(x, y, w, h) { box(x, y, w, h); path.push(['rect', x, y, w, h]); t.rect(x, y, w, h); }, roundRect(x, y, w, h, r) { box(x, y, w, h); path.push(['roundRect', x, y, w, h, r]); t.roundRect(x, y, w, h, r); },
  };
  for (const k of PROPS) Object.defineProperty(api, k, { get: () => t[k], set: (v) => { t[k] = v; } });
  return api;
}
