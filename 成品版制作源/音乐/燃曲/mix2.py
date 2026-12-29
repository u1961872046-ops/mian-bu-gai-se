import sys,re,numpy as np,soundfile as sf,random
from pedalboard import *
sys.stdout.reconfigure(encoding='utf8'); random.seed(3); rng=np.random.default_rng(5)
SR=48000; SPB=60/112; BAR=4*SPB; BB=240/110; R=112/110; SH=3+12*np.log2(R)   # 原曲 C 小调、110 拍：整体快放 1.8%，旋律跟着抬
SRC='D:/create/douyin-card/面不改色/lamian-game/成品版制作源/音乐/'; sys.path.insert(0,SRC); from chart import notes
F,E=7,22; T=int(((E-F)*BAR+1.6)*SR); at=lambda bar,b=0:int(((bar-F)*4+b)*SPB*SR)+int(.05*SR)
rd=lambda f:sf.read(f,dtype='float32')[0]; db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9)
full,dr,ba,ot,vo=[rd(f) for f in('dl/c1.wav','stc/drums.wav','stc/bass.wav','stc/other.wav','stc/vocals.wav')]; me_n=min(len(ot),len(vo)); me=ot[:me_n]+vo[:me_n]
def cut(a,bar,n,off):
    s=(.104+bar*BB+off)*SR; k=int(n*BAR*SR); pre,post=240,int(.03*SR); x=s+(np.arange(-pre,k+post))*R; g=np.stack([np.interp(x,np.arange(len(a)),a[:,c]) for c in(0,1)],1).astype(np.float32); w=np.ones(len(g));w[:pre]=np.linspace(0,1,pre);w[-post:]=np.linspace(1,0,post); return g*w[:,None],pre
def add(o,g,p):
    a=max(0,-p); e=min(len(g),len(o)-p)
    if e>a:o[p+a:p+e]+=g[a:e]
Z=lambda:np.zeros((T,2),np.float32)
D,BS,M=Z(),Z(),Z()
#      游戏小节 原曲小节 几小节 重拍修正  鼓 低音 旋律
PLAN=[(7,8,4,-.0235,.80,.72,1.0),(11,28,4,-.0240,1.0,.92,1.05),(15,33,2,-.0235,.55,0,1.25),(17,40,4,-.0225,1.32,1.22,1.5)]
for g,s,n,off,a,b,m in PLAN:
    for buf,src,v in((D,dr,a),(BS,ba,b),(M,me,m)):
        if v: x,p=cut(src,s,n,off); add(buf,x*v,at(g)-p)
x,p=cut(full,48,.45,-.0310); x[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None]**2; add(D,x*1.25,at(21)-p)
# 自己加的：大鼓、重低音砸、滚奏、上升气流、锣
X=Z(); st=lambda a:np.stack([a,a],1).astype(np.float32)
def boom(v=1,f0=170,f1=44,d=.5):
    t=np.arange(int(d*SR))/SR; ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*38))/SR; a=np.sin(ph)*np.exp(-t*6.5/d*.5); n=rng.normal(size=len(t))*np.exp(-t*260)*.5; return st(np.tanh((a+n)*1.8)*v)
def tang(f=150,v=1):
    t=np.arange(int(.22*SR))/SR; a=np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t*60)))/SR)*np.exp(-t*17); n=rng.normal(size=len(t))*np.exp(-t*110)*.45; return st((a+n)*v)
k=0; b=0.
while b<6.95:                       # 蓄力两小节：越滚越密，最后半拍全停
    u=b/7; add(X,tang(120+90*u,.10+.42*u**1.6),at(15,b)); b+= .5 if b<4 else .25 if b<6 else .125
n=int(6.95*SPB*SR); t=np.arange(n)/n; wn=rng.normal(size=(n,2)).astype(np.float32); out=np.zeros_like(wn); H=2400
for i in range(0,n,H): c=300*28**(i/n); seg=wn[max(0,i-1200):i+H]; out[i:i+H]=Pedalboard([HighpassFilter(c*.7),LowpassFilter(min(18000,c*2.2))])(seg.T,SR).T[-len(wn[i:i+H]):]
add(X,out*(t**2.4*.22)[:,None].astype(np.float32),at(15))
s=at(16,3); 
for q in(D,BS,M,X): q[s-480:s]*=np.linspace(1,0,480)[:,None]; q[s:at(17)-300]*=0
ban=rd(SRC+'one/ban.wav'); ban=ban if ban.ndim>1 else st(ban); i0=int(np.argmax(np.abs(ban).max(1)>.3*np.abs(ban).max())); add(X,ban[max(0,i0-60):]/np.abs(ban).max()*.75,at(16,3.5))
[add(X,tang(170-18*i,.3+.07*i),at(14,3+i/4)) for i in range(4)]; add(X,gong0(.22),at(15)) if 0 else None
gong=rd(SRC+'one/gong.wav'); gong=(gong if gong.ndim>1 else st(gong)); i0=int(np.argmax(np.abs(gong).max(1)>.12*np.abs(gong).max())); gong=gong[max(0,i0-60):]/np.abs(gong).max()
add(X,gong*.42,at(17)); add(X,gong*.6,at(21)); add(X,boom(.95,190,38,.95),at(17)); add(X,boom(1.0,190,36,1.2),at(21))
for br in(17,18,19,20):
    for q,v in((0,.40),(1.5,.30),(2,.34),(3.5,.30)): add(X,tang(92,v),at(br,q))
