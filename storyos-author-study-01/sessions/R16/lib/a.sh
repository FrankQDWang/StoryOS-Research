#!/bin/bash
# helper: a.sh <cmd...> ; st <label> ; ev
cd /home/user/storyos-research/storyos-author-study-01
L=sessions/R16/lib
case "$1" in
  st) shift; node harness/a.mjs R16 eval --script "$(cat $L/st.js)" -m "状态:$*" | node -e 'let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{const j=JSON.parse(s.split("\n")[0]);const v=j.value;const ev=v.events;delete v.events;console.log(JSON.stringify(v));if(ev){const c={};const seqs=[];const all=ev;for(const e of (process.env.EVF?ev.filter(e=>/^focus|^compositionstart|^compositionend/.test(e.t)||e.key==="Enter"||(e.t==="keydown")):ev)){const k=((/^focus|^compositionstart/.test(e.t)||e.key==="Enter"||(e.t==="keydown"&&true))&&e.ts!=null?"["+e.ts+"]":"")+e.t+"@"+e.tgt+(e.key?":"+e.key:"")+(e.data!=null?"="+e.data:"")+(e.prevented?"!P":"");if(seqs.length&&seqs[seqs.length-1].k===k)seqs[seqs.length-1].n++;else seqs.push({k,n:1});}console.log("EVENTS("+ev.length+"): "+seqs.slice(0,+(process.env.EVN||60)).map(x=>x.k+(x.n>1?"x"+x.n:"")).join(" | "));}})' ;;
  ev) node harness/a.mjs R16 eval --script "$(cat $L/ev.js)" -m "安装事件记录" ;;
  load) cut -d" " -f1 /proc/loadavg ;;
  *) node harness/a.mjs R16 "$@" ;;
esac
