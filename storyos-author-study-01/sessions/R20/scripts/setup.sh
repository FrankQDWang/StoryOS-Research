#!/bin/bash
# setup.sh <title> : fresh context, new project, window1=A popup (left), window0 stays behind
A=/tmp/claude-0/s/251886641984/scratchpad/a.sh
$A reopen -m "全新浏览器环境" | head -1
$A fill --label "项目标题" --value "$1" -m "新建作品 $1" | head -1
$A click --role button --name "创建项目" -m "创建项目" | head -1
sleep 2
$A newwindow -m "开窗口A（弹出窗口，便于并排）" | head -1
$A eval --script "(() => { window.moveTo(0,0); window.resizeTo(838,1040); return [screenX,screenY,outerWidth,outerHeight]; })()" -m "A 放左半屏"
sleep 1
$A eval --script "[screenX,screenY,outerWidth,outerHeight,innerWidth,innerHeight]"
