#!/bin/bash
# usage: verify.sh <ref> <expected-file>   — reads editor text and compares paragraph by paragraph
A="node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs D02"
$A read --ref "$1" -m "读出正文全文与预期逐字核对" | node -e '
const fs=require("fs");const j=JSON.parse(fs.readFileSync(0,"utf8").split("\n")[0]);
const act=j.text.split(/\n+/).map(s=>s).filter(s=>s.length);
const exp=fs.readFileSync(process.argv[1],"utf8").split(/\n+/).filter(s=>s.length);
let ok=act.length===exp.length;
for(let i=0;i<Math.max(act.length,exp.length);i++){ if(act[i]!==exp[i]){ok=false;console.log("DIFF para",i+1,"\n  expected:",exp[i],"\n  actual:  ",act[i]);} }
console.log(ok?"MATCH":"MISMATCH", "paras exp/act", exp.length, act.length, "url", j.url);
' "$2"
