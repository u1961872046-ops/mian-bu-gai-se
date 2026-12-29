# 整首燃曲：python mix_full.py <临时目录>。写出 bed/lead/loop 和 music.js
import sys,os,io,zipfile,subprocess,base64,random,numpy as np,soundfile as sf
from pedalboard import *
from scipy.ndimage import minimum_filter1d,uniform_filter1d
from chart_new import notes
sys.stdout.reconfigure(encoding='utf8'); random.seed(3); rng=np.random.default_rng(5)
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; ONE=HERE+'../one/'; W=sys.argv[1].rstrip('/\\')+'/'; os.makedirs(W,exist_ok=True)
SR=48000; SPB=60/112; BAR=4*SPB; BB=240/110; R=112/110; SH=3+12*np.log2(R); T=int((22*BAR+2.2)*SR)
at=lambda bar,b=0:int((bar*4+b)*SPB*SR); rd=lambda f:sf.read(f,dtype='float32')[0]; db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9)
if not os.path.exists(W+'vocals.wav'):
    z=zipfile.ZipFile(HERE+'FestivalClash_补唢呐版_分轨.zip'); ps=[]
    for n in('drums','bass','other','vocals'): open(W+n+'.m4a','wb').write(z.read(n+'.m4a')); ps.append(subprocess.Popen(['ffmpeg','-y','-loglevel','error','-i',W+n+'.m4a','-ar','48000','-ac','2',W+n+'.wav']))
    [p.wait() for p in ps]
full=rd(HERE+'FestivalClash_补唢呐版.wav'); dr,ba,ot,vo=[rd(W+n+'.wav') for n in('drums','bass','other','vocals')]; k=min(len(ot),len(vo)); me=ot[:k]+vo[:k]
def cut(a,bar,n,off):
    s=(.104+bar*BB+off)*SR; k=int(n*BAR*SR); pre,post=240,int(.03*SR); x=s+(np.arange(-pre,k+post))*R; g=np.stack([np.interp(x,np.arange(len(a)),a[:,c]) for c in(0,1)],1).astype(np.float32); w=np.ones(len(g));w[:pre]=np.linspace(0,1,pre);w[-post:]=np.linspace(1,0,post); return g*w[:,None],pre
def add(o,g,p):
    a=max(0,-p); e=min(len(g),len(o)-p)
    if e>a:o[p+a:p+e]+=g[a:e]
Z=lambda:np.zeros((T,2),np.float32); D,BS,M,X=Z(),Z(),Z(),Z()
#      游戏小节 原曲小节 几小节 重拍修正 鼓 低音 旋律
PLAN=[(1,0,4,-.0235,.85,.35,1.0),(5,4,2,-.0235,.85,.75,1.0),(7,8,4,-.0235,.80,.72,1.0),(11,28,4,-.0240,1.0,.92,1.05),(15,33,2,-.0235,.55,0,1.25),(17,40,4,-.0225,1.32,1.22,.38)] # 高潮伴奏自带的唢呐碎句压低，免得和主旋律打架
for g,s,n,off,a,b,m in PLAN:
    for buf,src,v in((D,dr,a),(BS,ba,b),(M,me,m)):
        if v: x,p=cut(src,s,n,off); add(buf,x*v,at(g)-p)
x,p=cut(full,48,.45,-.0310); q=int(.3*SR); x[-q:]*=np.linspace(1,0,q)[:,None]**2; add(D,x*1.25,at(21)-p)
st=lambda a:np.stack([a,a],1).astype(np.float32)
def boom(v=1,f0=170,f1=44,d=.5):
    t=np.arange(int(d*SR))/SR; ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*38))/SR; a=np.sin(ph)*np.exp(-t*3.25/d); n=rng.normal(size=len(t))*np.exp(-t*260)*.5; return st(np.tanh((a+n)*1.8)*v)
def tang(f=150,v=1):
    t=np.arange(int(.22*SR))/SR; a=np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t*60)))/SR)*np.exp(-t*17); n=rng.normal(size=len(t))*np.exp(-t*110)*.45; return st((a+n)*v)
def one(f,th=.12):
    a=rd(ONE+f+'.wav'); a=a if a.ndim>1 else st(a); m=np.abs(a).max(1); return a[max(0,np.where(m>th*m.max())[0][0]-60):]/m.max()
