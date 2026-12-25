#!/bin/bash
# usage: st.sh <tabindex> "note"
cd /home/user/storyos-research/storyos-author-study-01
node harness/a.mjs R11 tab --index $1 --quiet true >/dev/null
node harness/a.mjs R11 eval --script "$(cat sessions/R11/state.js)" -m "$2 [load $(cut -d' ' -f1 /proc/loadavg)]"
