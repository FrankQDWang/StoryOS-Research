# 产品仓库里是否已知

本文件由 `harness/build-known-issues.py` 从 `evidence/notes/known-issues.json` 生成。做法：每条产品发现由一位只读的检索者在产品仓库（公开）的任务单（Issue）、合并请求（PR）、决定记录（ADR）和被测版本之后的提交里查找，再由一位核对者逐条打开所引用的编号核对。全程只读，没有发表评论，没有新建或改动任何条目。

限度：这是按标题和正文做的文字检索，不是证明；“没有找到”不等于产品团队不知道。被测版本是 `b0cbd8b7`（2026-12-25 09:39 UTC）；核对时主分支比它新 11 个提交，全部属于一个合并请求（#2616，保存与恢复）。本研究没有测这个更新的版本。“相关记录”里的英文说明是核对者读原文后写的摘要，编号可以在产品仓库里直接打开。

## 总表

| 发现 | 级别 | 检索结论 | 主要的记录（前四条，再加其余还没关闭的） |
|---|---|---|---|
| F-01 重开作品后撤销键仍能撤掉上一次写的内容，越过建章一步会删掉整章，且不能重做 | P1 | 以前按有意设计决定过 | #2577（已关闭）、#2584（已合并）、#2588（已合并）、#2603（已关闭）、#2596（未关闭） |
| F-02 同一章同时开在两个窗口（或两个浏览器）里时，没刷新的旧页面输入一下，就悄悄盖掉另一边已保存的句子 | P0 | 以前按有意设计决定过 | #1945（已关闭）、#1953（已关闭）、#2601（未关闭）、#1932（已关闭） |
| F-03 一次保存失败后页面停在“保存中”，之后写的字不再上传，五分钟后这一章被锁成“需要处理” | P1 | 被测版本之后有相关改动（本研究没有测） | #2616（已合并）、#2618（未关闭）、#2579（未关闭）、#2576（未关闭）、#2620（未关闭） |
| F-04 写得很快时（一分钟内上屏超过 120 次），停笔后很快换设备或换浏览器打开，末尾的字不见了；离开前屏幕上没有可靠的提示 | P2 | 只找到相关但不同的记录 | #880（已关闭）、ADR 0038（已采纳）、#884（已关闭）、#1222（已关闭）、#2618（未关闭）、#2617（未关闭） |
| F-05 写作页没有任何可见的“已保存”依据 | P2 | 以前按有意设计决定过 | #2314（已关闭）、#2322（已关闭）、#2336（已合并）、#2344（已关闭）、#2572（未关闭）、#2623（未关闭） |
| F-06 输入很快时编辑器停止接收输入并要求刷新，刷新后屏幕上已有的末尾文字不见 | P2 | 已有未关闭的记录 | #2579（未关闭）、#2618（未关闭）、#2616（已合并）、#1229（已关闭）、#2576（未关闭） |
| F-07 多位作者同时使用时保存和操作偶发失败（503），界面多数时候没有提示 | P3 | 只找到相关但不同的记录 | #2618（未关闭）、#2617（未关闭）、#2186（已关闭）、#2071（已关闭）、#2576（未关闭） |
| F-08 选中多段文字后直接输入以前引号开头的句子，选中的文字没有被替换（只在测试工具的输入方式下确认） | P3 | 只找到相关但不同的记录 | #2018（已关闭）、#2385（已关闭）、#2554（已合并） |
| F-09 光标不在正文时打字，字被悄悄丢弃，没有提示 | P3 | 只找到相关但不同的记录 | #2354（已关闭）、#1915（已关闭）、#2001（已合并）、#2555（已关闭） |
| F-10 换标签页或重开浏览器后，写作助手面板是空白的新对话，原来的讨论藏在一个只有图标的按钮里 | P2 | 以前按有意设计决定过 | #1591（已关闭）、#2319（已关闭）、#1985（已关闭） |
| F-11 撤销键与助手的候选文字混在一起：撤销“接受”后不能重做，再按会翻出早已拒绝的候选 | P2 | 以前按有意设计决定过 | #2563（已关闭）、#2577（已关闭）、#2586（已关闭）、#2596（未关闭） |
| F-12 助手的候选文字只能整块接受或拒绝，待确认时那一段不能手改 | P3 | 以前按有意设计决定过 | #2351（已关闭）、#2358（已关闭）、#2359（已关闭）、#1161（已关闭）、#2569（未关闭） |
| F-13 对着刚给的候选文字说“再改一版”，新的修改放不进正文，界面不说明原因 | P2 | 以前按有意设计决定过 | #2238（已关闭）、#2527（已关闭）、#2532（已合并）、#1457（已关闭） |
| F-14 记忆把助手自己展开的内容记成“作者已定”，来源标为“你让助手记住的” | P2 | 当作缺陷修过、仍会出现的已知限制（部分做法是有意设计） | #1700（已关闭）、#1699（已关闭）、#1803（已关闭）、#1818（已关闭） |
| F-15 只在对话里说定的事，开新对话后助手不知道，作者要重说 | P2 | 以前按有意设计决定过 | #1700（已关闭）、#1584（已关闭）、#1826（已关闭）、#1589（已关闭） |
| F-16 作者要求保密的真相在试写里被写了出来，助手自查还说没有泄露 | P2 | 只找到相关但不同的记录 | #1761（已关闭）、#1803（已关闭）、#2527（已关闭）、#2070（已关闭） |
| F-17 助手把没定的事当成已定，或加进作者没说过的事实，或回顾与稿子不符 | P3 | 只找到相关但不同的记录 | #1832（已关闭）、#2524（已关闭）、#2506（已关闭）、#2500（已关闭） |
| F-18 等写作助手回复时屏幕长时间只有“正在处理…”；有一次约 8 分钟后才报没有结果；注入网络故障时这一行在观察期内（最长 11 分钟）一直不变 | P2 | 以前按有意设计决定过 | #1873（已关闭）、#1986（已关闭）、#2224（已关闭）、#2500（已关闭）、#2576（未关闭）、#2623（未关闭） |
| F-19 改掉前文设定后，产品不提示后文哪里没跟着改；搜索没有替换，改完后结果列表不更新 | P3 | 只找到相关但不同的记录 | #270（已关闭）、#2092（已关闭）、#2323（已关闭）、#639（已关闭） |
| F-20 缺少几项长篇作者会找的能力：把章移到另一卷、版本历史或回收站、给自己留“下次从哪继续” | P2 | 三项里一项以前定过，另两项没有找到专门的决定 | #1873（已关闭）、#2223（已关闭）、#257（已关闭）、#2354（已关闭） |
| F-21 一分钟内建章、切章、改名超过十次就被限制，提示不说要等多久；等待期间打的字可能进不了正文（只在测试工具输入下各见到 1 次） | P2 | 以前按有意设计决定过 | ADR 0038（已采纳）、#880（已关闭）、#1679（已关闭）、#1689（已关闭） |
| F-22 “本章 N 字”把段落分隔也算成字 | P3 | 以前按有意设计决定过 | #1988（已关闭）、#2000（已合并）、#271（已关闭） |
| F-23 编辑器里的几处小摩擦 | P3 | 其中两项以前定过，其余几项没有找到记录 | #2365（已关闭）、#2325（已关闭）、#2350（已合并）、#2577（已关闭）、#2579（未关闭） |
| F-24 被停止的请求：提示在刷新后消失，原对话有时不能继续 | P3 | 一部分以前定过，另一部分没有找到专门的规定 | #1132（已关闭）、#2069（已关闭）、#1425（已关闭）、#1986（已关闭）、#2422（未关闭） |
| F-25 写作助手面板里的几处小摩擦 | P3 | 核心规则以前定过，部分小项没有找到记录 | #2318（已关闭）、#2320（已关闭）、#2339（已合并）、#1533（已关闭） |
| F-26 目录和章节管理里的几处小摩擦 | P3 | 只找到相关但不同的记录 | #2322（已关闭）、#2354（已关闭）、#1991（已关闭）、#2365（已关闭）、#2596（未关闭） |
| F-27 按 Ctrl+A 全选后粘贴、按字母键、回车、剪切都没有反应，也没有提示 | P2 | 只找到相关但不同的记录 | #2015（已关闭）、#1914（已关闭）、#2017（已合并）、#2361（已合并） |
| F-28 从 Word、网页或本产品里复制多段文字后按 Ctrl+V，什么都贴不进去，也没有提示 | P1 | 只找到相关但不同的记录 | #2382（已关闭）、#2385（已关闭）、#469（已合并）、#1984（已关闭） |

## 逐条说明

### F-01 · 重开作品后撤销键仍能撤掉上一次写的内容，越过建章一步会删掉整章，且不能重做

**以前按有意设计决定过**。产品团队知道，而且是有意这样定的：重开作品后按撤销键，撤掉的是服务器记着的上一步；不保留重做；撤销“新建章”会让那一章消失。没有找到把“撤掉的内容找不回”当作问题的任务单。

核对记录：核对结论：同意“已知、按设计关闭”。逐条打开核对过：#2577（已关闭）写明页面里的撤销步只在内存里、重开后清空，“重开后仍保留的历史”不在范围内，评论里写明“不保留持久重做”；已合并的 #2584（ADR 0151）写明页面没有撤销步时（例如重开后）撤销键照旧走服务端撤销，并否决了服务端持久重做；已合并的 #2588（ADR 0152）写明撤销“新建章”会让新章消失并打开之前那一章。三者都在被测版本之前合并。只有新作品自带的第一章被排除（#2603）。没有找到把“撤掉的正文和整章在界面里找不回”当作问题的任务单；未关闭的 #2596 只管目录操作撤销时的等待。被测版本之后的 11 个提交没有改撤销的源码。以上是按标题和正文做的检索，不是证明。

检索的限度：按标题和正文做的文字检索

- #2577（issue，已关闭）Undo and redo of the text take effect at the press —— Checked: the author decision of 2026-12-23 behind this design. Body: 'The history lives in memory. A reload starts with an empty history'; 'A history that stays after a reload' is out of scope; the tree commands keep Author Undo by ⌘Z ('⌘Z is today the only way to get a deleted Chapter back'). The coordinator comment of 2026-12-23 14:43 UTC says 'StoryOS keeps no durable redo'. Correction: the line that ⌘Z after a reload goes to Author Undo on the Server is in PR #2584, not in the comments of this issue.
- #2584（pull_request，已合并）Undo and redo the text in the page at the key (#2577) —— Checked: merged 2026-12-23, before the tested commit (merge e81ab36 is in the checkout), with ADR 0151. Body: 'the page has no step (for example a reload) -> Author Undo, as before'. ADR 0151 rule 9: 'A reload ends them'; considered option 'A durable redo at the Server. Rejected'.
- #2588（pull_request，已合并）Leave a Chapter switch out of the undo order (#2577) —— Checked: merged 2026-12-23, before the tested commit (merge 6f7bd59 is in the checkout), with ADR 0152. State table: after 'a new Chapter', ⌘Z now makes 'the new Chapter goes away, and the earlier one opens'; when the latest open action is in another Chapter the page changes nothing and shows 无法撤销：最近的修改在《…》里，请先到那一章撤销。
- #2603（issue，已关闭）⌘Z in a new Project takes its first Chapter away —— Checked: same behaviour for one narrow case only. The first Volume and the first Chapter of a new Project were taken out of Author Undo (PR #2610, ADR 0156, merge e66cca6 is in the tested commit). The issue body states 'there is no redo' as a fact. A Chapter that the author makes stays an action that ⌘Z takes back.
- #2596（issue，未关闭）The undo of a tree command does not show at the press —— Checked: open, same area but another behaviour. It is about the wait and the line 正在撤销… at the undo of a tree command (rename, move, create, delete), not about saved text that ⌘Z takes back after a reload or the missing redo.

检索过的范围：finding record F-01 (实际, 可能原因, 是否有意设计)；gh api issues/2577 (body and 14 comments), 2584, 2588, 2603, 2596: state, title, and body checked against each relation；git log in the checkout: merges of #2584, #2588, #2610 are ancestors of b0cbd8b7 (2026-12-25 09:39 UTC)；docs/adr/0151 (rule 9 and the rejected option) and the file list of docs/adr (0150, 0152, 0156 exist)；all 2619 issue and PR titles (list API, state=all), grep: undo, redo, restore, recycle, trash, deleted chapter, history, version；all 30 open issues and PRs read by title；search: is:issue "no redo" Chapter (7 results: #2603, #2555, #2577, #1871, #1588, #2563, #241)；compare b0cbd8b7...main (36 files: no undo source file; one line of undo-key-focus.integration.test.ts)

### F-02 · 同一章同时开在两个窗口（或两个浏览器）里时，没刷新的旧页面输入一下，就悄悄盖掉另一边已保存的句子

**以前按有意设计决定过**。“同一段后写的赢、不给提示”是以前有意定的；没有任务单把“另一边已保存的句子悄悄消失”当作问题。光标离开正文只有一张相近的未关闭任务单 #2601，写的是开着选中文字卡片的情形。

核对记录：核对结论：同意“已知、按设计关闭”。逐条打开核对过：#1945（已关闭）写明“同一段后写的赢、不显示任何句子和按钮”，实时合并和给作者的提示句都列在范围之外；#1953（已关闭）写明页面回到前台时只读一次、不轮询；#1932 记录作者在 2026-11-27 否决写作锁、选了“每个标签页都能写”；#2577 的协调者评论（2026-12-23）重申另一标签页里同一段的修改会被替换。这些任务单都没有单独写“两个窗口同时可见”的情形，也没有把“另一边已保存的句子无提示消失”当作问题；“旧页面一直可见就不更新”是由“不轮询”推出的，任务单里没有这句话。光标离开正文这一部分只有一张相近的未关闭任务单 #2601：它写的情形是作者开着“选中文字的卡片”并在卡片里打字时，另一标签页改了这一章，卡片关闭、光标离开正文，卡片里打的字转到助手的输入框、不丢。它的完成条件（页面接收另一标签页的改动后，光标和选区留在原处）可能一并覆盖本条的光标部分，没有验证；它没有描述不开卡片的情形，也就没有写本条看到的“接着打的字进不了正文”，也不涉及被盖掉的句子。被测版本之后合并的 #2616 第 1 行写明这类追平（旧页面取回新内容，再补存自己的输入）“照旧”，补丁里也没有改按段规则和光标。另用不同词做了补充检索，没有找到新的相关任务单。以上是按标题和正文做的检索，不是证明。

检索的限度：按标题和正文做的文字检索

