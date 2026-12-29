# 绘制耗时基准：python 跑分.py <工程目录> [档位] [截图.jpg]。关掉显卡加速，假时钟自动全按准走完一整局，每隔几帧量一次真实耗时（算完并画完）
import sys,threading,http.server,functools,json,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
D=sys.argv[1]; tier=int(sys.argv[2]) if len(sys.argv)>2 else 0; shot=sys.argv[3] if len(sys.argv)>3 else ''
HTML='''<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id=q></canvas><script type=module>
const real=performance.now.bind(performance);let F=0;window.AudioContext=window.webkitAudioContext=undefined;const {getGame}=await import('./core.js');const cv=document.getElementById('q'),W=innerWidth,H=innerHeight;let d=2;cv.width=W*d;cv.height=H*d;const st={};const f=new FontFace('Mian','url(fonts/mian.ttf)');await f.load();document.fonts.add(f);
const g=getGame({canvas:cv,font:'Mian',store:{get:k=>st[k]??null,set:(k,v)=>{st[k]=v}},feedSlam(){},vibrate(){},layout:m=>({W,H,dpr:d,top:98,h:H-98-34,w:W,need:390,tall:720})});await g.ready;g.setMode('detail');g.title();await g.warm();
const T=%d;if(g.setTier){d=g.setTier(T);cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.resize()}
F=real();performance.now=()=>F;const c=cv.getContext('2d');await g.start();const cost=[],js=[],by={},pic=[],want=%s;let held=null,n=0,t0=null;const tick=()=>{F+=1000/60;const s=g.info;if(s.state==='play'){if(t0===null)t0=s.evs[0].t-4*60/112;if(held&&s.T>=held.end){g.release();held=null}for(const e of s.evs)if(!e.done&&!held&&s.T>=e.t){g.press();if(e.end)held=e;else g.release();break}}
g.step(1/60);n++;const b=t0===null?-1:(s.T-t0)*112/60;if(want.length&&b>=want[0]){want.shift();g.render();pic.push(cv.toDataURL('image/jpeg',.8))}else if(n%%7===0){const a=real();g.render();const m=real();c.getImageData(0,0,1,1);const z=real();cost.push(z-a);js.push(m-a);const k=s.state==='play'?(b<28?'前段':b<60?'中段':b<68?'蓄力':'高潮'):'结局';(by[k]=by[k]||[]).push(z-a)}return s.state};
window.RUN=async()=>{let end=0;for(let i=0;i<4200&&end<90;i++){if(tick()==='result')end++;if(i%%120===0)await new Promise(r=>setTimeout(r,0))}const p=(a,q)=>+[...a].sort((x,y)=>x-y)[a.length*q|0].toFixed(2),o={};for(const k in by)o[k]=p(by[k],.5);const s=g.info;return{每帧中位:p(cost,.5),每帧p95:p(cost,.95),其中计算:p(js,.5),各段:o,N:s.N,miss:s.miss,画布:cv.width+'x'+cv.height,pic}};window.READY=1;
</script>'''%(tier,'[8.1,30.6,45.1,60.05,67.4,68.1,69.2,75.6,84.1,86]' if shot else '[]')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path=='/t.html': s.send_response(200); s.send_header('Content-Type','text/html'); s.end_headers(); s.wfile.write(HTML.encode())
        else: super().do_GET()
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D)); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--disable-gpu','--disable-accelerated-2d-canvas']); t=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); er=[]; t.on('pageerror',lambda e:er.append(str(e)[:300])); t.goto(f'http://127.0.0.1:{srv.server_port}/t.html'); t.wait_for_function('window.READY',timeout=20000); r=t.evaluate('RUN()'); P=r.pop('pic'); b.close()
print('档位',tier,json.dumps(r,ensure_ascii=False),'报错',er[:3])
if shot:
    I=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).resize((372,805)) for x in P]; S=Image.new('RGB',(372*5,805*2)); [S.paste(m,(k%5*372,k//5*805)) for k,m in enumerate(I)]; S.save(shot,quality=87)
