// 详情页：完整玩法。圆点进圈点一下，长条进圈按住；一局约 47 秒
import { getGame } from '../core.js';
let game = null, id = null, app = null, down = null;
export function createScene() {
  return {
    mount(a) { app = a; game = getGame(app.env); game.setMode('detail'); game.title(); setTimeout(() => game.warm(), 60); },
    unmount() { id = null; down = null; game.release(); game.title(); },
    cancelPress() { id = null; down = null; game.release(); },
    onLayout() { game.resize(); }, onRestore() { game.restore(); }, onSlam() {},
    onPointer(type, x, y, e) {
      if (type === 'pointerdown') {
        if (!app.inside(x, y)) return; game.wake();
        if (game.state === 'play') { if (id === null) { id = e.pointerId; game.press(); } return; } // 每次只认一根手指
        const q = game.hitBtn(...game.at(x, y)); if (q) { q.down = 1; down = { q, id: e.pointerId }; game.audioInit(1); }
      } else if (type !== 'pointermove') {
        if (e.pointerId === id) { id = null; game.release(); }
        if (down && down.id === e.pointerId) { const q = down.q; down = null; q.down = 0; if (type === 'pointerup' && game.hitBtn(...game.at(x, y)) === q) game.start(); }
      }
    },
    pause() { if (!game.holdClock() && game.state === 'play') game.title(); }, resume() { game.freeClock(); },
    step(dt) { game.step(dt); }, render() { game.render(); },
  };
}
