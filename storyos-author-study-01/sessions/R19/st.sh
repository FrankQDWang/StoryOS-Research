#!/bin/bash
# st.sh "note" : read page state via eval
exec node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs R19 eval --script "$(cat /home/user/storyos-research/storyos-author-study-01/sessions/R19/state.js)" -m "${1:-读状态}"
