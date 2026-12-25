# 设计意图与原因核对：同一章开在多个页面、焦点与选区

被测版本：`b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`（源码目录 `/home/user/StoryOS` 的 HEAD）。
方法：只读源码和仓库内文档。没有运行产品、没有构建、没有跑测试、没有改动被测仓库的任何文件。
说明：任务要求不做 git 操作；我在开头误用了两次只读的 `git log`（只为读出上面的版本号和一个文件的最近提交标题），没有产生任何改动，之后没有再用。

## 总表

| # | 观察 | 是否有意 | 记录 | 最可能原因 | 把握 |
|---|---|---|---|---|---|
| 1 | 同一章开在两个标签页：一页保存后，另一页不会自己更新，也没有提示；只有打字、从后台回到前台、手动刷新时才更新 | **有意，有记录** | ADR 0107；同步语义文档 §2.2.1（第 172–194 行） | 标签页之间没有正文推送。过期页只在三个时机去比对服务端版本：自己的保存被答复“版本已过期”、标签页回到前台、页面加载。两个窗口并排都可见时，没有任何一个时机会触发 | 高 |
| 2 | 在过期页打字：第一次保存后正文区整体换新并失去光标，后续按键全部落空，一句话只留下前 1–2 个字 | 换新本身**有意，有记录**；换新后丢光标、后续按键无提示丢弃 → **疑似缺陷** | 换新：同步语义文档 §2.2.1（第 180–185 行）。丢光标：没有记录；与 ADR 0107 的目标句“no typed text is lost with no sign”不符 | 保存被答复“版本已过期”后，编辑器立刻变只读，随后整个编辑器部件卸载重建；重建时只把“搜索定位”传给新编辑器，不传光标，新编辑器不取焦点，焦点落到页面空白处 | 高（机制）；留下几个字没有量过 |
| 3 | 过期页改的段落正好是另一页改过或删过的那一段时，以过期页的旧段落为准，另一页已保存的句子被整段覆盖，没有冲突提示 | **有意，有记录** | ADR 0107（“the later edit of a block wins”）；同步语义文档 §2.2.1 第 147–157 行、第 193–194 行；ADR 0107 明确不选实时合并 | 追赶按“段”合并：过期页改过的段，整段替换服务端当前的同一段；另一页删掉的段，过期页改过就作为新段放回去。全程不显示任何句子 | 高 |
| 4 | 标签页从后台回到前台时正文静默更新并丢失光标，不点击直接接着打的字全部落空 | 静默更新**有意，有记录**；丢光标 → **疑似缺陷**（同 #2） | 同步语义文档 §2.2.1 第 172–194 行；丢光标没有记录 | 回到前台时读一次本章，发现更新就走和 #2 同一个“只读 → 卸载重建”的流程，同样不传光标 | 高 |
| 5 | 焦点不在正文时（点过助手回复的文字、页面空白、刷新后未点正文、改完作品名后）打字被悄悄丢弃，没有提示 | **代码有意如此，没有专门记录** | 界面规范“Manuscript”第 1 条（第 128 行）只规定“打开一章时编辑器何时取焦点”；没有“焦点不在正文时打字怎么办”的规定 | 页面没有“把落在别处的打字转给正文”的全局处理（全局只接管撤销/重做键）。刷新后不给光标；改名表单关掉后没有代码把焦点还给正文 | 高 |
| 6 | 跨多段选中（终点在段末）后直接输入，新文字首字与选区首字相同时，选区不被替换：首字丢失、原处多出空段、新文字插在旧文字前面（只在“直接上屏”式输入出现） | **疑似缺陷** | 没有记录说明这是有意或已知 | 这种输入由浏览器先改页面，编辑器底层（ProseMirror）事后比对；首字相同＋终点在段末时，差异正好满足它“像是按了回车”的判断，于是丢弃这次改动、改发一个回车；StoryOS 的回车处理先把选区收成光标再拆段 | 中（触发条件三项与代码逐项吻合，偏高；没有运行验证） |
| 7 | 新建章并在标题框回车后直接打字，有时进正文，有时全部落空 | **代码有意如此，没有专门记录**（新章不享受“切章时先收字”） | 界面规范第 128 行（新章打开时给光标）；ADR 0105（只对已有副本的章收字）；代码注释 `stage1-view.tsx:1253` | 回车后标题框消失，焦点落到页面空白处；新章要等“建章 → 读章 → 设为当前章 → 重新打开”几步都完成后，新编辑器才取焦点。这之前打的字没有去处 | 中（时序竞争，没有量过） |
| 8a | Ctrl+↑ 会把当前段上移 | **有意，有记录** | 界面规范第 134 行（段落菜单“上移/下移”及其按键）；ADR 0125 列出 ⌘↑、⌘↓ | 编辑器把 `Mod-ArrowUp` / `Mod-ArrowDown` 绑定为段落上移 / 下移 | 高 |
| 8b | 段首按 Backspace 第一下只去掉首行缩进 | **有意，有记录** | 界面规范第 135 行；ADR 0126 | 段首的 Backspace 先被“首行”处理接住，把段落从“空两格”改成“顶格”；第二下才并段 | 高 |

