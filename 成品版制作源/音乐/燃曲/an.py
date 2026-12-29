import sys,numpy as np,soundfile as sf,librosa
from scipy.signal import butter,sosfilt
sys.stdout.reconfigure(encoding='utf8')
f=sys.argv[1]; a,sr=sf.read(f,dtype='float32'); m=a.mean(1); y=librosa.resample(m,orig_sr=sr,target_sr=22050)
o=librosa.onset.onset_strength(y=y,sr=22050,hop_length=128); fr=22050/128
# 固定速度网格拟合：找最合适的 bpm 和起点
best=(0,)
for bpm in np.arange(108,116.01,.05):
    T=60/bpm*fr; n=int(len(o)/T)-1
    for ph in np.arange(0,T,1.5):
        v=o[np.minimum((ph+np.arange(n)*T).astype(int),len(o)-1)].mean()
        if v>best[0]: best=(v,bpm,ph/fr)
v,bpm,ph=best; print(f,'bpm %.2f'%bpm,'首拍 %.3f'%ph,'对比 %.2f'%(v/o.mean()))
# 逐段漂移
T=60/112
for s in range(0,int(len(m)/sr)-10,12):
    q=o[int(s*fr):int((s+12)*fr)]; r=max(((q[np.minimum(((p+np.arange(int(12/T)-1)*T)*fr).astype(int),len(q)-1)].mean(),p) for p in np.arange(0,T,.004)));print(' %ds 相位 %.3f'%(s,(s+r[1])%T),end='')
print(); B=4*60/bpm; db=lambda z:20*np.log10(np.sqrt((z**2).mean())+1e-9)
lo=sosfilt(butter(4,120,'low',fs=sr,output='sos'),m);hi=sosfilt(butter(4,5000,'high',fs=sr,output='sos'),m)
C=librosa.feature.chroma_cqt(y=y,sr=22050,hop_length=512);N='C C# D D# E F F# G G# A A# B'.split()
i=0
while (ph+(i+1)*B)*sr<len(m):
    s,e=int((ph+i*B)*sr),int((ph+(i+1)*B)*sr);c=C[:,int(s/sr*22050/512):int(e/sr*22050/512)].mean(1);t=[N[k] for k in np.argsort(-c)[:3]]
    print('小节%2d %5.1fs 总%6.1f 低%6.1f 高%6.1f %s'%(i,ph+i*B,db(a[s:e]),db(lo[s:e]),db(hi[s:e]),' '.join(t)));i+=1
