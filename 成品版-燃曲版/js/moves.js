// 师傅的动作：按准时轮着来的四种拉法、砸之前的蓄力、长按越拉越开、高潮跟拍左右晃。只改手、肘、身体的目标位置，判定不受影响
let mv = null, mvN = 0;
function moveHit(e, g) { // 点按：左甩、右甩、上抛、下沉；半拍连按只做左右快甩
  mvN++; const k = e.small ? 'swing' : ['swing', 'swing', 'toss', 'dip'][(mvN - 1) % 4]; mv = { k, s: mvN % 2 ? 1 : -1, t: time, d: e.small ? 0.24 : 0.42, p: (g ? 1 : 0.55) * (fever ? 1.25 : 1) * (e.small ? 0.85 : 1) };
  if (k === 'toss') { bot_.kick(-760 * mv.p); top_.kick(-900 * mv.p); } else if (k === 'dip') { bot_.kick(420 * mv.p); top_.kick(300 * mv.p); }
}
function moveEnv() { if (!mv || state !== 'play') return 0; const q = (time - mv.t) / mv.d; if (q >= 1 || q < 0) return 0; return (q < 0.24 ? 1 - (1 - q / 0.24) ** 3 : 1 - smooth((q - 0.24) / 0.76)) * mv.p; }
// 在原来姿势的基础上加动作。P 是 { lx, rx, ly, ry, el, er, ln, k, d }
function movePose(P, b) {
  const f = b - foldB, B = { tilt: 0, hx: 0, hy: 0, sq: 0, hr: 0 }, fold = state === 'play' && f > -0.86 && f < 0.55 && foldB < 1e8, okFold = fold && (foldOk || foldB >= END * 4);
  if (okFold) {
    if (f < -0.17) { const u = smooth((f + 0.86) / 0.45); B.sq = 1.7 * u; B.hy = -8 * u; if (fever) { P.lx = -lerp(LY.idle, 118, u); P.rx = -P.lx; P.ly = P.ry = lerp(LY.hand, LY.head - 58, u); P.ln = lerp(LY.len, 560, u); P.k = 1500; P.d = 62; P.el = P.er = [lerp(LY.idle + 58, LY.edge + 8, u), lerp(LY.sh + 20, LY.head + 62, u)]; } } // 高潮：举过头顶再砸
    else if (f < 0.22) { B.sq = -2; B.hy = 12; } else { B.sq = 0.8; B.hy = -4; }
  } else if (cur) { // 长按：越拉越开，身子往后仰，手臂越抖越厉害
    const u = smooth((raw() - cur.t) / Math.max(0.1, cur.end - cur.t)), x = lerp(LY.edge * 0.8, LY.edge + 16, u), sh = Math.sin(time * 74) * (0.8 + 3.4 * u) * calm, up = (fever ? 58 : 16) * u; P.lx = -x + sh * 0.5; P.rx = x + sh * 0.5; P.ly += sh - up + 14 * (1 - u); P.ry += -sh - up + 14 * (1 - u); P.ln = x * 2 * 1.085; P.el = P.er = [LY.edge + 28, LY.sh + 8 - up * 0.5];
    B.sq = 0.3 + 1.1 * u; B.hy = -8 * u; B.hr = Math.sin(time * 61) * 0.5 * u * calm;
  } else if (state === 'play' && boomT < 0) {
    if (fever && b > FEVER * 4 + 0.6) { const w = Math.sin(b * Math.PI) * 0.9; B.tilt = w * 0.9; B.hr = w * 0.7; P.lx += w * 13; P.rx += w * 13; P.ly += w * 11; P.ry -= w * 11; } // 高潮：跟着拍子左右晃
    const a = moveEnv(); if (a > 0) {
      if (mv.k === 'swing') { const s = mv.s * a; P.lx += s * 44; P.rx += s * 44; P.ly += s > 0 ? 26 * s : 50 * s; P.ry += s > 0 ? -50 * s : -26 * s; P.el = [P.el[0] - s * 26, P.el[1] + (s > 0 ? 10 * s : 24 * s)]; P.er = [P.er[0] + s * 26, P.er[1] - (s > 0 ? 24 * s : 10 * s)]; B.tilt += s * 1.5; B.hr += s * 1.5; }
      else if (mv.k === 'toss') { P.ly -= 74 * a; P.ry -= 74 * a; P.lx += 12 * a; P.rx -= 12 * a; P.el = P.er = [P.el[0] + 6 * a, P.el[1] - 30 * a]; B.sq = 1.4 * a; B.hy = -10 * a; }
      else { P.ly += 58 * a; P.ry += 58 * a; P.lx -= 20 * a; P.rx += 20 * a; P.el = P.er = [P.el[0] + 12 * a, P.el[1] + 36 * a]; B.sq = -1.6 * a; B.hy = 10 * a; }
      P.k = 1700; P.d = 62;
    }
  } else if (boomT > 0) { B.sq = 0.9; B.hy = -4 + Math.sin(time * 9) * 6; B.tilt = Math.sin(time * 4.5) * 0.7; }
  for (const k in B) body[k].t = B[k] * (k === 'tilt' || k === 'hr' ? calm : 1); return P;
}
const rise = (y) => -body.sq.v * 0.035 * (HU + 40 - y); // 身体压扁或拉长时，这个高度的东西跟着挪多少
const sway = () => body.tilt.v * 0.05 * (HU + 40 - LY.sh); // 身体歪的时候，肩膀和头一起挪多少
