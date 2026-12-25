#!/bin/bash
# usage: verify.sh <ref> <expected-file>  -- compares editor text with my expected text
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs D04"
$A read --ref "$1" | python3 -I -c '
import sys, json
exp = open(sys.argv[1], encoding="utf-8").read()
data = json.loads(sys.stdin.read())
act = data.get("text")
if act is None:
    print("NO TEXT", data); sys.exit(2)
norm = lambda s: "\n".join([l for l in s.replace("\r","").split("\n")])
act = act.replace("\n\n","\n")
if act.strip("\n") == exp.strip("\n"):
    print("MATCH chars=%d paragraphs=%d" % (len(exp.replace("\n","")), len(exp.strip("\n").split("\n"))))
else:
    print("MISMATCH")
    print("EXPECTED:", repr(exp))
    print("ACTUAL  :", repr(act))
' "$2"
