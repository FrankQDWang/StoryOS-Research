# Helpers of the R02 reproduction. Source this file.
cd /home/user/storyos-research/storyos-author-study-01
A="node harness/a.mjs R02"
ae() { $A eval --script "$(cat sessions/R02/ae.js)" -m "${1:-读焦点和选区}" | sed 's/.*"value"://; s/}$//'; }
paras() { $A eval --script "(() => [...document.querySelectorAll('.ProseMirror p')].map((p,i) => (i+1)+'| '+p.innerText).join('\n'))()" -m "${1:-读正文各段}" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{console.log(JSON.parse(s).value)})'; }
status() { $A eval --script "(() => { const m = document.body.innerText.match(/本章 \d+ 字[\s\S]{0,12}/); return m ? m[0].replace(/\n/g,' ') : null; })()" -m "读字数和保存状态" | sed 's/.*"value"://; s/}$//'; }
load() { echo "load=$(cut -d' ' -f1 /proc/loadavg)"; }
newproj() { # $1 = suffix
  $A home -m "回首页，新建作品 复现R02-$1" >/dev/null
  $A fill --label 项目标题 --value "复现R02-$1" -m "填作品名" >/dev/null
  $A click --role button --name 创建项目 -m "创建项目" >/dev/null
  sleep 1.5
  local P=("第一段：清晨的雾从河面升起来，码头上还没有人。" "第二段：老周把船缆解开，朝对岸望了一眼。" "第三段：对岸的灯一盏一盏灭了，天色发白。" "第四段：他想起昨夜那封没有署名的信。" "第五段：信里只有一句话，船到了就走。")
  for i in 0 1 2 3 4; do $A type --value "${P[$i]}" -m "输入第$((i+1))段" >/dev/null; [ $i -lt 4 ] && $A press --key Enter -m "换段" >/dev/null; done
  sleep 3
  echo "== 新作品 复现R02-$1 基线: $(ae 基线) | $(status)"
}
tabto() { # $1 = substring to match in ae output, $2 = key (Tab or Shift+Tab), max 20
  for i in $(seq 1 20); do $A press --key "${2:-Shift+Tab}" -m "按 ${2:-Shift+Tab} 移动焦点，目标 $1" >/dev/null; r=$(ae); case "$r" in *"$1"*) echo "focus: $r"; return 0;; esac; done; echo "NOT REACHED: $r"; return 1; }
