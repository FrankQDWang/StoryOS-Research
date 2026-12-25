#!/bin/bash
# usage: zloop.sh <key> <times> <label> [wait_ms]
cd /home/user/storyos-research/storyos-author-study-01
key=$1; n=$2; label=$3; w=${4:-900}
for i in $(seq 1 $n); do
  node harness/a.mjs R13 press --key "$key" --quiet -m "$label #$i" >/dev/null
  node harness/a.mjs R13 wait --ms $w --quiet >/dev/null
  echo -n "$label#$i load=$(cut -d' ' -f1 /proc/loadavg) "
  sessions/R13/st.sh "$label #$i 之后状态"
done
