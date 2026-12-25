#!/bin/bash
cd /home/user/storyos-research/storyos-author-study-01 && node harness/a.mjs R01 eval --script "$(cat sessions/R01/state.js)" -m "${1:-读状态}" | python3 -c "
import sys,json
d=json.loads(sys.stdin.readline())
v=d.get('value',d)
if isinstance(v,dict) and 'paras' in v:
    for p in v['paras'] or []: print(p['i'],p['tag'],p['id'],p['len'],p['text'])
    print('sel',json.dumps(v['sel'],ensure_ascii=False)); print('active',json.dumps(v['active'],ensure_ascii=False)); print('float',json.dumps(v['float'],ensure_ascii=False)); print(v['wordcount'])
else: print(json.dumps(d,ensure_ascii=False))
"
