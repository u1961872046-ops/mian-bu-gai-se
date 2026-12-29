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
