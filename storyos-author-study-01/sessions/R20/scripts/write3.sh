#!/bin/bash
# write3.sh : in current window (A), write three paragraphs, then open B on the right half, send window 0 home, realfocus
A=/tmp/claude-0/s/251886641984/scratchpad/a.sh; B=/tmp/claude-0/s/251886641984/scratchpad/body.sh
$A click --role heading --name "第一章" -m "点一下章标题区" >/dev/null
$A eval --script "(() => { const e=document.querySelector('.manuscript-editor'); e.focus(); return document.activeElement.className; })()" >/dev/null
$A click --ref "$1" -m "点正文空段" | head -1
$A ime --value "$2" --delay 250 --letter 60 -m "A 用输入法写三段" | head -1
sleep 3; $B "A 三段写完"
$A newwindow -m "开第二个真实窗口B（同一章）" | head -1
$A eval --script "(() => { window.resizeTo(838,1040); window.moveTo(842,0); return 1; })()" -m "B 放右半屏" >/dev/null
sleep 1; $A eval --script "[screenX,screenY,outerWidth,outerHeight]"
$A use --index 0 | head -1; $A home -m "窗口0回首页，不再打开此章" | head -1
$A use --index 2 | head -1
$A realfocus -m "关闭焦点模拟，记录 [窗口0, A, B] 状态" | head -1
$B "B 刚打开"
