# 设计意图与原因核对：撤销与重做

核对方式：只读查看 `/home/user/StoryOS` 的文档和源码，没有运行构建、测试或 git。下面的“最可能原因”都是**读代码得出的**，没有在运行中的产品上复现验证；“把握”一栏按这个前提标注。

术语一行解释：
- **页面撤销步（Page Undo Step）**：网页内存里记的一步正文修改，Ctrl+Z 立刻生效，可以重做，刷新即丢。
- **作者撤销（Author Undo）**：发给服务端的撤销命令，每次撤掉“最新一条还没被撤回的作者操作”，服务端不提供重做。
- **撤销前沿（Author Undo Frontier）**：服务端记录的“最新一条还没被撤回的作者操作”，作者撤销只能撤它，不能跳过。
- **补偿（Compensation）**：服务端撤回一条操作时追加的反向记录；它本身不能再被撤销。
- 分类标签：`by_design_recorded` = 有记录的有意设计；`by_design_unrecorded` = 代码明显有意但没找到记录；`defect_likely` = 多半是缺陷。

## 总表

| # | 观察 | 是否有意 | 记录 | 最可能原因（代码位置） | 把握 |
|---|---|---|---|---|---|
| 1 | 刷新/重开后不输入连按 Ctrl+Z，上一次会话写的正文被逐步撤掉 | by_design_recorded | `docs/design/ui-standards.md` “Manuscript” 第 144 行；ADR 0151 规则 9；ADR 0150；`docs/glossary/proposal-and-acceptance.md` “Author Undo Order” | 刷新后页面撤销步清空，每次按键都走服务端作者撤销，撤掉前沿那一次保存：`apps/web/src/chapter-edit-history.ts:318-319`、`apps/web/src/manuscript-editor.tsx:500-521`、`apps/web/src/editor-session-writing.ts:1005-1020` | 高 |
| 2 | 撤销越过“新建这一章”时整章从目录消失（刷新后、同一会话内都一样） | by_design_recorded | ADR 0152 规则 3；ADR 0151 规则 6；ADR 0156（只把新作品自带的第一章排除在外）；ADR 0155 | “新建章”是一条普通作者操作；作者撤销对它写一条“章节移除”补偿，并打开之前那一章：`crates/storyos-adapter-postgres/src/structural_authority_settlement/compensation.rs:56-113,259-294`、`apps/web/src/stage1-view.tsx:1605-1622` | 高 |
| 3 | 这些撤销不能重做（Ctrl+Shift+Z、Ctrl+Y 无反应，“重做”是灰的），刷新后也不能 | by_design_recorded | `ui-standards.md` 第 143、144 行；ADR 0151 “Considered Options”与规则 9；ADR 0150 “Consequences”；ADR 0003 | 重做只读页面内存里的重做列表；作者撤销不往里放东西，服务端也没有重做命令：`manuscript-editor.tsx:500-506,446-452`、`chapter-edit-history.ts:153,227-230` | 高 |
| 4 | 同一会话内没刷新，撤销越过建章后整章被删，也不能重做 | by_design_recorded（“整章正文随之无法找回”这一后果，记录里没有单独讨论） | 同 #2、#3；ADR 0151 规则 5、6 | 建章是只有服务端能撤的“act”；撤掉后编辑器换到前一章，被删那一章的重做步留在它自己的历史里够不着：`chapter-edit-history.ts:372-379,329-343`、`manuscript-editor.tsx:500-506` | 高（机制）/ 中（“记录是否预见到这一后果”） |
| 5 | 焦点不在正文（刚打开作品什么都没点）时 Ctrl+Z 也生效 | by_design_recorded | `ui-standards.md` 第 144 行首句；代码注释引 #2555 | `document` 级 keydown 监听，只排除输入框和被菜单/卡片盖住的情况：`manuscript-editor.tsx:532-544`、`apps/web/src/undo-key.ts:22-30` | 高 |
| 6 | 连续撤销没有任何“撤销了什么”的提示 | by_design_unrecorded | 相邻记录：`ui-standards.md` 第 144、130 行；ADR 0152 规则 4；ADR 0151 规则 5 | 代码只做三件事：把光标移到改动处、服务端撤销期间在状态行显示“正在撤销…”、失败时显示固定句子；没有任何描述被撤内容的文案：`chapter-edit-history.ts:484-495`、`apps/web/src/save-state-line.tsx:29`、`apps/web/src/undo-sentences.ts:4-14` | 高（机制）/ 中（意图） |
| 7 | 撤到头后继续按没有提示 | by_design_recorded | `ui-standards.md` 第 144 行 “With no action to take back, nothing shows.”；ADR 0156 | 前沿为空且页面没有可撤的步时直接返回，不发请求不显示句子：`editor-session-writing.ts:1016-1020` | 高 |
| 8 | 最近一次修改在另一章时本章 Ctrl+Z 被拒，并显示那句话 | by_design_recorded | ADR 0152 规则 2 与 “Considered Options”；`ui-standards.md` 第 144 行 | 前沿所在章 ≠ 当前章时抛 `AuthorUndoLaterChapterError`，页面显示句子、不发撤销：`apps/web/src/undo-latest-author-action.ts:78-82`、`editor-session-writing.ts:935-939,1126-1130`、`stage1-view.tsx:256-260,1383-1386` | 高 |
| 9 | 接受候选后 Ctrl+Z：正文回原句、候选重新挂出，之后不能重做 | by_design_recorded | ADR 0153 规则 1、2、10 与 “Considered Options”；`ui-standards.md` 第 140、144 行；`docs/glossary/proposal-and-acceptance.md` “Undo Acceptance” | 接受时页面记下前后文字和卡片，按键当帧显示旧文字和卡片，再由服务端作者撤销确认；重做列表不含决定：`apps/web/src/block-proposal-display.tsx:367-378`、`apps/web/src/undone-decision.ts:7-24`、`editor-session-writing.ts:946-958,1041-1043` | 高 |
| 10 | 再按一次 Ctrl+Z 把更早一轮已“拒绝”的候选恢复出来；拒绝后 Ctrl+Z 撤的是“拒绝”这个动作 | by_design_recorded | ADR 0157 全文；ADR 0153 规则 11；`proposal-and-acceptance.md` “Rejection” | “拒绝”是一条可撤的作者操作；按新到旧的顺序，撤完接受后前沿就是更早的那次拒绝，服务端为它追加一版候选并重新打开：`crates/storyos-adapter-postgres/src/reject_proposal_operations/compensation.rs:1,22-23,159-192`、`block-proposal-display.tsx:1326-1330` | 高（机制）/ 中（与实验里的具体顺序是否完全对应） |
| 11 | 一次撤销撤掉多少取决于输入节奏（粘贴 = 一步，慢速逐字 = 一字一步） | by_design_recorded | ADR 0151 规则 1 与 “Considered Options” 第一条（#2595）；`ui-standards.md` 第 144 行；`proposal-and-acceptance.md` “Page Undo Step” | 两次输入间隔超过 500 ms 就另起一步；粘贴/剪切/拖放/回车各自一步：`chapter-edit-history.ts:19,201-218`、`manuscript-editor.tsx:363-367,385` | 高 |
| 12 | 焦点在“更多”按钮上连按两次回车会执行第一项“撤销” | by_design_recorded（通用菜单规则；“误触撤销”的风险没有记录讨论） | `ui-standards.md` “Menu” 小节（第 77-84 行）；第 143 行 | 第一次回车打开菜单并把焦点放到第一条可用行，第二次回车就点了它：`apps/web/src/menu.tsx:143-144,173-183,262-270`、`apps/web/src/manuscript-more.tsx:36-38,53` | 高 |
| 13 | 菜单里快捷键显示为“⌘Z”（无头 Linux 浏览器下） | defect_likely | `ui-standards.md` 第 143 行只写了 “撤销 with ⌘Z”，没有非 Mac 平台的写法；同一产品的段落菜单按平台换文案 | 文案写死：`apps/web/src/manuscript-more.tsx:53`；对照 `apps/web/src/paragraph-handle.tsx:26`（`MAC ? "⌘…" : "Ctrl+…"`）；实际按键是 `Mod-z`，非 Mac 上即 Ctrl+Z：`apps/web/src/undo-key.ts:13` | 高（机制）/ 中（意图） |

