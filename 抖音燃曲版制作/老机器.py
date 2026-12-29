# 用真正的入口模拟老机器：python 老机器.py <工程目录> <处理器放慢倍数>。没有显卡，看推荐流和换档情况
import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=sys.argv[1])); threading.Thread(target=srv.serve_forever,daemon=True).start()
JS='''async()=>{const cv=document.querySelector('canvas'),out=[];const run=async(ms)=>{const g=[];let l=performance.now(),e=l+ms;await new Promise(r=>{const f=n=>{g.push(n-l);l=n;n<e?requestAnimationFrame(f):r()};requestAnimationFrame(f)});g.sort((a,b)=>a-b);return{每秒刷新:Math.round(g.length/ms*1000),中位毫秒:+g[g.length>>1].toFixed(1),p95:+g[g.length*.95|0].toFixed(1),画布宽:cv.width}};for(let i=0;i<4;i++)out.push(await run(4000));return out}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--disable-gpu','--disable-accelerated-2d-canvas']); t=b.new_page(viewport={'width':390,'height':844},device_scale_factor=2); er=[]; t.on('pageerror',lambda e:er.append(str(e)[:200])); t.goto(f'http://127.0.0.1:{srv.server_port}/index.html'); t.wait_for_timeout(2500); t.context.new_cdp_session(t).send('Emulation.setCPUThrottlingRate',{'rate':float(sys.argv[2])}); r=t.evaluate(JS); print('放慢',sys.argv[2],'倍'); [print('  ',json.dumps(x,ensure_ascii=False)) for x in r]; print('报错',er[:3]); b.close()
