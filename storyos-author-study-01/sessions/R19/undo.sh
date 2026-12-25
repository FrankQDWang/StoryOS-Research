#!/bin/bash
# undo.sh <label> <key> <n> : presses <key> n times; after each: screenshot at once, then state. Appends to <label>.log
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R19"; label=$1; key=$2; n=$3; start=${4:-1}
for i in $(seq $start $((start+n-1))); do
  load=$(cut -d" " -f1 /proc/loadavg)
  $A eval --script "window.__rec&&(window.__rec.length=0)" >/dev/null
  $A press --key "$key" --quiet true -m "$label: $key 第${i}次" >/dev/null
  shot=$($A shot --name "$label-$i-at-once" | python3 -c "import sys,json; print(json.loads(sys.stdin.readline())['screenshot'])")
  $A wait --ms 900 --quiet true >/dev/null
  st=$($A eval --script "$(cat sessions/R19/state.js)" -m "$label: 第${i}次后的状态" | python3 -c "import sys,json; print(json.dumps(json.loads(sys.stdin.readline())['value'],ensure_ascii=False))")
  rec=$($A eval --script "JSON.stringify((window.__rec||[]).filter(r=>!r.ed))" | python3 -c "import sys,json; print(json.loads(sys.stdin.readline())['value'])")
  echo "{\"i\":$i,\"key\":\"$key\",\"load\":$load,\"shot\":\"$shot\",\"state\":$st,\"non_editor_mutations\":$rec}" | tee -a sessions/R19/$label.log | python3 -c "
import sys,json
d=json.loads(sys.stdin.read()); s=d['state']
print(d['i'],d['key'],'load',d['load'],'toc',s['toc'],'h',s['h'],s['count'],'focus',s['focus'][:30],'live',s['live'])
for e in s['eds']: print('    eds:',e)
muts=[m for m in d['non_editor_mutations'] if m.get('txt') or m['k']=='attr']
for m in muts[:12]: print('    mut:',json.dumps(m,ensure_ascii=False)[:230])
if len(muts)>12: print('    ... +',len(muts)-12,'more')
"
done
