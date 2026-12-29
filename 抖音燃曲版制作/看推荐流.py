# 用官方模拟器尺寸看推荐流时间线：python 看推荐流.py 输出.jpg。先看自动演示，再点几下接手
import sys,threading,http.server,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory='../抖音燃曲版')); threading.Thread(target=srv.serve_forever,daemon=True).start(); I=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge'); c=b.new_context(viewport={'width':384,'height':750},device_scale_factor=1,has_touch=True); t=c.new_page(); er=[]; t.on('pageerror',lambda e:er.append(str(e)[:200])); t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); t.wait_for_timeout(500)
    for w in(0,700,500,900,900,900,900,900,900): t.wait_for_timeout(w); I.append(t.screenshot())
    for k in range(5): t.touchscreen.tap(192,520); t.wait_for_timeout(560 if k else 330); I.append(t.screenshot())
    b.close()
I=[Image.open(io.BytesIO(x)) for x in I]; S=Image.new('RGB',(7*300,2*586)); [S.paste(m.resize((300,586)),(k%7*300,k//7*586)) for k,m in enumerate(I)]; S.save(sys.argv[1],quality=88); print('报错',er)