ban=one('ban',.3); gong=one('gong')
for i in range(4): add(X,ban*(.8 if i<3 else 1),at(0,i)) # 数拍
for i,(b,f) in enumerate(((3,165),(3.25,150),(3.5,135),(3.75,118))): add(X,tang(f,.5+.14*i),at(0,b)); add(X,tang(170-18*i,.3+.07*i),at(14,3+i/4)); add(X,tang(165-15*i,.3+.06*i),at(6,3+i/4))
b=0.
while b<6.95: u=b/7; add(X,tang(120+90*u,.10+.42*u**1.6),at(15,b)); b+= .5 if b<4 else .25 if b<6 else .125
n=int(6.95*SPB*SR); t=np.arange(n)/n; wn=rng.normal(size=(n,2)).astype(np.float32); out=np.zeros_like(wn); H=2400
for i in range(0,n,H): c=300*28**(i/n); seg=wn[max(0,i-1200):i+H]; out[i:i+H]=Pedalboard([HighpassFilter(c*.7),LowpassFilter(min(18000,c*2.2))])(seg.T,SR).T[-len(wn[i:i+H]):]
add(X,out*(t**2.4*.22)[:,None].astype(np.float32),at(15))
s=at(16,3)
for q in(D,BS,M,X): q[s-480:s]*=np.linspace(1,0,480)[:,None]; q[s:at(17)-300]*=0
add(X,ban*.75,at(16,3.5)); add(X,gong*.42,at(17)); add(X,gong*.6,at(21)); add(X,boom(.95,190,38,.95),at(17)); add(X,boom(1.,190,36,1.2),at(21))
for br in(17,18,19,20):
    for q,v in((0,.40),(1.5,.30),(2,.34),(3.5,.30)): add(X,tang(92,v),at(br,q))
# 主旋律：琵琶；高潮再加低八度唢呐顶在前面
PI=[(67.07,one('pipa_g4')),(69.17,one('pipa_a5')),(72.17,one('pipa_c5')),(76.17,one('pipa_e5'))]; SU=[(72,one('suona_c5')),(79,one('suona_g5'))]; L=Z()
def pluck(p,key,v,d,S=PI,atk=0):
    key+=SH; f,a=min(S,key=lambda q:abs(q[0]-key)); r=2**((key-f)/12); n=int(min(len(a)/r,d*SR+.12*SR)); y=np.stack([np.interp(np.arange(n)*r,np.arange(len(a)),a[:,c]) for c in(0,1)],1).astype(np.float32); e=min(n,int(.08*SR)); y[-e:]*=np.linspace(1,0,e)[:,None]; add(L,y*v,p)
for a,e,k in notes():
    p=at(0,a); hot=68<=a<84; v=1.1 if hot else 1
    if e:
        d=(e-a)*SPB; q=0; pluck(p,k,v,.3); pluck(p,k-12,.55*v,.6)
        while q<d-.03: pluck(p+int((q+random.uniform(-.004,.004))*SR) if q else p,k,v*(.3+.62*min(1,q/.3))*(.62+.3*q/d),.2); q+=SPB/6
    else: pluck(p,k,v,.55); pluck(p+190,k-12,.5*v,.4)
    if 28<=a<60: pluck(p,k,.2,(e-a)*SPB if e else .2,SU)
    if hot and a>=76: pluck(p+240,k+12,.22,.3) # 512 根以后再叠高八度
    if hot: [pluck(p,k-o,v2,(e-a)*SPB if e else .24,SU) for o,v2 in((12,.62),(0,.24))] # 低八度唢呐托厚度，原调薄薄一层提亮；八度关系全程固定，旋律线才不断