## 术语（每条一行）

- **追赶（catch-up）**：过期页发现服务端有更新的版本后，在一个新的编辑会话里重新打开本章，并把自己还没存上的改动按段放回去。
- **`stale_authoritative_head`**：服务端对“这次保存所依据的版本已不是最新”的答复；这次保存不写入任何文字。
- **编辑器部件**：页面里承载正文编辑器的那一块界面；它的标识一变，整块被卸载并重建，原来的光标和焦点随之消失。
- **Arrival Input（到达输入）**：在目录里点另一章后、切换还没完成时打的字；先留在标签页内存里，切换完成后再交给保存流程。
- **首行**：段落首行“空两格”或“顶格”。
- **直接上屏式输入**：没有按键事件、文字直接进入页面的输入方式（测试工具对中文字符用的就是这种；输入法直接上屏的标点也可能是这种）。

## 等待协调者处理的事项：4 项

1. #2、#4 的“丢光标”只差一步实验确认：追赶完成后查看页面焦点是否落在页面空白处（预期是）。确认后可按“与 ADR 0107 目标不符”上报。
2. #6 需要确定性复现（首字相同/不同 × 终点在段末/段中 × 实体按键/直接上屏/真实输入法）。代码推断只有“相同 × 段末 × 后两种”出事；真实输入法是否出事没有证实。
3. #7 需要量一次“标题框回车 → 新章编辑器取到焦点”的时间，并核对“全部落空”的那几次是否正好碰上建章或切章请求失败（前一份保存链路分析记录过这两类请求在并发下有 503）。
4. #5 是否上报需要决定：它不是与记录不符的缺陷，而是“没有规定、也没有提示”的空白。

---

## 逐条依据

### 1. 另一页保存后，这一页不自己更新，也没有提示

**记录原句**

- `docs/adr/0107-let-each-tab-of-a-project-write-and-remove-the-project-writer-lock.md`（正文）：“A tab whose Author Edit gets `stale_authoritative_head` reads the current Chapter, puts its unsent input on it block by block, and sends it again, so the later edit of a block wins and no typed text is lost with no sign.”
- 同一 ADR，“Considered options”：“A real-time merge as in Google Docs (operational transformation or a CRDT). Not selected: one author does not need it, and each of the save, Proposal, Acceptance, and Author Undo models must change for it.”
- `docs/foundation/web-editor-session-synchronization-and-recovery-semantics.md` §2.2.1 第 172–173 行：“The catch-up runs at a load, when a save gets `stale_authoritative_head`, and when the tab comes to the front (`visibilitychange`).”
- 同一节第 193–194 行：“The tab shows no sentence and no button.”

