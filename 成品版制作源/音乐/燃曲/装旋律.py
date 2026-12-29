# 换旋律：python 装旋律.py A|B|C <mix_full 的临时目录>。把谱面音高写进 game.js，把 music.js 复制过去（先用同一个 HOOK 跑过 mix_full.py）
import sys,os,re,shutil
os.environ['HOOK']=sys.argv[1]; import chart_new as c
G=os.path.dirname(os.path.abspath(__file__))+'/../../../成品版-燃曲版/js/'; s=open(G+'game.js',encoding='utf8').read(); a=s.index('const CHART'); e=s.index('];',a); blk=s[a:e]; it=iter(c.C)
new=re.sub(r"'([^']*)'",lambda m:"'"+next(it)+"'",blk); st=lambda t:re.sub(r':\d+','',t)
assert st(new)==st(blk) and next(it,None) is None; open(G+'game.js','w',encoding='utf8',newline='').write(s[:a]+new+s[e:]); shutil.copy(sys.argv[2]+'/music.js',G+'music.js'); print('已装旋律',sys.argv[1])
