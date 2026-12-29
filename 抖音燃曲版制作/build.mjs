// 从 成品版-燃曲版 生成抖音小站工程：先 python 素材.py，再 node build.mjs。玩法只改燃曲版，再跑这个
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), web = join(here, '../成品版-燃曲版/js'), out = join(here, '../抖音燃曲版'), rd = (f) => readFileSync(f, 'utf8');
const src = Object.fromEntries(['meta', 'draw', 'noodle', 'game', 'fx', 'moves', 'heat', 'render'].map((k) => [k, rd(join(web, k + '.js'))]));
const sub = (k, a, b, n = 1) => { const c = src[k].split(a).length - 1; if (c !== n) throw new Error(`${k}.js 变了，应有 ${n} 处，找到 ${c} 处：${a.slice(0, 80)}`); src[k] = src[k].split(a).join(b); };
const line = (k, start, b) => { const i = src[k].indexOf(start); if (i < 0) throw new Error(k + ' 找不到：' + start); const j = src[k].indexOf('\n', i); src[k] = src[k].slice(0, i) + b + src[k].slice(j < 0 ? src[k].length : j); };
// ---- 图片、文字、小脸
line('draw', 'const IMG = {};', `const IMG = {}; let loaded = 0; const JPG = ['plate', 'plater', 'table'], LATER = ['r_win', 'r_mid', 'r_low'], WIDE = ['platew', 'platewr', 'potd'];`);
{ const i = src.draw.indexOf('const ready = '), j = src.draw.indexOf('\n', i); src.draw = src.draw.slice(0, i) + `const load1 = (k) => new Promise((r) => { const i = new Image(), url = 'img/' + k + (JPG.includes(k) ? '.jpg' : '.png'); let n = 0; i.onload = () => { loaded++; r(); }; i.onerror = () => { if (++n <= 3) setTimeout(() => { i.src = url; }, 250 * n); else { console.warn('[图片] 没载入', k); IMG[k] = mk(META[k] ? META[k][0] : 8, META[k] ? META[k][1] : 8); r(); } }; IMG[k] = i; i.src = url; });
const ready = Promise.all([...Object.keys(META), 'grain'].filter((k) => !LATER.includes(k) && !WIDE.includes(k)).map(load1)); let more = null; const loadMore = () => more || (more = Promise.all(LATER.map(load1))); // 结局图进详情页才要` + src.draw.slice(j); }
sub('draw', `const FONT = 'MianUI,"PingFang SC","Microsoft YaHei",sans-serif';`, `const FONT = (ENV.font ? JSON.stringify(ENV.font) + ',' : '') + 'sans-serif';`);
sub('draw', "s = Math.ceil(r * 2.7 * k), cv = mk(s * FACES.length, s * 2), g = cv.getContext('2d');", "s = Math.ceil(r * 2.7 * k), cv = mk(s * FACES.length, s * 2), g = layered(cv.getContext('2d'), () => cv.width, () => cv.height);");
sub('draw', 'c.clip();', 'c.cut();', 2); // 只在预先画小脸时用
// ---- 玩法：画布、版面、存档、推荐流的钟
sub('game', "const cvs = document.getElementById('c'), c = cvs.getContext('2d');", "const cvs = ENV.canvas, dummy = 0; let c = cvs.getContext('2d'), mode = 'feed', q0w = 300, TOPU = 0, BOTU = 0, FHU = 720, OYP = 0;");
line('game', 'const store = ', 'const store = ENV.store;'); line('game', 'const calm = ', 'const calm = 1;'); line('game', 'const buzz = ', 'const buzz = (ms) => ENV.vibrate(ms);'); line('game', "muted = !!store.get('muted');", '');
sub('game', 'W = innerWidth; H = innerHeight; DPR = Math.min(devicePixelRatio || 1, 2); if (W * H * DPR * DPR > 6e6) DPR = Math.max(1, Math.sqrt(6e6 / (W * H)));', 'const q0 = ENV.layout(mode); W = q0.W; H = q0.H; DPR = q0.dpr; q0w = q0.w;');
sub('game', 'cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR); S = Math.min(W / 390, H / 720); WU = W / S; HU = H / S; wide = WU > 620;', 'S = Math.min(q0.w / q0.need, q0.h / q0.tall); WU = W / S; HU = q0.h / S; TOPU = q0.top / S; BOTU = (H - q0.top - q0.h) / S; FHU = H / S; OYP = q0.top * DPR; wide = false; BK = {};');
sub('game', 'LY.edge = Math.min(WU / 2 - 38, 176)', 'LY.edge = Math.min(q0.w / S / 2 - 24, WU / 2 - 38, 176)');
sub('game', 'const raw = () => now() - lag(),', "const raw = () => mode === 'feed' ? loopT + t0 : now() - lag(),");
sub('game', "if (fake === null) { try { await audioInit(); } catch {} } play('squeak'", "waitT = performance.now(); await Promise.all([loadMore(), openAudio(1)]); if (state !== 'wait' || mode !== 'detail') return; play('squeak'");
sub('game', "async function start() {", "let waitT = 0; async function start() {");
src.game = src.game.replaceAll('AC && fake === null', 'clockAC');
if (/\bfake\b/.test(src.game)) sub('game', 'if (clockAC) { songPlay(t0);', 'if (clockAC) { songPlay(t0);');
sub('game', 'function rules() {', "function rules() {\n  if (mode === 'feed') { const b = beatNow(); if (!slammed && b >= foldB) { slam(); ENV.feedSlam(N); if (N >= 256 && !fever) { fever = 1; feverT = time; fxDrop(); } if (N >= 1024) { boomT = time; party(); } } else if (slammed && b > 40) { loopT -= 16 * spb; foldB -= 16; } return; } // 推荐流：只管把面砸下去");
// ---- 画面：上下多出来的地方铺满，文字和人待在安全区
sub('render', 'const pw = wide', 'const HT = FHU + 40, pw = wide'); sub('render', 's = Math.max((HU + 40) / m[1], (WU + 40) / m[0]) * 1.03', 's = Math.max(HT / m[1], (WU + 40) / m[0]) * 1.03'); sub('render', 'oy = -20 - ttlShift();', 'oy = -20 - TOPU - ttlShift();');
src.render = src.render.replaceAll('Math.hypot(WU, HU)', 'Math.hypot(WU, FHU) * 1.12'); src.fx = src.fx.replaceAll('Math.hypot(WU, HU)', 'Math.hypot(WU, FHU) * 1.12');
line('render', 'const feverR = ', 'const feverR = () => fever ? 1e5 : 0;'); // 换成红色场景时不再用圆形展开，那一刻正好被冲击画面盖住；主画布从此不用裁剪
sub('render', 'c.save(); c.beginPath(); c.arc(0, LY.head, Math.max(1, R), 0, TAU); c.clip(); const mr', 'c.save(); const mr');
sub('render', 'if (R) { c.save(); c.beginPath(); c.arc(0, LY.head, R, 0, TAU); c.clip(); one(1); c.restore(); }', 'if (R) one(1);');
sub('render', "c.drawImage(IMG[pw], -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);", "if (!fever) plateDraw(pw, -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);");
sub('render', 'function board() {', 'function boardDraw() {');
sub('render', "background(b); heatBack(b); fxBehind(); noren(b); lamps(b); guests(b); counter(); heatFront();", "if (Q.bake) { const T = [Math.sin(time * 71) * sh * k]; backBaked(b); c.setTransform(k * z, 0, 0, k * z, cvs.width / 2 + T[0], (TOPU * z + cy * (1 - z) + ttlShift()) * k); } else { background(b); heatBack(b); fxBehind(); noren(b); lamps(b); guests(b); counter(); heatFront(); }");
sub('render', 'z = 1 + (cam.z.v - 1) * calm, cy', 'z = Q.cam ? 1 + (cam.z.v - 1) * calm : 1, cy');
sub('fx', "if (fever && state === 'play') { c.globalAlpha = 0.2;", "if (fever && state === 'play' && !Q.bake) { c.globalAlpha = 0.2;");
sub('fx', "if (fever && state === 'play' && b < END * 4) {", "if (Q.rays && fever && state === 'play' && b < END * 4) {"); sub('fx', '(1 - p) * 90 + 60, 34, CREAM', '(1 - p) * 90 + 60, Q.rays, CREAM');
sub('game', 'function dust(x, y, n, v, up = -0.4) {', 'function dust(x, y, n, v, up = -0.4) { n = Math.ceil(n * Q.dust);');
sub('render', 'c.fillRect(-2.6, 0, 5.2, y + 32);', 'c.fillRect(-2.6, -TOPU - 20, 5.2, y + 52 + TOPU);'); sub('render', 'c.fillRect(-1.1, 0, 2.2, y + 34);', 'c.fillRect(-1.1, -TOPU - 20, 2.2, y + 54 + TOPU);');
sub('render', 'const m = META.table, w = Math.max(WU + 60, 560), s = w / m[0], h = HU - LY.table + 60;', 'const m = META.table, h = HU - LY.table + 60 + BOTU, s = Math.max(Math.max(WU + 60, 560) / m[0], h / m[1]), w = m[0] * s;');
sub('render', 'c.save(); c.beginPath(); c.rect(-128, LY.sh + 14, 256, LY.table - LY.sh - 18); c.clip(); c.translate(0, 17); c.globalAlpha = 0.34; c.beginPath(); trace();', 'c.save(); c.translate(0, 17); c.globalAlpha = 0.34; c.beginPath(); { let on = 0; for (let k = 0; k <= SEG; k++) { const ok = Math.abs(PX[k]) < 118 && PY[k] > LY.sh + 24 && PY[k] < LY.table - 40; if (ok) on ? c.lineTo(PX[k], PY[k]) : c.moveTo(PX[k], PY[k]); on = ok; } }');
sub('render', 'c.save(); rr(c, x - r, y - r + wob, zz - x + r * 2, r * 2, r); c.clip(); c.strokeStyle', 'c.save(); c.strokeStyle');
sub('render', "c.transform(1, 0, sw, 1, 0, 0);", 'c.transform(1, 0, sw, 1, 0, 0);');
// ---- 省性能：面的分段少一点、粗面的颗粒少一点、节奏条不用裁剪（音符在两头缩小进出）
sub('render', 'const SEG = 60, PX = new Float32Array(SEG + 1), PY = new Float32Array(SEG + 1), NX = new Float32Array(SEG + 1), NY = new Float32Array(SEG + 1);', 'const PX = new Float32Array(61), PY = new Float32Array(61), NX = new Float32Array(61), NY = new Float32Array(61); let SEG = 46;'); sub('render', 'function noodles() {', 'function noodles() {\n  SEG = Q.seg;'); sub('render', '&& n > 16 ? 3 : 1;', '&& n > 16 ? 3 : n > 16 ? Q.gap : 1;'); sub('render', 'm = Math.round(150 / Math.sqrt(n))', 'm = Math.round(64 / Math.sqrt(n))');
sub('render', 'c.save(); rr(c, l + 3, y - 31, w - 6, 62, 17); c.clip();', 'c.save(); const L0 = l + 7, R0 = w / 2 - 7;');
sub('render', "const x = mine ? ln : a, dead = e.done && !mine, near = clamp(1 - Math.abs(a - ln) / 90), r = (e.small ? 15.5 : R) * (1 + near * 0.08), face = r / 19.5;", "const x1 = mine ? ln : a, dead = e.done && !mine, near = clamp(1 - Math.abs(a - ln) / 90), r8 = (e.small ? 15.5 : R) * (1 + near * 0.08), fit = e.end ? clamp(Math.min(R0 - x1, Math.max(x1, z) - L0) / r8 / 2 + 0.3) : clamp(Math.min(x1 - L0, R0 - x1) / r8); if (fit < 0.08 || (e.end && (x1 > R0 - 4 || Math.max(x1, z) < L0 + 4))) continue; const r = r8 * fit, x = e.end ? clamp(x1, L0 + r, R0 - r) : x1, face = r / 19.5;");
sub('render', 'const zz = Math.max(x, z), wob', 'const zz = Math.min(Math.max(x, z), R0 - r), wob'); sub('render', 'if (!dead) { rr(c, zz - 3, y - 13 + wob, 8, 26, 4);', 'if (!dead && z <= R0 - r) { rr(c, zz - 3, y - 13 + wob, 8, 26, 4);'); sub('render', 'const g = 25 + beat * 3;', 'const g = (25 + beat * 3) * fit;');
sub('render', 'else if (TEACH[e.bar] && !dead && !mine)', 'else if (TEACH[e.bar] && !dead && !mine && fit > 0.9)');
line('render', 'let grainCv = null;', 'const grain = () => {};');
sub('render', "c.drawImage(IMG[mr], -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);", "plateDraw(mr, -m[0] * s / 2 + px, oy + py, m[0] * s, m[1] * s);");
sub('render', 'c.drawImage(i, -m[0] * (o.ax ?? 0.5), -m[1] * (o.ay ?? 0.5));', 'c.drawImage(i, -m[0] * (o.ax ?? 0.5), -m[1] * (o.ay ?? 0.5), m[0], m[1]);'); // 图片文件缩小过，按原来的尺寸画
sub('render', 'c.drawImage(IMG.fist, -P[0], -P[1]);', 'c.drawImage(IMG.fist, -P[0], -P[1], META.fist[0], META.fist[1]);'); sub('draw', 'c.drawImage(IMG[k], -A[0], -A[1]);', 'c.drawImage(IMG[k], -A[0], -A[1], META[k][0], META[k][1]);');
sub('game', 'const DT = 1 / 240;', 'let DT = 1 / 240;');
sub('render', 'cy = LY.hand;\n', 'cy = LY.hand + TOPU;\n'); sub('render', '(cy * (1 - z) + Math.cos(time * 83) * sh * 0.8', '(TOPU * z + cy * (1 - z) + Math.cos(time * 83) * sh * 0.8');
sub('render', "c.setTransform(k, 0, 0, k, cvs.width / 2, 0); if (state === 'play' || state === 'out') { lane(b); pips(); laneTop(); hud(b); }", "c.setTransform(k, 0, 0, k, cvs.width / 2, OYP); if (state === 'play' || state === 'out') { if (mode === 'detail') { lane(b); pips(); laneTop(); } hud(b); if (mode === 'feed') { feedTop(); for (const q of btns) feedButton(q); } } if (state === 'wait' && performance.now() - waitT > 350) txt(c, '师傅正在和面…', 0, HU - 60, 30, CREAM, { w: 7 });");
sub('render', 'py = Math.min(HU - 17, LY.lane + 80);', "py = mode === 'feed' ? LY.table + 142 : Math.min(HU - 17, LY.lane + 80);");
sub('render', "let tip = ''; if (b < 4)", "let tip = ''; if (mode === 'feed') tip = feedTip; else if (b < 4)");
sub('render', "  if (state === 'title') muteBtn();\n", ''); sub('render', 'for (const b of btns) button(b); c.restore(); muteBtn();', 'for (const b of btns) button(b); c.restore();');
line('render', 'const mute = () =>', ''); line('render', 'function muteBtn()', '');
sub('render', "c.setTransform(k, 0, 0, k, cvs.width / 2, 0); const n = wide ? 12 : 6,", "c.setTransform(k, 0, 0, k, cvs.width / 2, 0); const HU = FHU, n = wide ? 12 : 6,");
sub('render', "c.setTransform(k, 0, 0, k, cvs.width / 2, 0);\n  c.fillStyle = win ? RED : low ? '#0a4347' : OCHRE; c.fillRect(-WU, 0, WU * 2, HU);", "c.setTransform(k, 0, 0, k, cvs.width / 2, OYP);\n  c.fillStyle = win ? RED : low ? '#0a4347' : OCHRE; c.fillRect(-WU, -TOPU - 2, WU * 2, FHU + 4);");
sub('render', 'if (AC && fake === null) bell', 'if (clockAC) bell'); sub('render', 'if (AC && fake === null) setTimeout', 'if (clockAC) setTimeout');
src.render = src.render.slice(0, src.render.indexOf('/* ---------- 输入和主循环 ---------- */'));
sub('fx', 'c.fillRect(-WU, -80, WU * 2, HU + 160);', 'c.fillRect(-WU, -TOPU - 80, WU * 2, FHU + 160);', 3);
src.game = src.game.replace(/^\};$/m, '};\nObject.assign(CFG.vol, { all: 0.55, slap: 0.6, crack: 0.42, boom: 0.5, final: 0.6, hit: 0.42, tap: 0.46, gong: 0.26, cheer: 0.26, shout: 0.75 }); // 抖音不许用压缩器，重的几下收一收，免得爆音'); if (!src.game.includes('不许用压缩器')) throw new Error('音量没配上');
const body = [src.meta, src.draw, src.noodle, rd(join(here, 'src-audio.js')), rd(join(here, 'src-perf.js')), src.game, src.fx, src.moves, src.heat, src.render, rd(join(here, 'src-tail.js'))].join('\n');
const core = `// 由 抖音燃曲版制作/build.mjs 从 成品版-燃曲版 生成，不要手改\nimport { dropLayers, layered } from './clip-layer.js';\nimport { SPRITE } from './audio/sfx-map.js';\nlet one = null;\nexport const getGame = (ENV) => one || (one = createGame(ENV));\nfunction createGame(ENV) {\n${body}\n}\n`;
const bad = core.match(/\b(localStorage|matchMedia|innerWidth|devicePixelRatio|getElementById|IMGDATA|window\.__\w*|keydown|createOscillator|createBiquadFilter|createDynamicsCompressor|createStereoPanner|createPattern|createImageData)\b|\bfake\b/); if (bad) throw new Error('还有网页专用代码：' + bad[0] + ' … ' + core.slice(Math.max(0, bad.index - 80), bad.index + 60));
const keep = join(out, '.douyin-interact-bridge-cli'); for (const d of ['img', 'audio', 'fonts', 'scenes']) rmSync(join(out, d), { recursive: true, force: true }); mkdirSync(join(out, 'fonts'), { recursive: true });
cpSync(join(here, 'src'), out, { recursive: true }); cpSync(join(here, 'assets'), out, { recursive: true }); writeFileSync(join(out, 'core.js'), core); cpSync(join(here, '../成品版制作源/字体/OFL-MaShan.txt'), join(out, 'fonts/OFL.txt'));
const used = core + rd(join(here, 'src/main.js')) + rd(join(here, 'src/scenes/feed.js')) + rd(join(here, 'src/scenes/detail.js')), chars = [...new Set([...used.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')])].filter((q) => q > ' ').join(''), list = join(here, 'chars.tmp'); writeFileSync(list, chars + ' 0123456789');
execFileSync('python', ['-m', 'fontTools.subset', join(here, '../成品版制作源/字体/MaShan.ttf'), '--text-file=' + list, '--output-file=' + join(out, 'fonts/mian.ttf'), '--no-hinting'], { stdio: 'inherit' }); rmSync(list);
if (!existsSync(join(keep, 'state.json'))) { mkdirSync(keep, { recursive: true }); const s = JSON.parse(rd(join(here, '../抖音版/.douyin-interact-bridge-cli/state.json'))); writeFileSync(join(keep, 'state.json'), JSON.stringify({ task_id: s.task_id, app_id: s.app_id }, null, 1)); } // 沿用同一个未投稿草稿
console.log('生成好了：', out);
