# 截三种结局页：python result.py <游戏目录> <输出.jpg>
import sys,threading,http.server,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1])); threading.Thread(target=srv.serve_forever,daemon=True).start(); I=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge'); t=b.new_page(viewport={'width':390,'height':844}); t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); t.wait_for_function("__t.s.state==='title'")
    for n,nm in((1024,'龙须面'),(256,'韭叶宽'),(4,'疙瘩汤')):
        t.evaluate("([n,nm])=>{__t.fake(10);res={N:n,was:0,best:true,all:false,name:nm};state='result';st=0;enterResult();mkBtns();for(let i=0;i<180;i++)__t.step(1/60);__t.render()}",[n,nm]); I.append(Image.open(io.BytesIO(t.screenshot())))
    b.close()
S=Image.new('RGB',(1170,844)); [S.paste(m,(k*390,0)) for k,m in enumerate(I)]; S.save(sys.argv[2])
