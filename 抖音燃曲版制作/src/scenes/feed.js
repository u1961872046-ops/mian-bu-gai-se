// 推荐流：只认独立单击。刚刷到时师傅自己演示一遍（无声、不震动），玩家一点就接手：点一下翻一倍，10 下拉满 1024 根。不看快慢，不计连击
import { getGame } from '../core.js';
let game = null, press = null, app = null, sounding = false, count = 0; // count 是玩家自己拉到第几下，从详情页回来接着拉
let demo = true, wait = 0, loops = 0, queued = false;
const REST = [0.22, 0.18, 0.14, 0.12, 0.1, 0.08, 0.06, 0.06, 0.14]; // 演示时每砸一下歇多久，越来越快
function words() {
  if (demo) game.setFeed('一根面拉成 1024 根！', game.N >= 1024 ? '换你来！' : '', '换我来');
  else if (game.N >= 1024) game.setFeed('拉满了！', '进详情，跟着节奏拉', '再来一碗');
  else game.setFeed(count ? `还差 ${10 - count} 下到 1024` : '一根面拉成 1024 根！', count ? '' : '点一下，面翻一倍', '拉一下');
}
function startDemo() { demo = true; queued = false; count = 0; game.toss(); wait = 0.25; words(); }
function pull() { game.fold(0.5); const s = game.sound, t = s.now(); s.play('tick', t); s.play('squeak', t, 0.8, 1.2); }
export function createScene() {
  return {
    get quiet() { return demo; },
    mount(a) { app = a; game = getGame(app.env); game.setMode('feed'); if (count) { demo = false; game.toss(); game.setN(2 ** count); words(); } else { loops = 0; startDemo(); } },
    unmount() { press = null; queued = false; },
    cancelPress() { press = null; },
    onLayout() { game.resize(); words(); }, onRestore() { game.restore(); },
    onSlam(n) { // 面砸到案板上的那一下
      if (demo) { const k = Math.log2(n); wait = n >= 1024 ? 2.3 : REST[k - 1]; words(); return; }
      count = Math.log2(n);
      const s = game.sound, t = s.now(), k = count; s.play('slap', t, 0.95); s.play('crack', t, 0.8 + k * 0.03); s.play('boom', t, 1.06 - k * 0.022, 0.8 + k * 0.03); s.bell(t + 0.03, [75, 82, 87], 0.1); if (n >= 8) s.play('squeak', t + 0.05, 0.95); if (n >= 32) s.play('cheer', t + 0.05, 1.12, 0.3 + k * 0.05);
      if (n >= 1024) { s.play('final', t); s.shout('full', t + 0.9); } words();
    },
    onPointer(type, x, y, e) {
      if (type === 'pointerdown') { press = { id: e.pointerId, x, y, t: e.timeStamp }; return; }
      if (!press || e.pointerId !== press.id) return;
      if (type === 'pointermove') { if (Math.hypot(x - press.x, y - press.y) > 22) press = null; return; } // 滑动留给抖音翻页
      if (type === 'pointerup' && e.timeStamp - press.t < 750 && app.inside(press.x, press.y)) this.tap();
      press = null;
    },
    tap() {
      if (!sounding) { sounding = true; game.openAudio(0); } else game.wake();
      if (demo) { demo = false; count = 0; game.toss(); words(); pull(); return; } // 接手：从一根开始，这一下就算数
      if (game.busy) { queued = !game.full; return; } // 师傅还没砸完：先记下这一下，砸完马上接
      if (game.full) { count = 0; game.toss(); words(); return; } pull();
    },
    pause() {}, resume() {},
    step(dt) {
      game.step(dt); if (game.busy) return;
      if (!demo) { if (queued) { queued = false; if (!game.full) pull(); } return; }
      wait -= dt; if (wait > 0) return;
      if (game.full) { loops++; game.toss(); wait = loops < 3 ? 2.6 : 1e9; words(); } else game.fold(0.62); // 演示三遍还没人点，就安静等着
    },
    render() { game.render(); },
  };
}