## 逐条依据

### 1. 刷新/重开后连按 Ctrl+Z，上一次会话的正文被逐步撤掉

记录原句：
- `docs/design/ui-standards.md` 第 144 行（“Manuscript” 小节）：“A decision, a command of the tree, and a change from before the load go back through the Server, one for each press, and they have no redo ([ADR 0151]).”
- `docs/adr/0151-undo-and-redo-the-text-in-the-page-at-the-key.md`：“With no step before the present, ⌘Z is Author Undo, as before.”；规则 9：“The steps stay through a Chapter switch and a new start of the editor. A reload ends them. New input ends the redo.”
- `docs/adr/0150-…md` “Considered Options”：“…Rejected: a Backspace that takes a letter away is then an undo, and after a reload ⌘Z does not give the letter back.”（说明“刷新后 ⌘Z 仍能撤回”是被当作要求来保的。）
- `docs/glossary/proposal-and-acceptance.md` “Author Undo Order”：“Thus the author can undo a chain of actions one at a time until a Barrier.”
- 测试名佐证：`apps/web/test/browser-source/manuscript-more.integration.test.ts:240` “has 撤销 for a save from before the load, and not for an undo of the page”。

代码机制：
- `apps/web/src/chapter-edit-history.ts:318-319`：`createChapterHistories()` 注释 “A reload starts with none.”——刷新后页面撤销步为空。
- `apps/web/src/manuscript-editor.tsx:500-521`（`moveOnce`）：`moveHistory` 没有步可走时，走 `current.undo(...)`，即服务端作者撤销。
- `apps/web/src/editor-session-writing.ts:1005-1014`（`canUndo`）与 `1015-1020`（`undo`）：只要编辑会话读到的 `author_undo_frontier_sequence` 不为空，就可以撤。
- 每按一次撤一条作者操作，也就是当初的一次保存；保存的合并间隔是 250 ms（`apps/web/src/local-edit-journal.ts:55` `AUTHOR_EDIT_BATCH_IDLE_MS = 250`，`editor-session-writing.ts:759-760`），所以刷新后的“每步大小”仍然跟当初的输入节奏有关。
- 补充：按住不放的连发按键不会触发作者撤销（`manuscript-editor.tsx:504-506`，对应 ADR 0151 规则 5），只有逐次按下才会。

