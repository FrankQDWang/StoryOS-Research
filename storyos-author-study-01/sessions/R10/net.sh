#!/bin/bash
# Prints the save requests and the faults of the net log from a given line number.
tail -n +"${1:-1}" /home/user/storyos-research/storyos-author-study-01/sessions/R10/net.jsonl | node -e '
const lines=require("fs").readFileSync(0,"utf8").split("\n").filter(Boolean).map(l=>JSON.parse(l));
for(const l of lines){ if(l.fault) console.log(l.ts.slice(11,23),"FAULT",l.fault,l.method,l.path.split("/").slice(-2).join("/"));
 else if(l.console_error) console.log(l.ts.slice(11,23),"CONSOLE",l.console_error.slice(0,160));
 else if(l.page_error) console.log(l.ts.slice(11,23),"PAGEERR",l.page_error.slice(0,160));
 else if(l.method!=="GET"||l.status>=400||l.failure) console.log(l.ts.slice(11,23),l.method,l.path.split("/").slice(-2).join("/"),l.status,l.failure??"",l.ms+"ms"); }'