观察到的三个更新时机（打字、回到前台、刷新）与记录的三个时机一一对应；“没有提示”也是记录里写明的。

**代码位置**

- 保存被答复过期 → 启动追赶：`apps/web/src/editor-session-writing.ts:551-556`（`hasEarlierBase` 在 `:242-247`）；接到页面：`apps/web/src/stage1-view.tsx:806-809`。
- 回到前台 → 读一次本章：`apps/web/src/stage1-view.tsx:819-871`（监听 `visibilitychange`；读到的版本与编辑器不同才追赶，`:851-852`）。
- 没有正文推送：活动流只在本页自己的版本号变化时读一次（`apps/web/src/project-activity-status.tsx:42-63`，`revisionKey` 来自 `stage1-view.tsx:1703`），读到的事件只交给“章节副本的候选标记”和“作品字段”（`stage1-view.tsx:1704`、`apps/web/src/chapter-copies.ts:148-150`），不触发正文更新。跨标签页广播只用于“作品已删除”（`apps/web/src/delete-project.ts:80`）。

**补充**：两个窗口并排、都在前台时，`visibilitychange` 不会发生，过期页会一直显示旧文字，直到作者在这一页打字或刷新。记录没有把这种情况单列。

### 2. 在过期页打字：正文整体换新、失去光标、后续按键落空

**记录原句（换新是有意的）**

- 同步语义文档 §2.2.1 第 180–185 行：“A live tab waits for the end of an open IME composition, then ends input: the editor is read-only, and the controller starts no submission and no Author Undo, but captured input still enters the Journal. After the submission in flight ends, the tab takes the blocks that the editor shows, closes the controller, and opens again.”

**没有记录的部分（丢光标）**

- 界面规范、ADR 0107、同步语义文档都没有写追赶之后光标和焦点去哪里。界面规范第 128 行列出的“打开一章时编辑器取光标”的情形里没有“追赶后重新打开”。
- 与记录的目标不符：ADR 0107 写的是“no typed text is lost with no sign”，而追赶期间和追赶之后打的字是无提示丢失的。ADR 0107 的起因正是“the author lost input in a new tab that was read-only with no reason on the screen”。
- 对照：界面规范第 143 行对撤销菜单写了“After a choice, the editor has the focus with its caret, so that the author types on.”——别处重新显示编辑器时，记录是要求把光标还回去的。

**代码位置与机制**

1. 保存答复过期 → `catchUp()`：`apps/web/src/stage1-view.tsx:784-799`。其中 `writing.endInput()`（`:790`，实现在 `editor-session-writing.ts:1239-1243`）和 `setCatchingUp(true)`（`:792`）让编辑器立刻只读（`editable={... && !catchingUp}`，`:1652`）。注释原文：“The editor is read-only at once, so no input comes after the end of input.”
2. 重新打开：`reopenWith`（`stage1-view.tsx:768-783`）→ `onReopenedAnew(next)`（`:781`）→ 编辑器代数加一（`:2285`）→ 编辑器部件的 key 变化（`:2266-2272`、`:469`）→ 整块卸载重建。
3. 重建时只转交“搜索定位”（`:774-778`，注释：“The new editor of the same Chapter selects a place that this editor did not select”），没有写入光标存放处 `caretStore`。新编辑器只有在拿到初始选区时才取焦点（`apps/web/src/manuscript-editor.tsx:572-582`），所以这里不取焦点；旧编辑器的页面元素被移除后，浏览器把焦点放到页面空白处，后续按键没有去处。
4. 现有测试不覆盖这一点：`apps/web/test/browser-source/earlier-base-save.integration.test.ts:250-253` 的打字辅助函数每次打字前都先把焦点放回正文末尾。

**关于“只留下前 1–2 个字”**：保存请求在途时打的字会被保留并随追赶重放（同一测试文件第 268–294 行就是验证这一点）；编辑器变只读之后打的字丢失。留下几个字取决于第一次保存多快返回，我没有量过。

