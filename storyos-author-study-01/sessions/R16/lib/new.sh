#!/bin/bash
# new.sh <NN> : creates the project 复现R16-NN, writes five paragraphs with the input method, leaves the caret at the end of paragraph 5
S=/home/user/storyos-research/storyos-author-study-01/sessions/R16/lib/a.sh
$S home -m "尝试$1：回首页" >/dev/null
$S fill --label 项目标题 --value "复现R16-$1" -m "尝试$1：填标题" >/dev/null
$S click --role button --name 创建项目 -m "尝试$1：创建项目" >/dev/null
$S ev >/dev/null
$S ime --value "驿站的灯火在风里摇晃。
老马夫把缰绳递给少年。
远处传来第二声号角。
少年没有回头看一眼。
雪落在刚熄灭的炉灰上。" --delay 80 --letter 15 -m "尝试$1：用输入法在正文写五段" >/dev/null
$S wait --ms 2500 -m "等保存" >/dev/null
$S st "尝试$1 五段写完" | head -1
