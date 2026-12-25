# Helper functions of the R18 reproduction session.
cd /home/user/storyos-research/storyos-author-study-01
A() { node harness/a.mjs R18 "$@"; }
# The state of the editor of the current tab: paragraphs, selection, focus, and visible status text.
STATE_JS='(() => { const ed=document.querySelector("[data-manuscript-editor]"); const ps=ed?[...ed.querySelectorAll("p")]:[]; const sel=getSelection(); let pi=-1, off=-1; if(sel.rangeCount&&ed&&ed.contains(sel.anchorNode)){ let n=sel.anchorNode; while(n&&n.parentNode!==ed) n=n.parentNode; pi=ps.indexOf(n); const r=document.createRange(); r.selectNodeContents(n); r.setEnd(sel.anchorNode, sel.anchorOffset); off=r.toString().length; } const ae=document.activeElement; const alerts=[...document.querySelectorAll("[role=alert],[role=status],[aria-live],[role=dialog],[role=alertdialog]")].map(e=>(e.getAttribute("role")||"live")+":"+e.innerText.trim()).filter(s=>s.length>7||/:.+/.test(s)); return { paras: ps.map(p=>p.innerText.replace(/\n$/,"")), ids: ps.map(p=>(p.dataset.id||"").slice(-6)), sel:{para:pi, offset:off, collapsed: sel.isCollapsed}, focus: ae? (ae.matches("[data-manuscript-editor]")?"editor":ae.tagName+(ae.getAttribute("aria-label")?":"+ae.getAttribute("aria-label"):"")):null, hasFocus: document.hasFocus(), alerts, count:(document.body.innerText.match(/本章 [\d,]+ 字[^\n]*/)||[""])[0], t: new Date().toISOString() }; })()'
st() { A eval --script "$STATE_JS" -m "${1:-读编辑器状态}"; }
load() { cut -d" " -f1 /proc/loadavg; }
STATE_JS='(() => { const ed=document.querySelector("[data-manuscript-editor]"); const ps=ed?[...ed.querySelectorAll("p")]:[]; const sel=getSelection(); let pi=-1, off=-1; if(sel.rangeCount&&ed&&ed.contains(sel.anchorNode)){ let n=sel.anchorNode; while(n&&n.parentNode!==ed) n=n.parentNode; pi=ps.indexOf(n); if(n){const r=document.createRange(); r.selectNodeContents(n); r.setEnd(sel.anchorNode, sel.anchorOffset); off=r.toString().length;} } const ae=document.activeElement; const notes=[...document.querySelectorAll("[role=alert],[role=status],[role=dialog],[role=alertdialog],.editor-announcement,[class*=toast],[class*=banner],[class*=notice],[class*=conflict],[class*=error]")].map(e=>(e.getAttribute("role")||e.className)+":"+e.innerText.trim()).filter(s=>!/:$/.test(s)); return { paras: ps.map(p=>p.innerText.replace(/\n$/,"")), ids: ps.map(p=>(p.dataset.id||"").slice(-6)), sel:{para:pi, offset:off, collapsed: sel.isCollapsed}, focus: ae? (ae.matches("[data-manuscript-editor]")?"editor":ae.tagName+(ae.getAttribute("aria-label")?":"+ae.getAttribute("aria-label"):"")):null, hasFocus: document.hasFocus(), vis: document.visibilityState, notes, count:(document.body.innerText.match(/本章 [\d,]+ 字[^\n]*/)||[""])[0], t: new Date().toISOString() }; })()'
BASE='清晨的码头还没有醒，雾贴着水面慢慢地走。
老周把缆绳一圈一圈盘好，抬头看了看天色。
船舱里的灯亮了一夜，账本摊在桌上没有合。
远处传来汽笛，一声长，两声短。'
# Makes a new project with the base text of four paragraphs in tab 0, and opens the same chapter in a second tab.
setup() { A reopen -m "关掉浏览器环境再开全新的，准备新建作品 $1" | head -1; A fill --label 项目标题 --value "$1" -m "填标题 $1" >/dev/null; A click --role button --name 创建项目 -m "创建作品 $1" >/dev/null; A click --text "本章 0 字" -m "看一眼" >/dev/null 2>&1; A eval --script 'document.querySelector("[data-manuscript-editor] p").getBoundingClientRect().top' >/dev/null; A click --role paragraph --nth 0 -m "点正文" >/dev/null; A ime --value "$BASE" --letter 15 --delay 60 -m "用输入法写四段底稿" >/dev/null; A wait --ms 6000 >/dev/null; st "底稿写完后的状态"; }
# Puts the caret in paragraph N (1-based) of the current tab with a click and keys: pos is start, end, or a number of characters from the start.
caret() { A click --role paragraph --nth $(($1-1)) -m "点第$1段" >/dev/null; if [ "$2" = end ]; then A press --key End -m "按 End 到段尾" >/dev/null; elif [ "$2" = start ]; then A press --key Home -m "按 Home 到段首" >/dev/null; else A press --key Home >/dev/null; A press --key ArrowRight --times $2 -m "从段首右移 $2 字到段中" >/dev/null; fi; }
ASENT='甲页写下：灯芯烧短了一截。'
BSENT='乙页写下：桌角压着一封没拆的信。'
MARK_JS='(() => { const ed=document.querySelector("[data-manuscript-editor]"); const had=ed.__r18mark===true; ed.__r18mark=true; return {had_mark_before: had}; })()'
CHECK_JS='(() => { const ed=document.querySelector("[data-manuscript-editor]"); return {editor_node_is_same: ed.__r18mark===true}; })()'
# The two tabs after the setup: tab 0 is A, tab 1 is B.
two() { setup "$1"; A newtab -m "开第二个标签页进同一章（B）" | head -1; A wait --ms 1000 >/dev/null; st "B 初始状态"; }
# A edits paragraph 3 at its end, and waits five seconds.
a_adds() { A tab --index 0 -m "切到 A" | head -1; caret 3 end; A ime --value "${1:-$ASENT}" -m "A 在第三段末尾用输入法加一句" | head -1; A wait --ms 800 >/dev/null; A shot --name "$2-A-after-save"; st "A 加句后"; sleep 5; }
# B types with the input method while a screenshot is made in the first second after the first save.
b_types() { echo "load=$(load)"; A eval --script "$MARK_JS" -m "给 B 的编辑器节点做记号"; st "B 输入前（应为过期内容）"; ( A ime --value "$2" ${3:-} -m "B 用输入法连续输入一句" | head -1 ) & sleep ${4:-0.95}; A shot --name "$1-B-1s-after-first-save"; st "B 第一次保存后约1秒内"; wait; A eval --script "$CHECK_JS" -m "B 的编辑器节点是否还是原来那个"; st "B 输入完成后"; A shot --name "$1-B-after-typing"; }
# Reloads the two tabs and reads the full text of each.
final() { A tab --index 1 | head -1; A reload -m "B 刷新" | head -1; A wait --ms 800 >/dev/null; st "B 刷新后全文"; A shot --name "$1-B-reloaded"; A tab --index 0 | head -1; st "A 未刷新时"; A reload -m "A 刷新" | head -1; A wait --ms 800 >/dev/null; st "A 刷新后全文"; A shot --name "$1-A-reloaded"; grep -c . sessions/R18/events.jsonl; }
# The second part of the session uses a headed browser on a private virtual display, so that a background tab is really hidden.
export DISPLAY=:118 STUDY_HEADED=1
# A simulated tab switch, because the tool keeps each page "visible": the page that the author leaves gets
# visibilityState hidden and a visibilitychange event, and the page that the author enters gets visible and the event.
LEAVE_JS='(() => { window.__r18vis="hidden"; try { Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>window.__r18vis}); Object.defineProperty(document,"hidden",{configurable:true,get:()=>window.__r18vis==="hidden"}); } catch(e) { return "defineProperty failed: "+e; } document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("blur")); return "left: "+document.visibilityState; })()'
ENTER_JS='(() => { window.__r18vis="visible"; try { Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>window.__r18vis}); Object.defineProperty(document,"hidden",{configurable:true,get:()=>window.__r18vis==="hidden"}); } catch(e) { return "defineProperty failed: "+e; } document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); return "entered: "+document.visibilityState; })()'
# Switches from the current tab to tab N as a person does in one window: the old tab becomes hidden, the new tab becomes visible.
sw() { A eval --script "$LEAVE_JS" -m "模拟：离开当前标签页（它变成 hidden）" | cut -c1-12,70-; A tab --index $1 -m "切到标签页 $1" >/dev/null; A eval --script "$ENTER_JS" -m "模拟：进入标签页 $1（它变成 visible，浏览器派发 visibilitychange）" | cut -c1-12,70-; }
