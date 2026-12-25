#!/bin/bash
# helper: a <cmd...>; st <note>; rec
H=/home/user/storyos-research/storyos-author-study-01/harness/a.mjs
D=/home/user/storyos-research/storyos-author-study-01/sessions/R15
a() { node $H R15 "$@"; }
st() { node $H R15 eval --script "$(cat $D/js/state.js)" -m "$1"; }
rec() { node $H R15 eval --script "$(cat $D/js/rec.js)" -m "装事件记录器（只读监听）"; }
load() { cut -d" " -f1 /proc/loadavg; }
newproj() { a home -m "回首页" >/dev/null; a fill --label 项目标题 --value "$1" -m "填标题 $1" >/dev/null; a click --role button --name 创建项目 -m "创建作品 $1" | head -1; sleep 1; }
# setup <title> <method:type|ime|paste> p1 p2 p3
setup() { newproj "$1"; a click --role paragraph --nth 0 -m "$1 点正文" | head -1; local m=$2; shift 2; local first=1
  for p in "$@"; do if [ $first = 0 ]; then a press --key Enter >/dev/null; fi; first=0
    case $m in type) a type --value "$p" -m "基础正文(type)" >/dev/null;; ime) a ime --value "$p" --delay 150 --letter 30 -m "基础正文(ime)" >/dev/null;; paste) a paste --value "$p" -m "基础正文(paste)" >/dev/null;; esac
  done
  a idle --quiet_ms 3000 -m "等保存" | head -1; rec >/dev/null; }
sel2() { a press --key Control+Home -m "光标到文首" >/dev/null; a press --key Shift+ArrowDown >/dev/null; a press --key Shift+End -m "选到第二段段末" >/dev/null; }
brief() { python3 -c "
import sys,json
for line in sys.stdin:
    try: d=json.loads(line)
    except Exception: print(line.strip()[:200]); continue
    v=d.get('value')
    if isinstance(v,dict):
        print('  sel=',repr(v['sel']),'| anchor',v['anchor'] and (v['anchor']['para'],v['anchor']['offset']),'focus',v['focus'] and (v['focus']['para'],v['focus']['offset']))
        print('  paras=',json.dumps(v['paras'],ensure_ascii=False),'ids=',v['ids'])
        ev=v.get('ev') or []
        ev=[e for e in ev if 'compositionupdate' in e or 'compositionstart' in e or 'compositionend' in e or 'beforeinput' in e or 'keydown' in e]
        print('  ev(%d)='%len(ev),' ; '.join(ev[:14]))
    else: print(json.dumps(d,ensure_ascii=False)[:200])
"; }
# attempt <label> <basemethod> <p1> <p2> <p3> <ime|type> <text> [extra harness args...]
attempt() { local L=$1 bm=$2 p1=$3 p2=$4 p3=$5 cmd=$6 txt=$7; shift 7
  while [ "$(cut -d. -f1 /proc/loadavg)" -ge 5 ]; do sleep 10; done
  echo "== $L load=$(load) base=$bm input=$cmd text=$txt $*"
  setup "复现R15-$L" $bm "$p1" "$p2" "$p3" >/dev/null; sel2
  st "$L 输入前选区" | brief; a shot --name $L-before | grep -o 'sessions[^"]*'
  a $cmd --value "$txt" "$@" -m "$L 输入方式=$cmd 文字=$txt" | head -1 | cut -c1-120
  st "$L 输入后全文" | brief; a shot --name $L-after | grep -o 'sessions[^"]*'; echo "   load=$(load) seq=$(wc -l < $D/events.jsonl)"; }
selall() { a press --key Control+a -m "全选" >/dev/null; }
selback() { a press --key Control+Home >/dev/null; a press --key ArrowDown >/dev/null; a press --key End -m "光标到第二段段末" >/dev/null; a press --key Shift+ArrowUp >/dev/null; a press --key Shift+Home -m "反向选到第一段段首" >/dev/null; }
selmid() { a press --key Control+Home >/dev/null; a press --key Shift+ArrowDown >/dev/null; a press --key Shift+ArrowRight --times 4 -m "选到第二段中间" >/dev/null; }
selone() { a press --key Control+Home >/dev/null; a press --key Shift+End -m "只选第一段" >/dev/null; }
selchar() { a press --key Control+Home >/dev/null; a press --key Shift+ArrowRight --times ${NCH:-19} --delay 20 -m "逐字 Shift+右 选到第二段段末" >/dev/null; }
attempt() { local L=$1 bm=$2 p1=$3 p2=$4 p3=$5 cmd=$6 txt=$7; shift 7
  while [ "$(cut -d. -f1 /proc/loadavg)" -ge 5 ]; do sleep 10; done
  echo "== $L load=$(load) base=$bm sel=${SEL:-sel2} pre=${PRE:-} input=$cmd text=$txt $*"
  setup "复现R15-$L" $bm "$p1" "$p2" "$p3" >/dev/null
  if [ -n "$PRE" ]; then $PRE; fi
  ${SEL:-sel2}
  st "$L 输入前选区" | brief; a shot --name $L-before | grep -o 'sessions[^"]*'
  a $cmd --value "$txt" "$@" -m "$L 输入方式=$cmd 文字=$txt" | head -1 | cut -c1-120
  st "$L 输入后全文" | brief; a shot --name $L-after | grep -o 'sessions[^"]*'; echo "   load=$(load) seq=$(wc -l < $D/events.jsonl)"; }
prereload() { a reload -m "刷新，从已保存状态加载" >/dev/null; sleep 1; a click --role paragraph --nth 2 -m "点第三段取得焦点" >/dev/null; rec >/dev/null; }
selmidstart() { a press --key Control+Home >/dev/null; a press --key ArrowRight --times 3 >/dev/null; a press --key Shift+ArrowDown >/dev/null; a press --key Shift+End -m "从第一段中间的前引号选到第二段段末" >/dev/null; }
sellast2() { a press --key Control+End >/dev/null; a press --key Shift+ArrowUp >/dev/null; a press --key Shift+Home -m "从文末反向选到第二段段首" >/dev/null; }
