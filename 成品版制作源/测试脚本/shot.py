# 逐帧截图：python shot.py <游戏目录> <输出目录> 宽x高 拍,拍,拍  （假时钟、自动全按准，结果拼成一张）
import sys,os,threading,http.server,functools,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw
sys.stdout.reconfigure(encoding='utf8'); root,out,sz,beats=sys.argv[1:5]; w,h=map(int,sz.split('x')); B=sorted(float(x) for x in beats.split(',')); miss=len(sys.argv)>5; os.makedirs(out,exist_ok=True)
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root)); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS="""async([B,miss])=>{const wait=()=>new Promise(r=>setTimeout(r,50));while(__t.s.state==='load')await wait();let T=10;__t.fake(T);await __t.start();const spb=60/112,t0=T+0.35,out=[];let i=0,held=null;const cv=document.getElementById('c');
while(i<B.length){T+=1/60;__t.fake(T);const s=__t.s;if(s.state==='play'){if(held&&T>=held.end-0.005){__t.release();held=null}
for(const e of s.evs)if(!e.done&&!held&&T>=e.t&&T-e.t<0.1){if(miss&&e.bar%4===3)continue;__t.press();if(e.end)held=e;else __t.release()}}
__t.step(1/60);if((T-t0)/spb>=B[i]){__t.render();out.push(cv.toDataURL('image/jpeg',.82));i++}}
const s=__t.s;return{out,N:s.N,miss:s.miss,goodN:s.goodN,state:s.state}}"""
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge'); t=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1); er=[]; t.on('pageerror',lambda e:er.append(str(e))); t.on('console',lambda m:er.append(m.text) if m.type=='error' else None)
    t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); r=t.evaluate(JS,[B,miss]); b.close()
I=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))) for x in r.pop('out')]; c=min(len(I),6 if w<h else 3); k=min(1,1900/(c*w)); tw,th=int(w*k),int(h*k); S=Image.new('RGB',(c*tw,-(-len(I)//c)*th))
for j,m in enumerate(I): m=m.resize((tw,th)); ImageDraw.Draw(m).text((4,4),f'{B[j]:.2f}',fill='yellow'); S.paste(m,(j%c*tw,j//c*th))
f=f'{out}/{sz}_{B[0]:.0f}{"_miss" if miss else ""}.jpg'; S.save(f,quality=88); print(f,r,'报错:',er)
