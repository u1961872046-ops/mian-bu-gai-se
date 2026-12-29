# 录一局带声音的视频：python rec.py <游戏目录> <输出.webm>
# 真实时间跑一整局：量帧间隔、报错、声音总线的峰值和各段响度
import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf8'); root=sys.argv[1]
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""async()=>{const wait=(m)=>new Promise(r=>setTimeout(r,m));while(__t.s.state==='load')await wait(50);await __t.start();const ac=__t.ac(),an=ac.createAnalyser();an.fftSize=2048;__t.comp().connect(an);const ds=ac.createMediaStreamDestination();__t.comp().connect(ds);const ms=document.getElementById('c').captureStream(60);ds.stream.getAudioTracks().forEach(t=>ms.addTrack(t));const mr=new MediaRecorder(ms,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:9e6,audioBitsPerSecond:256000}),ch=[];mr.ondataavailable=e=>ch.push(e.data);mr.start();const buf=new Float32Array(2048),lv={},fr=[];let pk=0,held=null,last=performance.now(),end=0;
await new Promise(res=>{const f=(n)=>{fr.push(n-last);last=n;const s=__t.s;an.getFloatTimeDomainData(buf);let q=0;for(const v of buf){q+=v*v;pk=Math.max(pk,Math.abs(v))}const k=Math.floor(s.bar);if(s.state==='play')(lv[k]=lv[k]||[]).push(q/2048);
if(s.state==='play'){if(held&&s.T>=held.end-0.01){__t.release();held=null}for(const e of s.evs)if(!e.done&&!held&&s.T>=e.t-0.008&&s.T-e.t<0.12){__t.press();if(e.end)held=e;else __t.release();break}}
if(s.state==='result'&&!end)end=n;if(end&&n-end>3500)return res();requestAnimationFrame(f)};requestAnimationFrame(f)});
await new Promise(r=>{mr.onstop=r;mr.stop()});const vid=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(new Blob(ch))});fr.sort((a,b)=>a-b);const s=__t.s,db={};for(const k in lv)db[k]=+(10*Math.log10(lv[k].reduce((a,b)=>a+b)/lv[k].length+1e-9)).toFixed(1);return{vid,N:s.N,good:s.goodN,ok:s.okN,miss:s.miss,cal:s.cal,pk,frames:fr.length,p50:fr[fr.length>>1],p95:fr[fr.length*.95|0],p99:fr[fr.length*.99|0],max:fr[fr.length-1],db}}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--autoplay-policy=no-user-gesture-required','--mute-audio']); t=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1.5); er=[]; t.on('pageerror',lambda e:er.append(str(e)))
    t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); r=t.evaluate(JS); import base64; open(sys.argv[2],'wb').write(base64.b64decode(r.pop('vid'))); print(json.dumps(r),'报错:',er); b.close()
