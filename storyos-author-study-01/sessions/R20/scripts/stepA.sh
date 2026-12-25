#!/bin/bash
# stepA.sh <prefix> <A sentence> [ai=1] [bi=2] : A appends a sentence to the end of the last paragraph; B is observed in the background
A=/tmp/claude-0/s/251886641984/scratchpad/a.sh; B=/tmp/claude-0/s/251886641984/scratchpad/body.sh; SP=/tmp/claude-0/s/251886641984/scratchpad
S=/home/user/storyos-research/storyos-author-study-01/sessions/R20; P=$1; AI=${3:-1}; BI=${4:-2}
$A use --index $BI | head -1 >/dev/null; $A eval --script "$(cat $SP/obs.js)" -m "B 装观察器（记录正文外新增的文字、窗口焦点事件）" | head -1
$A tab --index $AI -m "步骤1：回到窗口A（提到前台）" | head -1
$A realfocus -m "切到A后记录状态" | head -1
$A eval --script "(() => { const ps=document.querySelectorAll('.manuscript-editor p'); const p=ps[ps.length-1]; const r=p.getBoundingClientRect(); return [r.left,r.top,r.width,r.height]; })()" >/dev/null
$A click --text "${LASTP}" -m "A 点第三段" | head -1
$A press --key Control+End -m "A 光标到文末" | head -1
$A ime --value "$2" --delay 250 --letter 60 -m "步骤1：A 第三段末尾加一句" | head -1
echo "A typed at $(date -u +%T) load=$(cut -d' ' -f1 /proc/loadavg)"
sleep 8; $B "A 输入后8秒"; $A shot --name $P-A-after-add | head -1
$A use --index $BI -m "指向B（不提到前台）" | head -1; $B "B：A输入后约9秒，未提到前台"; $A shot --name $P-B-9s-background | head -1
DISPLAY=:99 import -window root $S/shots/$P-desktop-9s.png
sleep 30; $B "B：A输入后约40秒，未提到前台"; $A shot --name $P-B-40s-background | head -1
DISPLAY=:99 import -window root $S/shots/$P-desktop-40s.png
$A eval --script "({log:window.__log, ev:window.__ev})" -m "B 观察器记录"
