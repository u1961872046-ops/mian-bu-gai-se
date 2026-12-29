import numpy as np,tinysoundfont as T,soundfile as sf,random
from chart import *
SR=48000;random.seed(7);TOT=(22*4+6)*SPB
# 音色：名字→(库,音色号)
P=dict(sanx=(0,106),koto=(0,107),suona=(0,111),tuba=(0,58),bass=(0,32),pizz=(0,45),basn=(0,70),brass=(0,61),taiko=(0,116),wblk=(0,115),kit=(128,0),bell=(0,112),trem=(0,44),accd=(0,21),clar=(0,71),xyl=(0,13),timp=(0,47),orch=(0,55),kalim=(0,108),fidd=(0,110))
E={k:[] for k in P}
def n(i,b,key,dur=.5,vel=90,hum=.006): E[i].append((max(0,b*SPB+random.gauss(0,hum)),dur*SPB,key,int(min(127,max(8,vel*random.uniform(.92,1.06))))))
K=dict(kick=36,snare=38,clap=39,hat=42,ohat=46,crash=49,china=52,tamb=54,cow=56,hwb=76,lwb=77,ride=51,rim=37,shak=82,tom1=50,tom2=47,tom3=43,splash=55)
def d(b,k,v=90,h=.004): n('kit',b,K[k],.4,v,h)
for bar in range(0,21):
    r,q=chord(bar);B=bar*4;t=[r+12+x for x in q]
    sec=0 if bar==0 else 1 if bar<5 else 2 if bar<7 else 3 if bar<11 else 4 if bar<15 else 5 if bar<17 else 6
    if bar==0:
        for i in range(4): n('wblk',B+i,[72,72,72,79][i],.3,118); d(B+i,'hat',70)
        d(B+3,'clap',95); d(B+3.5,'tom2',90); d(B+3.75,'tom3',95); n('tuba',B+3,43,.4,100); n('tuba',B+3.5,45,.4,105); continue
    # 低音：大号“蹦”，三弦“恰”
    w=[(0,r-12),(2,r-5)] if sec in(1,2) else [(0,r-12),(1.5,r-12),(2,r-5),(3.5,r-7+4)] if sec in(3,4) else [(0,r-12)] if sec==5 else [(0,r-12),(.5,r),(1,r-12),(1.5,r),(2,r-5),(2.5,r+7),(3,r-5),(3.5,r-3)]
    for b,k in w: n('tuba',B+b,k,.42,104); n('bass',B+b,k+12 if k<33 else k,.45,92)
    if sec!=5:
        for b in (.5,1.5,2.5,3.5):
            for k in t: n('sanx',B+b,k,.18,64 if sec<3 else 74)
    if sec==1 and bar%2==0: # 三弦小应答
        for i,(b,k) in enumerate([(3.25,72),(3.5,74),(3.75,76)]): n('sanx',B+b,k,.2,86)
    if sec==2:
        for i in range(16): n('koto',B+i/4,[t[0]+12,t[1]+12,t[2]+12,t[1]+12][i%4],.3,46+i*1.6)
        n('basn',B,r,1.6,84); n('basn',B+2,r-5,1.4,80)
    if sec==3:
        for b,k in [(0,0),(.75,2),(1.5,4),(2.25,2),(3,0),(3.5,2)]: n('sanx',B+b,t[0]+[0,2,4,7,9][[0,1,2,3,4][k]] ,.2,78)
        n('basn',B+3,r+7,.3,78); n('basn',B+3.5,r+4,.3,82)
    if sec in(4,6):
        for b in (0,1.5,3) if sec==4 else (0,.75,1.5,2.5,3.25):
            for k in t: n('brass',B+b,k,.22,86 if sec==4 else 100)
        for i in range(8): n('pizz',B+i/2,[t[0]+12,t[2]+12,t[1]+12,t[2]+12][i%4],.25,66)
    if sec==5:
        for k in t: n('trem',B,k+12,3.9,54+ (bar-15)*26)
        for i in range(16): n('sanx',B+i/4,t[i%3]+12,.15,34+(bar-15)*30+i*2)
    # 鼓
    if sec in(1,2):
        d(B,'kick',100); d(B+2,'kick',92); d(B+1,'clap',84); d(B+3,'clap',90)
        for i in range(8): d(B+i/2,'hwb' if i%2 else 'lwb',58+12*(i%4==0))
        if bar==4: [d(B+3+i/4,'tom'+'1223'[i],84+i*8) for i in range(4)]
        if bar==6: [n('taiko',B+2+i/4,48,.3,60+i*8) for i in range(8)]
    if sec in(3,4):
        for b in (0,1.5,2.5): d(B+b,'kick',104)
        for b in (1,3): d(B+b,'snare',92); d(B+b,'clap',86)
        for i in range(8): d(B+i/2,'hat' if i!=7 else 'ohat',62+18*(i%2))
        for b in (.75,2.75): n('wblk',B+b,79,.2,84)
        if sec==4:
            for i in range(16): d(B+i/4,'tamb',30+26*(i%4==2))
            n('taiko',B,45,.4,100); n('taiko',B+2.5,45,.4,86)
        if bar in(10,14): [d(B+3+i/4,'snare',70+i*14) for i in range(4)]
    if sec==5:
        n('taiko',B,41,.8,118); n('taiko',B+2,41,.8,100+(bar-15)*10)
        if bar==16: [d(B+2+i/4,'snare',44+i*10) for i in range(8)]; [n('taiko',B+2+i/4,48,.3,60+i*8) for i in range(8)]
        else: d(B+1,'rim',70); d(B+3,'rim',74)
    if sec==6:
        for i in range(4): d(B+i,'kick',110); d(B+i+.5,'ohat',80)
        for b in (1,3): d(B+b,'snare',104); d(B+b,'clap',100)
        for i in range(16): d(B+i/4,'tamb',36+30*(i%4==2))
        n('taiko',B,45,.4,112); n('taiko',B+1.5,45,.4,96); n('taiko',B+2.5,45,.4,104)
        for k in t[1:]: n('fidd',B,k+12,1.8,60); n('fidd',B+2,k+12,1.8,64)
        if bar==20: [d(B+3+i/4,'tom'+'1223'[i],100+i*8) for i in range(4)]
    if bar in(1,7,11,17): d(B,'crash',96 if bar<17 else 116); d(B,'china',70) if bar>6 else 0
