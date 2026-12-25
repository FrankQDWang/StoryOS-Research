#!/bin/bash
# new.sh <NN> [basefile]  -> new project 复现R01-NN with base text, caret at end of text
cd /home/user/storyos-research/storyos-author-study-01
A=sessions/R01/a.sh
base=${2:-sessions/R01/base1.txt}
$A home -m "尝试$1：回首页" >/dev/null
$A fill --label 项目标题 --value "复现R01-$1" -m "尝试$1：填新作品标题" >/dev/null
$A click --role button --name 创建项目 -m "尝试$1：创建作品" >/dev/null
$A waitfor --text "本章 0 字" >/dev/null
$A eval --script "document.querySelector('[data-manuscript-editor]').focus()" >/dev/null
$A click --role paragraph --nth 0 -m "尝试$1：点正文第一段" >/dev/null
$A type --value "$(cat $base)" --delay 15 -m "尝试$1：输入基础正文" >/dev/null
$A idle --quiet_ms 2500 -m "尝试$1：等保存稳定" >/dev/null
echo "load=$(cut -d' ' -f1 /proc/loadavg)"
