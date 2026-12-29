# 把画好的字切开、补齐，拼成一张字图
from PIL import Image,ImageDraw,ImageFont,ImageFilter
import numpy as np,json,cv2
from cleanlib import clean
O='d:/create/douyin-card/面不改色/lamian-game/成品版/'
H=150 # 字图里字面的标准高
G={}
def comps(f,chars,row_h): # 按连通块切，行优先排序
    a=clean(Image.open(f)); al=np.array(a)[...,3]; k=np.ones((9,9),np.uint8); m=cv2.dilate((al>60).astype(np.uint8),k); n,lab,st,_=cv2.connectedComponentsWithStats(m); B=[tuple(st[i][:4]) for i in range(1,n) if st[i][4]>900]
    B.sort(key=lambda b:(round((b[1]+b[3]/2)/row_h),b[0])); 
    if f=='say1.png': # 感叹号的点会断开，合并
        pass
    print(f,len(B),len(chars)); assert len(B)==len(chars),[b for b in B]
    for ch,(x,y,w,h) in zip(chars,B): G.setdefault(ch,a.crop((x,y,x+w,y+h)))
comps('dig.png','0123456789',470); comps('sym.png','根×−',700); comps('say1.png','筋道！弹！好面！带劲！',440)
hs=[G[c].height for c in '012356789']; ref={'d':np.median(hs),'g':G['根'].height,'s':np.median([G[c].height for c in '筋道弹好面带劲'])}
R={}
for c in G:
    s=(H/ref['d'] if c in '0123456789' else H/ref['g'] if c in '根×−' else H/ref['s']); a=G[c]
    p=np.array(a).astype(np.float32); p[...,:3]*=p[...,3:]/255; w,h=round(a.width*s),round(a.height*s); q=np.stack([np.array(Image.fromarray(p[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)],-1); q[...,:3]/=np.maximum(q[...,3:]/255,1e-3); R[c]=Image.fromarray(np.clip(q,0,255).astype(np.uint8),'RGBA')
# 补字
font=ImageFont.truetype('../font/MaShan.ttf',400); rng=np.random.default_rng(4)
def bake(ch):
    im=Image.new('L',(560,560),0); d=ImageDraw.Draw(im); d.text((280,280),ch,font=font,fill=255,anchor='mm',stroke_width=(4 if ch in '漏翻新录' else 8),stroke_fill=255); im=im.transform(im.size,Image.AFFINE,(1,.05,-14,0,1,0),Image.BICUBIC); im=im.filter(ImageFilter.GaussianBlur(3.4)).point(lambda v:255 if v>127 else 0) # 圆一圆棱角
    m=np.array(im)>127; e=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(33,33)); out=cv2.dilate(m.astype(np.uint8),e)>0; sh=np.zeros_like(out); sh[16:,14:]=out[:-16,:-14]
    dist=cv2.distanceTransform(m.astype(np.uint8),cv2.DIST_L2,5); gx=cv2.GaussianBlur(m.astype(np.float32),(0,0),14); low=np.clip((np.roll(gx,(-10,-8),(0,1))-gx)*-2.6,0,1) # 右下暗
    r=np.zeros((560,560,4),np.float32); r[sh]=(222,40,28,255); r[out]=(6,47,51,255); base=np.array((250,230,192),np.float32); r[m]=(*base,255)
    dots=np.zeros((560,560),np.uint8)
    for _ in range(5200):
        x,y=rng.integers(0,560,2)
        if m[y,x] and rng.random()<low[y,x]*1.2: cv2.circle(dots,(int(x),int(y)),int(rng.integers(1,3)),255,-1)
    r[(dots>0)&m]=(150,120,80,255); d2=np.zeros((560,560),np.uint8)
    for _ in range(500): x,y=rng.integers(0,560,2); cv2.circle(d2,(int(x),int(y)),int(rng.integers(1,3)),255,-1)
    r[(d2>0)&m&(dots==0)]=(246,196,96,255); im=Image.fromarray(r.astype(np.uint8),'RGBA'); al=np.array(im)[...,3]; ys,xs=np.where(al>0); im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1)); s=H/400; p=np.array(im).astype(np.float32); p[...,:3]*=p[...,3:]/255; w,h=round(im.width*s),round(im.height*s); q=np.stack([np.array(Image.fromarray(p[...,i]).resize((w,h),Image.LANCZOS)) for i in range(4)],-1); q[...,:3]/=np.maximum(q[...,3:]/255,1e-3); return Image.fromarray(np.clip(q,0,255).astype(np.uint8),'RGBA')
for ch in '行漏了早晚松按多没翻成新纪录': R[ch]=bake(ch)
W=1500;x=y=0;rowh=0;pos={};sheet=Image.new('RGBA',(W,1100),(0,0,0,0))
for ch,a in R.items():
    if x+a.width+6>W: x=0;y+=rowh+6;rowh=0
    sheet.paste(a,(x,y)); pos[ch]=[x,y,a.width,a.height]; x+=a.width+6; rowh=max(rowh,a.height)
sheet=sheet.crop((0,0,W,y+rowh)); sheet.save(O+'img/glyph.webp',quality=90,method=6); json.dump(pos,open('glyph.json','w'),ensure_ascii=False)
bg=Image.new('RGB',sheet.size,(11,74,78)); bg.paste(sheet,(0,0),sheet); bg.save('G.png'); print(sheet.size)
