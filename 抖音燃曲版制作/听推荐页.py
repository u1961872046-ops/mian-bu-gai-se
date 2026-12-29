# 推荐页的背景音乐有没有响、演示时砸面离鼓点多远：python 听推荐页.py [block]（block 模拟浏览器拦下自动播放）
import sys,threading,http.server,functools,json
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
http.server.ThreadingHTTPServer.request_queue_size=128; srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=(sys.argv[2] if len(sys.argv)>2 else '../抖音燃曲版'))); threading.Thread(target=srv.serve_forever,daemon=True).start(); block=len(sys.argv)>1 and sys.argv[1]=='block'
INIT='''const N=AudioNode.prototype,cn=N.connect;N.connect=function(d,...a){if(d instanceof AudioDestinationNode){const an=d.context.createAnalyser();an.fftSize=2048;cn.call(this,an);window.AN=an;window.CTX=d.context}return cn.call(this,d,...a)};const st=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t,...a){if(this.loop)window.LT=t;return st.call(this,t,...a)};window.LV=[];setInterval(()=>{if(!window.AN)return LV.push(0);const b=new Float32Array(2048);AN.getFloatTimeDomainData(b);LV.push(Math.sqrt(b.reduce((s,v)=>s+v*v,0)/2048))},200)'''
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',args=['--mute-audio']+([] if block else ['--autoplay-policy=no-user-gesture-required'])); t=b.new_page(viewport={'width':384,'height':750},has_touch=True) ; er=[]; t.on('pageerror',lambda e:er.append(str(e)[:200])); t.add_init_script(INIT); t.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    t.wait_for_timeout(5500); lv=t.evaluate('LV.slice(-15)'); print('5 秒后音量',round(max(lv),3),'在放' if max(lv)>.01 else '没声')
    if block: t.touchscreen.tap(192,300); t.wait_for_timeout(2500); print('点一下以后',round(max(t.evaluate('LV.slice(-8)')),3))
    print('报错',er); b.close()
