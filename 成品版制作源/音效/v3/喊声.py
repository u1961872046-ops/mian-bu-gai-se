# 师傅喊声：MiniMax 语音合成。只做几条最简单的，每条两个版本
import os,json,urllib.request,concurrent.futures as F,sys
sys.stdout.reconfigure(encoding='utf8'); K=os.environ['MINIMAX_API_KEY']; H=os.path.dirname(os.path.abspath(__file__))+'/'
L={'start':'拉面来喽！','hold':'绷住，别松手！','up':'走你！','serve':'面好喽，上碗！'}
def go(q):
    k,t,i=q; body=dict(model='speech-2.8-hd',text=t,stream=False,language_boost='Chinese',output_format='hex',voice_setting=dict(voice_id='Chinese (Mandarin)_Reliable_Executive',speed=[1.05,1.2][i],pitch=[1,0][i],vol=4,emotion=['happy','angry'][i]),audio_setting=dict(sample_rate=44100,format='wav',channel=1))
    r=urllib.request.Request('https://api.minimaxi.com/v1/t2a_v2',json.dumps(body).encode(),{'Authorization':'Bearer '+K,'Content-Type':'application/json'}); d=json.load(urllib.request.urlopen(r,timeout=40))
    if d['base_resp']['status_code']: return k,i,d['base_resp']
    open(f'{H}{k}_{i+5}.wav','wb').write(bytes.fromhex(d['data']['audio'])); return k,i+5,d['extra_info'].get('audio_length'),'毫秒',d['extra_info'].get('usage_characters'),'字符'
for r in F.ThreadPoolExecutor(3).map(go,[(k,t,i) for k,t in L.items() for i in(0,1)]): print(*r)
