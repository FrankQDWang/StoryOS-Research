#!/bin/bash
# Makes one new project with the seed text in chapter one. Usage: newproj.sh <title>
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R14"
$A home -m "回首页建新作品" >/dev/null
$A fill --role textbox --name "项目标题" --value "$1" -m "填标题 $1" >/dev/null
$A click --role button --name "创建项目" -m "创建项目" >/dev/null
sleep 2
$A click --text "本章 0 字" -m "看是否进入作品" >/dev/null 2>&1
$A eval --script "document.querySelector('.ProseMirror, [contenteditable=true]')?.className" -m "找正文编辑区"
$A eval --script "(() => { const e = document.querySelector('[contenteditable=true]'); e.focus(); return document.activeElement === e; })()" -m "聚焦正文"
$A paste --file sessions/R14/seed.txt -m "粘贴种子正文" >/dev/null
sleep 3
$A eval --script "({ url: location.pathname, count: (document.body.innerText.match(/本章 [\\d,]+ 字/)||[null])[0], panel: document.querySelector('#writing-assistant-panel').innerText })" -m "确认新作品状态"
