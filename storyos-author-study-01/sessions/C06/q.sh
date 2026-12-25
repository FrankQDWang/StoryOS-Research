#!/bin/bash
# usage: q.sh REF OUTFILE  — read an element's full text and save it as plain text
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs C06"
$A read --ref "$1" | head -1 | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{process.stdout.write(JSON.parse(s).text+"\n")})' > "$2"
cat "$2"
