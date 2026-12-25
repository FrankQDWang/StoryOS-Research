#!/bin/bash
# Creates one new project, installs the passive recorders, and types a baseline sentence. Argument: the project title.
cd /home/user/storyos-research/storyos-author-study-01
A=sessions/R10/a.sh
$A clearfaults >/dev/null
$A home -m "回首页" >/dev/null
$A fill --label 项目标题 --value "$1" -m "填标题 $1" >/dev/null
$A click --role button --name 创建项目 -m "创建作品 $1" | head -1
$A eval --script "$(cat sessions/R10/rec.js)" >/dev/null
$A eval --script "$(cat sessions/R10/resplog.js)" >/dev/null
$A eval --script "document.querySelector('.ProseMirror').focus()" >/dev/null
$A type --value "基线：雨从傍晚开始下，一直没有停。" --delay 250 -m "基线输入 17 字（无故障）" >/dev/null
sleep 2
$A eval --script "$(cat sessions/R10/state.js)" | cut -c1-420
echo "load $(cut -d' ' -f1 /proc/loadavg) netline $(wc -l < sessions/R10/net.jsonl) $(date -u +%T)"
