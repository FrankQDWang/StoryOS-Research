#!/bin/bash
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs C03"
n=0
for i in 1 2 3 4 5 6 7 8; do $A wait --ms 30000 -m "等助手回复" >/dev/null; n=$((n+2)); if ! $A snap | grep -q 'button "停止"'; then break; fi; done
echo "ACTIONS_USED=$n"
$A snap | sed -n '/写作助手对话/,$p'
