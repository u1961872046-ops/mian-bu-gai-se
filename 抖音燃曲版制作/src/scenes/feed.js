// 推荐流：只认独立单击。刚刷到时师傅自己演示一遍（只有背景音乐，不出音效、不震动），每一砸落在鼓点上。
// 点师傅就接手：点一下翻一倍，10 下拉满 1024 根，不看快慢，不计连击。红按钮是唯一的主入口，只负责进详情页
import { getGame } from '../core.js';
let game = null, press = null, app = null, count = 0; // count 是玩家自己拉到第几下，从详情页回来接着拉
let demo = true, wait = 0, loops = 0, queued = false, entering = false;
const ENTRY = '跟着节奏拉';
function words() {
  const full = game.N >= 1024;
  if (demo) game.setFeed('一根面拉成 1024 根！', '点师傅，你来拉', ENTRY);
  else if (full) game.setFeed('拉满了！', '点师傅，再来一碗', ENTRY);
  else game.setFeed(count ? `还差 ${10 - count} 下到 1024` : '一根面拉成 1024 根！', '点一下，面翻一倍', ENTRY);
}
function startDemo() { demo = true; queued = false; count = 0; game.toss(); wait = 0.2; words(); }
function pull() { game.fold(0.5); const s = game.sound, t = s.now(); s.play('tick', t); s.play('squeak', t, 0.8, 1.2); }
async function enter() { if (entering) return; entering = true; try { await app.enterDetail(); } finally { setTimeout(() => { entering = false; }, 800); } } // 请求中不重复提交，失败后还能再点
export function createScene() {
  return {
    get quiet() { return demo; },
    mount(a) { app = a; entering = false; game = getGame(app.env); game.setMode('feed'); if (count) { demo = false; game.toss(); game.setN(2 ** count); words(); } else { loops = 0; startDemo(); } game.music(); },
    unmount() { press = null; queued = false; game.stopMusic(); },
    cancelPress() { if (press && press.q) press.q.down = 0; press = null; },
    onLayout() { game.resize(); words(); }, onRestore() { game.restore(); },
    onSlam(n) { // 面砸到案板上的那一下
      if (demo) { wait = n >= 1024 ? 2.4 : 0; words(); return; }
      count = Math.log2(n);
      const s = game.sound, t = s.now(), k = count; s.play('slap', t, 0.95); s.play('crack', t, 0.8 + k * 0.03); s.play('boom', t, 1.06 - k * 0.022, 0.8 + k * 0.03); s.bell(t + 0.03, [75, 82, 87], 0.1); if (n >= 8) s.play('squeak', t + 0.05, 0.95); if (n >= 32) s.play('cheer', t + 0.05, 1.12, 0.3 + k * 0.05);
      if (n >= 1024) { s.play('final', t); s.shout('full', t + 0.9); } words();
    },
    onPointer(type, x, y, e) {
      if (type === 'pointerdown') { if (!app.inside(x, y)) return; const q = game.hitBtn(...game.at(x, y)); if (q) q.down = 1; press = { id: e.pointerId, x, y, q, t: e.timeStamp }; return; }
      if (!press || e.pointerId !== press.id) return;
      if (type === 'pointermove') { if (Math.hypot(x - press.x, y - press.y) > 22) this.cancelPress(); return; } // 滑动留给抖音翻页
      const p = press; this.cancelPress(); if (type !== 'pointerup' || e.timeStamp - p.t >= 750) return;
      game.wake(); game.music(); if (p.q) enter(); else this.tap();
    },
    tap() {
      if (demo) { demo = false; count = 0; game.toss(); words(); pull(); return; } // 接手：从一根开始，这一下就算数
      if (game.busy) { queued = !game.full; return; } // 师傅还没砸完：先记下这一下，砸完马上接
      if (game.full) { count = 0; game.toss(); words(); return; } pull();
    },
    pause() { if (!game.holdClock()) game.stopMusic(); }, resume() { game.freeClock(); game.music(); },
    step(dt) {
      game.step(dt); if (game.busy) return;
      if (!demo) { if (queued) { queued = false; if (!game.full) pull(); } return; }
      wait -= dt; if (wait > 0) return;
      if (game.full) { loops++; game.toss(); wait = loops < 3 ? 2.6 : 1e9; words(); return; } // 演示三遍还没人点，就安静等着
      const p = game.phase(); if (p > 0.32 && p < 0.62) game.fold(1 - p); // 正好砸在下一拍上
    },
    render() { game.render(); },
  };
}
