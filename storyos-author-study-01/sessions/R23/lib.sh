# Helper functions of the R23 reproduction. Source this file.
ROOT=/home/user/storyos-research/storyos-author-study-01
S=$ROOT/sessions/R23
A() { node $ROOT/harness/a.mjs R23 "$@"; }
load() { cut -d" " -f1 /proc/loadavg; }
# newproj <title>: a new project, with the caret in the empty body of chapter one, and the recorder installed.
newproj() {
  A home -m "回首页，准备新建作品 $1" >/dev/null
  A fill --label 项目标题 --value "$1" -m "填标题 $1" >/dev/null
  A click --role button --name 创建项目 -m "创建作品 $1" >/dev/null
  A waitfor --text "本章 0 字" --timeout 15000 -m "等编辑器出现" >/dev/null
  A wait --ms 600 --quiet true >/dev/null
  instr
  clickbody
}
instr() { A eval --script "$(cat $S/js/instr.js)" -m "装错误/安全策略/粘贴事件记录器（只记录不拦截）" | head -1; }
clickbody() { A click --role paragraph -m "点进正文第一段" >/dev/null; }
# setclip <clip-name> : writes clips/<name>.json {plain, html?} to the clipboard with navigator.clipboard.write.
setclip() {
  local js
  js=$(node -e '
    const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const parts = ["\"text/plain\": new Blob([" + JSON.stringify(c.plain) + "], {type: \"text/plain\"})"];
    if (c.html !== undefined) parts.push("\"text/html\": new Blob([" + JSON.stringify(c.html) + "], {type: \"text/html\"})");
    console.log("(async () => { await navigator.clipboard.write([new ClipboardItem({" + parts.join(", ") + "})]); const items = await navigator.clipboard.read(); const out = {}; for (const it of items) for (const ty of it.types) out[ty] = (await (await it.getType(ty)).text()).slice(0, 600); return out; })()");
  ' $S/clips/$1.json)
  A eval --script "$js" -m "用 navigator.clipboard.write 写剪贴板：$1（并读回）"
}
state() { A eval --script "$(cat $S/js/state.js)" -m "读状态：$1"; }
THREE=$'甲段：清晨的码头没有人，只有潮水拍着木桩。\n乙段：她把信折好，放进贴身的口袋里。\n丙段：远处传来第一声汽笛。'
# three: types three paragraphs in the body and puts the caret at the end of paragraph two with real keys.
three() {
  A type --value "$THREE" --delay 20 -m "打三段已有正文" >/dev/null
  A press --key Control+End -m "到文末" >/dev/null
  A press --key ArrowUp -m "上移到第二段" >/dev/null
  A press --key End -m "到第二段末尾" >/dev/null
  A wait --ms 1500 --quiet true >/dev/null
}
# run_case <label> <title> <clip> <empty|three>
run_case() {
  echo "=== $1 | clip=$3 | start=$4 | load=$(load) ==="
  newproj "$2"
  [ "$4" = three ] && three
  echo "--- before"; state "$1 粘贴前" | tail -1 | cut -c1-900
  echo "--- clip"; setclip $3 | tail -1 | cut -c1-500
  echo "--- Ctrl+V"; A press --key Control+v -m "$1：Ctrl+V 粘贴 $3"
  A wait --ms 800 --quiet true >/dev/null
  echo "--- after Ctrl+V"; state "$1 Ctrl+V 之后"
  A shot --name "$1-after-ctrlv" | tail -1
  echo "--- Ctrl+Shift+V"; A press --key Control+Shift+v -m "$1：再按 Ctrl+Shift+V（粘贴为纯文字）"
  A wait --ms 800 --quiet true >/dev/null
  echo "--- after Ctrl+Shift+V"; state "$1 Ctrl+Shift+V 之后"
  A shot --name "$1-after-ctrlshiftv" | tail -1
}
# pasteprobe <label> <clip>: writes the clip, presses Ctrl+V, prints the state. Use in an open project.
pasteprobe() {
  setclip $2 >/dev/null
  A press --key Control+v -m "$1：Ctrl+V 粘贴 $2" | sed -n 2,7p | cut -c1-220
  A wait --ms 700 --quiet true >/dev/null
  state "$1 Ctrl+V 之后" | node $S/summ.mjs | grep -v "CSP style"
  A shot --name "$1" | tail -1 | cut -c1-200
}
