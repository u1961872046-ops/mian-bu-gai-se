# 从燃曲版生成抖音要的素材：图片 webp 转 png/jpg，声音全部做成 44.1k 的 MP3（抖音不许运行时合成）
import re,io,os,sys,base64,subprocess,glob,json,tempfile,numpy as np,soundfile as sf,librosa
from PIL import Image
sys.stdout.reconfigure(encoding='utf8'); H=os.path.dirname(os.path.abspath(__file__)).replace('\\','/')+'/'; G=H+'../成品版-燃曲版/'; O=H+'assets/'; W=tempfile.mkdtemp()+'/'; SR=44100
os.makedirs(O+'img',exist_ok=True); os.makedirs(O+'audio',exist_ok=True)
for f in glob.glob(G+'img/*.webp'):
    n=os.path.basename(f)[:-5]; i=Image.open(f)
    if n in('platew','platewr','potd'): continue # 只有横屏用
    z=.7 if n=='head' or n[:2]=='h_' else {'torso':.82,'upper':.65,'fore':.62,'fist':.62,'lamp':.66}.get(n,1) # 缩到最清晰档实际要用的大小，省内存
    if z<1: p=np.array(i.convert('RGBA')).astype(np.float32); al=p[...,3:]/255; w,h=round(i.width*z),round(i.height*z); ch=[np.array(Image.fromarray(x).resize((w,h),Image.LANCZOS)) for x in [*np.moveaxis(p[...,:3]*al,-1,0),p[...,3]]]; q=np.clip(ch[3],0,255); i=Image.fromarray(np.dstack([np.clip(x/np.maximum(q/255,1e-3),0,255) for x in ch[:3]]+[q]).round().astype(np.uint8),'RGBA')
    if i.mode=='RGBA': i.quantize(256,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.FLOYDSTEINBERG).save(O+f'img/{n}.png',optimize=True)
    else: i.convert('RGB').save(O+f'img/{n}.jpg',quality=86,optimize=True)
g=np.random.default_rng(1); a=(g.random((256,256))**3*26).astype(np.uint8); v=np.where(g.random((256,256))>.5,255,0).astype(np.uint8); Image.fromarray(np.dstack([v,v,v,a]),'RGBA').save(O+'img/grain.png',optimize=True)
def mp3(a,name,br,ch): sf.write(W+'t.wav',a,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',W+'t.wav','-ac',str(ch),'-ar','44100','-b:a',br,O+'audio/'+name],check=True)
js=lambda f:dict(re.findall(r"(\w+): '([^']+)'",open(G+'js/'+f,encoding='utf8').read()))
M=js('music.js')
for k,br,ch in(('bed','128k',2),('lead','96k',1),('loop','96k',2)):
    open(W+k+'.mp3','wb').write(base64.b64decode(M[k])); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',W+k+'.mp3','-ar','44100',W+k+'.wav'],check=True); a,_=sf.read(W+k+'.wav',dtype='float32')
    m=np.abs(a[:int(.4*SR)]).max(1); i0=int(np.where(m>m.max()*.5)[0][0]); a=a[max(0,i0-2205):] # 对时标记固定在 0.05 秒，音乐从 0.25 秒开始
    mp3(a,k+'.mp3',br,ch)
S={}
for k,v in js('sfx.js').items(): a,sr=sf.read(io.BytesIO(base64.b64decode(v)),dtype='float32'); S[k]=librosa.resample(a if a.ndim==1 else a.mean(1),orig_sr=sr,target_sr=SR)
def exp(points,d): # 指数滑音：[(时刻, 值)...]
    t=np.arange(int(d*SR))/SR; return np.exp(np.interp(t,[p[0] for p in points],np.log([p[1] for p in points])))
tri=lambda f:2/np.pi*np.arcsin(np.sin(2*np.pi*np.cumsum(f)/SR))
S['tick']=(tri(exp([(0,1500),(.03,500)],.06))*exp([(0,.16),(.05,.0008)],.06)).astype(np.float32)
f=exp([(0,880),(.09,190)],.25); f2=exp([(0,260),(.1,260),(.22,120)],.25); f[int(.1*SR):]=f2[int(.1*SR):]; S['twang']=(tri(f)*exp([(0,.3),(.24,.001)],.25)).astype(np.float32)
t=np.arange(int(.75*SR))/SR; hz=440*2**((84-69)/12); S['bell']=(np.minimum(1,t/.004)*(np.sin(2*np.pi*hz*t)*exp([(0,1),(.7,.0006)],.75)+.22*np.sin(2*np.pi*hz*2.76*t)*exp([(0,1),(.25,.0006)],.75))*.8).astype(np.float32)
n=int(.5*SR); x=g.standard_normal(n)*.4; y=np.zeros(n); fc=exp([(0,320),(.5,3400)],.5); y1=y2=x1=x2=0. # 抽气：越来越高的带通噪声
for i in range(n):
    w=2*np.pi*fc[i]/SR; al=np.sin(w)/2.8; v0=(al*x[i]-al*x2+2*np.cos(w)*y1-(1-al)*y2)/(1+al); x2,x1=x1,x[i]; y2,y1=y1,v0; y[i]=v0
S['suck']=(y*exp([(0,.001),(.48,1),(.5,.02)],.5)); S['suck']=(S['suck']/np.abs(S['suck']).max()*.6).astype(np.float32)
P=[np.zeros(int(.25*SR),np.float32)]; P[0][2205:2217]=.95; mp={}; pos=len(P[0])
for k,a in S.items():
    mp[k]=[round(pos/SR,5),round(len(a)/SR,4)]; P+=[a,np.zeros(int(.12*SR),np.float32)]; pos+=len(a)+int(.12*SR)
mp3(np.concatenate(P),'sfx.mp3','96k',1); open(O+'audio/sfx-map.js','w',encoding='utf8').write('// 每个音效在 sfx.mp3 里的开始秒数和长度。素材.py 生成\nexport const SPRITE = '+json.dumps(mp)+';\n')
for f in sorted(glob.glob(O+'*/*')): print(os.path.basename(f),os.path.getsize(f)//1024,end='KB  ')
print(); print('总',sum(os.path.getsize(f) for f in glob.glob(O+'*/*'))//1024,'KB')
