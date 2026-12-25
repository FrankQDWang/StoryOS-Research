#!/bin/bash
# usage: setup.sh <title>  — closes extra tabs by reopening the context, creates a project with 3 paragraphs in tab 0, opens tab 1
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R11"
$A reopen -m "全新浏览器环境" >/dev/null
$A fill --label 项目标题 --value "$1" -m "新建作品 $1" >/dev/null
$A click --role button --name 创建项目 >/dev/null
$A idle --quiet_ms 1500 >/dev/null
$A click --role paragraph --nth 0 -m "点正文" >/dev/null
$A type --value "第一段：清晨的雾从河面升起，渡口还没有人。" --delay 50 >/dev/null
$A press --key Enter >/dev/null
$A type --value "第二段：老船夫把缆绳解开，望着对岸的灯。" --delay 50 >/dev/null
$A press --key Enter >/dev/null
$A type --value "第三段：对岸的灯灭了，天亮了。" --delay 50 >/dev/null
$A idle --quiet_ms 3000 >/dev/null
$A newtab -m "打开标签页B" >/dev/null
$A idle --quiet_ms 2000 >/dev/null
sessions/R11/st.sh 0 "$1 A 初始"
sessions/R11/st.sh 1 "$1 B 初始"