# 主旋律：琵琶，抬到新调；高潮叠唢呐色彩
one=lambda f:(lambda a:(lambda a,m:a[max(0,np.where(m>.12*m.max())[0][0]-60):]/m.max())(a,np.abs(a).max(1)))((lambda a:a if a.ndim>1 else st(a))(rd(SRC+'one/'+f+'.wav')))
PI=[(67.07,one('pipa_g4')),(69.17,one('pipa_a5')),(72.17,one('pipa_c5')),(76.17,one('pipa_e5'))]
L=Z()
def pluck(p,key,v,d):
    key+=SH; f,a=min(PI,key=lambda q:abs(q[0]-key)); r=2**((key-f)/12); n=int(min(len(a)/r,d*SR+.12*SR)); y=np.stack([np.interp(np.arange(n)*r,np.arange(len(a)),a[:,c]) for c in(0,1)],1).astype(np.float32); y[-int(.08*SR):]*=np.linspace(1,0,int(.08*SR))[:,None]; add(L,y*v,p)
ev=[q for q in notes() if q[0]>=F*4]
for a,e,k in ev:
    p=at(0,a); hot=68<=a<84; v=1.25 if hot else 1
    if e:
        d=(e-a)*SPB; q=0; pluck(p,k,v,.3); pluck(p,k-12,.55*v,.6)
        while q<d-.03: pluck(p+int((q+random.uniform(-.004,.004))*SR),k,v*(.3+.62*min(1,q/.3))*(.62+.3*q/d),.2); q+=SPB/6
    else: pluck(p,k,v,.55); pluck(p+190,k-12,.5*v,.4)
    if 76<=a<84: pluck(p+240,k+12,.42,.35)
    if hot: [pluck(p+int(z*.066*SR),k+12 if k<79 else k,.2+.03*z,.12) for z in range(5)]
for q,k in enumerate((60,64,67,72,76,79,84)): pluck(at(21)+int(q*.032*SR),k,.9-q*.03,1.6)
# 混音
par=np.tanh(Pedalboard([HighpassFilter(110)])(D.T,SR).T*4)*.17            # 鼓再叠一层压狠的，更脆
D=Pedalboard([PeakFilter(62,2.5,1),PeakFilter(3400,3,.8),HighShelfFilter(7500,5)])((D+par).T,SR).T
M=Pedalboard([HighpassFilter(220),PeakFilter(2600,2,.8),HighShelfFilter(8000,2),Reverb(room_size=.3,wet_level=.1,dry_level=1)])(M.T,SR).T*1.5
L=Pedalboard([HighpassFilter(200),PeakFilter(3000,1.5,1),Compressor(-20,3,3,90),Reverb(room_size=.28,wet_level=.15,dry_level=1)])(L.T,SR).T
L*=10**((-19.5-db(L[at(7):at(15)]))/20)
bed=D+BS+M+X
env=np.convolve(np.abs(L).max(1),np.ones(1440)/1440,'same'); env=np.clip(env/.1,0,1); mid=Pedalboard([HighpassFilter(900),LowpassFilter(3800)])((M+BS).T,SR).T; bed=(bed-mid*(env*.4)[:,None]).astype(np.float32)
# 游戏里全按准时的打击声
import os
def snd(k): a=rd(f'sfx/{k}.wav'); return a
G=Z(); V=dict(tap=.4,slap=1,crack=.7,kid=.17,cheer=.34,gong=.4,stretch=.2,release=.36)
def pl(o,k,p,rate=1,v=1,d=None):
    a=snd(k); n=int(len(a)/rate); y=np.stack([np.interp(np.arange(n)*rate,np.arange(len(a)),a[:,c]) for c in(0,1)],1).astype(np.float32)
    if d: y=y[:int(d*SR)]; y[-480:]*=np.linspace(1,0,min(480,len(y)))[:,None] if len(y)>=480 else 1
    add(o,y*v*V[re.sub(r'\d','',k)],p)