- #1945（issue，已关闭）ES-08: A Tab With an Earlier Base Catches Up With No Sentence —— Checked: decided on purpose (ADR 0107 section 2). Item 1: at a stale save the tab reads the current Chapter and sends its input again, and 'It shows no sentence and no button'. Item 2: 'the later edit of the same block wins'. Out of scope: a real-time merge, and a sentence or a choice for the author at a catch-up.
- #1953（issue，已关闭）ES-10: A Tab Catches Up When It Comes to the Front and at a Load —— Checked: item 1 says 'One read when the tab comes to the front; no polling'. The issue does not name the case of two windows that are both visible; that an old page that stays visible does not update before the author types follows from this rule and is not written in the issue.
- #2601（issue，未关闭）The menus and cards of the manuscript close when the editor part of the same Chapter starts again —— Checked: open issue for a narrower case that is near one part of the finding. The condition in the issue: the author has the card of a selection open in the manuscript and types in it, and another tab changes the text of the same Chapter. Then 'the card closes, and the caret leaves the manuscript'. The text typed in the card 'is not lost: it goes into the input of the assistant'. The first done-when line (after the page takes a change of another tab, the caret and the selection are at the same place of the text when that place still exists) can cover the caret part of the finding; this is not verified. The issue does not describe the case with no open card, in which text typed in the manuscript does not go into the manuscript. It does not cover the replaced sentence of the other tab.
- #1932（issue，已关闭）Edit at Once and Wait Less: Each Tab Writes, Paragraphs of an Accepted Suggestion, Fewer Steps —— Checked: parent specification of #1945 and #1953. It records that on 2026-11-27 the author rejected the writer lock and the takeover and selected that each tab writes (ADR 0107), with a catch-up block by block 'with no sentence'.
- #2577（issue，已关闭）Undo and redo of the text take effect at the press —— Checked: the coordinator comment of 2026-12-23 13:43 UTC states the same rule again: 'A change of the same paragraph in another tab that this tab does not know yet is replaced, as typing does today (ADR 0107).' The issue itself is about undo and redo.
- #2616（pull_request，已合并）Put text that a tab cannot save into the recovery list and go on —— Checked: merged 2026-12-25 13:49 UTC, after the tested commit, same area (two tabs). Row 1 of its table: 'Chapter text, a stale head, and it fits: The catch-up, as before'. The patches of earlier-base-catch-up.ts and manuscript-editor.tsx in the compare do not change the block rule or the caret after a catch-up, so this behaviour is the same on main.