# 收尾
B=84;
for k in (24,36): n('tuba',B,k+12,1.6,120)
for k in (48,60,64,67,72,76): n('brass',B,k,1.4,112); n('sanx',B,k,1.2,110)
d(B,'kick',124);d(B,'crash',124);d(B,'china',118); n('taiko',B,38,1.5,127); n('timp',B,36,1.5,120); n('orch',B,48,.6,100)
n('tuba',B+2,36,.3,110); n('wblk',B+1.5,79,.2,110); n('wblk',B+2,72,.2,120); [n('sanx',B+2,k,.4,104) for k in (60,67,72)]
# 主旋律：古筝打头、唢呐接，长音唢呐滑进去
L={'koto':[],'suona':[],'xyl':[],'kalim':[]}
for a,e,k in notes():
    if a>=84: k=84
    dur=(e-a) if e else .42
    L['koto'].append((a*SPB,dur*SPB,k,104)); L['kalim'].append((a*SPB,dur*SPB,k,74))
    if e or a>=68: L['suona'].append((a*SPB,max(dur,.3)*SPB*.95,k,88 if e else 78))
    if 44<=a<60: L['xyl'].append((a*SPB,.3,k+12,70))
def render(ev,p,slide=False):
    s=T.Synth(samplerate=SR,gain=-6); i=s.sfload('sf/mg.sf3'); ch=9 if p[0]==128 else 0; s.program_select(ch,i,p[0],p[1],p[0]==128)
    q=[]
    for t,du,k,v in ev: q+= [(t,1,k,v),(t+du,0,k,0)]
    q.sort(key=lambda x:(x[0],x[1])); out=[];pos=0
    for t,on,k,v in q+[(TOT,2,0,0)]:
        m=max(0,int(t*SR)-pos)
        if m: out.append(np.frombuffer(s.generate(m),np.float32).reshape(-1,2).copy()); pos+=m
        if on==1:
            if slide: s.pitchbend(ch,8192-3400)
            s.noteon(ch,k,v)
            if slide:
                for z in range(1,7): out.append(np.frombuffer(s.generate(480),np.float32).reshape(-1,2).copy()); pos+=480; s.pitchbend(ch,int(8192-3400*(1-z/6)**1.5))
        elif on==0: s.noteoff(ch,k)
    a=np.concatenate(out); return a[:int(TOT*SR)]
if __name__=='__main__':
    import os; os.makedirs('st',exist_ok=True)
    for k,ev in E.items():
        if ev: a=render(ev,P[k]); sf.write(f'st/{k}.wav',a,SR,subtype='FLOAT'); print(k,len(ev),'rms',round(float(np.sqrt((a**2).mean())),4),'peak',round(float(abs(a).max()),3))
    for k,ev in L.items(): a=render(ev,P[k],k=='suona'); sf.write(f'st/L_{k}.wav',a,SR,subtype='FLOAT'); print('L',k,len(ev),round(float(np.sqrt((a**2).mean())),4),round(float(abs(a).max()),3))
