#!/bin/bash
# usage: verify.sh <centre-column-ref> <expected-file> ; compares on-screen chapter body with my expected draft, ignoring line breaks
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs B02"
$A read --ref "$1" | python3 -I -c '
import sys,json,re
raw=sys.stdin.read()
d=json.loads(raw.splitlines()[0])
t=d.get("text","")
parts=t.split("\n\n")
title=parts[0]; tail=parts[-1]
body=re.sub(r"\s+","","".join(parts[1:-1]))
exp=re.sub(r"\s+","",open(sys.argv[1],encoding="utf-8").read())
print("title:",title,"|",tail,"| on-screen chars:",len(body),"expected:",len(exp),"MATCH" if body==exp else "DIFF")
if body!=exp:
    i=0
    while i<min(len(body),len(exp)) and body[i]==exp[i]: i+=1
    print("first diff at",i); print("got:",body[max(0,i-15):i+40]); print("exp:",exp[max(0,i-15):i+40])
' "$2"