检索过的范围：finding record F-02 (实际, 可能原因, 是否有意设计)；gh api issues/1945, 1953, 1932, 2577 (body and 14 comments), 2601 (body, comments, timeline), 2616: state, title, and body checked against each relation；all 2619 issue and PR titles (list API, state=all), grep: overwrit, two tabs, second tab, another tab, other tab, polling, visible, focus, caret, stale, earlier base, same block, same paragraph；all 30 open issues and PRs read by title；search: is:issue "other tab" saved text replaced same paragraph (0 results)；search: is:issue catch-up "same block" lost tab (4 results: #1945, #2351, #2296, #2359)；compare b0cbd8b7...main (11 commits, 36 files; patches of earlier-base-catch-up.ts and manuscript-editor.tsx read)；docs/adr/0107 in the checkout (lines 3 and 9)

### F-03 · 一次保存失败后页面停在“保存中”，之后写的字不再上传，五分钟后这一章被锁成“需要处理”

**被测版本之后有相关改动（本研究没有测）**。被测版本之后合并了一处修改（#2616）：满五分钟、服务器确认没存上时不再锁住，本研究没有测。五分钟内不重发的部分由未合并的 #2618 处理，它不增加等待时的提示。

核对记录：核对结论：同意“被测版本之后已有修复”，但只修了一部分，而且有条件。#2616 已合并（2026-12-25 13:49 UTC，晚于被测版本的 09:39 UTC；提交 85567e334、eb5e62eb1、7eb6749b5 和合并提交 3280d9cfe 都在对比列表里，改的是保存链路的页面源码和 ADR 0158）。它改的是满 5 分钟之后的结局，并且只在一种条件下生效：保存的校验凭证（页面每次保存前向服务器领的一次性许可，5 分钟内有效）过期，服务器又确认自己没有受理这次保存。这时页面不再停在“需要处理”，而是重新打开并把文字放进一次新的保存，放不进去的进“本地恢复内容”，标“未能保存”。它的“限度”一节写明：领校验凭证的那一步请求失败的页面，仍然停在“需要处理”直到刷新，刷新后文字能存上（这一种归 #2579）。本研究没有测这个版本。没修的部分：凭证过期之前（约五分钟）页面停在“保存中”、只查询不重发，以及等待中输入到 240 次编辑器停止。这两点由未合并的 #2618（合并时关闭 #2579）处理：它让页面在等待时自己重发存下的那次保存，作者可以继续打字，已写进本机的输入不再计入 240 次。但 #2618 写明等待期间“没有新的标记、句子或按钮”（屏幕上仍只有满 5 秒后出现的“保存中”；它唯一的新句子是输入上限停止时的那一句），正文里也没有提到写作助手的消息挂着这一点：保存恢复后那条消息能否自己发出是推断，没有验证。#2341 只讲“助手运行在自动保存期间结束时的那条追加输入”，只能算相关。“离开前最后一次保存失败、换全新浏览器后少一段”没有找到任务单。以上是按标题和正文做的检索，不是证明。

检索的限度：按标题和正文做的文字检索

- #2616（pull_request，已合并）Put text that a tab cannot save into the recovery list and go on —— Checked: merged 2026-12-25 13:49 UTC, after the tested commit (2026-12-25 09:39 UTC), with ADR 0158. Summary: a save that the Server does not take ('a conflict, a refusal, or no Admission') was '需要处理, read-only, with no way out' and now 'the page opens again'. Row 11: 'Chapter text of a save with no Admission: The text goes in a new Author Edit; if it does not fit, the list'. Only the answer challenge_expired_unconsumed of the outcome Query opens this way, so it changes the end state after the Challenge ends (5 minutes), not the wait before it. Its Limits say: 'A page whose Command Challenge request failed stays at 需要处理 until a load, and the load saves the text. It belongs to #2579.' A partial repair. The study did not test it.
- #2618（pull_request，未关闭）Let a save with no answer wait while the author types on —— Checked: open, not merged (ADR 0159, 'Closes #2579'). It covers the rest of the behaviour. Row 4: 'The Server did not get the save: before: Reads the outcome until the Challenge ends; now: Waits, and the stored request goes again'. Row 1: a Challenge with no answer or HTTP 5xx was 需要处理 and becomes a wait. It also takes the stop at 240 inputs away for input in the Journal. For the wait it says 'There is no new sign, sentence, or button': the page shows the present 保存中 after its present delay of 5 s. Its one new sentence is for the stop of the input bound. The body has no word about a message of the assistant that waits behind a save.
- #2579（issue，未关闭）The editor stops after 240 inputs while a save waits —— Checked: open diagnosis issue for the stop with 等待保存时输入过多，编辑器已停止输入 after 240 inputs while one save gets no answer; the finding saw the same stop. PR #2618 closes it when it merges.
- #2576（issue，未关闭）A request of the page that gets no answer has no time limit —— Checked: open, related only. A diagnosis ticket for requests of the page with no answer and no time limit; the save of the text is in its list as 'read, and not measured'. It asks for a table and repairs for rows with no way out but a reload.
- #2620（issue，未关闭）Hold a message on its way in one state of the composer —— Checked: related only. A refactor of the composer state for a message on its way. It says 'The behaviour is correct today' and that no surface, sentence, or control changes, so it does not change the wait of a message behind a save.
- #2341（issue，已关闭）Keep Each Press and Message of the Composer Safe During a Save —— Checked: closed, related only, and narrower than the first reader wrote. Its finding 2 and one acceptance criterion are about a steering input whose Run ended during the automatic save: it 'goes as the next Run after the save, with the present wait of the composer. After a failed save, it goes back to the input.' This shows that the wait of a message behind the save is the intended rule; the issue does not name a save that never ends.
- 相关提交：85567e334、7eb6749b5、eb5e62eb1、3280d9cfe

检索过的范围：finding record F-03 (实际, 可能原因, 是否有意设计)；gh api issues/2616, 2618 (body and 3 comments), 2579 (body, 0 comments), 2576, 2620, 2341: state, title, and body checked against each relation；gh api pulls/2618: open, not merged, base main；gh api commits/85567e334, 7eb6749b5, eb5e62eb1, 3280d9cfe: message and file list; all four are in compare b0cbd8b7...main；compare b0cbd8b7...main (11 commits, 36 files; patch of earlier-base-catch-up.ts: notApplied takes outcome_query_rejected_no_admission)；all 2619 issue and PR titles (list API, state=all); all 30 open issues and PRs read by title；search: is:issue "still_unknown" save (1 result: #1947)

### F-04 · 写得很快时（一分钟内上屏超过 120 次），停笔后很快换设备或换浏览器打开，末尾的字不见了；离开前屏幕上没有可靠的提示

**只找到相关但不同的记录**。没有找到讲这件事的任务单。相关的每一环（每分钟 120 次的保存额度、超额的字先留在本浏览器再补存、离开时何时询问）都是以前定下的做法，没有一处提到换设备或换浏览器。

核对记录：核对结果：同意“仅有相关任务单”。10 条引用都存在，状态、标题和所述内容都对得上。没有一张任务单讲“写得很快、停笔后马上换设备或换浏览器，末尾的字不在，离开前也没有可靠提示”这件事；相关的每一环都是已关闭任务单里定下的做法：保存每分钟 120 次的额度（#880、ADR 0038，记录里的前提是拼音输入每分钟 75–100 次上屏）、满额后的字先留在本浏览器再逐条补存（#1222、#1231）、离开时只在字还没写进本机时才询问（#2260）、“保存中”满 5 秒没有一次保存成功才显示（#2322）。还开着、没有合并的 #2618 会把排队的输入合成一次保存，#2617 会缩短单次保存，本研究都没有测；被测版本之后合并的 11 个提交（#2616）不改这几环。这些任务单的正文里都没有出现“另一台设备”或“另一个浏览器”。这是按标题和正文做的检索，不是证明。

检索的限度：没有检索合并请求的正文（核对者只用一个词查过）

- #880（issue，已关闭）Keep Author Edit Saves Usable Under Command Challenge Admission Limits —— Checked: its triage and resolution comments set the separate limit of 120 Command Challenges for each minute for saves (ADR 0038) and give the proof of 50 saves in 8.63 s; no text of the issue discusses an author who goes above 120.
- ADR 0038（adr，已采纳）Separate Author Edit Challenge Admission From Shared Command Admission —— Checked in the checkout (docs/adr/0038): 120 for saves and Undo, 10 for the other commands; the stated premise is fast pinyin input of approximately 75 to 100 composition confirmations in one minute.
- #884（issue，已关闭）Keep Editor Input Durable While an Author Edit Waits for Challenge Admission —— Checked: says that at a capacity of 120 normal writing does not reach the wait, and asks only that input of the wait survives a reload of the page.
- #1222（issue，已关闭）Keep Author Edit Input Durable During a Challenge Wait and Across a Rate Policy Revision —— Checked: author decision of 2026-10-17 that during the wait after a 429 the author types on, the input goes into the Local Edit Journal at once, and it is sent after the wait in order; the body has no word about another device or browser.
- #1231（issue，已关闭）Save the Input of a Challenge Wait in the Local Edit Journal at Once —— Checked: delivered that decision (more than one unsettled group in the Journal, sent in intent order after the wait).
- #2260（issue，已关闭）Put Input into the Local Edit Journal While an Author Edit Request Is in Flight —— Checked: the leave prompt asks only while captured input is not yet in the Local Edit Journal, so text that is in the browser store and not on the Server gives no prompt.
- #2322（issue，已关闭）Put the Top of the Manuscript Tree in One Row —— Checked: removed 已保存; its Resolution comment says that 保存中 shows only after 5 s with no applied save. PR #2336 of this ticket has a test that saves applied one after another for more than 5 s show nothing.
- #2618（pull_request，未关闭）Let a save with no answer wait while the author types on —— Checked: open and not merged (head 0a8d7f32). It would send the input that waits behind a save as one save in place of one save for each commit; its row 2 keeps the 429 wait with no change; it has no word about another device or browser.
- #2617（pull_request，未关闭）Wait 13 times for the database in one save, not 34 times —— Checked: open and not merged. It changes only the PostgreSQL adapter (one save waits 13 times, not 34); it does not change the limit, the wait, the leave prompt, or the status line.
- #2616（pull_request，已合并）Put text that a tab cannot save into the recovery list and go on —— Checked: the only change on main after the tested commit (11 commits, merge 3280d9cfe). It handles a save that the Server does not take; its diff does not touch the rate limit, the 429 wait, the leave prompt, or the status line.

检索过的范围：checker: each of the 9 cited issues and PRs opened with gh api (state, title, body; comments of #880)；checker: docs/adr/0038 read in the checkout；checker: compare b0cbd8b...main read again: 11 commits, all of PR #2616; file list and the patches of editor-session-writing.ts, input-at-stop test, ui-standards.md read；checker: bodies of #880, #884, #1222, #1231, #2260, #2579, #2617, #2618 grepped for another device / another browser (0 hits)；checker: search/issues is:issue "another browser" (12 hits, all about tabs or test hosts, none about this loss)；checker: search/issues is:issue "another device" (1 hit, #1774, not about saves)；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs, the 300 most recently updated, search/issues challenge_rate_limited / beforeunload / 已保存, git grep Retry-After and ChallengeAdmissionWait；limit: the first reader did not search the body text of pull requests; the checker searched PR bodies only for challenge_rate_limited (8 hits, all delivery PRs of the cited tickets)

### F-05 · 写作页没有任何可见的“已保存”依据

**以前按有意设计决定过**。是有意定的：写作页不显示“已保存”，因为保存被当作常态；连续 5 秒没有一次存上，才显示“保存中”。“屏幕上没有字、其实还有字排队没存上”没有任务单讨论；任务单标题和产品代码里没有找到手动保存键。

核对记录：核对结果：同意“已知，按设计关闭”。6 条引用都存在，状态、标题和所述内容都对得上。写作页不显示“已保存”是作者定过的做法：界面规范那一批已关闭的任务单里写着“看不到已保存，因为保存是常态”（#2314），#2322 去掉了这三个字，并规定“保存中”要满 5 秒没有一次保存成功才显示。补充一点：交付 #2322 的合并请求 #2336 里有一条专门的测试，保存一次接一次成功、持续超过 5 秒时不显示任何字，所以“稳定保存时没有字”是有意的；但“这时还有字排队没存上”这个后果，没有任务单讨论。Ctrl+S（⌘S）在任务单标题和产品代码里都没有找到；按正文检索这个键的那一次因为检索词被拆开、命中 496 条而不可用。被测版本之后的提交没有改这一行状态字。这是按标题和正文做的检索，不是证明。

检索的限度：没有检索合并请求的正文；按正文查手动保存键的那一次检索结果不可用

- #2314（issue，已关闭）Deliver the UI Standards and the Surfaces That Need No New Contract —— Checked: user story 7 says "As an author, I see no 已保存, because the save is the usual state."
- #2322（issue，已关闭）Put the Top of the Manuscript Tree in One Row —— Checked: the ticket that removed 已保存 from the status line; its Resolution comment says that 保存中 shows only after 5 s with no applied save.
- #2336（pull_request，已合并）Put the top of the manuscript tree in one row, and remove 已保存 (#2322) —— Checked: no text for the saved state, and each new authoritative revision starts the 5 s again; a review fix adds the test "shows nothing while saves apply one after another", so no sign during steady saves is a tested rule. The PR does not discuss text that still waits behind those saves.
- #2344（issue，已关闭）Keep the Search, the Menus, and the Paragraph Lines on the Shown Text —— Checked: its criterion and Resolution repeat the rule "保存中 shows only with no applied save for 5 s, also in a candidate".
- #2572（issue，未关闭）A cancelled IME composition leaves 正在保存 until the next save —— Checked: same status line, different behaviour: a save sign that stays with nothing to save.
- #2623（issue，未关闭）Correct four faults of the assistant side that an author can meet —— Checked: different surface: its fault 4 is the sentence 已保存。新的指令从下一次请求开始生效。 of 项目指令 that stays when the author types again; it does not touch the manuscript.

检索过的范围：checker: each of the 6 cited issues and PRs opened with gh api (state, title, body; comments of #2322 and #2344)；checker: compare b0cbd8b...main: 11 commits of PR #2616; the patches of editor-session-writing.ts and ui-standards.md do not change the status line rule；checker: search/issues is:issue "⌘S" OR "Ctrl+S" OR "Cmd+S" OR "manual save" (496 hits, the terms were split, result not usable)；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep 已保存|save state|保存中|正在保存|status line|Ctrl|⌘S), the 300 most recently updated, search/issues is:issue 已保存 (31 hits), git grep ⌘S|Ctrl+S|Cmd+S|manual save in the checkout, docs/design/ui-standards.md line 130；limit: the body text of pull requests was not searched

### F-06 · 输入很快时编辑器停止接收输入并要求刷新，刷新后屏幕上已有的末尾文字不见

**已有未关闭的记录**。已有未关闭的任务单 #2579：写的是同一句停止提示和 240 次上限，但它写的起因是保存没有回应，不是输入过快。修复 #2618 还没合并。提示滚出可见区等三点没有找到任务单。

核对记录：核对结果：同意“已有未关闭的任务单”。仓库已经知道这件事：未关闭的任务单 #2579 写的就是同一句“等待保存时输入过多，编辑器已停止输入”和 240 次这个上限；它写的起因是“保存一直没有回应”（网络慢或断开），没有提到本研究里“输入很快、超过每分钟额度”这条路，两者撞上的是同一个上限。它的修复 #2618（已写进本机的输入不再计入 240 次，排队的输入合成一次保存，越过上限的那次输入不再丢）在核对时仍然开着、没有合并；北京时间 12 月 26 日约 02:17 再读，仍未合并，正文里还写明停止时的提示会换成“等待保存时输入过多，编辑器暂停输入。保存恢复后会自动继续，请不要刷新页面。”，本研究没有测。被测版本之后合并的 #2616（3280d9cfe、85567e334 等 11 个提交）确实比被测版本新，但它自己的说明写着“超过内存上限的输入：不变”，改动里也没有碰这个上限和这句话，所以不算这条发现的修复，本研究也没有测它。说明文字会滚出可见区、“需要处理”点不开、刷新后不指出少了哪些字，没有找到任务单。这是按标题和正文做的检索，不是证明。

检索的限度：没有用本条自己的词检索合并请求的正文

- #2579（issue，未关闭）The editor stops after 240 inputs while a save waits —— Checked: open, no comment. It describes the same stop with the same sentence 等待保存时输入过多，编辑器已停止输入。 and asks what the 240 counts, how long an author can type, what a reload shows, and for one or two repairs. Its condition is a save that gets no answer (slow or lost network); it does not name fast input above the rate limit.
- #2618（pull_request，未关闭）Let a save with no answer wait while the author types on —— Checked: open and not merged (head 0a8d7f32, "Closes #2579", ADR 0159). Its state rows say: input in the Journal no longer counts toward 240 (row 12), inputs that wait go as one save (row 15), a failed try goes again by itself (row 14), and the stop above 240 inputs in memory ends by itself with no lost input (row 13). The 429 wait itself stays (row 2). Read again on 2026-12-25 at about 18:17 UTC: still open; the body now also gives a new sentence for this stop, decided by the author on 2026-12-25: 等待保存时输入过多，编辑器暂停输入。保存恢复后会自动继续，请不要刷新页面。
- #2616（pull_request，已合并）Put text that a tab cannot save into the recovery list and go on —— Checked: merged at 3280d9cfe after the tested commit. It changes what happens when the Server does not take a save. Its table says "input above the memory bound: no change", and its Limits say that a page whose Command Challenge request failed stays at 需要处理 and belongs to #2579. The diff does not touch the bound of 240 or its sentence, so it is no repair of this finding.
- #1229（issue，已关闭）Stop the Challenge Wait When the Input Bound Stops Input, and Prove the Real Rate Limit —— Checked: the earlier design decision: at the bound of 240 the editor stops, the Challenge wait stops, and the editor tells the author why.
- #2567（issue，已关闭）Input typed at the moment of a failed save shows on the page and is lost at a reload —— Checked: closed 2026-12-24 by PR #2614, before the tested commit. Rule: when a save stops the editor, the input from before the stop goes into the Local Edit Journal. ADR 0046 still says that input that the Journal cannot take stays in memory and a reload loses it.
- #2576（issue，未关闭）A request of the page that gets no answer has no time limit —— Checked: same area, different behaviour: a request with no answer waits with no time limit; the save of the text is listed as read and not measured.

检索过的范围：checker: each of the 6 cited issues and PRs opened with gh api (state, title, body; comments of #2579 and #2618)；checker: commits 3280d9cfe and 85567e334 opened with gh api: both are in compare b0cbd8b...main (2026-12-25, after the tested commit of 09:39 UTC); message and file list read；checker: patches of apps/web/src/editor-session-writing.ts, input-at-stop.integration.test.ts, docs/adr/0046 and ui-standards.md in the compare read; no change of the bound of 240, of AUTHOR_EDIT_MAX_UNITS, or of the stop sentence；checker: PR #2614 opened (merged 2026-12-24T23:38Z, before the tested commit)；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep 240|stops input|input bound|需要处理|Journal|rate limit|429), the 300 most recently updated, search/issues challenge_rate_limited and 已保存, ADR 0159 from the head of PR #2618；limit: the body text of pull requests was not searched by its own terms

### F-07 · 多位作者同时使用时保存和操作偶发失败（503），界面多数时候没有提示

**只找到相关但不同的记录**。没有找到讲这件事的任务单。只有两条相邻的既定做法：点“拒绝”时服务器临时出错，可以重试；发消息遇到冲突时按“对话正忙”拒绝。不同作品之间的保存冲突没有被提到。

核对记录：核对结论：同意“只有相关任务单”。逐条打开核对过，没有任何任务单描述“多位作者（不同作品）同时使用时保存偶发 503、保存在服务端不重试、界面多数时候不提示”。已定的做法有两条：点“拒绝”遇到 503 后显示“拒绝结果尚未确认。请重试同一操作。”并可重试（#2186，已关闭）；发消息遇到数据库冲突时按“对话正忙”拒绝、不在服务端重试（#2071 和已合并的 #2203，已关闭）。#2203 写明同一部作品里任何同时用校验凭证的命令都可能是冲突的另一方，不只是同一对话的两次发送；不同作品之间的冲突没有被提到。未关闭的 #2618（页面重发保存）和 #2617（缩短一次保存的数据库往返）都没合并，也都没有提 503 或冲突重试，对这条只可能有间接影响。新建章后消息记在别的章名下、两个标签页下持续被拒，补充检索后仍没有找到任务单；未关闭的 #2623/#2625 是写作助手侧另外四个问题，与本条无关。被测版本之后的提交没有改服务端或数据库适配层。以上是按标题和正文做的检索，不是证明。

检索的限度：按标题和正文做的文字检索

- #2618（pull_request，未关闭）Let a save with no answer wait while the author types on —— Checked: open, not merged. On the page side of a save with no answer: a save that the Server did not get goes again with its key, and a Challenge with HTTP 5xx waits. The body and the comments do not name a serialization failure, a retry of the save on the Server, or a conflict between Projects.
- #2617（pull_request，未关闭）Wait 13 times for the database in one save, not 34 times —— Checked: open, not merged. It changes only the PostgreSQL adapter: one save waits for the database 13 times in place of 34. Its rule is that each failed statement gives the error that main gave. It does not name the 503 or a retry after a serialization failure, so an effect on the rate of conflicts is only possible.
- #2186（issue，已关闭）Send an Accept or Reject Again After an Error Answer That Proves Nothing —— Checked: closed, decided on purpose (author decision of 2026-12-09). After an error answer that proves nothing, for example a 503 project_store_unavailable, on 接受 or 拒绝 the flight stays an unknown result, the page of a Rejection shows 拒绝结果尚未确认。请重试同一操作。 with 重试拒绝, and the retry sends the stored command again. This is part 2 of the finding (the click on 拒绝).
- #2071（issue，已关闭）Two Run Starts in One Conversation Can Give Unavailable in Place of the Contention Refusal —— Checked: closed by PR #2203 (merged 2026-12-11). A serialization failure (SQLSTATE 40001) in the first-use transaction of a Run start gives the contention refusal ConversationBusy; the issue asks for no retry on the Server. This is the refusal behind the refused message in part 3(a). Correction: PR #2203 says that each command of the same Project that uses a Challenge at the same time can be the other party, not only a second Run start of the same Conversation. Commands of another Project are not named.
- #1137（issue，已关闭）Retry a stream commit after a serialization failure instead of stopping the stream —— Checked: related only. The same cause (SQLSTATE 40001 with two AgentRuns in one Project; the comments record the conflict source in ADR 0058) for the stream commit of a Run, not for the save of the author.
- #2576（issue，未关闭）A request of the page that gets no answer has no time limit —— Checked: related only. It is about requests with no answer and no time limit, not about a 503 answer.

检索过的范围：finding record F-07 (实际, 可能原因, 是否有意设计)；gh api issues/2618 (body and 3 comments), 2617 (body and 3 comments), 2186, 2071, 2203, 1137 (body and comments), 2576: state, title, and body checked against each relation；gh api issues/2623, 2625, 2454 read to exclude them；gh api pulls/2617 and pulls/2618: open, not merged；all 2619 issue and PR titles (list API, state=all); all 30 open issues and PRs read by title；search: is:issue 40001 "Author Edit" retry (3 results: #2071, #826, #60)；search: is:issue serialization "another Project" (1 result: #1137)；search: is:issue message "new Chapter" composer "wrong Chapter" (0 results)；compare b0cbd8b7...main (36 files: no Server or PostgreSQL adapter file)

### F-08 · 选中多段文字后直接输入以前引号开头的句子，选中的文字没有被替换（只在测试工具的输入方式下确认）

**只找到相关但不同的记录**。没有找到描述这个现象的任务单。相近的三条记录讲的是别的事：跨段选中后删不掉（已修好）、撤销分步的一条测试、光标在候选卡片按钮上时的输入。

核对记录：核对结果：结论不变。三个引用都打开核对过，编号、状态、标题和所说内容都对：#2018 是“从段首跨段选中后按退格、Delete 或剪切删不掉”，已在被测版本之前由合并请求 #2020 修好；#2385 里只有一条“跨两段选中后打两个字母”的测试项，测的是撤销分步；合并请求 #2554 提到“不带按键事件的文字输入”，但只管焦点在候选卡片按钮上的情形。另做了一次不同关键词的搜索（selection、replace、same character、empty paragraph、readDOMChange），没有找到描述“跨段选中后直接输入、首字与选区首字相同时选区不被替换、原处多出空段”的任务单。被测版本之后 main 上对正文编辑器文件的改动只涉及候选文字里的输入法组字，不涉及这个现象。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有重做第一位检索者对全部正文的本地检索

- #2018（issue，已关闭）Delete a Selection From the Start of a Block, Keep the Caret in a Moved Block, and Check Keys Right After the First Click —— Same area (a selection from a block start into a later paragraph that an edit does not remove), but the input there is Backspace, Delete or cut; PR #2020 (merged 2026-11-30, before the tested commit) repaired it.
- #2385（issue，已关闭）Take a Paste of More Lines Than One Unit of an Author Edit Can Have —— Has one test item for two letters typed over a selection of two paragraphs (it is about Author Undo steps); it uses key input and does not cover text that comes with no key event, or a first character equal to the first selected character.
- #2554（pull_request，已合并）Take no input in the editor while a button of a candidate card has the focus —— Its table names "text that comes with no key (insertText of the test driver)" as an input path, but only for the focus on a button of a candidate card; it does not describe a selection that is not replaced.

检索过的范围：gh api issues/<N> for each cited number: #2018, #2385, PR #2554, PR #2020 (state, title, body read)；search API: is:issue selection "replace" typed "same" character Enter "empty paragraph" OR "empty block" OR readDOMChange (6 results: #1, #2385, #1932, #366, #241, #864; none describes the behaviour)；gh api issues?state=open: 31 items; bodies of #2619 to #2625, #2601, #2572, #2569, #2562 scanned for first letter | first character | selection (no result for this behaviour)；gh api compare b0cbd8b...main: the patch of apps/web/src/manuscript-editor.tsx read (only candidateTakesCompositionRef, a composition that starts in a candidate text)；not repeated: the first reader's local regex over the bodies of all 2,619 issues and PRs

### F-09 · 光标不在正文时打字，字被悄悄丢弃，没有提示

**只找到相关但不同的记录**。没有找到“光标不在正文时打字被悄悄丢弃”的任务单。相近的记录只定了打开一章时正文何时得到光标，不包括刷新后和改完作品名后。

核对记录：核对结果：结论不变。四个引用都打开核对过，编号、状态、标题和所说内容都对，#2555 一条要读准：合并请求 #2564 让撤销键在正文以外（不是输入框的地方）也能触发撤销，没有涉及打字。#2354 定了打开一章时正文何时取焦点，不含刷新和改完作品名；#1915 的“选章后马上打字”只对读过的章收字，合并请求 #2001 写明新章没有这个机制。另做了一次不同关键词的搜索（focus、reload、rename、keys lost、page body），结果是 #2562、#2555、#2553、#2541 等，都不是“光标不在正文时打字被悄悄丢弃、没有提示”。被测版本之后 main 上的提交没有改加载或改名后的焦点处理。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有重做第一位检索者对全部正文的本地检索

- #2354（issue，已关闭）Give the Focus at the Open of a Chapter by One Rule and Keep the Rows of the Paragraph Menu —— Decides one rule for when the editor takes the focus at the open of a Chapter (a match, the location of a Proposal, a source link, a hand-over, an accepted candidate); it has no rule for a reload, for the end of a Project rename, or for typing while the focus is outside the manuscript.
- #1915（issue，已关闭）Type at Once After a Chapter Selection: Arrival Input in the Tab —— The product goal that the author can type at once after a Chapter selection (ADR 0105, Arrival Input); it works from the copy of a Chapter that the tab read before, so it does not cover a new Chapter or a focus outside the editor.
- #2001（pull_request，已合并）Open a new Chapter and offer both creation actions on each Chapter row (#1991) —— Says that a new Chapter has no copy and thus no Arriving Chapter, which is why keys between Enter in the title field and the open of the new Chapter have no place; it records this as a property (and names some "no open" cases a known limit), not as a defect.
- #2555（issue，已关闭）The Undo key runs the browser undo in the manuscript when the focus is on the page body after a decision —— Same condition (the focus on the page body or on a control outside the editor), but only for the Undo key; PR #2564 (merged 2026-12-23) lets ⌘Z start Author Undo from each place that is no text field. No ticket does the same for typed letters.

检索过的范围：gh api issues/<N> for each cited number: #2354, #1915, PR #2001, #2555, PR #2564 (state, title, body read)；search API: is:issue focus reload OR rename typed OR keys lost OR dropped "page body" (6 results: #2562, #2555, #2553, #2541, #1993, #864; none describes dropped letters outside the manuscript)；gh api issues?state=open: 31 items; bodies of #2619 to #2625, #2601, #2572, #2569, #2562 scanned for focus (only #2601: the caret leaves the manuscript when another tab changes the Chapter while the card of a selection is open, and the typed text is not lost)；gh api compare b0cbd8b...main: patches of stage1-view.tsx and ui-standards.md scanned for focus (no change of the focus at a load or after a rename)；local lists issues-1.tsv to issues-3.tsv: titles with focus | caret | type | input；not repeated: the first reader's local regex over the bodies of all 2,619 issues and PRs

### F-10 · 换标签页或重开浏览器后，写作助手面板是空白的新对话，原来的讨论藏在一个只有图标的按钮里

**以前按有意设计决定过**。是有意定的，作者在 2026-11-16 批准过：新的浏览器会话显示空白的助手面板，不自动打开上一次对话。没有找到要加一句提示或自动打开最近对话的任务单。

核对记录：核对结果：三个任务单都存在，状态和标题无误，内容与说明相符，结论不变。已关闭的 #1591 的验收条件原文写明“新的浏览器会话显示空白的写作助手面板，不自动打开上一次对话”，并注明作者 2026-11-16 批准；#2319 把“新对话”“历史对话”做成只有图标、悬停才出名字的按钮；#1985 去掉了空白新对话里的那一行提示。所以研究里“没找到记录”的那一点，记录在任务单里而不在 ADR 里。没有找到要求在空白面板加一句提示、或自动打开最近对话的未关闭任务单；被测版本之后 main 上仍只有 11 个提交（合并请求 #2616，全是保存与恢复），不涉及这里。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #1591（issue，已关闭）S7-F1b: Open an Earlier Project Conversation in the Writing Assistant Panel and Continue It —— Confirmed (closed as completed on 2026-11-18). Its acceptance criteria say: the panel records the opened Conversation in the storage of the browser session, a reload shows the same Conversation, and "A new browser session shows an empty writing assistant panel. The panel does not open the last Conversation by itself. The author approved this on 2026-11-16." This is the behaviour of the finding, decided on purpose.
- #2319（issue，已关闭）Show the Author Message as a Bubble and the Panel Controls as Symbols —— Confirmed (closed as completed on 2026-12-17). It makes the symbol button with its name at hover and uses it for 新对话, 历史对话, and the collapse of the panel; 历史对话 becomes a menu. This is the icon-only entry of the finding.
- #1985（issue，已关闭）SF-03: Show an Empty New Conversation and Scroll to the Newest Message —— Confirmed (closed as completed on 2026-11-30). Same area: after 新对话 the panel shows no earlier message, the line 下一条消息将开始新对话。 goes, and the earlier Conversation stays in 历史对话. It is why the empty panel has no line of text.

检索过的范围：gh api issues/1591, 2319, 1985 (state, state_reason, title, body)；open issues list (30 open items) read one by one；local dump of all 2619 issue and PR titles and bodies: new browser session, open the last/latest/newest Conversation, empty panel + hint, 历史对话；compare b0cbd8b71...main checked again: 11 commits, files only in apps/web/src (save path), tests, docs/adr, docs/design, docs/foundation

### F-11 · 撤销键与助手的候选文字混在一起：撤销“接受”后不能重做，再按会翻出早已拒绝的候选

**以前按有意设计决定过**。规则是 2026 年 12 月 23、24 日有意定的：撤销“接受”后不能重做，撤销也会翻出更早拒绝的候选。没有找到任务单的两点：撤销后不说明撤掉了什么；接受后手写的一句找不回。

核对记录：核对结果：四个任务单都存在，状态、标题和内容与说明相符，结论不变。撤销“接受”后正文回到原句、候选重新出现且不能重做，撤销还会把更早“拒绝”的候选翻出来，都是 2026-12-23、24 两天定下的规则（已关闭的 #2577、#2563；仓库里的 ADR 0153 第 10、11 条和 ADR 0157，ADR 0153 的备选方案里写明否决了对“接受”做重做）。#2577 正文最初计划过“重做接受”，后来在 ADR 0153 里改为不做。没有找到任务单的两点：撤销后界面不说明撤掉了什么；接受后手写的一句在越过“接受”之后找不回（最接近的是 ADR 0151 第 9 条“新的输入会结束重做”）。被测版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #2563（issue，已关闭）⌘Z takes a 拒绝 back —— Confirmed (closed as completed on 2026-12-24). The coordinator decisions of 2026-12-24: ⌘Z takes a 拒绝 back as one act, the card is there again with its two buttons, the acts before it go back with the next presses, and "a decision has no redo, ADR 0153". This is observations 2 and 3 of the finding.
- #2577（issue，已关闭）Undo and redo of the text take effect at the press —— Confirmed with one precision. The author decision of 2026-12-23: undo and redo of the text at the press, one undo order through typing and an Acceptance, and ⌘Z after 接受 shows the earlier text and the candidate. The body first planned a redo of an Acceptance (Acceptance Reapplication); ADR 0153 rule 10 and its rejected options then decided that an Acceptance has no redo.
- #2586（issue，已关闭）An undo of the page in a candidate or of a first line is no Compensation on the Server —— Confirmed, same area: it makes an undo of the page in a candidate close the actions that it takes back, so that earlier entries stay in reach of ⌘Z. It does not cover a typed sentence that redo cannot bring back after the undo of an Acceptance.
- #2596（issue，未关闭）The undo of a tree command does not show at the press —— Open, related only: follow-up of #2577 about the wait of an undo of a tree command. It notes that ⇧⌘Z does nothing in that wait. It is not about candidates.

检索过的范围：gh api issues/2563, 2577, 2586, 2596 (state, title, body)；checkout at the tested commit: docs/adr/0151, 0153, 0157 (redo rules and rejected options)；local dump of all 2619 issue and PR titles and bodies: what an undo took back, sentence after an undo, redo；open issues list (30 open items) read one by one, with 2562 read in full；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-12 · 助手的候选文字只能整块接受或拒绝，待确认时那一段不能手改

**以前按有意设计决定过**。是作者 2026-12-18 选定的规则：候选待确认时那一段不能手改，只能逐处接受或拒绝。一字不差的段也出候选、助手说“已经换成”而正文还只是候选等三点，没有找到任务单。

核对记录：核对结果：所列任务单都存在，状态、标题和内容与说明相符，结论不变。候选待确认时那一段不能手改并显示“请先接受或拒绝。”，是作者 2026-12-18 选定的规则 A（已关闭的 #2351、#2358，ADR 0125）；逐处接受或拒绝、没有整组控件写在界面规范「Proposal」一节（第 148 行）。提示语不再写“或直接修改候选文字”不是遗漏：#2351 的评论记了这次改短（在 1000 像素宽时要占三行，而且删除类候选没有候选文字）。没有找到任务单的是：与原句一字不差的段也各出一处候选、助手说“已经换成”而正文还只是候选、“回到原来的章节”不把候选带到屏幕上。未关闭的 #2569 只是相邻问题（在候选文字里输入的三种出错顺序）。被测版本之后的提交只改保存与恢复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #2351（issue，已关闭）Typing in a Paragraph With an Open Candidate Ends in 需要处理 —— Confirmed. The diagnosis and the decision of the author of 2026-12-18 (rule A): a paragraph with an open candidate takes no input, and the author accepts or rejects the candidate, or changes the candidate text. A later comment of the same day records the change of the card sentence to 请先接受或拒绝。 after the cross review of #2358 (three lines at 1000 px, and a removal card has no candidate text).
- #2358（issue，已关闭）Refuse Each Input in a Paragraph With an Open Candidate —— Confirmed. It delivered rule A and ADR 0125. Its body has the first sentence 这段有待处理的建议。请先接受或拒绝，或直接修改候选文字。; the tested build shows the shorter 请先接受或拒绝。, by the recorded change in the comments of #2351. So the missing hint that the candidate text can be edited is a recorded choice.
- #2359（issue，已关闭）Give a Tab a Way Back After the Server Refuses an Edit of a Paragraph With an Open Candidate —— Confirmed, same decision, second part: the way back for a tab that still sent such an edit. It is not the behaviour of the finding.
- #1161（issue，已关闭）Decide how to treat a prose reply that changes only some declared target blocks —— Related only. The author decided on 2026-10-14 (option 1) that a valid reply can change a subset of the target blocks and that unchanged blocks keep their text. No ticket covers a model that still gives a paragraph with the same text, which then gets its own candidate.
- #2527（issue，已关闭）Tell the model and the author when StoryOS refuses one location of a propose_edit call —— Related only. It repaired an answer that said three paragraphs were changed when one location was refused. It does not cover an answer that says 已经换成 while each change still waits for 接受.
- #2569（issue，未关闭）Input in a candidate text that ends in 需要处理 or in text with no place on the page (3 orders) —— Open, related only: a diagnosis of three orders in which input in the candidate text itself ends in 需要处理. The candidate text is the path that the product gives in place of an edit of the paragraph.

检索过的范围：gh api issues/2351, 2358, 2359, 1161, 2527, 2569 (state, title, body); comments of 2351 and 1161；checkout at the tested commit: docs/design/ui-standards.md lines 148-149, docs/adr/0125 file；local dump of all 2619 issue and PR titles and bodies: 回到原来的章节, candidate with the same text, unchanged paragraph + candidate, answer says changed + pending；issues 2070 and 1832 read and set aside (other model faults)；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-13 · 对着刚给的候选文字说“再改一版”，新的修改放不进正文，界面不说明原因

**以前按有意设计决定过**。“同一段已有待确认候选时新的修改被挡住”是记录在案的规则。部分位置被拒时产品已会显示一行说明；整次修改都被拒时作者这边什么也不显示，这一点没有找到任务单。

核对记录：核对结果：所列任务单和合并请求都存在，状态、标题和内容与说明相符，结论不变。同一段已有待确认候选时助手的新修改被挡住，是记录在案的规则（已关闭的 #2238、#1457；一轮里被拒 3 次后不再受理见 ADR 0091，#2444 的试验决定不改）。产品在 12 月 22 日已为“部分位置被拒”加了一行“没有改的一处：这段有待处理的建议，这次没有改。”（#2527、合并请求 #2532，已包含在被测版本里）；但合并请求 #2532 自己的情况表写明：整次提交都被拒时，作者这边没有任何一行，这正是本条看到的情形，没有找到针对它的任务单。助手口中的“修改”也没有找到任务单；技能“局部去机器腔”的说明里有“可单独接受、修改或拒绝”这句话（#1764），可能是来源之一，未证实。D01 那种“没有候选也连续被拒”只有 #1980 这条早先的同类记录。被测版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #2238（issue，已关闭）Let propose_edit Change Each Unheld Block of the Project, With the Base From What the Model Read —— Confirmed. Its criterion states the rule on purpose: "A Block that an unresolved Operation of another Proposal holds gives not_opened, as now. The pending candidate and the joinable Blocks keep the rules of ADR 0062 and ADR 0071."
- #2527（issue，已关闭）Tell the model and the author when StoryOS refuses one location of a propose_edit call —— Confirmed, closest match. It names the same cause (an open candidate of an earlier Run holds the paragraph, conflicting_reservation) and the same gap ("The author does not know"). Its out-of-scope line keeps the refusal rule. Its repair is for a call where some locations open.
- #2532（pull_request，已合并）Tell the model and the author when StoryOS refuses one location of a propose_edit call —— Confirmed. Merged on 2026-12-22 and in the tested commit (merge 1371af4 is an ancestor). It adds the row 没有改的一处 with 这段有待处理的建议，这次没有改。 Its case table says that a call that StoryOS refuses as a whole gives only the refusal text to the model and no box or row to the author. That is the case of the finding.
- #1457（issue，已关闭）Revise a Candidate and Grow a Proposal With `propose_edit` —— Confirmed. It defines the only paths by which the assistant changes a pending candidate: the revision of a candidate that the request references, and the Proposal Growth over Joinable Blocks. Each other such call is refused and no Proposal changes.
- #2404（issue，已关闭）Close the Open Changes of a Replaced Answer and Free Their Paragraphs —— Confirmed, related. 重新生成 closes each open change of the replaced answer and frees its paragraphs, so that the new answer can propose for them. It is a recorded way to get another version without 拒绝; the study did not test it for this case.
- #1980（issue，已关闭）The Model Fails to Propose a Replacement of Two Paragraphs in One Run —— Confirmed, with the date made exact. Earlier record of the pattern of the D01 case: three refused propose_edit calls (the form of the arguments), then the model told the author that it could not make the change. Closed on 2026-12-12 UTC (Resolution dated 2026-12-13) after two measurements with 0 refused Runs of 10; the Resolution says "No change now".
- #2444（issue，已关闭）Compare Proposal quality and recovery after an edit refusal —— Confirmed. The trial of 2026-12-20: the plan keeps the route, the validation, and the refusal limit unchanged, and the Resolution says "Keep the current product behavior". No live refusal occurred, so it did not measure the correction after a refusal.
- #1764（issue，已关闭）S10-04: Add the Local Revision to the SkillPackages of the Distribution —— Added by the checker, related only. The description of the Skill 局部去机器腔 that it delivered says 每处改动都是一条可单独接受、修改或拒绝的建议。 This is a possible source of the words 修改 in the answers of the assistant; the study records do not show that this Skill was loaded in those Runs.

检索过的范围：gh api issues/2238, 2527, 2532, 1457, 2404, 1980, 2444, 1764 (state, title, body); comments of 1980 and 2444；checkout at the tested commit: git merge-base --is-ancestor for the merge of PR 2532; git grep 没有改的一处 and 修改或拒绝；local dump of all 2619 issue and PR titles and bodies: whole call refused + author, refused call + row or sentence, 接受、修改或拒绝；search API (issues, with comments): is:issue "conflicting_reservation" -> 2 results (2527, 2404)；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-14 · 记忆把助手自己展开的内容记成“作者已定”，来源标为“你让助手记住的”

**当作缺陷修过、仍会出现的已知限制（部分做法是有意设计）**。产品团队早就知道：2026 年 11 月把它当缺陷，改过给助手的指令（#1700、#1818），现象仍会出现。来源一律显示“你让助手记住的”等几项是有意设计。没有找到处理这几点叠加后果的任务单。

核对记录：复核结果：8 个引用的任务单都存在，状态、标题和内容与所述相符，结论保留，但要读准它的含义。产品仓库早就知道这一类现象：#1700（2026-11-18 关闭）的实测记录写明助手会把作者没说过的话写进记忆、也会在作者没说“记住”时当场写；当时是当作缺陷、靠改给助手的指令来修的：指令的说法在这张任务单里换过两版，写明“不再改第三次”和“只跑了一次，说明不了模型多常照做”，剩下的小出入在 #1699 里记为“暂不改，等作者真实使用后再定”；2026-11-22 关闭的 #1818 又给指令补了一句，要求照作者说的写，不加标签和解释。所以“没被要求就写、写进没说过的话”属于当作缺陷修过、仍会出现的已知限制，不是被认定为设计如此；真正属于有意设计的是来源一律显示“你让助手记住的”且后台不能改（#1576）、点“已记住”打开项目设置（#2367）、人物档案只能删不能改（#2371、#2370）。没有找到专门处理“没被要求就写 + 标成你让助手记住的 + 因此受保护”这个叠加结果的未关闭任务单；当前 30 个未关闭条目里没有与记忆写入有关的；被测版本之后 main 上的 11 个提交只涉及保存与恢复，没有改动记忆或助手指令，所以不存在测试之后的修复。以上是按标题和正文检索得出的，不是证明。

检索的限度：按标题和正文做的文字检索

- #1700（issue，已关闭）Keep an Entry of the Author and a Conversation Capture to What Was Said, and Return the Observations of a Refused Pass Operation —— Same behaviour, confirmed in the body and the Resolution comment: live finding L1 (the entry still held facts that the author did not say; there they were facts of the manuscript, in F-14 they are expansions of the model) and L2 (the model called write_memory for a decision with no request to remember). Closed as completed on 2026-11-18 after a second instruction text ('no third text'), with the stated limit that each message ran one time, so the runs do not show how often the model obeys. It is a repair by instruction text, not a statement that the behaviour is intended.
- #1699（issue，已关闭）Close the Stage 7 Release Follow-ups —— Parent of #1700, confirmed: under 'Observations with no ticket' it lists the small additions of the model that stayed after the second text (N1, N2) with the decision 'No change now. ... The author decides after real use.'
- #1803（issue，已关闭）S11-02B: Correct the Instructions of the Character File after the Live Run —— Confirmed: finding F2 of the character file live run (the entry got words that the author did not say) gets no new sentence, because WRITE_MEMORY_WORDS_INSTRUCTION already has the rule.
- #1818（issue，已关闭）S11-12: Correct the Instructions of write_memory and of the Character File after the Live Run of the Intents —— Confirmed: item 2 (F2) adds the sentence 'Do not add a label, an explanation, or the title of another entry: write the fact as the author said it.' An instruction-only repair, closed 2026-11-22, before the tested commit.
- #1576（issue，已关闭）S7-D1a2: Let the Agent Write a Memory Entry on the Request of the Author —— Confirmed design decision: each entry that write_memory creates or changes has the origin author_request, and 'The Host does not classify the words of the author'. This is why 你让助手记住的 shows also when the author did not say 记住, and why background work cannot change such an entry.
- #2367（issue，已关闭）Show the Memory Writes of an Answer as One Line That Opens the Entry —— Confirmed design decision for the small side item: a press on an entry of the line 已记住 opens the settings card at 记忆 or 人物 with that entry in view and the landing mark on it.
- #2371（issue，已关闭）Show Memory as a List and One Entry, With Edit in Place and Delete With 撤销 —— Confirmed design decision: '人物 has 删除 with the same rules and no 编辑', and the origin line shows 你让助手记住的 as text with no link.
- #2370（issue，已关闭）Change a Memory Entry by a Command of the Author —— Confirmed criterion 'A character entry is refused: the author does not edit it', the Server side of the missing 编辑 on a character entry.

检索过的范围：findings/F-14.md (实际 / 可能原因 / 是否有意设计)；each cited issue opened with gh api (state, state_reason, title, body): #1700 with its comments, #1699, #1803, #1818, #1576, #2367, #2371, #2370；open issues and PRs list (REST, state=open, 30 entries); open issue #2623 read: four faults of the panel, not this behaviour；cached list of all 2619 issue and PR titles filtered for: memor, remember, write_memory, capture, character file, origin, said; candidates #2445, #2369, #2368 opened: no line on an entry that was not requested；search: is:issue write_memory "no request" (27 hits, all closed, no new candidate)；compare b0cbd8b71...main: 11 commits; changed files are apps/web save and recovery files, ADR 0046/0135/0136/0158, ui-standards (one line on 未能保存) and one foundation document on editor recovery；local checkout at the tested commit: wire.rs line 229 has the sentence 'A decision that the author states with no request to remember it is not a request'

### F-15 · 只在对话里说定的事，开新对话后助手不知道，作者要重说

**以前按有意设计决定过**。是有记录的有意设计：没说“记住”的决定不当场记，等对话安静 30 分钟后才整理进记忆；新对话不带别的对话的内容。“说定之后、整理之前新对话查不到”这段空档，没有找到未关闭的任务单。

核对记录：复核结果：6 个引用的任务单都存在，状态、标题和内容与所述相符，结论保留。这一条在产品仓库里是有记录的有意设计：没说“记住”的决定不当场记、等对话安静 30 分钟后由后台整理进记忆（#1700、#1584），新对话不带别的对话的内容（#1826），正文与“你让助手记住的”条目冲突时助手只提示并询问（#1589）。“项目指令没有任何填写提示”在 #1873 第 3 项提过，作者 2026-12-12 的决定是暂不做。没有找到“说定之后、后台整理之前新对话查不到”这一空档的未关闭任务单；当前未关闭的 #2623 只涉及记忆列表保存后读不出来和“已保存”那句话，是别的现象；被测版本之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。

检索的限度：按标题和正文做的文字检索

- #1700（issue，已关闭）Keep an Entry of the Author and a Conversation Capture to What Was Said, and Return the Observations of a Refused Pass Operation —— Confirmed: it decides the instruction sentence 'A decision that the author states with no request to remember it is not a request: do not call write_memory for it, because the Memory work of the Host records it later', which is the reason a decision is not in Memory directly after the author states it. The sentence is in wire.rs at the tested commit.
- #1584（issue，已关闭）S7-D3e: Capture a Quiet Project Conversation —— Confirmed: the background capture starts only when a Project Conversation is quiet ('The author does nothing, and the panel shows nothing'), and the due time is the settlement time of the Run and 30 minutes. This wait is the window in which F-15 occurred.
- #1826（issue，已关闭）Send the Earlier Turns of a Project Conversation From the Host Records When a Request Has No Prior Response —— Confirmed: 'An earlier turn is one earlier completed Run of the author in the same Project Conversation' (ADR 0102), so a new Conversation gets no text of another Conversation by design.
- #1589（issue，已关闭）S7-D6: Show a Conflict Flag and Make the Agent Ask the Author —— Confirmed for the part-time author case of F-15 (the reader named it 'case 3'; in the finding it is case 4): for an entry of the author that conflicts with the manuscript, the Agent does not change the entry, tells the author the conflict and asks, and changes it only after the answer. A rule of the instructions, not a check of the Host.
- #1873（issue，已关闭）First use of the personal instance: design questions about Run progress, memory, notes, and Project removal —— Confirmed: item 3 records that 项目指令 is 'an empty box with no hint about what to write in it', and the author decision of 2026-12-12 for item 3 is 'not now. Reopen when the author asks for it.' Nearest record to the missing hint that F-15 names; it concerns a place for an outline and notes, not a hint in the conversation.
- #2223（issue，已关闭）Tell the Author Where the Entries of the Memory and Character Pages Come From —— Confirmed: it adds the page sentence 助手会在与你的对话和书稿中记下人物和事实；你也可以在对话中告诉助手要记住什么。 and records that a stated decision with no request goes to the background Memory work. Same area; it does not tell the author about the wait or about 项目指令.

检索过的范围：findings/F-15.md (实际 / 可能原因 / 是否有意设计)；each cited issue opened with gh api (state, state_reason, title, body): #1700, #1584, #1826, #1589, #1873, #2223；open issues and PRs list (REST, state=open, 30 entries); open issue #2623 body and Claim comment read: different behaviour, not cited；cached list of all 2619 issue and PR titles filtered for memory, capture and conversation terms; #1669 (live conflict record) opened: no added fact；search: is:issue "Project Instruction" placeholder OR hint OR "what to write" (53 hits; only #1873 names the missing hint)；search: is:issue write_memory "no request" (27 hits, no open issue)；compare b0cbd8b71...main: 11 commits, no memory, capture or instruction file changed；local checkout at the tested commit: wire.rs line 229 (the sentence on a decision with no request to remember)

### F-16 · 作者要求保密的真相在试写里被写了出来，助手自查还说没有泄露

**只找到相关但不同的记录**。没有找到讲这件事的任务单：产品里没有“作者声明要保密的真相，助手写正文时要守住”的规则或检查，也没有“助手自查说没泄露、其实泄露了”的记录。只有几条相邻的记录。

核对记录：复核结果：3 个引用的任务单都存在，状态、标题和内容与所述相符，结论“只有相邻记录”成立；另补 1 个相邻记录 #2070。没有找到说同一件事的任务单或合并请求：仓库里没有“作者声明只有自己知道的真相，助手写正文时要守住”的规则、检查或已知限制记录，也没有“助手自查说没泄露但其实泄露了”的记录。相邻的只有：默认写作规则里“结尾不越出视角人物所知”（#1761）、人物档案不写人物不知道的事（#1803）、助手说改了三处其实只改了两处的修复（#2527），以及助手回答里有一句不符合事实的话、测过出现率后作者决定暂不处理的记录（#2070，2026-12-11 以“不计划”关闭）。当前 30 个未关闭条目里没有相关的；被测版本之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。

检索的限度：按标题和正文做的文字检索

- #1761（issue，已关闭）S10-01: Put the Default Writing Rules into the Host Instructions of the Tool Loop —— Same area, confirmed: default prose rule 2 is 'End a scene on its last event or line, inside what the viewpoint character knows.' It is a style default for prose, not a protection of a truth that the author declared as author-only.
- #1803（issue，已关闭）S11-02B: Correct the Instructions of the Character File after the Live Run —— Same area, confirmed: finding F4 limits the character file to what the character knows ('Do not give a fact that the character did not see'). It concerns Memory entries of a character, not prose that the assistant writes.
- #2527（issue，已关闭）Tell the model and the author when StoryOS refuses one location of a propose_edit call —— Same area for the false self-check, confirmed: 'The answer of the Run then said that the three paragraphs were changed. One was not.' The repair gives the model the facts of the call; it does not examine what an answer says about the content of a text.
- #2070（issue，已关闭）After a Proposal Opens, the Model Can Read the Removed Target Block as a Failure —— Same area, added by the checker: a final answer held a sentence that was false about what the Run did. Measured at 2 of 26 change Runs and closed as not planned by the author on 2026-12-11 ('one sentence of the final answer that is not correct'; reopen when seen in real use). It shows how the product treated a false sentence of an answer; it is not about a secret or a self-check of content.

检索过的范围：findings/F-16.md (实际 / 可能原因 / 是否有意设计)；each cited issue opened with gh api (state, state_reason, title, body): #1761, #1803, #2527; added #2070 with its comments；open issues and PRs list (REST, state=open, 30 entries)；search: is:issue "only the author knows" OR "author-only" OR "must not reveal" OR "does not reveal" (283 loose hits, first 40 read by title: none on a secret of the story)；search: is:issue "viewpoint character" OR "point of view" OR "reader knows" OR "the reader does not know" (4 hits: #1761, #1774, #2408, #1317)；search: is:issue "the answer said" OR "the answer says" OR "answer stated" (27 hits; #2527 and #2070 are the only ones on a false sentence of an answer)；candidates #1774, #1765, #2499 opened and filtered for secret / reveal / knows: only the text of writing rule 2 in #1774；compare b0cbd8b71...main: 11 commits, none on instructions, Memory or the assistant answer

### F-17 · 助手把没定的事当成已定，或加进作者没说过的事实，或回顾与稿子不符

**只找到相关但不同的记录**。核心现象没有找到任务单。两个小项是已知并已关闭的：助手说“上面已给出”而作者看不到，记为已知限制；“读了 1 章”数的是助手另外去读的章。半角引号、看着一样但编码不常用的字，没有找到记录。

核对记录：复核结果：5 个引用的任务单都存在，状态、标题和内容与所述相符，结论“只有相邻记录”成立；另补 1 个相邻记录 #2070，有两处要读准（#1832 的原话是“没有证明模型不会再提到看不见的文字，新的例子另开任务单”；#2500 只规定“读了 N 章”数的是读章步骤，“当前章不算”是推断）。核心现象（助手把没定的事说成已定、加进作者没说过的事实、回顾与稿子不符）没有找到对应的任务单或合并请求。两个小项仓库是知道的并且已关闭：“说上面已给出、其实看不到”对应 #1832 和 #2524（助手在调用工具之前写的话会先显示、调用一开始就消失，记为已知限制）；“读了 1 章”数的是助手另外去读的章（#2500）。另有一个相近的先例：助手回答里有一句不符合事实的话，测过出现率后作者在 2026-12-11 决定暂不处理、真实使用中再见到就重开（#2070）。半角引号和非常用编码的字没有找到任何记录。当前 30 个未关闭条目里没有相关的；被测版本之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。

检索的限度：按标题和正文做的文字检索

- #1832（issue，已关闭）The Final Answer of a Run Can Refer to a Text That the Author Does Not See —— Same behaviour as one sub-item of F-17 (the answer says the brief is 'above' and the author sees none), confirmed: the answer started with 以上三句话… and no record had the sentences. Closed 2026-12-04 by the change of the end of a Run (PR 2068, ADR 0111), with the note 'Not proved: that the model never refers to a text outside the argument. A new case gets a new issue with its evidence.'
- #2524（issue，已关闭）Show each part of a Run one time, and remove the code that the Run Timeline replaced —— Confirmed: coordinator decision of 2026-12-22 on finding 5, 'A text that the model writes beside a function call reaches the author in no place', with the known limit that a text before a function call shows while the model writes it and goes when the call starts (ADR 0142). A designed cause for the same sub-item; that the two cases of F-17 had this cause is an inference of the finding.
- #2506（issue，已关闭）Examine the end of a Run, the Work Notes, and the text for the author in a live run —— Confirmed: live run of 13 model requests whose finding F3 ('a text beside a call shows below the Work Note and goes at the end') went to #2524. Evidence that the product measured this display limit before the tested commit.
- #2500（issue，已关闭）Show the work of a Run as a live line and folded groups, with the time of the work after the end —— Confirmed: the folded line is 'the counts of its Chapter reads and of its searches, for example 读了 2 章 · 搜索了 2 次', so 读了 N 章 counts read steps. The issue does not say that the current Chapter is no read step; that part is an inference.
- #2527（issue，已关闭）Tell the model and the author when StoryOS refuses one location of a propose_edit call —— Same area, confirmed: an answer stated a change that was not made; repaired before the tested commit by a fuller tool result, not by a check of the answer text.
- #2070（issue，已关闭）After a Proposal Opens, the Model Can Read the Removed Target Block as a Failure —— Same area, added by the checker: a final answer held a false sentence about the state of a Proposal. Measured at 2 of 26 change Runs and closed as not planned by the author on 2026-12-11, with the cause given as the variation of the model and 'Open this issue again when the author sees the misread in real use.'

检索过的范围：findings/F-17.md (实际 / 可能原因 / 是否有意设计)；each cited issue opened with gh api (state, state_reason, title, body, comments): #1832, #2524, #2506, #2500, #2527; added #2070；open issues and PRs list (REST, state=open, 30 entries)；search: is:issue "the answer said" OR "the answer says" OR "answer stated" (27 hits; #2527, #2070)；search: is:issue "smallest question" OR "ask the author" ambiguous (16 hits; #75 opened: no matching line)；search: is:issue propose_edit "did not ask" OR "no request for a change" OR "only asked" (60 loose hits, first 30 read by title: none on a candidate that the author did not request)；search: is:issue "half-width" OR "full-width" OR "quotation marks" OR "Kangxi" OR "compatibility character" (4 hits, none on the text of an answer or a candidate)；local checkout at the tested commit: ADR 0142 line 14 ('A text beside a function call is not an answer')；compare b0cbd8b71...main: 11 commits, none on the answer rule, the Run Preview or the instructions

### F-18 · 等写作助手回复时屏幕长时间只有“正在处理…”；有一次约 8 分钟后才报没有结果；注入网络故障时这一行在观察期内（最长 11 分钟）一直不变

**以前按有意设计决定过**。等待时的状态字只有“正在处理…”、结束后才显示用时、没有结果时请作者开新对话重试，都是以前定的。等待中显示已用时间、提示补上“重新生成”、约 8 分钟才报没有结果，这三点没有找到任务单。

核对记录：核对结果：所列任务单都存在，状态、标题和内容与说明相符，结论不变。等待时只显示“正在处理…”、没有别的状态字，是 #1986（2026-11-30）定的；每一步的显示和结束后才出现的“用时…”是 #2224、#2500 定的；“没有收到这次的结果…请开始新对话重试。”是 #1132 里作者批准的句子，早于“重新生成”；读取结果失败时最长每 8 秒重试且没有写明终点、去掉“刷新”后只让作者重新加载页面，是 #2081、#2226 定的。未关闭的 #2576 只是部分相关（要先做一张“请求没有回音时作者看到什么”的表，没有点名助手结果的读取）。没有找到的三点：等待中显示已用时间或上限、提示语补上“重新生成”、输出写满上限约 8 分钟后才报没有结果；被测版本之后也没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #1873（issue，已关闭）First use of the personal instance: design questions about Run progress, memory, notes, and Project removal —— Confirmed. Item 1 is the same complaint (84 s and 59 s with only 正在处理). The issue calls each item a design question and not a defect. The comment of 2026-12-05 records item 1 as fixed in part (ADR 0109), and the author decisions of 2026-12-12 closed the issue with follow-up #2224.
- #1986（issue，已关闭）SF-04: Use Plain Status Words and Keep a Shown Result Until the Run Settles —— Added by the checker. Closed as completed on 2026-11-30 (ADR 0108). It decides: "While a Run is not settled, the panel shows 正在处理… and no other status word", and it renames 取消任务 to 停止. This is the decision behind the one unchanged line.
- #2224（issue，已关闭）Show Each Step of a Run While It Works —— Confirmed. The decision of the author of 2026-12-12 to show each step while a Run works. The body states that before the first text the panel shows only 正在处理… and that a Run of the real model takes about 60 to 80 seconds. The coordinator decision in its comments keeps 正在处理… below the list while the model works.
- #2500（issue，已关闭）Show the work of a Run as a live line and folded groups, with the time of the work after the end —— Confirmed. It defines the present display: when no step works and no text grows, the live line is 正在处理…, and the time of the work (用时 …) shows only after the end. It asks for no elapsed time and no limit during the wait.
- #1132（issue，已关闭）S4-04d: Show the Author a Stopped Request Without a Result —— Confirmed. It records the author-approved sentence 没有收到这次的结果，正文没有改动。请开始新对话重试。 and enables the new conversation action. It is from 2026-10-13, before 重新生成 existed, and it does not name 重新生成.
- #2081（issue，已关闭）Make the Assistant Panel Use the Run Watch —— Confirmed. Its table decides the behaviour under failed result reads: no answer, 429, or 5xx is tried again after 1 s, doubled to a limit of 8 s, with no stated end; 无法确认请求结果，请稍后检查。 stays until the panel has a Run answer again; each other status (for example 404) stops the follow.
- #2226（issue，已关闭）Remove the Refresh Control From the Assistant Panel —— Confirmed. The author decided on 2026-12-12 to remove 刷新; the sentence of a stopped follow tells the author to reload the page or to start a new Conversation. This matches the observed 请求结果暂不可读取，请重新加载页面。 state with no control.
- #2576（issue，未关闭）A request of the page that gets no answer has no time limit —— Open, related only. It asks for a diagnosis table of each request of the page: what the author sees when no answer comes and the way out. Its list names the save, the decision reads, and Author Undo, then "the other reads and commands of the page"; it does not name the result reads of the assistant.
- #2623（issue，未关闭）Correct four faults of the assistant side that an author can meet —— Open, related only. Its fault 2 is a different failure state of the same panel: one failed first read leaves 写作助手当前不可用。 until a reload. Pull request #2625 for it is open and not merged.

检索过的范围：gh api issues/1873, 2224, 2500, 1132, 2081, 2226, 2576, 2623, 1986 (state, title, body); comments of 1873 and 2224；open issues list (30 open items) read one by one; open issues 2562, 2620, 2454 read for relevance；local dump of all 2619 issue and PR titles and bodies: max_output_tokens, 32768, elapsed time, time of the wait, 请开始新对话 + 重新生成；search API (issues, with comments): is:issue "请开始新对话" "重新生成" -> 0 results；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-19 · 改掉前文设定后，产品不提示后文哪里没跟着改；搜索没有替换，改完后结果列表不更新

**只找到相关但不同的记录**。三件事情况不同：不提示后文哪里没跟着改，没有找到任务单；搜索不做替换是以前定过的范围；改完正文后结果列表不更新，没有任务单要求或否决过。

核对记录：核对结果：“仅有相关任务单”。6 条引用都存在，状态、标题和所述内容都对得上，但它们只支持标题三件事里的一件。（1）“改掉前文设定后不提示后文哪里没跟着改”：没有找到任何任务单；现有的只有作者主动选用的技能“核对前后矛盾”（#1763，只报告不改稿）、记忆条目与章节冲突时记忆页上的“可能已过时”（#1589），和待办清单 4.2 里一条相邻的想法。（2）“搜索没有替换”：这一件是定过的范围——#270 定了不做批量直接改写，#2092 把“替换功能”和改变匹配方式（只按字面）列在范围之外。被测版本的搜索栏里没有替换控件。（3）“改完正文后结果列表不更新”：#2092 写明“搜索之后正文可能变了”，只规定点开过期结果时不选中文字，没有任务单要求或否决刷新列表。被测版本之后的提交没有涉及搜索。这是按标题和正文做的检索，不是证明。

检索的限度：没有检索合并请求的正文

- #270（issue，已关闭）S2-REPLACE: Replace One Visible Match and Refuse Broader Change —— Checked: decided on purpose (S2-REQ-006) that a change of many matches or of many places is refused and that no bulk direct write is added. Its one-match replacement goes through the ordinary Author Edit path; the search of the tested commit has no replace control (no hit in apps/web/src/manuscript-search.tsx).
- #2092（issue，已关闭）Show the Text of Each Search Result and Go to Its Place in the Manuscript —— Checked: item 4 knows that the list can be old ("The text can change after the search") and decides only that a click on such a result selects nothing; its out-of-scope list has "a replace function" and "a change of what the search finds (the exact match ... stays)". It does not ask for a refresh of the list after an edit.
- #2323（issue，已关闭）Search the Manuscript in the Place of the Tree —— Checked: defines when a search starts: 200 ms after the last letter in the search field and not during an IME composition; it names no other start, so an edit of the manuscript starts no search.
- #639（issue，已关闭）[Automated Requirements Drift Review] Reject Stale Search Matches Before Replacement —— Checked: handles an old match at the moment of a replacement (refuse, or replace only the verified match); it does not refresh the list.
- #1763（issue，已关闭）S10-03: Ship the SkillPackages of the StoryOS Distribution, with the Conflict Check as the First Package —— Checked: the only delivered check of contradictions: the Skill 核对前后矛盾 runs when the author selects it or asks, reports each conflict, and changes no text; it is not a notice in the manuscript after an edit of earlier text.
- #1589（issue，已关闭）S7-D6: Show a Conflict Flag and Make the Agent Ask the Author —— Added by the checker, related only: when background work finds that a Memory Entry that the author requested conflicts with a Chapter, the memory page shows 可能已过时 on that entry. It is a flag on a Memory Entry, not a notice about later Chapters after an edit of earlier text.

检索过的范围：checker: each of the 5 cited issues opened with gh api (state, title, body; comments of #270 and #2323)；checker: git grep replace in apps/web/src/manuscript-search.tsx and the section "Manuscript tree" of docs/design/ui-standards.md in the checkout (no replace control)；checker: search/issues is:issue "replace function" OR "replace all" OR "bulk replace" (28 hits; #2092 first; #879 and #1249 are about Proposals of the assistant, not a replace of the search)；checker: search/issues is:issue "earlier Chapter" changed "later Chapters" (0 hits)；checker: #1589 and #879 read；checker: compare b0cbd8b...main: 11 commits of PR #2616, no file of the search；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep replace|search result|matches|stale|搜索|continuity|contradict|inconsisten|later Chapter|conflict|前后矛盾), the 300 most recently updated, search/issues is:issue search matches stale (25 hits), Todos.md section 4.2；limit: the body text of pull requests was not searched

### F-20 · 缺少几项长篇作者会找的能力：把章移到另一卷、版本历史或回收站、给自己留“下次从哪继续”

**三项里一项以前定过，另两项没有找到专门的决定**。记忆页不能手动新增，没有放大纲或便签的地方（暂时不做），都是作者 2026-12-12 定过的。把章移到另一卷只在一张早期任务单里被列在范围之外；没有找到讲版本历史或回收站的任务单。

核对记录：核对结果：同意“已知，按设计关闭”。8 条引用都存在，状态、标题和所述内容都对得上。“记忆”页不能手动新增、也没有地方写大纲或便签，是作者 2026-12-12 明确定过的：#1873 第 2 项的决定是“这两页仍是给作者看的页面”（落实在 #2223，写明作者不手动新增条目，可以在对话里让助手记），第 3 项“没有放大纲、设定或便签的地方”的决定是“现在不做，作者提出时再开”。把章移到另一卷：只在 2026 年 8 月做“重命名和调整章顺序”的任务单 #257 里被列在范围之外，之后没有任务单再提，算不上专门的决定。版本历史或回收站：没有找到讲这两样的任务单，删章后的找回只有撤销（#2589）。被测版本之后的提交没有涉及这几项。这是按标题和正文做的检索，不是证明。

检索的限度：没有检索合并请求的正文

- #1873（issue，已关闭）First use of the personal instance: design questions about Run progress, memory, notes, and Project removal —— Added by the checker. Item 2: "the author cannot add an item" on 记忆 and 人物; item 3: "No place for an outline, a setting, or notes". Author decisions of 2026-12-12 in the comments: item 2, the pages stay pages that the author reads; item 3, "not now. Reopen when the author asks for it."
- #2223（issue，已关闭）Tell the Author Where the Entries of the Memory and Character Pages Come From —— Added by the checker. Records the decision of the author of 2026-12-12: "The author does not add or edit an entry by hand"; the pages show the sentence 助手会在与你的对话和书稿中记下人物和事实；你也可以在对话中告诉助手要记住什么。 and get no new control.
- #257（issue，已关闭）Stage 2 11/35: Rename and Reorder Chapters —— Checked: the ticket that built rename and reorder; its strict non-scope says "Do not move a Chapter between Volumes". This is the scope of one ticket of 2026-08; no later issue adds or refuses the move.
- #2354（issue，已关闭）Give the Focus at the Open of a Chapter by One Rule and Keep the Rows of the Paragraph Menu —— Checked: states that the tree menu shows a disabled 上移 for the first Chapter, and decides that the general rule (a row with no effect stays and is disabled) applies also to the paragraph menu.
- #1576（issue，已关闭）S7-D1a2: Let the Agent Write a Memory Entry on the Request of the Author —— Checked: the designed way to leave a note: the author asks in a Conversation and the assistant writes the Memory Entry with write_memory (ADR 0094 section 5); this is the way the four authors used.
- #2371（issue，已关闭）Show Memory as a List and One Entry, With Edit in Place and Delete With 撤销 —— Checked: defines the memory page with 编辑, 删除, and 撤销; its body names no control that adds an entry.
- #2370（issue，已关闭）Change a Memory Entry by a Command of the Author —— Checked: added the edit command (delivered with ADR 0132); its body says that before it the only command of the author on an entry was the delete; it adds no create command.
- #2589（issue，已关闭）An empty Project has no undo: the delete of the only Chapter cannot be taken back —— Checked: same area, different behaviour: the recovery of a deleted Chapter is Author Undo (ADR 0155); it is not a version history or a trash.

检索过的范围：checker: each of the 6 cited issues opened with gh api (state, title, body; comments of #2370)；checker: #1873 (body and comments) and #2223 (body and Resolution) read; both closed 2026-12-12；checker: search/issues is:issue trash (1 hit, #2577, not about a trash for the author)；checker: compare b0cbd8b...main: 11 commits of PR #2616, no file of the tree menu or of the memory page；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep another Volume|between Volumes|move a Chapter|drag|reorder|上移|下移|version history|trash|recycle|回收|Revision history|Memory Entry|Memory page|记忆|next time|下次|Chapter number), the 300 most recently updated, search/issues is:issue "another Volume" (4 hits) and "version history" (9 hits), git grep in docs and Todos.md, docs/adr/0094 and 0132, Wayfinder map issue #1；limit: the body text of pull requests was not searched

### F-21 · 一分钟内建章、切章、改名超过十次就被限制，提示不说要等多久；等待期间打的字可能进不了正文（只在测试工具输入下各见到 1 次）

**以前按有意设计决定过**。每分钟 10 次的限制和切章等待时不写秒数，都是以前定下的。新建、改名、移动被限时不自动等待，删除延后没有提示，等待期间打的字落空没有说明，这几点没有找到任务单。

核对记录：核对结果：同意“已知，按设计关闭”，适用范围是标题里的三件事。8 条引用都存在，状态、标题和所述内容都对得上（#2294 的那张情形表在任务单的评论里，不在正文里）。限制本身和提示不写要等多久都是定过的：每分钟 10 次的共用额度在 ADR 0038（#880）；切章被限时自动等待并显示“操作有些频繁，稍等片刻会自动打开这一章。”是作者在 #1689 定的，那张任务单写明不加秒数；切章等待期间新章不接收输入写在 #1919 第 4 条。不在任何任务单里的部分：新建、改名、上移下移被限时不等待、只显示“……未确认……请重试”（#1679、#2188 列出的会等待的操作里没有这三样），删除延后却没有提示，以及等待期间打的字落空而没有说明。被测版本之后的提交没有改这里。这是按标题和正文做的检索，不是证明。

检索的限度：按标题和正文做的文字检索

- ADR 0038（adr，已采纳）Separate Author Edit Challenge Admission From Shared Command Admission —— Checked in the checkout: records the limit on purpose: saves and Undo have 120 for each minute, and each other project command stays in the shared class of 10.
- #880（issue，已关闭）Keep Author Edit Saves Usable Under Command Challenge Admission Limits —— Checked: the ticket that split the limit; its resolution says "shared policy unchanged" (10 for each window).
- #1679（issue，已关闭）Wait for the Command Challenge Rate Limit in the Run Send and the Chapter Switch —— Checked: made the Chapter switch and the send of the assistant wait for Retry-After and go again; it says that the delete of a Chapter and of a Volume already waits; its body has no word about create, rename, or move.
- #1689（issue，已关闭）Show One Sentence While a Chapter Switch Waits for the Command Challenge Rate Limit —— Checked: the author chose the sentence 操作有些频繁，稍等片刻会自动打开这一章。 on 2026-11-18, and the ticket says "no control, no count of seconds", so the missing wait time is a decision.
- #2188（issue，已关闭）Wait on a Rate Limit of the Command Challenge of Accept, Reject, and Withdraw —— Checked: gave 接受, 拒绝, and 撤回 the same wait; its list of the commands that wait is the Author Edit, the Author Undo, the send of the assistant, and the Chapter switch; create, rename, and move of the tree are not in the body.
- #1919（issue，已关闭）ICS-04: Order a Second Selection, Ask Before the Tab Unloads, and Prove the Journey —— Checked: item 4 decides that while a switch waits for Retry-After the Arriving Chapter shows the sentence of that wait and accepts no new input.
- #1991（issue，已关闭）SF-09: Open a New Chapter and Offer Create Below on Each Chapter —— Checked: records as a known limit, with "No follow-up issue", that a creation during a deletion, during a switch with Arrival Input, or during a switch that keeps the earlier editor does not open the new Chapter.
- #2294（issue，已关闭）Show a Change of the Manuscript Tree at the Click —— Checked: the case table is in the diagnosis comment of the issue, not in its body. It gives 创建未确认，标题已保留。请按 Enter 重试。, 重命名未确认，标题已保留。请按 Enter 重试。, and 移动未确认。请重试。 for "failure / no answer"; it has no row for the rate limit.

检索过的范围：checker: each of the 7 cited issues opened with gh api (state, title, body; comments of #1991 and #2294)；checker: docs/adr/0038 read in the checkout；checker: bodies of #1679, #1689, #2188 grepped for rename|create Chapter|move|reorder (0 hits)；checker: git grep 未确认 in apps/web/src of the checkout (the three sentences are in inline-create-chapter.tsx, manuscript-tree.tsx, tree-item-actions.tsx)；checker: search/issues is:pr challenge_rate_limited (8 hits: delivery PRs #1681 and #2189 of the cited tickets and test PRs; none about create, rename, or move)；checker: compare b0cbd8b...main: 11 commits of PR #2616, no file of the tree commands or of the Challenge wait；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep rate limit|Retry-After|429|per minute|rename|重命名|Move.*Chapter|reorder), the 300 most recently updated, search/issues is:issue challenge_rate_limited (6 hits) and 未确认 (21 hits)

### F-22 · “本章 N 字”把段落分隔也算成字

**以前按有意设计决定过**。是以前定下的算法：各段字数相加，每个段落分界再加 1，空格和换行都算。没有找到要改算法或在页面上说明算法的任务单。这一条核对时没有做新的检索。

核对记录：核对结果：结论不变。三个引用都打开核对过，编号、状态、标题和所说内容都对：“本章 N 字”把段落分隔算作 1 字是任务单里定下的口径——#1988 原话写明“各段字符数相加，每个段落分界再加 1”“空格和换行都算”，合并请求 #2000 按此实现并有测试固定（例如两个空段算 1）；#271 是最早的统计任务单，只定了“用一个明确的、有版本的 Unicode 口径”，没有谈段落分隔。未关闭的 31 个任务单里没有要改口径或在页面上说明口径的，被测版本之后 main 上的提交也没有改字数相关文件。这一条核对时没有再做新的搜索，沿用第一位检索者的结果。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有做新的检索，沿用第一位检索者的结果

- #1988（issue，已关闭）SF-06: Count the Characters of the Shown Chapter in the Web Client —— Specifies the count on purpose: the sum of the Unicode scalar values of each block plus one for each boundary between two blocks, and it says "Spaces and the line feeds count" (Server profile storyos.statistics.unicode-16.0.0.v1).
- #2000（pull_request，已合并）Count the characters of the shown Chapter in the Web client (#1988) —— Implements chapterCharacterCount as scalar values plus one line feed between two blocks, with tests that fix this rule (for example two empty blocks give 1).
- #271（issue，已关闭）S2-STATISTICS: Show Rebuildable Writing Statistics —— The first ticket of the statistics: one explicit, versioned Unicode profile for the Chapter and manuscript counts; it does not discuss the paragraph separator.

检索过的范围：gh api issues/<N> for each cited number: #1988, PR #2000, #271 (state, title, body read)；gh api issues?state=open: 31 items read by title; bodies of #2619 to #2625 scanned for 字 | count (no result)；gh api compare b0cbd8b...main: 36 files; chapter-character-count.ts, manuscript-statistics.tsx and statistics_profile.rs are not in the list；git -C /home/user/StoryOS at b0cbd8b: apps/web/src/chapter-character-count.ts is present；local lists issues-1.tsv to issues-3.tsv: titles with count；not repeated: the first reader's local regex over all bodies and the read of docs/research/chinese-long-form-baseline/WORD-COUNT.md

### F-23 · 编辑器里的几处小摩擦

**其中两项以前定过，其余几项没有找到记录**。十类小事里，核对记录写到八类，只有两类是以前定下的：段首第一下退格只去掉首行缩进；用按键上下移动段落。切章后的显示位置、三击选段、“需要处理”点不开等，没有找到任务单。

核对记录：核对结果：结论不变。这一条在问题记录里是十类小事合在一起，核对记录写到其中八类，“任务单里定下的做法”只对其中两类成立：（1）段首第一下退格只去掉首行缩进——#2365 的验收条目原话就是这样写的；（2）Ctrl+↑/↓ 移动段落——#2325 本身只写“菜单每一行与已有按键做同一件事”，没有写出 ⌘↑/⌘↓，写出这两个键的是它的合并请求 #2350。“更多”菜单的 ⌘Z、⇧⌘Z 标注来自作者在 #2577 评论里定的样例（已核对评论原文），没有找到针对非苹果电脑标注的任务单。切章后的显示位置、纯键盘往返、三击选段、删章后的 404、“需要处理”点不开，都没有找到任务单。另两类（点中空段按退格、选中文字时弹出的浮层盖住一部分正文）没有单独检索的记录。“需要处理”那一次的起因很可能是未关闭的 #2579 说的情形（合并请求 #2618 未合并，已单列）；被测版本之后合并的 #2616（3280d9cfe，已确认在被测版本之后）减少了出现“需要处理”的情形，但没有让这几个字可以点开，本研究没有测。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有重做对三击选段、显示位置、键盘往返和 404 的正文检索；点中空段按退格、选中文字的浮层这两类没有单独检索的记录

- #2365（issue，已关闭）Set the First Line of a Paragraph in the Editor and the Default in the Settings —— Its acceptance criterion says "Backspace at the start of an indented paragraph makes it flush, and the next Backspace joins as today", so the two-press Backspace of item 1 of F-23 is the decided behaviour (ADR 0126).
- #2325（issue，已关闭）Act on One Paragraph From Its Handle —— Says that each row of the paragraph menu (上移, 下移) does the same edit as its existing key and names the move and retype keys of manuscript-tiptap-adapter.ts as present code. The issue body does not name ⌘↑ / ⌘↓ or Ctrl itself; PR #2350 does.
- #2350（pull_request，已合并）Act on one paragraph from its handle (#2325) —— Its body gives the rows 上移 (⌘↑) and 下移 (⌘↓) and tests the keys ⌘↑ and ⌘↓ as paragraph moves, so the paragraph move at Ctrl+↑ (Mod-ArrowUp in the code) is the kept, decided behaviour.
- #2577（issue，已关闭）Undo and redo of the text take effect at the press —— A comment of 2026-12-23 records the decision of the author for the ⋯ menu with the rows 撤销 (⌘Z) and 重做 (⇧⌘Z); PR #2585 (merged 2026-12-23) delivered it. No text there gives the labels for a system that is not from Apple.
- #2579（issue，未关闭）The editor stops after 240 inputs while a save waits —— Describes a stop of the editor after much input while a save waits, which is probably the stop of the one session of F-23 (354 characters in 5.9 s); it is about the stop, not about the words 需要处理 that a click does not open.
- #2618（pull_request，已合并）Let a save with no answer wait while the author types on —— Closes #2579 when it merges (ADR 0159): fewer states stop the editor. It adds no click action to the status words. Not in main.
- #2616（pull_request，已合并）Put text that a tab cannot save into the recovery list and go on —— Merged as 3280d9cfe after the tested commit (ADR 0158): text that a tab cannot save goes to the recovery list and the page shows no 需要处理 in that case. The status words still have no click action; the study did not test it.

检索过的范围：gh api issues/<N> for each cited number: #2365, #2325 (body and comments), PR #2350, #2577 (body and comments), PR #2585, #2579, PR #2618 (pulls API: open, not merged), PR #2616；gh api compare b0cbd8b...main: 3280d9cfe (merge of PR #2616, 2026-12-25T13:49Z) is in the list; the tested commit is of 2026-12-25T09:39Z; patches of ui-standards.md, stage1-view.tsx and manuscript-editor.tsx read；search API: is:issue "Ctrl+Z" OR "Ctrl" "⌘Z" Windows OR Linux OR "not a Mac" label OR keys menu (8 results: #2577, #2555, #2325, #2603, #2589, #2359, #2351, #1146; none is about the key labels on a system that is not from Apple)；search API: is:issue "Mod-ArrowUp" OR "Cmd+ArrowUp" OR "S2-MOVE" OR "move the current block" (21 results; #263 S2-MOVE-RETYPE is the first ticket of the move, and its body names no key)；gh api issues?state=open: 31 items; #2621 (one owner for each stop of the editor view) read: a refactor ticket, no click action for 需要处理；git -C /home/user/StoryOS at b0cbd8b: docs/design/ui-standards.md lines 134, 135, 143; Mod-ArrowUp and Mod-ArrowDown in manuscript-tiptap-adapter.ts; the fixed labels ⌘Z and ⇧⌘Z in manuscript-more.tsx；not repeated: the first reader's local regex over all bodies for triple-click, scroll position, tab order and 404

### F-24 · 被停止的请求：提示在刷新后消失，原对话有时不能继续

**一部分以前定过，另一部分没有找到专门的规定**。被停止后在原对话再发消息被拒，是作者批准过并在 2026-12-11 明确保留的做法。“任务已取消。”刷新后不见，只找到一条旧的观察记录和一次去掉旧提示句的改动，没有找到专门的规定。

核对记录：核对结果：结论不变。两部分情况不同。（一）被停止后在原对话再发消息被拒、显示“上一条请求还没有结果，请开始新对话。”，是已关闭的 #1132 里作者批准的行为，#2069 在 2026-12-11 明确保留了这条拒绝。（二）“任务已取消。”刷新后不在：#1425 的交付说明里其实记过一句观察——被取消且没有结果的请求刷新后当时显示“结果尚未生成。”；#1986 后来把这句话整个去掉了，所以现在刷新后什么也不写。这只是记录在案的观察和一次删句，没有找到专门规定“被停止的请求刷新后应显示什么”的任务单，也没有找到让提示语提到“重新生成”的任务单；被测版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #1132（issue，已关闭）S4-04d: Show the Author a Stopped Request Without a Result —— Confirmed. It decides the second half on purpose: a request in a Conversation whose latest Attempt has an unknown outcome is refused with expiry_rebuild_unknown_create, and the panel shows the author-approved sentence 上一条请求还没有结果，请开始新对话。
- #2069（issue，已关闭）After a Successor Attempt Ends a Run, Each Next Run of the Conversation Refuses —— Confirmed. The coordinator decision of 2026-12-11 narrowed the refusal for a Run that a successor completed, and it states: "The refusal expiry_rebuild_unknown_create for an unknown create with no successor stays." That is the case of a request stopped in the middle of the model output.
- #1425（issue，已关闭）Add a Run Cancellation Control to the Writing Assistant Panel —— Corrected by the checker. The body does not name the sentence; the Resolution comment does: after the cancellation the status is 任务已取消。 The same Resolution records as an observation, with no decision, that a cancelled Run with no Decision showed 结果尚未生成。 after a reload. So the project knew in November that the cancel sentence does not stay after a reload.
- #1986（issue，已关闭）SF-04: Use Plain Status Words and Keep a Shown Result Until the Run Settles —— Added by the checker. Closed as completed on 2026-11-30. It removed the sentence 结果尚未生成。 from the panel. After this change a cancelled Run with no result shows no sentence after a reload, which is the first half of the finding. The ticket does not speak about a cancelled Run.
- #2422（issue，未关闭）Give each run control of the panel to the record of its Run, and give an opened record the count of its steering references —— Open, related only: which record owns a stop or a guidance when the author changes the Conversation. Its out-of-scope line excludes a change of the sentences. It does not cover the lost notice.

检索过的范围：gh api issues/1132, 2069, 1425, 2422, 1986 (state, title, body); comments of 1425 (Resolution)；checkout at the tested commit: git grep 任务已取消 and 结果尚未生成 in apps/web/src (the first is in assistant-composer.tsx only, the second is absent)；local dump of all 2619 issue and PR titles and bodies: 任务已取消, cancelled Run + reload, stopped Run + reload, 请开始新对话 + 重新生成；search API (issues, with comments): is:issue "请开始新对话" "重新生成" -> 0 results；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-25 · 写作助手面板里的几处小摩擦

**核心规则以前定过，部分小项没有找到记录**。多数是以前定下的做法：空消息框不显示“发送”、顶部固定提问、步骤折叠、只写一行“用了技能”。固定的提问压住半行回复、步骤那一行没有解释、拒绝后卡片没有标记等，没有找到任务单。

核对记录：核对结果：所列任务单和合并请求都存在，状态、标题和内容与说明相符，结论不变。这几处小摩擦多数是已关闭任务单里定下的做法：空消息框不显示“发送”（#2318）；顶部固定提问、步骤折成“做了 N 步”（#2320）；时间从发出消息起算（合并请求 #2339）；助手可以自己加载技能（#1533），回复后只写一行“用了技能：…”且不带理由（#1986 的原话是“with no reason”）；长回复停在末尾（#2523、#1985）。没有找到任务单的是：固定的提问压住半行回复（这与 #2320 的验收条件“不遮住回复第一行”不符）、“做了 N 步”没有解释、拒绝后对话里的修改卡片没有已拒绝标记、助手不了解本产品的操作、回答不说明看了哪几章；被测版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。

检索的限度：按标题、正文和少量评论做的文字检索

- #2318（issue，已关闭）Send With the Accent Button and Stop With the Square —— Confirmed. Its first criterion: "The button does not show when the author cannot send." The model button is in the same row and moves in 160 ms when the send button shows. It decides sub-item 1 on purpose.
- #2320（issue，已关闭）Copy an Answer, Keep Its Question at the Top, and Fold Its Steps —— Confirmed. It decides the question at the top (at most 3 lines), the folded line 做了 N 步, and the time below an answer. Its criterion says that the pinned question "does not hide the first line of the answer", so the half-covered answer line that the study saw is against that criterion; no ticket reports it.
- #2339（pull_request，已合并）Copy an answer, keep its question at the top, and fold its steps (#2320) —— Confirmed (merged on 2026-12-17). The body says that the time is sentAt of the exchange: the clock of the page at a send, or created_at of the row in an opened Conversation. This explains why N 分钟前 is earlier than the moment the answer appeared.
- #1533（issue，已关闭）S6-03f: Name the Skills of a Turn in the Panel —— Confirmed with one correction. It decides that the Run read names each Skill that the Agent loaded by itself (provenance agent_selected) and that the panel names the Skills after the turn as plain text with no control. Its first form of the line (with the reason of the Agent) was replaced by #1986.
- #1986（issue，已关闭）SF-04: Use Plain Status Words and Keep a Shown Result Until the Run Settles —— Added by the checker. It decides the present line: the panel names the Skills of a turn in one line, 用了技能：a、b, "with no reason", for a loaded and for a selected Skill. So the line with no explanation is a decision (ADR 0108).
- #2523（issue，已关闭）Follow the conversation by one rule, and pace the Work Note, the lists, and the tables —— Confirmed. The coordinator decision: the follow is on only while the view is at its end, and then the view goes to the end with each content change. This is why a long finished answer shows its last part.
- #1985（issue，已关闭）SF-03: Show an Empty New Conversation and Scroll to the Newest Message —— Confirmed. Earlier decision of the same rule: when a result arrives and the panel was at its bottom, the panel shows the result.

检索过的范围：gh api issues/2318, 2320, 2339, 1533, 2523, 1985, 1986 (state, title, body)；checkout at the tested commit: docs/design/ui-standards.md lines 148-165 and 190-193；local dump of all 2619 issue and PR titles and bodies: hide the first line of the answer, pin/copy at the top + cover, 用了技能 + explain, 已拒绝, rejected mark on a card or row；open issues list (30 open items) read one by one；compare b0cbd8b71...main checked again: 11 commits of PR #2616, save path only

### F-26 · 目录和章节管理里的几处小摩擦

**只找到相关但不同的记录**。这十处小摩擦没有找到对应的任务单。同一块地方的已关闭任务单只定了相邻的事，例如章名必填、段落首行空两格或顶格。导出后的提示、换书、删章后的提示没有单独检索。

核对记录：核对结果：同意“仅有相关任务单”。7 条引用都存在，状态、标题和所述内容都对得上。这十处小摩擦（重命名不预先选中旧名、章名留空按回车没有提示、点正文上方的章标题不能改名、一次只移一格、重开后不回到上次写到的位置、手打的全角空格与首行缩进叠加等）没有找到对应的任务单，被测版本之后的提交也没有涉及。同一块地方的已关闭任务单只定了相邻的事：第一章的“上移”变灰（#2354）、章名必填且新章打开后光标在章首（#1991）、段落首行“空两格/顶格”（#2365）、空章不放提示文字（#2314 的范围外）；开着的 #2596 讲的是目录操作的撤销显示得慢，不是这里的现象。导出后的提示、换书两步、删章后的提示没有用各自的词单独检索。这是按标题和正文做的检索，不是证明。

检索的限度：没有检索合并请求的正文；导出后的提示、换书、删章后的提示没有用各自的词检索

- #2322（issue，已关闭）Put the Top of the Manuscript Tree in One Row —— Checked: gave the Chapter and Volume menus the common menu style of the UI standards; neither the body nor the Resolution discusses one step for each move, a drag, or a rename field with the old name selected.
- #2354（issue，已关闭）Give the Focus at the Open of a Chapter by One Rule and Keep the Rows of the Paragraph Menu —— Checked: states that the tree menu shows a disabled 上移 for the first Chapter (the general rule: a row with no effect stays and is disabled), and gives one rule for the focus at the open of a Chapter; it says nothing about a return to the last writing place.
- #1991（issue，已关闭）SF-09: Open a New Chapter and Offer Create Below on Each Chapter —— Checked: decides that a title stays necessary (the database rule) and that a new Chapter opens with the caret at its start; it gives no sentence for an Enter with an empty title.
- #2365（issue，已关闭）Set the First Line of a Paragraph in the Editor and the Default in the Settings —— Checked: the first line 首行空两格 or 顶格 of a paragraph is designed (Backspace and Tab at the start change it); the body has no rule for full-width spaces that the author types before an indented first line.
- #2594（issue，已关闭）The heading above the manuscript keeps the earlier name after a Chapter rename —— Checked: closed 2026-12-24, before the tested commit: the heading above the manuscript follows a rename; a rename by a click on that heading is not discussed.
- #2314（issue，已关闭）Deliver the UI Standards and the Surfaces That Need No New Contract —— Checked: its out-of-scope list has "A hint in an empty Chapter", which is the empty new Chapter with no placeholder text.
- #2596（issue，未关闭）The undo of a tree command does not show at the press —— Checked: same area, different behaviour: the undo of a rename, move, create, or delete of the tree shows only when the Server answers; it is not about a notice after the delete of a Chapter.

检索过的范围：checker: each of the 7 cited issues opened with gh api (state, title, body; comments of #2322 and #1991)；checker: body of #2365 grepped for full-width|全角|U+3000 (0 hits)；checker: search/issues is:issue "last place" OR "where the author stopped" OR "scroll place" (15 hits, none about the place of the author at a reopen of the Project)；checker: compare b0cbd8b...main: 11 commits of PR #2616, no file of the tree menu or of the rename field；first reader: open issues and PRs (list API), titles of all 2,619 issues and PRs (grep rename|重命名|heading above|Chapter title|empty title|blank|reopen|last place|caret at|scroll place|focus at the open|first line|首行|indent|full-width|全角|drag|reorder|上移|下移), the 300 most recently updated, search/issues is:issue drag Chapter (1 hit) and 未确认 (21 hits), docs/design/ui-standards.md lines 128-130；limit: the export, the Project switch, and the notice after a delete were not searched by their own terms; the body text of pull requests was not searched

### F-27 · 按 Ctrl+A 全选后粘贴、按字母键、回车、剪切都没有反应，也没有提示

**只找到相关但不同的记录**。没有找到描述这个现象的任务单。产品团队知道并修过“全选后退格删不掉字”，但那次只改了退格和删除键，并写明回车、粘贴、剪切保持原来的处理。

核对记录：核对结果：结论不变。四个引用都打开核对过，编号、状态、标题和所说内容都对：仓库知道“全选后退格删不掉字”（#2015、#1914），并在被测版本之前用合并请求 #2017 修好，但那次只改了退格和 Delete，合并请求的正文原话写明回车、粘贴、剪切保持原来的处理；合并请求 #2361 里“全选后粘贴、剪切、回车被拒绝”只针对段落上有未处理候选修改的情况，并且会显示提示，与本条不同。另做了一次不同关键词的搜索（AllSelection / select-all / selects all 加 Enter、letter），结果里的 #2359 只提到“全选后带修饰键的删除键”，也不是本条。没有找到描述“Ctrl+A 全选后粘贴、按字母键、回车、剪切没有反应”的任务单。被测版本之后 main 上的 11 个提交没有改这部分。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有重做第一位检索者对全部正文的本地检索

- #2015（issue，已关闭）Backspace After Select-All in the Editor Removes No Text —— Same cause area (the whole-document selection of Cmd+A, handled in manuscript-tiptap-adapter.ts), but it reports only Backspace after Cmd+A; a paste, a letter, Enter and a cut after a select-all are not in it.
- #1914（issue，已关闭）Move the Block That Has the Caret After the First Click, and Clear a Select-All With Backspace —— The fix ticket of #2015: item 3 asks only for Backspace (or Delete) after Cmd+A, and item 4 says that no other key, edit or save behaviour changes.
- #2017（pull_request，已合并）Move the block that has the caret after the first click, and clear a select-all with Backspace —— Added the AllSelection branch (deleteSelectAll) for Backspace and Delete only; its body says "Enter, paste, cut, and Backspace or Delete on each other selection keep their earlier rule", which is the gap that F-27 shows.
- #2361（pull_request，已合并）Refuse each input in a paragraph with an open candidate (#2358) —— Row 3 of its case table refuses Cmd+A then a paste, a cut, Enter or Backspace on purpose, but only when a paragraph has an open candidate (ADR 0125) and with the sentence 请先接受或拒绝。; F-27 has no candidate and no sentence.

检索过的范围：gh api issues/<N> for each cited number: #2015, #1914, PR #2017, PR #2361 (state, title, body read)；search API: is:issue AllSelection OR "select-all" OR "selects all" Enter letter (11 results; bodies of #2344, #2595, #2351, #2567, #2359 scanned for select-all | ⌘A | AllSelection; only #2359 names ⌘A, for a delete key with a modifier beside a candidate)；gh api issues?state=open: 31 items; bodies of #2619 to #2625, #2601, #2572, #2569, #2562 scanned for select-all | ⌘A | Ctrl+A | AllSelection (no result)；gh api compare b0cbd8b...main: 11 commits, 36 files; manuscript-tiptap-adapter.ts not changed；local lists issues-1.tsv to issues-3.tsv: titles with select | paste | input | key；not repeated: the first reader's local regex over the bodies of all 2,619 issues and PRs

### F-28 · 从 Word、网页或本产品里复制多段文字后按 Ctrl+V，什么都贴不进去，也没有提示

**只找到相关但不同的记录**。没有找到描述这个现象的任务单。相近的两张任务单只管纯文字粘贴，都已在被测版本之前修好。被测版本之后的改动也没有涉及正文粘贴。

核对记录：核对结果：结论不变（只有相关任务单，没有同一问题的任务单）。四个引用都打开核对过，编号、状态、标题和所说内容都对。#2382、#2385 只管纯文字粘贴，且都在被测版本之前修好；合并请求 #469 只写了“粘贴取纯文字”的意图；#1984 是同一类安全策略拦截第三方库的先例，但在写作助手的回答显示里，不在正文粘贴。另做了两次不同关键词的搜索（“Trusted Types 加 paste”、“clipboard html / rich text / Word / text/html”），没有找到描述“剪贴板带格式的多段内容按 Ctrl+V 贴不进正文”的任务单。被测版本之后 main 上只有合并请求 #2616 的 11 个提交（含合并提交），改动的 36 个文件里没有正文粘贴处理和服务端页面安全策略；其中只有一个长粘贴测试文件被改，不是产品代码。另外几条新的未关闭记录 #2619–#2625 也与此无关。以上是按标题和正文做的文字检索，不是证明。

检索的限度：按标题和正文做的文字检索；核对者没有重做第一位检索者对全部正文的本地检索

- #2382（issue，已关闭）Make the New Paragraphs of a Paste That Starts With a Line Break at the End of a Paragraph —— Same area (a paste that does nothing), but it is a paste of plain text that starts with a line break at the end of a paragraph; PR #2383 (merged 2026-12-18, before the tested commit) repaired it. The body does not name clipboard HTML or Trusted Types.
- #2385（issue，已关闭）Take a Paste of More Lines Than One Unit of an Author Edit Can Have —— Same area (a paste of many paragraphs), but the cause there is the limit of 240 primitives of one Author Edit for a plain-text paste; PR #2388 (merged 2026-12-18, before the tested commit) repaired it.
- #469（pull_request，已合并）S2-INPUT: Edit Chinese and English Text Across Visible Blocks —— Records the intent that paste, cut and external-text drop use text/plain; it does not say that a clipboard that also has text/html must fail.
- #1984（issue，已关闭）SF-02: Show the Markdown of an Answer of the Assistant —— Same root family: a third-party library writes innerHTML and the Trusted Types policy of ADR 0016 refuses that (item 5 of the body). It is about the answer renderer of the assistant, not about a paste in the manuscript editor.

检索过的范围：gh api issues/<N> for each cited number: #2382, #2385, PR #469, #1984, PR #2383, PR #2388 (state, title, body read)；gh api compare b0cbd8b...main: status ahead, 11 commits (10 commits and the merge 3280d9cfe of PR #2616), 36 files; manuscript-tiptap-adapter.ts and crates/storyos-server/src/web_host.rs are not in the list；gh api issues?state=open: 31 items at the time of the check (the first reader saw 30; #2620 to #2625 are new on 2026-12-25); bodies of #2619 to #2625, #2617, #2601, #2572, #2569, #2562 scanned for paste | clipboard | trusted | text/html；search API: is:issue "Trusted Types" paste (1 result: #864, not about paste)；search API: is:issue clipboard html OR "rich text" OR Word OR "text/html" paste (12 results; #2385, #2358, #261, #241 and the others read by title or body, none describes a paste with clipboard HTML)；git -C /home/user/StoryOS grep at b0cbd8b: the CSP constant in crates/storyos-server/src/web_host.rs；local lists issues-1.tsv to issues-3.tsv: titles with paste | clipboard | trusted | html；not repeated: the first reader's local regex over the bodies of all 2,619 issues and PRs