### 2. 撤销越过“新建这一章”，整章从目录消失

记录原句：
- ADR 0152 规则 3：“The Undo of a new Chapter opens the Chapter from before it, but only when the Current Chapter is still the new one.”
- ADR 0151 规则 6：“A command of the tree, an applied Acceptance, a Rejection, and a Withdrawal are acts that only the Server can take back.”
- ADR 0156：“One ⌘Z in a Project that the author did not touch took 第一章 away (#2603). In an ordinary editor, ⌘Z in a new document does nothing. Now Create Project makes the two.”；规则 5：“A Project from before this change stays as it is. Its two actions stay open for an Undo.”——只有“新作品自带的第一章”被排除，作者自己新建的章仍是可撤的操作。
- `ui-standards.md` 第 144 行：“After ⌘Z of a new Chapter, the page takes no input until the Chapter from before it shows.”

代码机制：
- 服务端 `crates/storyos-adapter-postgres/src/structural_authority_settlement/compensation.rs:56-113`（`compensate`）：恢复之前的目录树，并在 `259-294` 行对 `ObservedStructureIdentity::Chapter` 写入 `chapter_removal_decisions`（把这一章标为移除）；`93-106` 行把停在这一章的编辑会话改绑到之前那一章。
- 页面 `apps/web/src/stage1-view.tsx:1605-1622`（`onUndoCurrentChapter`）：注释 “The Undo of a new Chapter, or of the removal of a Chapter, can open another Chapter.”，随后重新打开服务端给的那一章。

### 3. 经服务端的撤销不能重做

记录原句：
- `ui-standards.md` 第 144 行：“…go back through the Server, one for each press, and they have no redo”。
- `ui-standards.md` 第 143 行：“Each row does what one press of its keys does, and it is disabled when that press would do nothing.”
- ADR 0151 “Considered Options”：“A durable redo at the Server. Rejected: the redo of an ordinary editor also ends with the page, and an Author Action that opens again needs a new kind of Author Action.”
- ADR 0150 “Consequences”：“A redo of the page is an ordinary Forward edit, and the next undo of the page names it. Author Undo keeps no durable redo.”
- ADR 0003：“Author Undo compensates newest-first with no generic durable redo.”；`docs/foundation/manuscript-revision-proposal-state-machine.md`：“There is no durable generic redo and no `RedoAcceptance`.”

代码机制：
- `manuscript-editor.tsx:500-506`：`moveHistory(editor, history, "redo", …)` 没有步时，`if (move === "redo" || …) return;`——重做从不发请求。
- `manuscript-editor.tsx:446-452`（`can`）：重做只有在 `nextMove(...) === "step"` 时才可用，所以菜单里“重做”是灰的。
- `chapter-edit-history.ts:227-230`：只有页面撤销步被撤时才会进入 `#redo`；作者撤销不经过这里。
- `crates/` 里没有任何重做命令（按 “redo” 搜索产品代码无命中）。

### 4. 同一会话内撤销越过建章，也不能重做

记录同 #2、#3。另外 ADR 0151 规则 5：“A held key goes back to the earliest step of the page and starts no Author Undo. Each Author Undo needs its own press, because it can change a place that the author does not see.”——这是记录里唯一针对“越过页面撤销步、进入服务端撤销”的防护：需要单独再按一次。

代码机制：
- `chapter-edit-history.ts:372-379`（`treeChanged`）：建章命令的回答把它登记为每一章都有的 “act”，并清掉各章的重做列表。
- 之后在新章里打的字是页面撤销步，先被逐步撤掉（可重做）；再按一次时 `moveHistory` 因 `history.act() !== undefined` 返回 false（`chapter-edit-history.ts:418`），走作者撤销，章被移除。
- 历史按章存放（`chapter-edit-history.ts:329-343`）。章被移除后编辑器显示的是前一章，它的重做列表是空的；被移除那一章的重做步留在内存里，但没有入口能用到。

如实说明：记录明确写了“目录命令没有重做”，但我没有找到哪条记录单独讨论“一章连同其中正文被撤掉后无法在界面里找回”这一后果，也没有找到把它列为已知限制或待办的记录。

### 5. 焦点不在正文时 Ctrl+Z 也生效

记录原句：`ui-standards.md` 第 144 行：“⌘Z takes the latest act of the author back, from the manuscript and from each place of the workspace that is no text field.”；“Outside the manuscript and the text fields, ⌘Z does nothing with a menu or a card open over the workspace.”

代码机制：
- `manuscript-editor.tsx:532-544`：注释 “After a decision the focus is on the page body, and the author did not move it. So the Undo and Redo keys work from each place of the workspace that is no text field (#2555).”，在 `document` 上监听 keydown。
- `apps/web/src/undo-key.ts:22-26`（`pageUndoKey`）：只在目标是 `input, textarea, [contenteditable='true']` 时让开；`28-30`（`workspaceCovered`）：有菜单或卡片盖着时不执行。

### 6. 没有“撤销了什么”的提示

没有找到任何记录说“不提示被撤内容”是一个决定，也没有找到考虑过又否决这种提示的记录。相邻记录只规定了现有的几种反馈：
- `ui-standards.md` 第 144 行：“The caret goes to the place of the change.”；“For each other Undo through the Server, 正在撤销… shows until the page has the result.”
- `ui-standards.md` 第 130 行：状态行会显示 “正在撤销…”。
- ADR 0152 规则 4：“After an Author Undo that changed the text or the first line of a paragraph of the manuscript, the caret goes to the end of the change. After one that changed only a candidate (issue 2586) or the tree, the caret and the selection stay.”
- ADR 0151 规则 5、ADR 0152 “Considered Options” 都承认作者撤销“can change a place that the author does not see”，给出的对策是“每次都要单独按一下”和“不跨章撤销”，不是提示。

代码机制：`chapter-edit-history.ts:484-495` 只设置光标并滚动到改动处；`apps/web/src/save-state-line.tsx:29` 在服务端撤销期间显示 “正在撤销…”；`apps/web/src/undo-sentences.ts:4-14` 是全部撤销句子，都是失败或无法撤销时用的。整个 Web Client 里没有描述“撤掉了什么”的文案。

说明：实验里没注意到 “正在撤销…” 可能是因为它只在请求进行中显示，时间很短——这一点我没有验证。

### 7. 撤到头后继续按没有提示

记录原句：`ui-standards.md` 第 144 行：“With no action to take back, nothing shows.”；ADR 0156：“In an ordinary editor, ⌘Z in a new document does nothing.”

代码机制：`editor-session-writing.ts:1016-1020`，注释 “The author did nothing yet, for example in a new Project, so the press does nothing (#2603).”，前沿为空且没有 act 时直接返回。`undo-sentences.ts:9` 虽然有一句 “没有可以撤销的操作。”，但它只在服务端回答 `no_frontier` 时才用到，正常撤到头走不到那里。

### 8. 最近修改在另一章时被拒

记录原句：
- ADR 0152 规则 2：“When the action is in another Chapter than the one of the page, and the page has no later text step to take back, ⌘Z changes nothing and shows 无法撤销：最近的修改在《章名》里，请先到那一章撤销。 The page sends no Author Undo and does not go to that Chapter.”
- ADR 0152 “Considered Options”：“Open the other Chapter and take its action back with one press. Rejected: the text of a place that the author does not see changes.”；“Skip the action of the other Chapter and take back an earlier one of this Chapter. Rejected: the Author Undo Order has no skip…”；“Change nothing and show nothing. Rejected: the author cannot see why the key does not work.”

代码机制：`apps/web/src/undo-latest-author-action.ts:78-82`（`laterChapter` 读编辑会话的 `author_undo_frontier_chapter_id`）；`editor-session-writing.ts:935-939`（`undoStop`）、`1126-1130`（抛 `AuthorUndoLaterChapterError`）；`stage1-view.tsx:256-260`（句子）、`1383-1386`（显示）。

### 9. 接受候选后 Ctrl+Z

记录原句：
- ADR 0153 规则 2：“⌘Z shows the earlier Blocks and the cards in the same frame, with the caret at the change, when the page knows the result…”
- ADR 0153 规则 10：“An Acceptance has no redo. After its undo the card is back, and 接受 does it again.”
- ADR 0153 “Considered Options”：“⇧⌘Z of an Acceptance. Rejected: it is a second way to press 接受, and it needs one owner of two wished states.”
- `docs/foundation/manuscript-revision-proposal-state-machine.md`：“There is no durable generic redo and no `RedoAcceptance`.”

代码机制：`apps/web/src/block-proposal-display.tsx:367-378`（接受的回答到达时登记 act 并记下前后文字和卡片）；`apps/web/src/undone-decision.ts:7-24`；`editor-session-writing.ts:946-958`（`textBack`）、`1041-1043`（当帧显示旧文字）；`chapter-edit-history.ts:177-181`（`decided` 同时清掉重做列表）。

### 10. 再按一次恢复更早被拒绝的候选；拒绝后 Ctrl+Z 撤的是“拒绝”

记录原句：
- ADR 0157：“In an ordinary editor the refusal of a suggestion is one undo step (#2563), so Author Undo now compensates a Rejection. It appends a Proposal Revision that copies the head and its Validation Receipt, and it opens the Operations of that one Rejection again.”；规则 5：“The acts before the Rejection go back as without it.”；规则 7：“A decision has no redo… The author presses 拒绝 again.”
- ADR 0153 规则 11：“The same rules hold for ⌘Z of 拒绝 (#2563)… The text and the caret stay, and the card comes into the view.”
- `proposal-and-acceptance.md` “Author Undo Order”：“A single newest-first order over uncompensated Forward author-owned actions… After each successful Undo, the next older uncompensated Forward action is the Frontier.”

代码机制：服务端 `crates/storyos-adapter-postgres/src/reject_proposal_operations/compensation.rs:1`（“The Rejection Compensation of Author Undo (ADR 0157).”）、`22-23`、`159-192`；页面 `block-proposal-display.tsx:1326-1330`（拒绝的回答登记为 act 并记下卡片）。

把握说明：机制读得很清楚；但实验里“更早一轮被拒绝的候选”与“刚撤掉的接受”之间具体隔了哪些操作我看不到，所以“正好对应这条顺序规则”标为中。

### 11. 一次撤销的大小取决于输入节奏

记录原句：
- ADR 0151 规则 1：“A run of typing is one step: letters, deletions, compositions, and the replacement of a selection. A pause of more than 500 ms between two inputs ends it, as in `prosemirror-history` (#2595)… A caret move, a paste, a cut, a drop, Enter, and each paragraph command end it, and each of the last five is a step of its own.”
- ADR 0151 “Considered Options”：“No pause in the rule, so that a full run of typing is one step. This was the first rule, and #2595 replaced it: one ⌘Z took a full paragraph back, and an ordinary editor does not do this.”

代码机制：`chapter-edit-history.ts:19`（`UNDO_STEP_PAUSE_MS = 500`）、`201-218`（`record`：`paused` 为真就不并入上一步）；`manuscript-editor.tsx:385`（粘贴、剪切、拖放、换行不算“连续输入”）。慢速逐字（间隔 > 500 ms）因此是一字一步，与记录一致。

### 12. “更多”按钮上连按两次回车执行“撤销”

记录原句：
- `ui-standards.md` “Menu” 小节：“Up, Down, Enter, and Esc work.”；“The highlighted row (hover or keyboard) has `--fill`.”
- `ui-standards.md` 第 143 行：“It has two rows: 撤销 with ⌘Z … and 重做 with ⇧⌘Z … Each row does what one press of its keys does, and it is disabled when that press would do nothing.”

代码机制：`apps/web/src/menu.tsx:143-144`（默认高亮第一条可用行）、`173-183`（注释 “A layout effect, so that a key that follows the open at once goes to the highlighted row.”，打开时把焦点放到该行）、`262-270`（行是按钮，回车即点击并执行 `onChoose`）；`apps/web/src/manuscript-more.tsx:36-38,53`（第一行是“撤销”）。

说明：这是所有菜单共用的规则，属于有意设计。记录里没有讨论“第一项是有破坏性的撤销、连按回车会误触”这一点；“撤销”不可用时它是灰的，高亮会落到下一条可用行。

### 13. 非 Mac 下菜单显示 “⌘Z”

- `apps/web/src/manuscript-more.tsx:53`：`row("undo", "撤销", "⌘Z", …), row("redo", "重做", "⇧⌘Z", …)`——文案写死，没有平台判断。
- 对照 `apps/web/src/paragraph-handle.tsx:26`：`const KEYS = MAC ? { retype: "⌘⌥1", up: "⌘↑", down: "⌘↓" } : { retype: "Ctrl+Alt+1", up: "Ctrl+↑", down: "Ctrl+↓" };`，`MAC` 来自 `apps/web/src/manuscript-tiptap-adapter.ts:542`。段落菜单会按平台换文案，“更多”菜单没有。
- 实际生效的按键是 `Mod-z` / `Shift-Mod-z` / `Mod-y`（`apps/web/src/undo-key.ts:13`），在非 Mac 上就是 Ctrl，所以显示的文案与实际按键不符。
- 记录：`ui-standards.md` 第 143 行写的是 “撤销 with ⌘Z … 重做 with ⇧⌘Z”。整份 UI 标准通篇用 ⌘ 记快捷键，没有任何关于非 Mac 平台怎么显示的规定。

判断：代码照字面实现了标准，但与同一产品里段落菜单的做法不一致，在非 Mac 上会误导，所以归为 `defect_likely`。“是不是有意只照顾 Mac”我没有找到记录，意图一栏把握为中。

## 没有找到的东西

- 没有找到把“刷新后 Ctrl+Z 会撤掉上一次会话的正文且无法重做”列为已知限制或待办的记录；记录把它当作要求来写（见 #1、#3）。
- `Todos.md`、`GOAL.md`、`EXPERIMENTAL-TUNING-REGISTER.md` 里没有与撤销或重做有关的条目。
- GitHub Issue（记录里引用的 #2555、#2562、#2563、#2577、#2586、#2589、#2595、#2603、#2604、#2606、#2609）不在本次核对范围内，没有查看。
