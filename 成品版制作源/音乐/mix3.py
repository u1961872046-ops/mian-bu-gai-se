import numpy as np,soundfile as sf,subprocess,base64,os,random
from pedalboard import *
from chart import notes
from song import render,K,SPB,E as EV,n as nn,d as dd
SR=48000;BAR=4*60/112;random.seed(3);T=int((BAR*22+2.2)*SR)
def act(a): m=np.abs(a).max(1);h=2400;e=np.array([np.sqrt((a[i:i+h]**2).mean()) for i in range(0,len(a),h)]);q=e[e>e.max()*.12];return np.sqrt((q**2).mean())
b,_=sf.read('g/b.wav',dtype='float32'); b*=.14/act(b)
out=np.zeros((T,2),np.float32); X=int(.010*SR); pre=int(.007*SR) # 在重拍前 7 毫秒处接，避开鼓头
MAP={**{i:i for i in range(1,15)},15:17,16:19,17:20,18:21,19:22,20:23}
GN={1:1.3,2:1.3,3:1.3,4:1.35,15:1.35,16:1.3,**{i:.84 for i in range(5,15)}}
def put(src,dst,L=BAR,g=1,tail=0,X=X):
    s=int((src-1)*BAR*SR)-pre;n=int(L*SR)+X+tail;p=int(dst*BAR*SR)-pre;c=np.zeros((n,2),np.float32);s0=max(0,s);k=min(len(b),s+n)-s0;c[s0-s:s0-s+k]=b[s0:s0+k];w=np.ones(n);w[:X]=np.sin(np.linspace(0,np.pi/2,X))**2;t=X if not tail else tail;w[-t:]=np.cos(np.linspace(0,np.pi/2,t))**2;out[p:p+n]+=c*w[:,None]*g
