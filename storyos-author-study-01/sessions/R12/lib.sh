R=/home/user/storyos-research/storyos-author-study-01
A=$R/sessions/R12/a.sh
S=$R/sessions/R12
state(){ $A eval --script "$(cat $S/state.js)" -m "${1:-读状态}"; }
logger(){ $A eval --script "$(cat $S/logger.js)" -m "装焦点记录器" >/dev/null; }
newproj(){ # $1 title
  $A home -m "回首页" >/dev/null
  $A fill --label 项目标题 --value "$1" -m "新建作品 $1" >/dev/null
  $A click --role button --name 创建项目 -m "创建项目" >/dev/null
  $A waitfor --role button --name 新建 --exact true --quiet true >/dev/null
  sleep 1; logger; $A url
}
newchap(){ # opens the new-chapter title box
  $A click --role button --name 新建 --exact true --quiet true -m "点 新建" >/dev/null
  $A click --role menuitem --name 创建章 --quiet true -m "点 创建章" >/dev/null
}
load(){ echo "load=$(cut -d' ' -f1 /proc/loadavg)"; }
BODY="雨下了一整夜，她在窗前等一封不会来的信。巷口的路灯坏了三天，没有人来修。"
NET=$S/net.jsonl
N0=0
opstart(){ N0=$(wc -l < $NET); T0=$(date +%s.%N); }
opend(){ # $1 label
  sleep ${2:-0.5}
  local reqs=$(tail -n +$((N0+1)) $NET | python3 -c "
import sys,json
out=[]
for l in sys.stdin:
    try: r=json.loads(l)
    except: continue
    if r.get('method') and r['method']!='GET' and 'anti-forgery' not in r['path']:
        out.append(r['method']+' '+r['path'].split('/')[-1][:20]+('/'+r['path'].split('/')[-2][:8] if r['path'].split('/')[-1] in ('chapters',) else '')+'='+str(r['status'])+('!'+r['failure'] if r.get('failure') else ''))
    if r.get('method')=='GET' and r.get('status') and r['status']>=400: out.append('GET '+r['path'].split('/')[-1][:20]+'='+str(r['status']))
    if r.get('console_error'): out.append('console:'+r['console_error'][:80])
print(' '.join(out))")
  local st=$($A eval --script "$(cat $S/msg.js)" -m "op $1 之后读提示与目录" | python3 -c "import sys,json; print(json.dumps(json.loads(sys.stdin.readline())['value'],ensure_ascii=False))")
  echo "[$(date +%H:%M:%S.%N | cut -c1-12)] OP $1 | $reqs | $st"
}
