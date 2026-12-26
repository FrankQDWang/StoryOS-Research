S=/home/user/storyos-recheck/results/F-06/scripts
timeout 280 node $S/wait-fast.mjs 4 once-260-250ms 260 250 once 0
timeout 280 node $S/wait-fast.mjs 4 hold-250-inputs-2 260 45 hold 40
timeout 280 node $S/wait-fast.mjs 4 hold-260-250ms 260 250 hold 90
timeout 280 node $S/wait-fast.mjs 4 hold-2900-8ms-journal-limit 2900 8 hold 90
timeout 280 node $S/fast-ime.mjs 4 ime-250-commits-a-minute 95 30 170
