# helpers for R21 repro. usage: source h.sh
H=/home/user/storyos-research/storyos-author-study-01/harness
A() { node $H/a.mjs R21 "$@"; }
B() { node $H/a.mjs R21-B "$@"; }
READ='(()=>{const ps=[...document.querySelectorAll("[data-manuscript-editor] p")].map(p=>p.innerText);const s=getSelection();const main=document.querySelector("main");const txt=main.innerText;const extra=[...document.querySelectorAll("[role=alert],[role=status],[role=dialog],[aria-live]")].filter(e=>!e.querySelector("[data-manuscript-editor]")).map(e=>e.innerText).filter(Boolean);return {paras:ps,count:(txt.match(/本章 \d+ 字/)||[])[0],alerts:extra,focusInEditor:!!document.activeElement?.closest?.("[data-manuscript-editor]"),caret:s.rangeCount?{node:(s.anchorNode.textContent||"").slice(-12),off:s.anchorOffset}:null,vis:document.visibilityState}})()'
rd() { # rd A|B note
  local who=$1; shift; $who eval --script "$READ" -m "$*"; }
load() { echo "load=$(cut -d' ' -f1 /proc/loadavg) $(date -u +%H:%M:%S)"; }
P3="清晨的码头还没有醒来，雾贴着水面慢慢移动。
林晚把缆绳一圈一圈收好，手指冻得发红。
远处传来第一声汽笛，她抬头看了看灰白的天。"
setup() { # setup <title> ; device A creates project and writes 3 paragraphs, device B opens same url. sets URL
  local t=$1
  A home -m "$t：甲回首页" >/dev/null
  A fill --label 项目标题 --value "$t" -m "$t：新建作品" >/dev/null
  A click --role button --name 创建项目 -m "创建" >/dev/null
  A idle --quiet_ms 2000 >/dev/null
  A click --role paragraph --nth 0 -m "点正文" >/dev/null
  A ime --value "$P3" -m "甲写三段" | head -1
  A wait --ms 5000 -m "等5秒" >/dev/null
  URL=$(A url | head -1 | sed 's/.*"url":"\([^"]*\)".*/\1/')
  echo "URL=$URL"; echo "$t $URL" >> urls.txt
  rd A "甲：三段写完"
  B goto --url "$URL" -m "$t：乙打开同一地址" >/dev/null
  B idle --quiet_ms 2000 >/dev/null
  rd B "乙：打开后读正文"
  load
}
both_reload() { A reload -m "甲刷新" >/dev/null; A idle --quiet_ms 2000 >/dev/null; rd A "甲刷新后全文"; A shot --name "$1-a-reload"; B reload -m "乙刷新" >/dev/null; B idle --quiet_ms 2000 >/dev/null; rd B "乙刷新后全文"; B shot --name "$1-b-reload"; }
