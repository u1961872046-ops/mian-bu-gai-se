import numpy as np,wave,sys,glob
def rd(f):
    w=wave.open(f);sr=w.getframerate();return np.frombuffer(w.readframes(w.getnframes()),np.int16).reshape(-1,w.getnchannels()).mean(1)/32768,sr
if __name__=='__main__':
  for f in sorted(glob.glob('*.wav')):
    if 'original' in f: continue
    a,sr=rd(f);h=int(sr*.005);e=np.array([np.sqrt((a[i:i+h]**2).mean()) for i in range(0,len(a)-h,h)]);p=e.max() or 1
    ab=np.where(e>.2*p)[0];q=np.where(e>.05*p)[0]
    print(f,'长',round(len(a)/sr,2),'峰',round(abs(a).max(),3),'起音ms',ab[0]*5,'最响ms',e.argmax()*5,'尾ms',q[-1]*5,'包络',''.join('▁▂▃▄▅▆▇█'[min(7,int(8*x/p))] for x in [e[i:i+8].max() for i in range(0,len(e),8)]))