for q,k in enumerate((57,64,69,72,76,81,93)): pluck(at(21)+int(q*.032*SR),k,.9-q*.03,1.6)
# 混音
par=np.tanh(Pedalboard([HighpassFilter(110)])(D.T,SR).T*4)*.17
D=Pedalboard([PeakFilter(62,2.5,1),PeakFilter(3400,3,.8),HighShelfFilter(7500,5)])((D+par).T,SR).T
M=Pedalboard([HighpassFilter(220),PeakFilter(2600,2,.8),HighShelfFilter(8000,2),Reverb(room_size=.3,wet_level=.1,dry_level=1)])(M.T,SR).T*1.5
L=Pedalboard([HighpassFilter(200),PeakFilter(3000,1.5,1),Compressor(-20,3,3,90),Reverb(room_size=.28,wet_level=.15,dry_level=1)])(L.T,SR).T
L*=10**((-19.5-db(L[at(7):at(15)]))/20); bed=D+BS+M+X
env=np.convolve(np.abs(L).max(1),np.ones(1440)/1440,'same'); env=np.clip(env/.1,0,1); mid=Pedalboard([HighpassFilter(900),LowpassFilter(3800)])((M+BS).T,SR).T; bed=(bed-mid*(env*np.where(np.arange(T)>=at(17),.62,.4))[:,None]).astype(np.float32)
SEC=[('数拍',0,1,-21),('教点',1,5,-18),('教按',5,7,-17.2),('招牌',7,11,-16.2),('半拍',11,15,-14.6),('蓄力1',15,16,-22.5),('蓄力2',16,17,-18.5),('高潮',17,22,-11)]
g=np.ones(T,np.float32)
for nm,a,b,tg in SEC: g[(0 if a==0 else at(a)-300):(T if b==22 else at(b)-300)]=10**((tg-db(bed[at(a):at(min(b,21))]))/20)
g=np.convolve(np.pad(g,240,'edge'),np.ones(481)/481,'valid')[:T]; bed=bed*g[:,None]
def lvl(x,q): e=db(L[at(q[0]):at(q[1])]); return 10**((x-e)/20)
lg=np.ones(T,np.float32); 
for a,b,x in((0,7,-20.5),(7,11,-20),(11,15,-19.5),(15,17,-22),(17,22,-13.2)): lg[(0 if a==0 else at(a)-300):(T if b==22 else at(b)-300)]=lvl(x,(max(a,1),min(b,21)))
L=L*lg[:,None]; h0=at(17)-300; bed[h0:]-=Pedalboard([HighpassFilter(180),LowpassFilter(420)])(bed[h0:].T,SR).T*.35
def clip(x): y=np.abs(x); k=.7; return np.where(y>k,np.sign(x)*(k+(1-k)*np.tanh((y-k)/(1-k))),x).astype(np.float32)
def lim(x,c=.94): r=np.minimum(1,c/np.maximum(np.abs(x).max(1),1e-6)); r=uniform_filter1d(minimum_filter1d(r,289),289); return (x*r[:,None]).astype(np.float32)
L[h0:]=Pedalboard([PeakFilter(3600,-5.5,.7),HighShelfFilter(7500,-4)])(L[h0:].T,SR).T; bed[h0:]=Pedalboard([PeakFilter(4200,-2,.8)])(bed[h0:].T,SR).T # 高潮收一点刺耳的频段
bed=lim(clip(bed*.9)); L=lim(clip(L*.95))
# 结局页循环：招牌句 8 小节，调暗一点
lp=np.zeros((int(8*BAR*SR),2),np.float32)
for src,v in((dr,.6),(ba,.6),(me,1.4)):
    x,p=cut(src,8,8,-.0235); lp+=x[p:p+len(lp)]*v
f=480; lp[:f]*=np.linspace(0,1,f)[:,None]; lp[-f:]*=np.linspace(1,0,f)[:,None]; lp=Pedalboard([HighpassFilter(45),LowpassFilter(6500)])(lp.T,SR).T; lp*=10**((-19-db(lp))/20)
js=[]
for n,a,br in(('bed',bed,'160k'),('lead',L,'112k'),('loop',np.concatenate([lp,lp[:4800]]),'96k')):
    p0=np.zeros((int(.25*SR),2),np.float32); p0[2400:2412]=.95; sf.write(W+n+'.wav',np.concatenate([p0,np.clip(a,-1,1)]),SR); js.append((n,subprocess.Popen(['ffmpeg','-y','-loglevel','error','-i',W+n+'.wav','-ar','44100','-b:a',br,W+n+'.mp3'])))
for n,p in js: assert p.wait()==0
open(W+'music.js','w',encoding='utf8').write('// 配乐：伴奏 bed、主旋律 lead、结局页循环 loop。自动生成，不要手改\nconst MUSIC = {\n'+''.join(f"  {n}: '{base64.b64encode(open(W+n+'.mp3','rb').read()).decode()}',\n" for n,_ in js)+'};\n')
sf.write(W+'song.wav',lim(bed+L),SR); print('music.js',os.path.getsize(W+'music.js')//1024,'KB')
for nm,a,b,_ in SEC: print(nm,'伴奏%.1f 旋律%.1f 合%.1f'%(db(bed[at(a):at(b)]),db(L[at(a):at(b)]),db((bed+L)[at(a):at(b)])),end=' | ')
print(); e=np.convolve(np.abs(D.mean(1)),np.ones(48)/48,'same'); print('鼓落点ms',[round((int(np.argmax((lambda z:z>.35*z.max())(e[at(b)-960:at(b)+2400])))-960)/48) for b in range(1,22)])
