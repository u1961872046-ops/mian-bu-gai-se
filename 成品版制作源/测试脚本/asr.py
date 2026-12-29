# 用语音识别听实录里的每句喊声：python asr.py 视频...
import sys,subprocess,numpy as np,soundfile as sf,os,glob
from faster_whisper import WhisperModel
m=glob.glob('D:/LocalModels/huggingface/hub/models--mobiuslabsgmbh--faster-whisper-large-v3-turbo/snapshots/*')[0]
try: M=WhisperModel(m,device='cuda',compute_type='float16'); list(M.transcribe(np.zeros(16000,np.float32))[0])
except Exception as e: print('改用处理器',str(e)[:80]); M=WhisperModel(m,device='cpu',compute_type='int8',cpu_threads=8)
for f in sys.argv[1:]:
    w=f+'.wav'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f,'-vn','-ac','1','-ar','16000',w]); a,sr=sf.read(w,dtype='float32'); print(os.path.basename(f))
    for n,t in(('拉面来喽',.54),('好',19.56),('漂亮',28.13),('绷住别松手',32.68),('走你',35.99),('一千零二十四根',48.4)):
        c=a[int(max(0,t-.1)*sr):int((t+2)*sr)]; s,_=M.transcribe(c,language='zh',beam_size=5,condition_on_previous_text=False); print('  应为',n,'→ 听到',''.join(x.text for x in s) or '（没听出人声）')