把握：机制高（逐行读到）；没有运行验证。

### 3. 同一段两页都改过（或另一页删了）时，以过期页的整段为准，没有冲突提示

**记录原句**

- ADR 0107 正文：“…puts its unsent input on it block by block, and sends it again, so the later edit of a block wins…”
- 同步语义文档 §2.2.1 第 147–153 行：“A block that the tab changed replaces the current block, so the later edit of a block wins. A block that only the other tab changed keeps its current text. … A changed block that the other tab deleted goes in as a paragraph at its place with a new Block ID, when it has text.”
- 同一节第 193–194 行：“The tab shows no sentence and no button.”
- 同一节第 164–167 行：追赶的改动“go out as one Author Edit with one Revision and one Author Undo”（即过期页按一次撤销可以整体退回；我没有运行验证）。

**代码位置**

- 合并规则：`apps/web/src/earlier-base-catch-up.ts:151-188`（`blocksOnCurrent`）。同一段的取舍在 `:30-32`（`onCurrent`：过期页的整段文字与它的旧版本不同，就取过期页的整段）；“是否改过”按整段文字比较（`:16-17`）。另一页删掉、过期页改过的段作为新段放回：`:177-178`。
- 不显示句子：`apps/web/src/stage1-view.tsx:755` 注释“it opens again on it with its text, and shows no sentence (ADR 0107)”。
- 服务端只判断“所依据的版本是否最新”，不做段内合并：`crates/storyos-core/src/lib.rs:700`、`crates/storyos-core/src/manuscript_payload.rs:99`。

**补充**：记录里的“later edit”指的是“后保存的那一页”，不是“内容更新的那一页”。过期页哪怕只在旧段落上多打了一两个字，整段旧文字加这一两个字也会盖掉另一页在同一段里已保存的句子。这符合记录的设计，但记录没有写“作者会看不到任何提示就丢一句话”这一后果。

### 4. 回到前台时静默更新并丢光标

**记录原句**

- 同步语义文档 §2.2.1 第 172–179 行：“…and when the tab comes to the front (`visibilitychange`). At the front, the tab waits for the end of an open IME composition, saves its input, then reads the Chapter one time. Input during that quiet step refuses it, so the check waits for the save of that input and runs again, with no limit.”
- 第 193–194 行：“The tab shows no sentence and no button.”

**代码位置**

- `apps/web/src/stage1-view.tsx:816-871`：回到前台读一次本章；发现更新的版本就调用 `catchUp(chapter)`（`:862`）。之后与 #2 完全相同（`:784-799` → `:768-783` → `:2285`），所以同样丢光标。

把握：高（机制）；“全部落空”与“读本章先于作者开始打字完成”的时序有关，没有量过。

### 5. 焦点不在正文时打字被悄悄丢弃

**记录**

- 界面规范 `docs/design/ui-standards.md` 第 128 行（“Manuscript”第 1 条）：“Each caret or selection that the editor takes when a Chapter opens has one rule … the editor takes it, with the focus, only when the focus of the page is free, in the editor, or still on the element that had it at the choice.” 这条只管“打开一章时”，列举的情形（搜索结果、建议位置、设置卡片来源链接、切章交接、接受候选后的光标、⌘Z 打开的章、新章、新作品）里没有“页面刷新”和“改完作品名”。
- 第 144 行：“⌘Z takes the latest act of the author back, from the manuscript and from each place of the workspace that is no text field.” 说明全局按键处理只是为撤销/重做做的。
- 没有找到“焦点不在正文时打字要转给正文”或“要给提示”的记录。

**代码位置（看得出是有意保守）**

