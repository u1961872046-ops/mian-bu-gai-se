# 把画好的部件裁边、缩小、存成 webp，并写出每件的尺寸
from PIL import Image,ImageFilter
import numpy as np,json,sys,os
S=os.path.dirname(os.path.abspath(__file__)); O='d:/create/douyin-card/面不改色/lamian-game/成品版/'
M={}
def clean(a): # 去掉透明边上的杂色：把几乎透明的点清零，边缘颜色往里取
    a=np.array(a).astype(np.float32); al=a[...,3]; al=np.clip((al-24)/(232-24),0,1); a[...,3]=al*255
    rgb=a[...,:3]*(al[...,None]>.9); w=(al>.9).astype(np.float32)
    for _ in range(4):
        k=Image.fromarray((w*255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1)); kw=np.array(k).astype(np.float32)/255
        c=np.stack([np.array(Image.fromarray(np.clip(rgb[...,i],0,255).astype(np.uint8)).filter(ImageFilter.BoxBlur(1))).astype(np.float32) for i in range(3)],-1)/np.maximum(kw,1e-3)[...,None]
        m=(w<.5)&(kw>.02); rgb[m]=c[m]; w[m]=1
    a[...,:3]=np.where(w[...,None]>.5,rgb,a[...,:3]); return Image.fromarray(np.clip(a,0,255).astype(np.uint8),'RGBA')
def put(n,src,scale,box=None,q=88):
    a=Image.open(f'{S}/{src}.png').convert('RGBA')
    if box=='auto' or box is None:
        al=np.array(a)[...,3]; ys,xs=np.where(al>40); box=(max(0,xs.min()-6),max(0,ys.min()-6),min(a.width,xs.max()+7),min(a.height,ys.max()+7))
    a=clean(a.crop(box)); w,h=round(a.width*scale),round(a.height*scale); 
    p=np.array(a).astype(np.float32); p[...,:3]*=p[...,3:]/255; P=[Image.fromarray(p[...,i]).resize((w,h),Image.LANCZOS) for i in range(4)]
    r=np.stack([np.array(x) for x in P],-1); r[...,:3]=r[...,:3]/np.maximum(r[...,3:]/255,1e-3); a=Image.fromarray(np.clip(r,0,255).round().astype(np.uint8),'RGBA')
    a.save(f'{O}img/{n}.webp',quality=q,method=6,exact=False); M[n]=dict(w=w,h=h,box=[int(v) for v in box],s=scale)
HB=(56,52,1198,1242)
for n in 'head h_strain h_shout h_shock h_smug h_happy h_blink'.split(): put(n,n,.62,HB)
put('torso','torso2',.72); put('upper','upper2',.36); put('fore','fore2',.40); put('fist','fist',.40); put('lamp','lamp',.34); put('noren','noren',.36); put('potd','potd',.36); put('logo','logo',.62)
for n in ('r_win','r_mid','r_low'): put(n,n,.66)
for n in ('eat1','eat2'):
    a=Image.open(f'{S}/{n}.png').convert('RGBA'); al=np.array(a)[...,3]; ys,xs=np.where(al>40); y0,y1=ys.min()-6,ys.max()+7; W=a.width//2
    for i in (0,1): put(f'{n}{"ab"[i]}',n,.42,(W*i,y0,W*i+W,y1))
for n,src,w in (('plate','plate',941),('platew','platew',1672),('plater','plate_r',941),('platewr','platew_r',1672),('table','table',1536)):
    a=Image.open(f'{S}/{src}.png').convert('RGB'); a=a.crop((0,0,1536,940)) if n=='table' else a; a.save(f'{O}img/{n}.webp',quality=86,method=6); M[n]=dict(w=a.width,h=a.height)
json.dump(M,open(f'{S}/meta.json','w'),ensure_ascii=False,indent=0)
print({k:(v['w'],v['h']) for k,v in M.items()}); print(sum(os.path.getsize(O+'img/'+f) for f in os.listdir(O+'img'))//1024,'KB')
open(O+'js/meta.js','w',encoding='utf8').write('// 每张图的宽、高，以及在原画里的裁切框和缩放。自动生成\nconst META = '+json.dumps({**{k:[v['w'],v['h']]+(v['box']+[v['s']] if 'box' in v else []) for k,v in M.items()},'glyph':[1500,650]})+';\n// 字图里每个字的位置\nconst GLYPH = '+json.dumps(json.load(open(S+'/glyph.json',encoding='utf8')),ensure_ascii=False)+';\n')
