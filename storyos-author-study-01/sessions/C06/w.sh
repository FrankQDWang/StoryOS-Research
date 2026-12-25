#!/bin/bash
# wait until the assistant stops processing, then print the chat panel
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs C06"
for i in $(seq 1 12); do
  $A wait --ms 20000 >/dev/null
  if ! $A snap | grep -q 'button "停止"'; then break; fi
done
$A snap | sed -n '/complementary "写作助手对话"/,$p'
