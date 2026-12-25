#!/bin/bash
# usage: st.sh "note"  -> prints editor state and load
cd /home/user/storyos-research/storyos-author-study-01
node harness/a.mjs R03 eval --script "$(cat sessions/R03/tools/state.js)" -m "$1 load=$(cut -d' ' -f1 /proc/loadavg)"
