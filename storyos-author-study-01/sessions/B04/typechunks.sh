#!/bin/bash
# usage: typechunks.sh file...
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs B04"
for f in "$@"; do
  $A type --file "$f" -m "写正文 $(basename $f)" | sed -n '/alert/p;/+.*本章/p;/"ok":false/p'
  sleep 3
done
