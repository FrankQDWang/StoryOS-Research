#!/bin/bash
# Prints the recorder log, the save state, and the non-GET requests from a net log line.
cd /home/user/storyos-research/storyos-author-study-01
A=sessions/R10/a.sh
$A eval --script "$(cat sessions/R10/reclog.js)" | node -e 'const j=JSON.parse(require("fs").readFileSync(0,"utf8"));for(const l of (Array.isArray(j.value)?j.value:[j.value]))console.log("REC",l)'
$A eval --script "$(cat sessions/R10/state.js)" | cut -c1-700
sessions/R10/net.sh "$1" | tail -n "${2:-40}"
tail -n +"$1" sessions/R10/net.jsonl | grep -c author-edit-outcomes | sed 's/^/outcome polls: /'
echo "load $(cut -d' ' -f1 /proc/loadavg) $(date -u +%T)"
