#!/bin/bash
# usage: chk.sh ref expectedfile
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs B04"
cd /home/user/storyos-research/storyos-author-study-01/sessions/B04
$A read --ref "$1" > tmp_read.txt 2>&1
python3 verify.py "$2" < tmp_read.txt