- 全局按键只接管撤销/重做：`apps/web/src/manuscript-editor.tsx:532-544`。没有其他把按键转给正文的全局处理。
- 代码明确不想把“无主的字”放进正文：`apps/web/src/chapter-open-focus.ts:74-77` 注释“a field that goes away with its view leaves the focus free, and the next letters must not go into the Chapter”；`apps/web/src/tree-change.ts:135` 注释“An input that comes back takes the focus only from no element, because the author can be typing in the editor”。
- 刷新后不给光标：初始光标只在“从首页打开或新建作品”时给（`apps/web/src/stage1-view.tsx:2290`、`:2316`、`:2342`）；普通加载时光标存放处为空（`:286-287`），编辑器不取焦点（`manuscript-editor.tsx:572-582`）。
- 改完作品名后：表单提交即关闭（`apps/web/src/project-rename.tsx:15-20`），输入框从页面移除，没有代码把焦点交还正文。
- 点助手回复的文字、点页面空白：浏览器把焦点移出正文，属于浏览器默认行为，产品没有干预。

把握：高（“没有全局收字”是读代码确认的）。

### 6. 跨多段选中后直接输入，首字相同时选区不被替换

**记录**：没有找到任何记录说明这是有意或已知限制。ADR 0017 只说明编辑器用 Tiptap/ProseMirror、由 StoryOS 的适配层只接受“完整的、受支持的编辑”。按“选中后输入即替换”的常识和产品自己的实体按键路径（下面第 5 点）看，这是缺陷。

**代码路径**（每一步都读到了源码；没有运行）

1. 直接上屏式输入只触发 `beforeinput`（类型 `insertText`），没有按键事件。StoryOS 的处理在 `apps/web/src/manuscript-tiptap-adapter.ts:679-699`：只做“候选段是否拒收”和“选区是否跨候选”两项检查，然后 `return false`（`:696`），交回浏览器默认行为。浏览器自己删掉选区、插入首字。
2. ProseMirror 事后比对新旧文档（`node_modules/.pnpm/prosemirror-view@1.42.3/node_modules/prosemirror-view/dist/index.js` 的 `readDOMChange`，`:5107` 起）。差异起点跳过相同的首字；差异终点因为新旧两侧最后一段的段落标识不同（每段有自己的 `id`，适配层 `:435-440`），停在段落边界。
3. 于是新文档一侧“首字之后到段末”是空的，正好满足 `:5205-5215` 的判断（差异跨段、且新内容里没有非空白字符）→ 认定“像是按了回车”，不应用这次改动，改发一个合成的回车键。
   - 终点不在段末时，新段里还留着选区之后的文字，有非空白字符，判断不成立——对上了“终点在段末”才出事。
   - 首字不同时，差异从首字之前开始，新内容包含那个字，判断不成立——对上了“首字相同”才出事。
4. StoryOS 的按键处理收到回车：先“采用页面上的选区”（`manuscript-tiptap-adapter.ts:621-627`，`adoptPageSelection` 在 `:236-241`）。页面选区此时已被浏览器收成一个光标，编辑器里的多段选区因此也变成光标。接着回车快捷键在光标处拆段（`:445-455`），得到一个空段。
5. 编辑器按自己的状态重画：被浏览器删掉的旧文字回来，插入的首字消失；后面的字都打在光标处，也就是旧文字前面。
6. 实体字母键不出事的原因：实体键有 `keypress`，ProseMirror 对“跨段选区”在页面改动之前就自己替换（同一文件 `:3228-3245` 的 `editHandlers.keypress`，判断 `!sel.$from.sameParent(sel.$to)`）。

把握：中，偏高。三项触发条件（首字相同、终点在段末、只在直接上屏式输入）各自对应上了一处代码条件。未证实的两点：浏览器删除跨段选区后页面的具体形状（第 2 步的前提），以及第 4 步光标落在段首还是首字之后（按 `index.js:808-824` 的映射规则，浏览器若新建文字节点则落在段首，与“多出空段”的截图一致）。真实输入法是否走同一条路没有证实。

### 7. 新建章并在标题框回车后直接打字，有时进正文，有时落空

**记录**

