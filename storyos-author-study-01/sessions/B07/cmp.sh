#!/bin/bash
# usage: cmp.sh <ref> <expected-file>
node /home/user/storyos-research/storyos-author-study-01/harness/a.mjs B07 read --ref "$1" | head -1 | node -e '
let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const t=JSON.parse(s).text.split("\n").filter(x=>x.trim()).join("\n");
const e=require("fs").readFileSync(process.argv[1],"utf8").split("\n").filter(x=>x.trim()).join("\n");
const cnt=x=>x.replace(/\s/g,"").length;
console.log("screen chars",cnt(t),"expected chars",cnt(e), t===e?"IDENTICAL":"DIFFERENT");
if(t!==e){const a=t.split("\n"),b=e.split("\n");for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i]!==b[i]){console.log("para",i+1,"\n screen:",a[i],"\n expect:",b[i]);}}}})' "$2"