def hits(o,kidshift,new):
    for i,(a,e,k) in enumerate(ev):
        p=at(0,a)
        if e: pl(o,'stretch',p,1,.9,(e-a)*SPB); pl(o,'release',at(0,e))
        else: pl(o,['tap','tap2','tap3'][i%3],p,1,1.5 if new else 1)
        pl(o,'kid',p,2**((k+kidshift-80.2)/12),1)
        if new: add(o,tang(105,.26),p)                     # 每按一下多一记小鼓的“咚”
    for j,br in enumerate(range(7,22,2)):
        p=at(br); ln=j+3; pl(o,'slap',p,1,.95); pl(o,'crack',p,.92); pl(o,'cheer',p+2400,1,.35+ln*.05); add(o,boom(.62+.04*j if new else .5,170 if new else 150,42 if new else 46,.6 if new else .42),p)
hits(G,SH,1)
def clip(x): # 软削波：只收最尖的峰，不动段落起伏
    y=np.abs(x); k=.7; return np.where(y>k,np.sign(x)*(k+(1-k)*np.tanh((y-k)/(1-k))),x).astype(np.float32)
from scipy.ndimage import minimum_filter1d,uniform_filter1d
def lim(x,c=.94): # 提前 3 毫秒看峰值，只往下压，不补增益
    r=np.minimum(1,c/np.maximum(np.abs(x).max(1),1e-6)); w=289; r=uniform_filter1d(minimum_filter1d(r,w),w); return (x*r[:,None]).astype(np.float32)
def master(x): return lim(clip(x*.9)*1.0)
g=np.ones(T,np.float32)
for a,b,tg in((7,11,-16.2),(11,15,-14.6),(15,16,-22.5),(16,17,-18.5),(17,22,-10.8)): g[(0 if a==7 else at(a)-300):(T if b==22 else at(b)-300)]=10**((tg-db(bed[at(a):at(min(b,21))]))/20)
g=np.convolve(np.pad(g,240,'edge'),np.ones(481)/481,'valid')[:T]; bed=bed*g[:,None]
lg=np.ones(T,np.float32)*.95; lg[at(15):at(17)-300]=.8; lg[at(17)-300:]=1.35; L=L*lg[:,None]
gg=np.ones(T,np.float32)*.5; gg[at(15)+int(.5*SR):at(17)-300]=.42; gg[at(17)-300:]=.62; G=G*gg[:,None]
h0=at(17)-300; mud=Pedalboard([HighpassFilter(180),LowpassFilter(420)])(bed[h0:].T,SR).T; bed[h0:]-=mud*.35
new=master(bed*.9+L); ge=np.convolve(np.abs(G).max(1),np.ones(480)/480,'same'); ge=np.clip(ge/.09,0,1); pr=Pedalboard([HighpassFilter(1400),LowpassFilter(5200)])(bed.T,SR).T
bg=(bed-pr*(ge*.5)[:,None])*(1-.16*ge)[:,None]; G2=G.copy(); G2[h0:]*=1.35; newg=master(bg*.84+L+G2)
# 旧版同一段，同样的打击规则
O=rd('bed.wav')[:,:2]
import librosa
rs=lambda f:librosa.resample(sf.read(f,dtype='float32')[0].T,orig_sr=sf.info(f).samplerate,target_sr=SR).T
old=Z()
for f in('bed','lead'):
    a=rs(f+'.wav'); m=np.abs(a[:int(.4*SR)]).max(1); i=np.where(m>m.max()*.5)[0][0]+int(.2*SR); y=a[i+int(F*BAR*SR)-int(.05*SR):][:T]; add(old,y,0)
GO=Z(); hits(GO,0,0); oldg=lim(Pedalboard([Compressor(-9,8,3,120),Gain(-1.1),Limiter(-.6,60)])((old*.66+GO).astype(np.float32).T,SR).T)
def lu(x): import pyloudnorm
for n,x in(('new2',new),('newg2',newg),('G',G),('L',L),('bed',bed)):
    sf.write(f'out/{n}.wav',np.clip(x,-1,1),SR)
    print('%-5s'%n,' '.join('%s%.1f'%(q,db(x[at(a):at(b)])) for q,a,b in(('招牌',7,11),('半拍',11,15),('蓄力1',15,16),('蓄力2',16,17),('高潮',17,21),('收尾',21,22))),'峰%.2f'%np.abs(x).max())
