# 把 v3 的喊声（MiniMax）和打击音效（GPT Sound）剪好、调匀，写进 成品版-燃曲版/js/sfx.js；没用到的旧喊声去掉
from pedalboard import *
import re,os,io,sys,base64,wave,numpy as np,soundfile as sf,librosa
sys.stdout.reconfigure(encoding='utf8'); H=os.path.dirname(os.path.abspath(__file__))+'/'; G=H+'../../../'
C={'start':('start_5',1.2,.2),'full':('full_4',1.7,.2),'serve':('serve_5',1.7,.2),'hit':('hit',.34,0),'boom':('boom',1.1,0),'pong':('pong',.35,0),'final':('final',2.4,0),'sparkle':('sparkle',.5,0)}
f=G+'成品版-燃曲版/js/sfx.js'; s=open(f,encoding='utf8').read(); E=dict(re.findall(r"(\w+): '([^']+)'",s)); [E.pop(k,None) for k in('hold','up','hao','nice','ouch','go','again','wow','broke')]
for k,(src,ln,rms) in C.items():
    a,sr=sf.read(H+src+'.wav',dtype='float32'); a=a.mean(1) if a.ndim>1 else a; h=int(sr*.001); e=np.array([np.abs(a[i:i+h]).max() for i in range(0,len(a)-h,h)]); th=.12 if rms else .2
    # 喊声：提亮让小音箱也听得清；剪开头时门槛放低、多留 30 毫秒，别把字头剪掉
    if rms: a=Pedalboard([HighpassFilter(150),PeakFilter(320,-3,1),PeakFilter(2400,8,.7),HighShelfFilter(5000,5),Compressor(-22,4,2,80),Reverb(room_size=.12,wet_level=.06,dry_level=1)])(np.pad(a,(0,int(.15*sr)))[None],sr)[0]; e=np.array([np.abs(a[i:i+h]).max() for i in range(0,len(a)-h,h)]) # 喊声提亮，小音箱也听得清
    p=max(0,int(np.argmax(e>(.035 if rms else th)*e.max()))*h-int(sr*(.03 if rms else .002))); b=a[p:p+int(ln*sr)]; b=librosa.resample(b,orig_sr=sr,target_sr=32000); n=64; b[:n]*=np.linspace(0,1,n); g=min(len(b)//3,3200); b[-g:]*=np.linspace(1,0,g)**1.5; b/=np.abs(b).max()
    if rms:
        for _ in range(20):
            if np.sqrt((b**2).mean())>=rms: break
            b=np.tanh(b*1.2); b/=np.abs(b).max()
    b*=.9; q=io.BytesIO(); w=wave.open(q,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(32000); w.writeframes((b*32767).astype(np.int16).tobytes()); w.close(); E[k]=base64.b64encode(q.getvalue()).decode()
    F=np.abs(np.fft.rfft(b*np.hanning(len(b)),2**17)); fq=np.fft.rfftfreq(2**17,1/32000); pk=fq[F.argmax()]; pw=F**2/ (F**2).sum(); c=np.abs(b); print(f"{k:8} 剪前{p/sr*1000:.0f}ms 长{len(b)/32000:.2f}s 起音{np.argmax(c>.7)/32:.0f}ms 主频{pk:.0f}Hz(音高{69+12*np.log2(max(pk,20)/440):.2f}) <120Hz {100*pw[fq<120].sum():.0f}% >3k {100*pw[fq>3000].sum():.0f}%")
open(f,'w',encoding='utf8').write('// 音效素材：拟音由 GPT 的 Sound 生成，师傅喊声用 MiniMax。由 成品版制作源/音效/v3/打包v3.py 更新，不要手改\nconst SFX = {\n'+''.join(f"  {k}: '{v}',\n" for k,v in E.items())+'};\n'); print(list(E),os.path.getsize(f)//1024,'KB')
