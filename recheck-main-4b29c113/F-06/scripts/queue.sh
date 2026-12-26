while pgrep -f two-pages.mjs > /dev/null; do sleep 1; done
S=/home/user/storyos-recheck/results/F-06/scripts
for k in 1 2 3; do timeout 200 node $S/wait-fast.mjs 4 none-600-8ms-$k 600 8 none 0; done
timeout 200 node $S/wait-fast.mjs 4 none-600-45ms-1 600 45 none 0
timeout 280 node $S/wait-fast.mjs 4 once-260-250ms 260 250 once 0
timeout 280 node $S/wait-fast.mjs 4 hold-260-250ms 260 250 hold 90
timeout 280 node $S/wait-fast.mjs 4 hold-250-inputs-2 260 45 hold 40
timeout 280 node $S/wait-fast.mjs 4 hold-2900-8ms-journal-limit 2900 8 hold 90
