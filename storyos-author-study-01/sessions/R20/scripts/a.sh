#!/bin/bash
# wrapper: headed mode for session R20
cd /home/user/storyos-research/storyos-author-study-01
DISPLAY=:99 STUDY_HEADED=1 node harness/a.mjs R20 "$@"
