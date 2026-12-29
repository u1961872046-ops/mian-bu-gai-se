# 反复打开页面，看有没有偶发载入失败：python boot.py <游戏目录> 次数 [页面]
import sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
http.server.ThreadingHTTPServer.request_queue_size=128
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1])); threading.Thread(target=srv.serve_forever,daemon=True).start(); bad=[]
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge')
    for i in range(int(sys.argv[2])):
        t=b.new_page(); er=[]; t.on('pageerror',lambda e:er.append('错误 '+str(e)[:200])); t.on('requestfailed',lambda r:er.append('没载入 '+r.url[-40:]+' '+str(r.failure))); t.goto(f'http://127.0.0.1:{srv.server_port}/'+(sys.argv[3] if len(sys.argv)>3 else 'index.html'))
        try: t.wait_for_function("typeof __t!=='undefined'&&__t.s.state==='title'",timeout=6000)
        except Exception: er.append('没进标题页')
        if er: bad.append((i,er))
        t.close()
    b.close()
print('失败',len(bad),'/',sys.argv[2],bad[:3])
