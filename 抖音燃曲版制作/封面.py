# 用游戏里的冲击画面做封面：python 封面.py 输出.png（1080×1920）
import sys,threading,http.server,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
D='D:/create/douyin-card/面不改色/lamian-game/'; HTML='''<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id=q></canvas><script type=module>
const {getGame}=await import('./core.js');const cv=document.getElementById('q'),W=innerWidth,H=innerHeight,d=2.7692;cv.width=1080;cv.height=Math.round(H*d);
const g=getGame({canvas:cv,font:'',store:{get:()=>null,set(){}},feedSlam(){},vibrate(){},layout:()=>({W,H,dpr:d,top:120,h:760,w:W,need:400,tall:720})});await g.ready;g.setMode('feed');g.toss();for(let k=0;k<8;k++){g.fold();let n=0;while(g.N<2**(k+1)&&n++<200)g.step(1/60);if(k<7)for(let i=0;i<50;i++)g.step(1/60)}g.render();window.OK=1</script>'''
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def do_GET(s):
        if s.path=='/t.html': s.send_response(200); s.send_header('Content-Type','text/html'); s.end_headers(); s.wfile.write(HTML.encode())
        elif s.path=='/core.js':
            c=open(D+'抖音燃曲版/core.js',encoding='utf8').read(); n=len(c); c=c.replace(' hud(b);','').replace("if (state !== 'title') floats();",'').replace('noren(b); lamps','lamps'); assert len(c)<n; s.send_response(200); s.send_header('Content-Type','text/javascript'); s.end_headers(); s.wfile.write(c.encode())  # 封面不画根数和飘字
        else: super().do_GET()
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=D+'抖音燃曲版')); threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge'); t=b.new_page(viewport={'width':390,'height':960}); t.goto(f'http://127.0.0.1:{srv.server_port}/t.html'); t.wait_for_function('window.OK',timeout=20000); import base64; i=Image.open(io.BytesIO(base64.b64decode(t.evaluate("document.getElementById('q').toDataURL('image/png').split(',')[1]")))).convert('RGB'); b.close()
i=i.crop((0,0,1080,1920)); L=Image.open(D+'成品版制作源/美术原图/logo.png').convert('RGBA'); L=L.crop(L.getchannel('A').point(lambda v:255 if v>40 else 0).getbbox()); w=640; L=L.resize((w,round(L.height*w/L.width)),Image.LANCZOS); i.paste(L,((1080-w)//2,262),L); i.save(sys.argv[1]); print(i.size,L.size)
