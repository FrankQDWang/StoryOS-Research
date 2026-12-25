#!/bin/bash
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R11"
$A tab --index 0 -m "切到A" >/dev/null
$A click --text "第三段：对岸的灯灭了" >/dev/null; $A press --key Control+End >/dev/null
$A type --value "【A句一：船离了岸。】" --delay 300 -m "A 在末尾加一句" >/dev/null
$A idle --quiet_ms 4000 >/dev/null
sessions/R11/st.sh 0 "$1 A 加句后" | grep -o '"ps":.*"count":[^]]*\]'