- 界面规范第 128 行把“a new Chapter”列在“打开一章时编辑器取光标”的情形里：光标是在新章**打开时**给的，前提是当时页面焦点空闲。
- ADR 0105（切章时先收字）只覆盖“已有副本的章”：“The Protected Web Client keeps in the memory of the tab copies of the Chapters that it read, shows the Arriving Chapter at once from its copy when it has one, and keeps the Arrival Input only in that memory.”
- 只在代码注释里写明新章不享受这一点：`apps/web/src/stage1-view.tsx:1253-1256`“A new Chapter has no copy, so its own selection has no Arriving Chapter. …”。仓库文档里没有对应的限制说明。

**代码位置与机制**

1. 标题框回车 → 表单立刻变成目录里的一行（`apps/web/src/inline-create-chapter.tsx:22-45`、`:54-57`，依据 ADR 0123“点了就显示”）。输入框从页面移除，焦点落到页面空白处。
2. 服务端答复建章后才开始打开新章：`inline-create-chapter.tsx:36-37` → `stage1-view.tsx:377-381`（把“章首光标”放进存放处）→ `:1257-1267` → `selectChapter`（`:928` 起）。这次选择不是“目录点击”，没有“到达章”（`:988-991`），所以期间不收字。
3. 之后依次：读新章（`:1082-1088`）、设为当前章（`:1113-1130`）、重新打开作品状态（`:1179`）、换上新编辑器（`:1210`）。新编辑器此时才取章首光标和焦点（`:581-586`、`:1638`，`manuscript-editor.tsx:572-582`）。
4. 第 1 步到第 3 步之间打的字落在页面空白处，被丢弃；新编辑器取到焦点之后打的字进正文。打字开始得早、结束得也早，就“全部落空”；跨过这个时点，就只进后半句。
5. 另一种可能（没有证实）：建章或设为当前章的请求失败时，新章不会打开，只显示一句话（`stage1-view.tsx:1132-1139`、`:1227-1235`），这时打的字全部落空。

把握：中。机制读到了，但“有时/有时”取决于时序，没有量过；也没有核对落空的那几次是否有请求失败。

### 8. Ctrl+↑ 上移当前段；段首 Backspace 第一下只去掉首行缩进

**记录原句**

- 界面规范第 134 行：“A handle of six points shows at the left of a paragraph at hover, and ⌘/ opens its menu from the caret. The menu … has … 上移 and 下移 … Each existing key shows at the right of its row.”
- ADR 0125 正文把 ⌘↑、⌘↓ 列为会改动段落的输入路径：“… the start of a composition, ⌘⌥1, ⌘↑, ⌘↓, the rows of the paragraph menu, and the selection card.”
- 界面规范第 135 行：“Backspace at the start of an indented paragraph makes it flush, and a second Backspace joins it as before. Tab at the start of a flush paragraph makes it indented. Each change of the first line is one edit and one Undo step.”
- `docs/adr/0126-store-the-first-line-of-a-paragraph-on-its-block-and-a-default-on-the-project.md` 第 26 行：“Backspace at the start of a paragraph that shows indented makes it flush there too, and the next Backspace joins.”

**代码位置**

- 上移/下移绑定：`apps/web/src/manuscript-tiptap-adapter.ts:457-459`；移动实现 `:316-324`；菜单上显示的按键（非 Mac 为 `Ctrl+↑` / `Ctrl+↓`）：`apps/web/src/paragraph-handle.tsx:26`、`:131`。
- 段首 Backspace：`apps/web/src/manuscript-tiptap-adapter.ts:561-585`（`firstLineKey`），在按键处理最前面被调用（`:616`）；改首行的实现 `:306-309`。

**补充**：两者都按设计工作。`Ctrl+↑` 在多数编辑器里是“光标到段首”，这里会直接移动段落并立即保存，除段落菜单里的按键标注外没有别的提示——属于“快捷键与习惯冲突”，不是与记录不符。
