import numpy as np,wave,base64,io,os
from an import rd
D='d:/create/douyin-card/面不改色/lamian-game/'
O=D+'声音小样/音效/';os.makedirs(O,exist_ok=True)
C={'tap':('v2/tap_b',.4,.2,'扯面1'),'tap2':('v2/tap_a',.35,.2,'扯面2'),'tap3':('tap3',.5,.18,'扯面3'),'stretch':('v2/stretch_b',.3,1.3,'拉长'),'release':('release',.3,.34,'弹回'),'slap':('slap',.2,.5,'摔面'),'crack':('v2/crackslap',.3,.2,'摔面脆响'),'snap':('snap',.2,.42,'绷断'),'squeak':('squeak',.2,.45,'小脸叫'),'kid':('v2/kidB',.25,.16,'小脸唱'),'flop':('v2/flop_a',.3,.75,'泄气'),'cheer':('cheer',.3,2.0,'欢呼'),'bowl':('v2/bowl',.3,.6,'上碗'),
 'start':('v2/shout_start_r',.12,1.3,'喊-来嘞'),'nice':('v2/shout_good_r',.12,1.8,'喊-筋道'),'ouch':('v2/shout_bad_r',.12,1.4,'喊-哎哟'),'serve':('v2/shout_end_r',.12,1.8,'喊-上碗'),'gong':('../mus/one/gong',.12,1.8,'锣'),'go':('v2/shout_go_r',.12,.9,'喊-走着'),'again':('v2/shout_again_r',.12,.9,'喊-再来一把'),'wow':('v2/shout_wow_r',.12,.9,'喊-漂亮'),'hold':('v2/shout_hold_r',.12,1.3,'喊-绷住'),'full':('v2/shout_full_r',.12,1.5,'喊-一千零二十四'),'broke':('v2/shout_broke_r',.12,2.2,'喊-断喽')}
js=[]
for k,(src,th,ln,cn) in C.items():
    a,sr=rd(src+'.wav');h=int(sr*.002);e=np.array([np.sqrt((a[i:i+h]**2).mean()) for i in range(0,len(a)-h,h)]);s=max(0,np.where(e>th*e.max())[0][0]*h-int(sr*.004))
    b=a[s:s+int(ln*sr)].copy();f=int(sr*.002);b[:f]*=np.linspace(0,1,f);g=int(min(.25*len(b),sr*.12));b[-g:]*=np.linspace(1,0,g)**1.5
    # 降到 32k：先低通再插值
    n=63;t=np.arange(n)-31;ker=np.sinc(2*15000/sr*t)*np.hamming(n);ker/=ker.sum();b=np.convolve(b,ker,'same');m=int(len(b)*32000/sr);b=np.interp(np.arange(m)*sr/32000,np.arange(len(b)),b);b*=.9/abs(b).max()
    k2=1.0
    while np.sqrt((b**2).mean())<.11 and k2<6: b=np.tanh(b*1.15);b*=.9/abs(b).max();k2*=1.15  # 太尖太薄的压厚一点
    q=(b*32767).astype(np.int16).tobytes();f=io.BytesIO();w=wave.open(f,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(32000);w.writeframes(q);w.close();open(O+cn+'.wav','wb').write(f.getvalue())
    js.append(f"  {k}: '{base64.b64encode(f.getvalue()).decode()}',"); print(k,'剪掉前面',round(s/sr*1000),'毫秒，长',round(len(b)/32000,2),'响度',round(float(np.sqrt((b**2).mean())),3))
open(D+'成品版/js/sfx.js','w',encoding='utf8').write('// 音效素材：由 GPT 的 Sound 生成，师傅喊声用 MiniMax，已剪去空白、调匀音量。自动生成，不要手改；单独试听在 ../声音小样/音效/\nconst SFX = {\n'+'\n'.join(js)+'\n};\n')
print(os.path.getsize(D+'成品版/js/sfx.js')//1024,'KB')
