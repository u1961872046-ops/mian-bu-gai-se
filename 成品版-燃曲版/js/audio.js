// 声音：配乐两轨、音效、节拍钟
let AC = null, master, musG, leadG, sfxG, bedEQ, voxG, talkG, muted = false;
const BUF = {}; let audioReady = null;
const b64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function audioInit() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -3; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.1; comp.knee.value = 3; /* 只防爆音，不压起伏：段落的轻重都做在配乐里 */
    const G = (v, to) => { const g = AC.createGain(); g.gain.value = v; g.connect(to); return g; };
    master = G(muted ? 0 : CFG.vol.all, AC.destination); comp.connect(master); talkG = G(1, comp); musG = G(CFG.vol.music, talkG); leadG = G(1, musG); sfxG = G(1, comp); voxG = G(1, comp); bedEQ = AC.createBiquadFilter(); bedEQ.type = 'peaking'; bedEQ.frequency.value = 2700; bedEQ.Q.value = 0.6; bedEQ.gain.value = 0; bedEQ.connect(musG);
    const one = (k, s) => new Promise((r) => AC.decodeAudioData(b64(s), (b) => { BUF[k] = b; r(); }, r));
    audioReady = Promise.all([...Object.keys(SFX).map((k) => one(k, SFX[k])), ...Object.keys(MUSIC).map((k) => one(k, MUSIC[k]))]).then(() => { for (const k of ['bed', 'lead', 'loop']) if (BUF[k]) MARK[k] = mark(BUF[k]); });
  }
  if (AC.state !== 'running') AC.resume();
  return audioReady;
}
function dip() { if (!AC || fake !== null) return; const g = bedEQ.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(-8, t, 0.004); g.setTargetAtTime(0, t + 0.07, 0.05); } // 按准的一瞬间，伴奏让出清脆的频段
function sfxCurve(t0, spb) { const g = sfxG.gain, C = CFG.vol.sfx; g.cancelScheduledValues(0); g.setValueAtTime(C[0], AC.currentTime); g.setValueAtTime(C[1], t0 + 60.5 * spb); g.setValueAtTime(C[2], t0 + 67.8 * spb); } // 音效跟着段落走：蓄力收、高潮放
const MARK = {}; // 每轨音乐真正的开头在第几秒：压缩格式各浏览器会多出一点空白，靠开头的对时标记扣掉
function mark(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 0.4 | 0); let m = 0, i0 = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; } } for (let i = 0; i < n; i++) if (Math.abs(d[i]) > m * 0.5) { i0 = i; break; } return i0 / b.sampleRate + 0.2; }
let loopSrc = null; function loopOn(on) { // 结局页的循环小曲
  if (!AC || fake !== null) return; const t = AC.currentTime; if (loopSrc) { loopSrc.g.gain.setTargetAtTime(0, t, 0.12); loopSrc.s.stop(t + 0.8); loopSrc = null; } if (!on || !BUF.loop) return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF.loop; s.loop = true; s.loopStart = MARK.loop; s.loopEnd = MARK.loop + 32 * 60 / CFG.bpm; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(CFG.vol.loop, t + 0.5); s.connect(g); g.connect(voxG); s.start(t, MARK.loop); loopSrc = { s, g };
}
function twang(t) { if (!AC || fake !== null) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(190, t + 0.09); o.frequency.setValueAtTime(260, t + 0.1); o.frequency.exponentialRampToValueAtTime(120, t + 0.22); g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.24); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 0.25); } // 弦绷断的一弹
let hiss = null; function suck(t0, t1) { if (!AC || fake !== null || t1 - t0 < 0.08) return; if (!hiss) { hiss = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = hiss; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(320, t0); f.frequency.exponentialRampToValueAtTime(3400, t1); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(CFG.vol.suck, t1 - 0.02); g.gain.linearRampToValueAtTime(0, t1); s.connect(f); f.connect(g); g.connect(sfxG); s.start(t0); s.stop(t1 + 0.02); } // 扬起来那一下的抽气声
let songSrc = [];
function songPlay(t) { songStop(); loopOn(0); for (const [k, g] of [['bed', bedEQ], ['lead', leadG]]) { if (!BUF[k]) continue; const s = AC.createBufferSource(); s.buffer = BUF[k]; s.connect(g); s.start(t, MARK[k]); songSrc.push(s); } leadG.gain.cancelScheduledValues(0); leadG.gain.setValueAtTime(1, AC.currentTime); musG.gain.cancelScheduledValues(0); musG.gain.setValueAtTime(CFG.vol.music, AC.currentTime); }
function songStop() { for (const s of songSrc) try { s.stop(); } catch {} songSrc = []; }
function leadOn(on, t) { if (!AC || fake !== null) return; leadG.gain.setTargetAtTime(on ? 1 : 0.0001, t ?? AC.currentTime, on ? 0.012 : 0.05); } // 按对主旋律才在，按错就缺一块
function duck(t, v = 0.35, d = 0.32) { if (!AC || fake !== null) return; const g = musG.gain, m = CFG.vol.music; g.cancelScheduledValues(t); g.setValueAtTime(m, t - 0.001); g.linearRampToValueAtTime(m * v, t + 0.012); g.linearRampToValueAtTime(m, t + d); }
const VOX = new Set(['start', 'serve', 'full']);
// 放一个音效。rate 高低快慢，v 响度，to 是放的过程中滑到多快
function play(k, t, rate = 1, v = 1, to = 0, d = 1, pan = 0) {
  const b = AC && fake === null && BUF[k]; if (!b) return { stop() {} };
  const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = v * (CFG.vol[k.replace(/\d/, '')] ?? 1); s.buffer = b; s.playbackRate.setValueAtTime(rate, t); if (to) s.playbackRate.linearRampToValueAtTime(to, t + d); s.connect(g);
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(sfxG); } else g.connect(VOX.has(k) ? voxG : sfxG); s.start(t);
  return { stop(q) { g.gain.setTargetAtTime(0, q, 0.015); s.stop(q + 0.1); } };
}
function bell(t, notes, v) { if (!AC || fake !== null) return; notes.forEach((m, i) => [1, 2.76].forEach((h, j) => { const o = AC.createOscillator(), g = AC.createGain(), a = t + i * 0.05; o.type = 'sine'; o.frequency.value = 440 * 2 ** ((m - 69) / 12) * h; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v * (j ? 0.22 : 1), a + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, a + (j ? 0.25 : 0.7)); o.connect(g); g.connect(sfxG); o.start(a); o.stop(a + 0.75); })); }
function tick(t) { if (!AC || fake !== null) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(500, t + 0.03); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.05); o.connect(g); g.connect(sfxG); o.start(t); o.stop(t + 0.06); }
const kid = (t, m, v = 1) => play('kid', t, 2 ** ((m - 80.2) / 12), v); // 小脸唱一个音：同一声“呀”变调
let shoutT = -99; function shout(k, t, gap = 5) { if (t - shoutT < gap) return; shoutT = t; play(k, t, 1, CFG.vol.shout); if (AC && fake === null && BUF[k]) { const g = talkG.gain, e = t + Math.min(1.1, BUF[k].duration * 0.85); g.setTargetAtTime(0.42, Math.max(0, t - 0.03), 0.02); g.setTargetAtTime(1, e, 0.08); } } // 喊的时候音乐让开
// 钟：音频时间一格一格跳，中间用系统时间补平
let av = -1, ap = 0, lastT = 0, fake = null;
function now() { if (fake !== null) return fake; if (!AC) return 0; const p = performance.now() / 1000; if (AC.currentTime !== av) { av = AC.currentTime; ap = p; } lastT = Math.max(lastT, AC.state === 'running' ? av + Math.min(0.05, p - ap) : av); return lastT; }
const lag = () => fake !== null ? 0 : Math.min(0.3, AC && AC.outputLatency || 0.04);
