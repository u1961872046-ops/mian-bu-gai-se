# 让显卡进程崩一次，看画面能不能自己恢复：python 崩溃恢复.py <工程目录> 输出.jpg
import sys,threading,http.server,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1])); threading.Thread(target=srv.serve_forever,daemon=True).start(); I=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge'); t=b.new_page(viewport={'width':384,'height':750}); er=[]; t.on('pageerror',lambda e:er.append(str(e)[:200])); t.on('console',lambda m:er.append(m.text[:80]) if '画布' in m.text else None)
    t.add_init_script("const g=HTMLCanvasElement.prototype.getContext;let n=0;HTMLCanvasElement.prototype.getContext=function(...a){if(!this.__w){this.__w=1;for(const k of['contextlost','contextrestored'])this.addEventListener(k,()=>console.warn('画布'+k+this.width))}return g.apply(this,a)}")
    def shot():
        for _ in range(12):
            try: I.append(Image.open(io.BytesIO(t.screenshot(timeout=4000)))); return
            except Exception: t.wait_for_timeout(400)
        print('截不到图')
    t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); t.wait_for_timeout(1500); shot(); s=b.new_browser_cdp_session()
    try: s.send('Browser.crashGpuProcess')
    except Exception as e: print('触发',str(e)[:80])
    for w in(1500,1500,2500): t.wait_for_timeout(w); shot()
    b.close()
S=Image.new('RGB',(4*384,750)); [S.paste(x,(n*384,0)) for n,x in enumerate(I)]; S.save(sys.argv[2]); print(len(er),er[:6])
