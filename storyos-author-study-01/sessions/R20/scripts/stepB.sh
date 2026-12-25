#!/bin/bash
# stepB.sh <prefix> <paragraph text to click in B> <B sentence> [ai=1] [bi=2] [delay=250] [letter=60]
A=/tmp/claude-0/s/251886641984/scratchpad/a.sh; B=/tmp/claude-0/s/251886641984/scratchpad/body.sh; SP=/tmp/claude-0/s/251886641984/scratchpad
S=/home/user/storyos-research/storyos-author-study-01/sessions/R20; P=$1; AI=${4:-1}; BI=${5:-2}
$A use --index $BI | head -1 >/dev/null; $A eval --script "$(cat $SP/obs.js)" -m "B 装观察器" | head -1
$A tab --index $BI -m "步骤2：把B提到前台，不刷新" | head -1
$A realfocus -m "B 提到前台后记录状态" | head -1
sleep 3; $B "B 提到前台3秒后"; $A shot --name $P-B-front | head -1
sleep 10; $B "B 提到前台13秒后"
DISPLAY=:99 import -window root $S/shots/$P-desktop-B-front.png
$A click --text "$2" -m "B 点目标段（只点击）" | head -1
$A press --key End -m "B 光标到该段末尾" | head -1
sleep 5; $B "B 点击后5秒（未输入）"; $A shot --name $P-B-after-click | head -1
if [ -n "$3" ]; then
  $A ime --value "$3" --delay ${6:-250} --letter ${7:-60} -m "步骤3：B 在目标段末尾加一句" | head -1
  echo "B typed at $(date -u +%T) load=$(cut -d' ' -f1 /proc/loadavg)"
  $B "B 输入后立即"; $A shot --name $P-B-after-type | head -1
  DISPLAY=:99 import -window root $S/shots/$P-desktop-B-after-type.png
  sleep 5; $B "B 输入后5秒"; $A shot --name $P-B-after-type-5s | head -1
fi
$A eval --script "({log:window.__log, ev:window.__ev, active:document.activeElement.tagName+'.'+document.activeElement.className})" -m "B 观察器记录"
$A use --index $AI | head -1 >/dev/null; $B "A 未刷新（B操作后）"; $A shot --name $P-A-before-reload | head -1
DISPLAY=:99 import -window root $S/shots/$P-desktop-before-reload.png
$A use --index $BI | head -1 >/dev/null; $A reload -m "刷新B" | head -1; sleep 2; $B "B 刷新后"; $A shot --name $P-B-reloaded | head -1
$A use --index $AI | head -1 >/dev/null; $A reload -m "刷新A" | head -1; sleep 2; $B "A 刷新后"; $A shot --name $P-A-reloaded | head -1
DISPLAY=:99 import -window root $S/shots/$P-desktop-after-reload.png
