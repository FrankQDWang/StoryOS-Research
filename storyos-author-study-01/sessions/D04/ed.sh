#!/bin/bash
# prints the editor region of the page snapshot, each line cut short
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs D04"
$A snap | sed -n '/- heading "第.*章\|- heading .*level=2/,/complementary "写作助手/p' | python3 -I -c '
import sys
for l in sys.stdin:
    l=l.rstrip("\n")
    if len(l)>70: l=l[:34]+" … "+l[-30:]
    print(l)
'
