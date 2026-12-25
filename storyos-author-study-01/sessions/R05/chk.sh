#!/bin/bash
# chk.sh <shot-name> "<note>": records the assistant panel state after a leave-and-return action.
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R05"
$A idle --quiet_ms 2500 --timeout 20000 -m "等页面稳定" | head -1
echo "load=$(cut -d' ' -f1 /proc/loadavg)"
$A eval --script "(()=>{const p=document.querySelector('[aria-label=\"写作助手对话\"]');const paras=p?[...p.querySelectorAll('p')].map(e=>e.innerText.slice(0,30)):null;return JSON.stringify({url:location.pathname,panel:!!p,paragraphs:paras,panelText:p?p.innerText.slice(0,200):null,ssKeys:Object.keys(sessionStorage).map(k=>k.split(':')[0]+':…'+k.slice(-6)+'('+sessionStorage[k].length+')'),lsKeys:Object.keys(localStorage)})})()" -m "$2：读助手面板与本地存储"
$A shot --name "$1" -m "$2：截图"
