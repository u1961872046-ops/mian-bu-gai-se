// 声音（抖音版）：只播放包内 MP3。音效是一个文件切成很多段，配乐两轨。没有声音或播不出来时，用系统时间照常玩
let AC = null, master, musG, leadG, sfxG, voxG, talkG, dipG, muted = false, clockAC = false, sfxReady = null, songReady = null, loopReady = null, shift = 0, pOff = 0, pAt = null;
const BUF = {}, MARK = { bed: 0.25, lead: 0.25, loop: 0.25 }, has = (k) => !!SPRITE[k] && !!BUF.sfx, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sv = (p, v, t) => { try { p.setValueAtTime(v, t); } catch (e) { p.value = v; } }, st_ = (p, v, t, c) => { try { p.setTargetAtTime(v, t, c); } catch (e) { p.value = v; } }, sl = (p, v, t) => { try { p.linearRampToValueAtTime(v, t); } catch (e) { p.value = v; } }, cx = (p, t) => { try { p.cancelScheduledValues(t); } catch (e) { /* 旧机型没有就算了 */ } };
async function pull(k) { // 解码器会在开头多塞几十毫秒，靠 0.05 秒处的对时标记量出来扣掉
  try {
    const r = await fetch('audio/' + k + '.mp3'), a = await r.arrayBuffer(), b = await new Promise((ok, no) => { const p = AC.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); }); let d = 0;
    try { const c = b.getChannelData(0), n = Math.min(c.length, b.sampleRate * 0.2 | 0); for (let i = 0; i < n; i++) if (Math.abs(c[i]) > 0.3) { d = clamp(i / b.sampleRate - 0.05, -0.05, 0.1); break; } } catch (e) { console.warn('[声音] 量不出对时标记', e); }
    if (k === 'sfx') shift = d; else MARK[k] = 0.25 + d; BUF[k] = b;
  } catch (e) { console.warn('[声音] 读取失败：' + k, e); }
}
function audioInit(full) {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return Promise.resolve(); AC = new C();
    const G = (v, to) => { const g = AC.createGain(); g.gain.value = v; g.connect(to); return g; };
    master = G(CFG.vol.all, AC.destination); talkG = G(1, master); musG = G(CFG.vol.music, talkG); dipG = G(1, musG); leadG = G(1, musG); sfxG = G(1, master); voxG = G(1, master);
  }
  if (!sfxReady) sfxReady = pull('sfx'); if (full && !songReady) songReady = Promise.all([pull('bed'), pull('lead'), loopReady || (loopReady = pull('loop'))]);
  return Promise.all([sfxReady, full ? songReady : null]);
}
const running = () => AC && (AC.state === undefined || AC.state === 'running');
function wake() { if (AC && !running() && AC.resume) Promise.resolve(AC.resume()).catch(() => {}); }
async function openAudio(full) { // 玩家点了之后才调用：等素材、确认声音的钟真的在走，再用它计时
  const p = audioInit(full); wake(); await Promise.race([p, wait(full ? 8000 : 2500)]); if (!AC) return; const a = AC.currentTime; for (let i = 0; i < 60 && AC.currentTime === a; i++) { if (i % 10 === 0) wake(); await wait(50); } // 有的手机声音设备要一两秒才醒
  const ok = AC.currentTime !== a && !!BUF.sfx && (!full || !!BUF.bed); if (ok !== clockAC) { clockAC = ok; lastT = 0; av = -1; }
}
function dip() { if (!clockAC) return; const g = dipG.gain, t = AC.currentTime; cx(g, t); st_(g, 0.74, t, 0.004); st_(g, 1, t + 0.07, 0.05); } // 按准的一瞬间，伴奏让一让
function sfxCurve(t0, spb) { if (!clockAC) return; const g = sfxG.gain, C = CFG.vol.sfx; cx(g, 0); sv(g, C[0], AC.currentTime); sv(g, C[1], t0 + 60.5 * spb); sv(g, C[2], t0 + 67.8 * spb); } // 音效跟着段落走：蓄力收、高潮放
let loopSrc = null; function loopOn(on, vol = CFG.vol.loop) { // 结局页和推荐流的循环小曲
  if (!AC) return; const t = AC.currentTime; if (loopSrc) { st_(loopSrc.g.gain, 0, t, 0.12); loopSrc.s.stop(t + 0.8); loopSrc = null; } if (!on || !BUF.loop || !clockAC) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF.loop; s.loop = true; s.loopStart = MARK.loop; s.loopEnd = MARK.loop + 32 * 60 / CFG.bpm; g.gain.value = vol; sv(g.gain, 0.0001, t); sl(g.gain, vol, t + 0.4); s.connect(g); g.connect(voxG); s.start(t, MARK.loop); loopSrc = { s, g, t };
}
async function feedMusic() { // 推荐流一露面就试着放；被拦下就等玩家点一下再试
  audioInit(0); if (!AC) return; await (loopReady || (loopReady = pull('loop'))); if (mode !== 'feed' || loopSrc) return; await openAudio(0); if (mode === 'feed' && clockAC && !loopSrc && pAt === null) loopOn(1, 0.95);
}
const musicBeat = () => loopSrc && clockAC ? (now() - lag() - loopSrc.t) / (60 / CFG.bpm) : -1; // 小曲放到第几拍，没在放是 -1
let songSrc = [];
function songPlay(t) { songStop(); loopOn(0); if (!clockAC) return; for (const [k, g] of [['bed', dipG], ['lead', leadG]]) { if (!BUF[k]) continue; const s = AC.createBufferSource(); s.buffer = BUF[k]; s.connect(g); s.start(t, MARK[k]); songSrc.push(s); } const n = AC.currentTime; for (const [g, v] of [[leadG, 1], [musG, CFG.vol.music], [talkG, 1], [dipG, 1]]) { cx(g.gain, 0); sv(g.gain, v, n); } }
function songStop() { for (const s of songSrc) try { s.stop(); } catch (e) { /* 已经停了 */ } songSrc = []; }
function leadOn(on, t) { if (!clockAC) return; st_(leadG.gain, on ? 1 : 0.0001, t ?? AC.currentTime, on ? 0.012 : 0.05); } // 按对主旋律才在，按错就缺一块
function duck(t, v = 0.35, d = 0.32) { if (!clockAC) return; const g = musG.gain, m = CFG.vol.music; cx(g, t); sv(g, m, t); sl(g, m * v, t + 0.012); sl(g, m, t + d); }
const VOX = new Set(['start', 'serve', 'full']);
// 放一个音效。rate 高低快慢，v 响度，to 是放的过程中滑到多快
function play(k, t, rate = 1, v = 1, to = 0, d = 1) {
  const m = SPRITE[k]; if (!clockAC || !m || !BUF.sfx) return { stop() {} };
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = v * (CFG.vol[k.replace(/\d/, '')] ?? 1); s.buffer = BUF.sfx; sv(s.playbackRate, rate, t); if (to) sl(s.playbackRate, to, t + d); s.connect(g); g.connect(VOX.has(k) ? voxG : sfxG); s.onended = () => { s.disconnect(); g.disconnect(); }; s.start(Math.max(t, AC.currentTime), m[0] + shift, m[1]);
  return { stop(q) { st_(g.gain, 0, q, 0.015); try { s.stop(q + 0.1); } catch (e) { /* 已经停了 */ } } };
}
const twang = (t) => play('twang', t), tick = (t) => play('tick', t), suck = (t0, t1) => { if (t1 - t0 > 0.08) play('suck', Math.max(t0, t1 - 0.49), 1, 1); }; // 声音文件里已经带好了响度变化
const bell = (t, notes, v) => notes.forEach((m, i) => play('bell', t + i * 0.05, 2 ** ((m - 84) / 12), v / 0.8));
const kid = (t, m, v = 1) => play('kid', t, 2 ** ((m - 80.2) / 12), v); // 小脸唱一个音：同一声“呀”变调
let shoutT = -99; function shout(k, t) { shoutT = t; play(k, t, 1, CFG.vol.shout); if (clockAC && SPRITE[k]) { const g = talkG.gain, e = t + Math.min(1.1, SPRITE[k][1] * 0.85); st_(g, 0.42, Math.max(0, t - 0.03), 0.02); st_(g, 1, e, 0.08); } } // 喊的时候音乐让开
// 钟：音频时间一格一格跳，中间用系统时间补平；没有声音时直接用系统时间
let av = -1, ap = 0, lastT = 0;
function now() { if (!clockAC) return (pAt ?? performance.now()) / 1000 - pOff; const p = performance.now() / 1000; if (AC.currentTime !== av) { av = AC.currentTime; ap = p; } lastT = Math.max(lastT, running() ? av + Math.min(0.05, p - ap) : av); return lastT; }
const lag = () => clockAC ? Math.min(0.3, AC.outputLatency || 0.04) : 0;
function holdClock() { if (pAt === null) pAt = performance.now(); if (AC && AC.suspend) Promise.resolve(AC.suspend()).catch(() => {}); return !clockAC || !!AC.suspend; }
function freeClock() { if (pAt !== null) { pOff += (performance.now() - pAt) / 1000; pAt = null; } wake(); }
