#!/bin/bash
# usage: run_typing.sh <tag> <delay-ms> <text> <post-seconds>
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R06"
tag=$1; delay=$2; text=$3; post=$4
echo "load_before=$(cut -d' ' -f1 /proc/loadavg) start=$(date +%s%3N)"
$A type --value "$text" --delay "$delay" -m "$tag：以每字 ${delay}ms 输入 ${#text} 字" > /tmp/claude-0/s/251886641984/scratchpad/type-$tag.out 2>&1 &
tp=$!
i=0
while kill -0 $tp 2>/dev/null; do
  $A shot --name "$tag-typing-$i" -m "$tag 输入期间截图 $i" >/dev/null; i=$((i+1)); sleep 0.2
done
echo "typed_done=$(date +%s%3N) shots_during=$i"
end=$(( $(date +%s) + post ))
j=0
while [ $(date +%s) -lt $end ]; do
  $A shot --name "$tag-after-$j" -m "$tag 输入后截图 $j" >/dev/null; j=$((j+1)); sleep 0.2
done
echo "load_after=$(cut -d' ' -f1 /proc/loadavg) shots_after=$j"
head -c 300 /tmp/claude-0/s/251886641984/scratchpad/type-$tag.out
