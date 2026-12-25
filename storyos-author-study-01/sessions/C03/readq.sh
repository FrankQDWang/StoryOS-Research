#!/bin/bash
# usage: readq.sh REF OUTFILE  -> saves element full text as plain text
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs C03"
$A read --ref "$1" | python3 -c "
import sys,json
raw=sys.stdin.read()
line=raw.strip().split('\n')[0]
d=json.loads(line)
open(sys.argv[1],'w').write(d['text']+'\n')
print(d['text'])
" "$2"
