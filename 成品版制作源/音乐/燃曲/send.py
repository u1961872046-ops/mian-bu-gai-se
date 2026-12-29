import sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding='utf8')
with sync_playwright() as p:
    b=p.chromium.connect_over_cdp('http://127.0.0.1:7601'); x=b.contexts[0]
    t=[q for q in x.pages if 'flowmusic' in q.url][0]
    if len(sys.argv)>1:
        i=t.locator('textarea:visible,[contenteditable=true]:visible').last; i.click(timeout=8000); i.fill(open(sys.argv[1],encoding='utf8').read().strip()); t.wait_for_timeout(500); t.keyboard.press('Enter')
    t.wait_for_timeout(int(sys.argv[2])*1000 if len(sys.argv)>2 else 2000)
    print(t.url); print(t.evaluate("document.body.innerText")[-3500:]); t.screenshot(path='s.png',timeout=8000)
