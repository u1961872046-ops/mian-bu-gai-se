# 详情页真实跑一局：python 实跑.py <处理器放慢倍数> <截图.jpg> [noaudio]。自动按准，量帧间隔、峰值、判定、报错
import sys,threading,http.server,functools,json,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
slow=float(sys.argv[1]); out=sys.argv[2]; mute=len(sys.argv)>3; D='D:/create/douyin-card/面不改色/lamian-game/抖音燃曲版'
HTML='''<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id=q></canvas><script type=module>
const N=AudioNode.prototype,cn=N.connect;N.connect=function(d,...a){if(d instanceof AudioDestinationNode){const an=d.context.createAnalyser();an.fftSize=2048;cn.call(this,an);window.AN=an}return cn.call(this,d,...a)};if(%s)window.AudioContext=window.webkitAudioContext=undefined;
const {getGame}=await import('./core.js');const cv=document.getElementById('q'),W=innerWidth,H=innerHeight,d=2;cv.width=W*d;cv.height=H*d;const st={};const f=new FontFace('Mian','url(fonts/mian.ttf)');await f.load();document.fonts.add(f);
const g=getGame({canvas:cv,font:'Mian',store:{get:k=>st[k]??null,set:(k,v)=>{st[k]=v}},feedSlam(){},vibrate(){},layout:m=>({W,H,dpr:d,top:98,h:H-98-34,w:W,need:390,tall:720})});await g.ready;g.setMode('detail');g.title();await g.warm();window.G=g;window.READY=1;
</script>'''%('true' if mute else 'false')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path=='/t.html': b=HTML.encode(); s.send_response(200); s.send_header('Content-Type','text/html'); s.end_headers(); s.wfile.write(b)
        else: super().do_GET()
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS='''async()=>{const g=G,fr=[],cost=[],pic=[],lv={},cb={};let last=performance.now(),held=null,end=0,pk=0,t0=0;const buf=new Float32Array(2048),want=[4.5,20.6,30.6,45.1,60.1,62.5,67.4,68.1,69.2,75.8,84.1,86];const w0=performance.now();g.start();let started=0;
await new Promise(res=>{const f=n=>{const dt=Math.min(.05,(n-last)/1000);fr.push(n-last);last=n;const s=g.info,a=performance.now();g.step(dt);g.render();{const ms=performance.now()-a;cost.push(ms);if(s.state==='play'){const k=Math.floor((s.T-t0)*112/240);(cb[k]=cb[k]||[]).push(ms)}}if(s.state==='play'&&!started){started=performance.now()-w0;t0=s.evs[0].t-4*60/112}
if(window.AN){AN.getFloatTimeDomainData(buf);let q=0;for(const v of buf){q+=v*v;pk=Math.max(pk,Math.abs(v))}if(s.state==='play'){const k=Math.floor((s.T-t0)*112/240);(lv[k]=lv[k]||[]).push(q/2048)}}
if(s.state==='play'){if(held&&s.T>=held.end-.01){g.release();held=null}for(const e of s.evs)if(!e.done&&!held&&s.T>=e.t-.008&&s.T-e.t<.12){g.press();if(e.end)held=e;else g.release();break}const b=(s.T-t0)*112/60;if(want.length&&b>=want[0]){want.shift();pic.push(document.getElementById('q').toDataURL('image/jpeg',.7))}}
if(s.state==='result'&&!end)end=n;if(end&&n-end>2600){pic.push(document.getElementById('q').toDataURL('image/jpeg',.7));return res()}requestAnimationFrame(f)};requestAnimationFrame(f)});
const p=(a,q)=>+[...a].sort((x,y)=>x-y)[a.length*q|0].toFixed(1),s=g.info,db={};for(const k in lv)db[k]=+(10*Math.log10(lv[k].reduce((a,b)=>a+b)/lv[k].length+1e-9)).toFixed(1);const 每小节耗时={};for(const k in cb)每小节耗时[k]=p(cb[k],.8);return{每小节耗时,N:s.N,good:s.goodN,ok:s.okN,miss:s.miss,cal:+s.cal.toFixed(4),开局等:Math.round(started),峰值:+pk.toFixed(2),帧间隔:[p(fr,.5),p(fr,.95),p(fr,.99)],单帧耗时:[p(cost,.5),p(cost,.95),p(cost,.99)],db,pic}}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--autoplay-policy=no-user-gesture-required','--mute-audio']); t=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); er=[]; t.on('pageerror',lambda e:er.append(str(e)[:300])); t.on('console',lambda m:er.append(m.text[:200]) if m.type in('error','warning') else None)
    t.goto(f'http://127.0.0.1:{srv.server_port}/t.html'); t.wait_for_function('window.READY',timeout=20000)
    if slow>1: t.context.new_cdp_session(t).send('Emulation.setCPUThrottlingRate',{'rate':slow})
    cd=t.context.new_cdp_session(t); cd.send('Profiler.enable'); cd.send('Profiler.setSamplingInterval',{'interval':500}); cd.send('Profiler.start')
    r=t.evaluate(JS); pf=cd.send('Profiler.stop')['profile']; ids={n['id']:n for n in pf['nodes']}; par={c:n['id'] for n in pf['nodes'] for c in n.get('children',[])}; tot={}; selfT={}
    for i,dt in zip(pf['samples'],pf['timeDeltas']):
        seen=set(); q=i; k=ids[i]['callFrame']['functionName'] or '匿名'; selfT[k]=selfT.get(k,0)+dt
        while q:
            f=ids[q]['callFrame']['functionName']
            if f and f not in seen: seen.add(f); tot[f]=tot.get(f,0)+dt
            q=par.get(q)
    al=sum(pf['timeDeltas'])/100; print('含子函数%',{k:round(v/al,1) for k,v in sorted(tot.items(),key=lambda x:-x[1])[:26]}); print('自身%',{k:round(v/al,1) for k,v in sorted(selfT.items(),key=lambda x:-x[1])[:14]})
    I=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).resize((312,675)) for x in r.pop('pic')]; c=7; S=Image.new('RGB',(312*c,675*-(-len(I)//c))); [S.paste(m,(k%c*312,k//c*675)) for k,m in enumerate(I)]; S.save(out,quality=86); print(f'放慢{slow}倍',json.dumps(r,ensure_ascii=False),'报错',er[:4]); b.close()
