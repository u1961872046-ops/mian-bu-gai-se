import sys,os,base64
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf8')
name,kind,out=sys.argv[1:4]; idx=int(sys.argv[4]) if len(sys.argv)>4 else 0
HOOK="""()=>{if(window.__cap)return;window.__cap=[];const o=URL.createObjectURL;URL.createObjectURL=function(b){try{if(b instanceof Blob)window.__cap.push(b)}catch{}return o.call(this,b)}}"""
with sync_playwright() as p:
    b=p.chromium.connect_over_cdp('http://127.0.0.1:7601'); x=b.contexts[0]
    t=[q for q in x.pages if 'flowmusic' in q.url][0]; t.evaluate(HOOK); t.evaluate("window.__cap.length=0")
    rs=[]; t.on('response',lambda r: rs.append((r.status,r.url[:170],r.headers.get('content-type'),r.headers.get('content-length'))) if any(k in (r.headers.get('content-type') or '')+r.url for k in('audio','zip','wav','octet','download','stem')) else None)
    urls=[]; t.on('download',lambda d:urls.append(d.url))
    t.keyboard.press('Escape'); t.keyboard.press('Escape'); t.wait_for_timeout(400)
    t.get_by_role('button',name='More options for '+name).nth(idx).click(timeout=6000)
    t.get_by_role('menuitem',name='Download').click(timeout=6000); t.wait_for_timeout(700)
    t.get_by_role('menuitem',name=kind,exact=True).click(timeout=5000)
    for _ in range(90):
        t.wait_for_timeout(1000)
        if urls: break
    t.wait_for_timeout(1500); print('url',[u[:170] for u in urls]); [print(r) for r in rs]
    n=t.evaluate("window.__cap.map(b=>[b.type,b.size])"); print('blobs',n)
    if n:
        i=max(range(len(n)),key=lambda k:n[k][1]); s=t.evaluate("i=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(window.__cap[i])})",i); open(out,'wb').write(base64.b64decode(s)); print('saved',os.path.getsize(out))
    elif urls and urls[0].startswith('http'):
        r=x.request.get(urls[0],timeout=30000); open(out,'wb').write(r.body()); print('saved',r.status,os.path.getsize(out))
