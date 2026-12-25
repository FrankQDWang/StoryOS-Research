#!/bin/bash
# build.sh <title> <ime|type> [delay] : new project, chapter 1 with 3 paragraphs, new chapter "雾中来信" with 3 paragraphs
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R19"; title=$1; method=$2; delay=${3:-300}
T1="老周把渡船系在柳树下，抬头看了看天色。
河面上起了薄雾，对岸的灯一盏一盏亮起来。
他摸出烟袋，想起女儿信里说的那句话。"
T2="信是腊月里到的，邮差踩着霜走了三里路。
老周不识几个字，只好去求镇上的先生念。
先生念到一半停住了，把信纸轻轻折了起来。"
$A home -m "回首页，新建 $title" >/dev/null
$A fill --label 项目标题 --value "$title" -m "填项目标题" >/dev/null
$A click --role button --name 创建项目 -m "创建项目" >/dev/null; $A idle --quiet_ms 2000 >/dev/null
$A click --role paragraph --nth 0 -m "点第一章正文" >/dev/null
$A $method --value "$T1" --delay $delay $EXTRA -m "$method 输入第一章三段" >/dev/null
$A wait --ms 2500 >/dev/null
$A click --role button --name 新建 --exact true -m "新建菜单" >/dev/null
$A click --role menuitem --name 创建章 -m "创建章" >/dev/null
$A $method --value "雾中来信" --delay $delay -m "输入章标题" >/dev/null
$A press --key Enter -m "回车确认章标题" >/dev/null
$A wait --ms 800 >/dev/null
$A $method --value "$T2" --delay $delay $EXTRA -m "$method 输入第二章三段" >/dev/null
$A wait --ms 4000 >/dev/null
echo "load $(cut -d' ' -f1 /proc/loadavg)"
$A eval --script "$(cat sessions/R19/state.js)" -m "$title 建好后的状态" | cut -c1-700
$A shot --name "${title#复现R19-}-built" | cut -c60-200