for d,s in MAP.items(): put(s,d,g=GN.get(d,1.0 if d<17 else 1.2),X=int(.02*SR) if d>16 else X)
q=int(15*BAR*SR);out[q-int(.05*SR):q-pre]*=np.linspace(1,.25,int(.05*SR)-pre)[:,None] # 进蓄力前轻轻收一下
put(21,20.86,L=.14*BAR,g=1.12) # b 的最后一小节短一点，用别处补齐
put(20,21,L=.30*BAR,g=1.15,tail=int(.5*SR)) # 最后一下
bed=Pedalboard([HighpassFilter(30),PeakFilter(90,2,.9),PeakFilter(2200,-2.5,.8),HighShelfFilter(8000,1.5),Compressor(-17,2.2,18,100)])(out.T,SR).T
# 自己加的铺垫和点睛：数拍的梆子、第 16 小节滚奏、锣、镲
for k in EV: EV[k].clear()
for i in range(4): nn('wblk',i,[72,72,72,79][i],.3,120,0); dd(i,'hwb',90,0)
dd(3.5,'tom2',84);dd(3.75,'tom3',92)
for i in range(14): dd(64+i/4,'snare',30+i*6)
dd(67.5,'hwb',122,0) # 最后半拍全停，只留一声梆子
for i in range(8): (nn('taiko',66+i/4,45+i//2,.3,64+i*8) if i<6 else 0)
for i in range(4): nn('taiko',60+i,41,.5,96+i*5)
[dd(83+i/4,'tom'+'1223'[i],104+i*7) for i in range(4)];[nn('taiko',83+i/4,44+i,.3,100+i*8) for i in range(4)];dd(68,'crash',118);dd(68,'china',90);dd(76,'crash',100);dd(84,'crash',124);dd(84,'china',112);nn('taiko',84,38,1.4,127);nn('taiko',68,38,1,120)
for q in range(68,84,2): nn('taiko',q,41,.5,100); nn('taiko',q+1.5,46,.3,84)
for q in range(272,336): dd(q/4,'hwb' if q%4 else 'lwb',46+26*(q%4==2)+14*(q%8==0)) # 高潮的密板
P=dict(kit=(128,0),taiko=(0,116),wblk=(0,115));ex=np.zeros((T,2),np.float32)
for k,g in (('kit',.95),('taiko',2.2),('wblk',2.4)): a=render(EV[k],P[k]);m=min(T,len(a));ex[:m]+=a[:m]*g
def one(f,g=1): a,sr=sf.read('one/'+f+'.wav',dtype='float32');a=a if a.ndim>1 else a[:,None].repeat(2,1);m=np.abs(a).max(1);i=np.where(m>.12*m.max())[0][0];a=a[max(0,i-60):];return a/np.abs(a).max()*g
g=one('gong',.5)
for t,v in ((68,.8),(84,1.)): s=int(t*SPB*SR);m=min(len(g),T-s);ex[s:s+m]+=g[:m]*v
ex=Pedalboard([HighpassFilter(40),Compressor(-16,3,4,80),Reverb(room_size=.35,wet_level=.09,dry_level=1,damping=.6)])(ex.T,SR).T
# 琵琶主旋律
PI=[(67.07,one('pipa_g4')),(69.17,one('pipa_a5')),(72.17,one('pipa_c5')),(76.17,one('pipa_e5'))]
def pluck(L,t,key,v,dur):
    f,a=min(PI,key=lambda q:abs(q[0]-key));r=2**((key-f)/12);n=int(min(len(a)/r,dur*SR+.12*SR));y=np.stack([np.interp(np.arange(n)*r,np.arange(len(a)),a[:,c]) for c in (0,1)],1);y[-int(.08*SR):]*=np.linspace(1,0,int(.08*SR))[:,None];s=int(t*SR);m=min(n,T-s);L[s:s+m]+=y[:m]*v
lead=np.zeros((T,2),np.float32)
for a,e,k in notes():
    t=a*SPB
    if e: # 长音：轮指，越来越密越来越响
        d=(e-a)*SPB;q=0;pluck(lead,t,k,1,.3);pluck(lead,t,k-12,.55,.6)
        while q<d-.03: pluck(lead,t+q+random.uniform(-.004,.004),k,(.3+.62*min(1,q/.3))*(.62+.3*q/d)+random.uniform(-.05,.05),.2); q+=60/112/6
    else: pluck(lead,t,k,1,.55); pluck(lead,t+.004,k-12,.5,.4)
    if 68<=a<84:
        for z in range(5): pluck(lead,t+z*.066,k+12 if k<79 else k,.2+.03*z,.12) # 高八度轮指
    if a>=68: pluck(lead,t+.008,k-5 if (k-5)%12 in(0,2,4,7,9) else k-12,.4,.3)
fz=int(68*SPB*SR);lead[fz:]*=1.42;hot=Pedalboard([PeakFilter(4000,2.5,.9)])(lead[fz:].T,SR).T;lead[fz:]=hot
for q,k in enumerate((60,64,67,72,76,79,84)): pluck(lead,84*SPB+.03+q*.032,k,.8-q*.03,2.0) # 收尾扫弦
for q,k in enumerate((84,79,76,72)): pluck(lead,86*SPB+q*.03,k,.5,1.6)
lead=Pedalboard([HighpassFilter(170),PeakFilter(1100,2,.9),PeakFilter(3000,-1,1),Compressor(-20,3,3,90),Reverb(room_size=.28,wet_level=.17,dry_level=1,damping=.5)])(lead.T,SR).T; lead*=.15/act(lead)
# 主旋律响的时候伴奏中频让一让
bed=bed+ex*.75
env=np.abs(lead).max(1);h=int(.03*SR);env=np.convolve(env,np.ones(h)/h,'same');env=np.clip(env/.12,0,1);mid=Pedalboard([HighpassFilter(900),LowpassFilter(3600)])(bed.T,SR).T;dk=np.full(T,.3);dk[int(68*SPB*SR):]=.45;bed=bed-mid*(env*dk)[:,None]
bed=bed.astype(np.float32);pk=.93/np.percentile(np.abs(bed),99.99);bed=np.tanh(bed*pk*.92)
lead=np.tanh(lead*pk*.92)
sf.write('preview.wav',Pedalboard([Gain(-2),Limiter(-1,80)])((bed+lead).astype(np.float32).T,SR).T,SR)
for n,a in (('bed',bed),('lead',lead)):
    p0=np.zeros((int(.25*SR),2),np.float32); p0[2400:2412]=.95; sf.write(n+'.wav',np.concatenate([p0,a]),SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',n+'.wav','-ar','44100','-b:a','144k' if n=='bed' else '112k',n+'.mp3'],check=True); print(n,round(float(np.abs(a).max()),2),'响度',round(20*np.log10(act(a)),1),os.path.getsize(n+'.mp3')//1024,'KB')
gr,_=sf.read('g/groove1.wav',dtype='float32'); L=int(8*BAR*SR); o=int(-.011*SR); a=np.roll(gr[:L+4800],o,0); lp=a[:L].copy(); f=480; lp[:f]=lp[:f]*np.linspace(0,1,f)[:,None]+gr[L+o*-1:L+o*-1+f]*np.linspace(1,0,f)[:,None]
lp=Pedalboard([HighpassFilter(60),LowpassFilter(5200),Gain(-3)])(lp.T,SR).T; lp*=.09/act(lp); p0=np.zeros((int(.25*SR),2),np.float32);p0[2400:2412]=.95; sf.write('loop.wav',np.concatenate([p0,lp,lp[:4800]]),SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i','loop.wav','-ar','44100','-b:a','96k','loop.mp3'],check=True); print('loop',os.path.getsize('loop.mp3')//1024,'KB')
open('music_new.js','w',encoding='utf8').write('// 配乐：伴奏 bed、主旋律 lead、结局页循环 loop。自动生成，不要手改\nconst MUSIC = {\n'+''.join(f"  {n}: '{base64.b64encode(open(n+'.mp3','rb').read()).decode()}',\n" for n in ('bed','lead','loop'))+'};\n')
for i in range(22): x=(bed+lead)[int(i*BAR*SR):int((i+1)*BAR*SR)]; print(i,round(20*np.log10(np.sqrt((x**2).mean())),1),end=' | ')
