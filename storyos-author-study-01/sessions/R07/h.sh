#!/bin/bash
# Helper steps of session R07. Each step goes through the browser harness.
cd /home/user/storyos-research/storyos-author-study-01
A() { node harness/a.mjs R07 "$@"; }
newproj() { # title, textfile
  A home -m "回首页" >/dev/null
  A fill --label 项目标题 --value "$1" -m "新建作品 $1" >/dev/null
  A click --role button --name 创建项目 >/dev/null; sleep 2
  A click --role heading --name 第一章 >/dev/null 2>&1
  A eval --script "document.querySelector('[contenteditable=true]') ? (document.querySelector('[contenteditable=true]').focus(), 'focused') : 'none'" >/dev/null
  A paste --file "$2" -m "粘贴正文" >/dev/null; sleep 3
  A eval --script "document.querySelector('[contenteditable=true]').innerText.length"
  A url
}
say() { # message, note
  A click --label 给写作助手的消息 >/dev/null
  A type --value "$1" --delay 20 -m "$2" >/dev/null
  A click --role button --name 发送 -m "发送" >/dev/null
  echo "load=$(cut -d' ' -f1 /proc/loadavg) at $(date -u +%T)"
  A idle --timeout 400000 -m "等助手回复" | head -1
}
chat() { A read --label 写作助手对话 -m "读对话全文"; }
mem() { # opens the settings and reads the memory tab and the people tab
  A click --role link --name 项目设置 -m "打开项目设置" >/dev/null; sleep 1
  A click --role button --name 记忆 --exact true >/dev/null; sleep 1
  A read --role region -m "读设置-记忆"; A shot --name "$1-settings-memory" >/dev/null
  A click --role button --name 人物 --exact true >/dev/null; sleep 1
  A read --role region -m "读设置-人物"; A shot --name "$1-settings-people" >/dev/null
}
"$@"
