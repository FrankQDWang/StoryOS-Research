#!/bin/bash
# f.sh <NN> : new project NN, five paragraphs, opens the new chapter title box (state before the title is typed)
S=/home/user/storyos-research/storyos-author-study-01/sessions/R16/lib/a.sh
$(dirname $0)/new.sh $1 >/dev/null
$S click --role button --name 新建 --exact true -m "尝试$1(f)：点新建" >/dev/null
$S click --role menuitem --name 创建章 -m "尝试$1(f)：点创建章" >/dev/null
$S st "尝试$1(f) 章标题框" | head -1 | cut -c1-120
