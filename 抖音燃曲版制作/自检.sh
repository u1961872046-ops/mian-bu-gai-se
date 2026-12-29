# 抖音版自检：bash 自检.sh <输出目录> [dpr] [用例.json]。推荐流和详情页同时跑
export PYTHONIOENCODING=utf8; CLI="D:/create/douyin-card/tools/douyin-interact-bridge-cli/douyin-interact-bridge-cli.exe"; P="${PKG:-D:/create/douyin-card/面不改色/lamian-game/抖音燃曲版}"; O="$1"; D="${2:-1}"; mkdir -p "$O"; rm -rf "$O/feed" "$O/detail"
A=(); [ -n "$3" ] && A=(--actions "$3")
(timeout 105 "$CLI" preview "$P" --scene feed --selftest-browser auto --dpr "$D" "${A[@]}" --evidence "$O/feed" --json > "$O/feed.json" 2>"$O/feed.err") & (sleep 1; timeout 80 "$CLI" preview "$P" --scene detail --selftest-browser auto --dpr 1 --evidence "$O/detail" --json > "$O/detail.json" 2>"$O/detail.err") & wait
python - "$O" <<'P'
import json,sys
for k in('feed','detail'):
    d=json.load(open(f'{sys.argv[1]}/{k}.json',encoding='utf8')); s=d.get('selftest') or {}; r=d.get('report') or {}
    print(k,'通过' if d.get('ok') else '没过',d.get('error') or '',{x:s.get(x) for x in('startup','round_trip','actions','dpr_layout_mismatch') if x in s},'报错',r.get('errors'),'首帧',r.get('first_playable_frame_ms'))
    for run in s.get('pixel_ratio_runs') or [s]:
        for t in run.get('steps') or []: print('   ',run.get('pixel_ratio') or run.get('dpr'),t.get('id'),t.get('status') or t.get('result') or t.get('passed'),t.get('error_code') or '',json.dumps(t.get('observed'),ensure_ascii=False)[:150])
P
