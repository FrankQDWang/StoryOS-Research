#!/bin/bash
# usage: fault_attempt.sh <tag> <title> <watch-seconds> <fault args...>
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R06"
tag=$1; title=$2; watch=$3; shift 3
$A reopen -m "$tag：全新浏览器环境" >/dev/null
$A fill --label 项目标题 --value "$title" -m "$tag：新建作品" >/dev/null
$A click --role button --name 创建项目 -m "创建项目" | head -1
$A click --role paragraph --nth 0 -m "点击正文第一段" >/dev/null
$A eval --script "$(cat sessions/R06/scripts/poller.js)" -m "装轮询" >/dev/null
$A fault "$@" -m "$tag：注入故障 $*" | head -1
sessions/R06/scripts/run_typing.sh $tag 150 "风把门吹开了一条缝。" $watch | grep -E "load|typed"
$A eval --script "$(cat sessions/R06/scripts/dump.js)" -m "读 $tag 轮询记录" > sessions/R06/scripts/$tag-dump.json
python3 sessions/R06/scripts/analyze.py sessions/R06/scripts/$tag-dump.json
ctx=$(tail -1 sessions/R06/net.jsonl | python3 -c "import sys,json; print(json.loads(sys.stdin.read())['ctx'])")
python3 - "$ctx" <<'PY'
import json,sys,collections
ctx=int(sys.argv[1])
rows=[json.loads(l) for l in open('sessions/R06/net.jsonl')]
c=collections.Counter()
for r in rows:
    if r.get('ctx')!=ctx or 'path' not in r: continue
    p=r['path']
    if 'author-edit' in p: c[(r.get('method'), 'outcomes' if 'outcomes' in p else 'author-edits', r.get('status'), r.get('fault'), r.get('failure'))]+=1
for k,v in c.items(): print('NET',k,v)
for r in rows:
    if r.get('ctx')==ctx and ('console_error' in r or 'page_error' in r): print('ERR',r)
PY
