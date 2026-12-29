# 量师傅喊声有没有播、比同时的其他声音大多少：python voice.py <游戏目录>
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1])); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""async()=>{const wait=(m)=>new Promise(r=>setTimeout(r,m));while(__t.s.state==='load')await wait(50);await audioInit();const log=[],op=play;play=(k,t,...a)=>{if(VOX.has(k))log.push({k,t,len:BUF[k]&&BUF[k].duration});return op(k,t,...a)};await start();
const mk2=(n)=>{const a=AC.createAnalyser();a.fftSize=2048;const h=AC.createBiquadFilter(),l=AC.createBiquadFilter();h.type='highpass';h.frequency.value=300;l.type='lowpass';l.frequency.value=4000;n.connect(h);h.connect(l);l.connect(a);return a},A={v:mk2(voxG),m:mk2(typeof talkG!=='undefined'&&talkG?talkG:musG),s:mk2(sfxG)},b=new Float32Array(2048),S=[];let held=null,end=0;
await new Promise(res=>{const f=(n)=>{const s=__t.s,o={t:AC.currentTime};for(const k in A){A[k].getFloatTimeDomainData(b);let q=0;for(const v of b)q+=v*v;o[k]=q/2048}S.push(o);if(s.state==='play'){if(held&&s.T>=held.end-0.01){__t.release();held=null}for(const e of s.evs)if(!e.done&&!held&&s.T>=e.t-0.008&&s.T-e.t<0.12){__t.press();if(e.end)held=e;else __t.release();break}}if(s.state==='result'&&!end)end=n;if(end&&n-end>3500)return res();requestAnimationFrame(f)};requestAnimationFrame(f)});
const db=(x)=>+(10*Math.log10(x+1e-9)).toFixed(1);return log.map(l=>{const w=S.filter(o=>o.t>l.t&&o.t<l.t+Math.min(l.len||1,.42)),av=k=>w.reduce((a,o)=>a+o[k],0)/Math.max(1,w.length);return{词:l.k,秒:+(l.t-t0).toFixed(2),人声:db(av('v')),音乐:db(av('m')),音效:db(av('s')),人声比其他高:+(db(av('v'))-db(av('m')+av('s'))).toFixed(1)}})}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--autoplay-policy=no-user-gesture-required','--mute-audio']); t=b.new_page(viewport={'width':390,'height':844}); t.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    for r in t.evaluate(JS): print(r)
    b.close()
