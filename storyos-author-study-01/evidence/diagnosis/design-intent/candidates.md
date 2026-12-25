# 设计意图与原因核对：助手候选文字、结构操作与限制

被测版本：`b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`（读源码目录里的分支引用文件得到，与 `save-pipeline.md` 写的版本一致）。
方法：只读 `/home/user/StoryOS` 的文档和源码；只读本研究的 `sessions/*/net.jsonl`、`events.jsonl` 来对照两条现象（第 8b、10 条）。没有改仓库、没有构建或测试、没有执行 git 命令、没有做新实验。
“把握”一栏只针对“最可能原因”：**高**＝代码或记录原文直接写明；**中**＝机制在代码里看得到，但“本次确实走了这条路”是推断；**低**＝猜测。

## 总表：观察 → 是否有意 → 记录 → 最可能原因 → 把握

| # | 观察 | 是否有意 | 记录 | 最可能原因 | 把握 |
|---|---|---|---|---|---|
| 1a | 候选文字只能逐段接受或拒绝；10 段要点 10 次接受 | 有记录的有意设计 | `docs/design/ui-standards.md`「Proposal」；`docs/glossary/proposal-and-acceptance.md`「Proposal Operation」；ADR 0071 | 助手一次改稿里每改一段就生成一个可独立决定的“操作”，每个操作一张卡；界面规范写明“没有针对整组的控件”；只有“原子”改稿才会一次决定全部，而普通改稿从不是原子的 | 高 |
| 1b | 与原句一字不差的段也各占一张候选卡 | 很可能是缺陷 | 没有记录说这是有意的；工具说明写的是“每个**被改动**的段一项” | 模型把没改的段也放进了改动列表；服务端校验不比较候选文字和原文是否相同，照样为它开一个操作 | 中（“不比较”是高；“模型确实交了没改的段”是推断） |
| 2 | 候选待确认时该段不能手改，输入被丢弃并提示“请先接受或拒绝。” | 有记录的有意设计 | ADR 0125；`ui-standards.md`「Proposal」 | 编辑器在改动正文之前，用一个函数判断输入是否碰到有待确认候选的段，碰到就整次拒绝、不发请求、在卡片上显示这句话 | 高 |
| 3 | “试写一段看看”有时只在对话里，有时直接成为正文候选；重开后说“接着写”直接放 500–600 字候选 | 有记录的有意设计（与一份早期基础文档有出入） | ADR 0091「Considered options」；`wire.rs` 的助手指令；`plain-language-discovery-writing-assistance-semantics.md` §4.1 | 给文字还是给候选由模型自己决定，系统不规定；指令里没有“含糊时先问作者”这条；重开后是一段新对话，模型只看到“接着写”和当前章 | 中 |
| 4 | 助手说“已经把这一场换成了版本一”，正文里其实还是待接受的候选 | 很可能是缺陷（系统有意不改模型的话，但没有任何防护） | ADR 0111「Considered options」；ADR 0142；`GOAL.md` | 助手指令要求改稿后“用一两句话说你**改了**什么”；系统不检查也不修改这段回答 | 中 |
| 5 | 章菜单和卷菜单里没有把一章移到另一卷的入口 | 代码明显有意如此，但没有找到专门的记录 | `ui-standards.md`「Manuscript tree」只列出菜单的几行；基线文档 S2-REQ-003 | “修改章”命令只有标题和卷内次序两个字段，没有“所属卷”；菜单只有重命名、上移、下移、删除 | 高 |
| 6a | 搜索稿件没有替换 | 有记录的有意设计（术语表的说法偏旧） | 基线文档 S2-REQ-006；`ui-standards.md`「Manuscript tree」 | 搜索组件里只有搜索框和结果列表；“替换一处”的做法是点开结果后编辑器选中该处，作者直接打字覆盖；批量替换被记录为不做 | 高 |
| 6b | 改完正文后搜索结果列表不更新 | 代码明显有意如此，但没有找到记录 | 没有找到；`ui-standards.md` 只写“结果保留” | 搜索只在搜索框文字变化时才重新发起；编辑正文不会触发；对同一关键词按回车是“打开结果”而不是“重搜” | 高 |
| 7 | 没有版本历史 / 回收站入口 | 代码明显有意如此，但没有找到记录 | `ui-standards.md` 列出的界面里没有；相关的替代手段见 ADR 0155、ADR 0030、ADR 0120 | 界面里没有这两个入口的任何代码；删章靠 ⌘Z 撤销找回；删除作品是一次性清除全部数据 | 高（“没有入口”）；意图为推断 |
| 8a | 除正文输入和撤销外，每个作品每分钟约 10 次命令的限制 | 有记录的有意设计 | ADR 0038；协议文档 §5.2 | 服务端按命令种类分两个额度：正文输入和撤销每分钟 120 次，其余所有命令共用每分钟 10 次 | 高 |
| 8b | 超出限制后的界面表现 | 部分有意、部分很可能是缺陷 | 界面规范里没有写超限时的句子；代码注释引用工单 #1679、#1689 | 三种做法并存：切换章节和接受/拒绝会显示“操作有些频繁…”并自动等待；删除、导出静默等待；**创建、重命名、上移/下移没有等待，立刻重试一次又失败，显示“…未确认…请重试”** | 高（代码＋本研究 R12 的网络记录） |
| 9 | 章节上移后标题里的“第几章”不跟着变 | 代码明显有意如此，但没有找到专门的记录 | ADR 0156；ADR 0018 | 章号不是系统生成的：新作品第一章的标题就是字面的“第一章”，之后每章的标题都是作者自己输入的文字；上移只改次序、原样带回标题 | 高 |
| 10 | 删除章节后页面又请求一次刚删掉的章，得到 404 | 代码明显有意如此（注释写明），但不在 ADR 里 | 只有代码注释（`boot.ts`） | 命令成功后页面重新打开作品时，为了快，同时发四个读取，其中一个是“页面当前这一章”——也就是刚删掉的那一章；随后作品读取指明了新的当前章，这个 404 被丢弃 | 高（代码＋D03、D-seq-explore 的网络记录） |

## 等待协调者处理的事项：4 项

1. 第 1b、4 条的原因里“模型确实这么做了”是推断：本文没有看到那几次助手任务的请求和工具调用原文。要定为“高”，需要对照当次任务的工具调用记录。
2. 第 3 条有两份记录互相有出入（见下文 3-记录）：早期基础文档说“含糊时先问一句”，后来的 ADR 0091 说“由模型决定”，当前指令里没有“先问”这句。需要决定按哪份记录来判定。
3. 第 8b 条里“创建、重命名、上移/下移在超限时显示‘未确认’”与同类命令的做法不一致，且这句话不准确（请求根本没有发出去）。需要决定是否作为独立发现上报。
4. 第 1a 条与第 8a 条会叠加：一场 10 段的改稿要点 10 次接受，每次接受都占“其余命令每分钟 10 次”的额度，所以连续点完后，接下来的切章、发消息、再接受都要等到下一分钟。这是由代码推出的，本研究里没有找到“操作有些频繁，稍等片刻会自动继续。”出现的记录，需要一次实测确认。

## 术语（每条一行）

- **候选文字（Proposal / candidate）**：助手提出、尚未成为正文的改动；作者接受后才写进正文。
- **操作（Proposal Operation）**：一次改稿里针对**一个段落**的一处改动；可以单独接受或拒绝。
- **原子改稿（bundle policy `atomic`）**：一次决定作用于这次改稿的所有段；只在“助手把一条已有候选连同相邻段一起扩写”时出现（ADR 0071）。
- **段（Block）**：正文的一个段落或小标题，是系统里最小的可改单位。
- **一次性口令（Command Challenge）**：每条命令发出前客户端先向服务端要的凭证；频率限制就限在“发口令”这一步。
- **额度类别（Challenge Rate Class）**：服务端按命令种类分的两个限流额度：`author_edit`（正文输入、撤销）和 `shared`（其余所有命令）。
- **助手指令（Host instructions）**：系统在每次请求里交给模型的固定说明文字。
- **`propose_edit` / `finish`**：模型用来“提出改稿”和“结束并给出最终回答”的两个内部工具。
- **ADR**：仓库 `docs/adr/` 下的决策记录，写明一项决定及其理由。
- **界面规范**：`docs/design/ui-standards.md`，规定每个界面的样子和文案；新增部件需要作者决定。
- **基线文档**：`docs/foundation/ai-independent-editor-first-release-baseline-and-handoff-criteria.md`，列出各阶段必须具备的能力（S2-REQ-… 是其中的编号）。

---

## 逐条说明

### 1a 候选文字只能逐段接受或拒绝

**记录原句**

- `docs/design/ui-standards.md`「Proposal」（第 148 行）：
  > A candidate has no visible label. There is no diff view, no persistent tracked change, and **no control for the whole set**. On an `atomic` Proposal, the action of one part applies to all of its parts (ADR 0071).
- 同节（第 140 行）：
  > A candidate shows directly after the paragraph that it changes, on `--fill` with a thin vertical line, and 接受 and 拒绝 are below it. Each candidate is editable in its place before the decision.
- `docs/glossary/proposal-and-acceptance.md`「Proposal Operation」：
  > A stable, independently resolvable domain change within a Proposal
- `docs/adr/0071-…`：只有“扩写已有候选”时改稿才变成 `atomic`：
  > StoryOS then adds those blocks to that Proposal, which gets the bundle policy `atomic`. The author examines one continuous passage as one change

**代码位置**

- `crates/storyos-adapter-postgres/src/open_block_proposal.rs:291–328`：对改稿里的每个目标段各写入一行 `proposal_operations`（一段一个操作）。
- 同文件 `:220–225`：新开的改稿，`bundle_policy` 只有在作者消息里含英文 `as a bundle` 时才是 `atomic`，否则是 `none`。中文作者的消息不会含这句话，所以普通改稿都不是原子的。
- `apps/web/src/block-proposal-display.tsx:939–946`：每个操作生成一张卡；`atomicBundle: proposal.bundle_policy === "atomic"`。
- `apps/web/src/block-proposal-decoration.ts:361–372`：每张卡只有 接受 和 拒绝（以及特定故障状态下的 撤回、复制）；没有“全部接受”。全仓库前端源码里搜不到“全部接受 / 接受全部”。

**补充**

- 候选文字在决定前可以就地修改（上面第 140 行），这是“只想要其中一部分”时记录里给出的办法。
- 「重新生成」会让这一轮的全部未决候选一起离开正文（`ui-standards.md` 第 166 行），这是目前唯一能一次清掉整组候选的动作。

### 1b 与原句一字不差的段也各占一块

**记录**

- 没有找到说“未改动的段也应出现候选卡”的记录。
- 工具参数说明（`crates/storyos-core/src/propose_edit.rs:100`）：`"One item for each changed block."`——契约本意是只列被改动的段。
- 助手指令（`crates/storyos-adapter-volcengine-responses/src/wire.rs:86–88`）：
  > A change replaces all of a block: keep the text outside the references unchanged unless the author request says otherwise.

**代码位置与机制**

- `crates/storyos-core/src/prose_change_locations.rs:59–118`（`prose_change_refusal`）：校验只拒绝空列表、重复段、未读过的段、空说明、超长文字等；**没有“候选文字与该段现有文字相同”这一项**。
- `crates/storyos-adapter-postgres/src/open_block_proposal.rs:66–74`：只把“回复里没有提到的段”排除（注释：`A target block that the reply does not change keeps its text.`）；提到了但文字相同的段照常开操作。
- 所以只要模型把一场 10 段全部列进改动（其中几段原样照抄），就会得到 10 张卡。

**把握说明**：服务端不做相同文字过滤是代码直接可见（高）。“这一次是模型把没改的段也交了上来”没有对照当次工具调用原文，是推断（中）。

### 2 候选待确认时该段不能手改，提示“请先接受或拒绝。”

**记录原句**

- `docs/adr/0125-refuse-each-input-in-a-paragraph-with-an-open-candidate.md`：
  > The author chose rule A on 2026-12-18: a paragraph with an open candidate takes no input. … A refused input sends no request, and the card shows 请先接受或拒绝。
  
  背景也在同一份记录里：之前这种输入会被服务端拒绝，页面进入“需要处理”并丢字（#2351）。被否决的另外两条路是“服务端收下输入、候选留在旧文字上”（接受时会覆盖作者新写的字）和“收下输入并撤回候选”（误按一个键就丢掉一条候选）。
- `docs/design/ui-standards.md`「Proposal」（第 142 行）：
  > A paragraph or small heading with an open candidate takes no input (ADR 0125): a letter, Enter, Backspace, Delete, … changes nothing, moves no selection, writes no clipboard, and sends nothing. The card then shows 请先接受或拒绝。 … The candidate text takes input as before.

**代码位置**

- `apps/web/src/candidate-input-rule.ts:47`（`refusedBlocks`）：统一判断一次输入是否碰到有未决候选的段。
- `apps/web/src/block-proposal-decoration.ts:58`：`CANDIDATE_INPUT_REFUSED = "请先接受或拒绝。"`；`:382–383` 把这句话画在卡片的按钮行末尾。
- `apps/web/src/manuscript-editor.tsx:996`：把被拒绝的卡片标上这句话。

**补充**：ADR 0125「Consequences」写明选区只要碰到这样的段（含边缘），整次输入都被拒绝，全选之后打字也一样。

### 3 “试写一段看看”有时只在对话里，有时直接成为候选

**记录原句**

- `docs/adr/0091-…`「Considered options」：
  > One result kind for each Run, a Proposal first. Rejected by the author on 2026-11-13: **the model decides what a Run gives**, and the panel shows each result of the Run in its order.
- 助手指令 `crates/storyos-adapter-volcengine-responses/src/wire.rs:86–87`：
  > Use the author request to decide if you change the referenced text with propose_edit or only use it.
- 有出入的一份早期基础文档 `docs/foundation/plain-language-discovery-writing-assistance-semantics.md` §4.1：
  > If the words plausibly mean either “discuss a possible change” or “prepare the change,” the Agent asks one smallest useful question before creating a Proposal. It does not choose the higher-authority interpretation.
  
  当前助手指令（`wire.rs:13–90`）里没有这条“含糊时先问”的话。
- 续写为什么是“挂在一段下面的一大块候选”：`docs/adr/0106-…`：
  > The model tool `propose_edit` gives the complete new text of one block, so an accepted continuation of more than one paragraph became one block with line feeds … At the Acceptance the Server splits the candidate text at its line feeds
  
  同一记录否决了“插入式改动”：`A model tool form with several paragraphs or an insert change. Not selected`。

**最可能原因**

- 给对话文字还是给候选，由模型按当次消息自己判断，系统不做规定，所以同一句话两次结果可以不同。
- 重开作品后助手面板是一段新的空对话（`apps/web/src/assistant-request-record.ts:568`，当前对话记在浏览器按标签页保存的存储里；`save-pipeline.md` 第 9 条已核对）。模型看不到之前“只在对话里试写”的来回，只看到“接着写”和当前章的全文与可改段落列表（`wire.rs:718` 的 `Target blocks`），于是直接提出候选。
- 续写没有“插入”这种操作，只能作为某一段的候选，文字里的换行在接受时拆成多段。

**把握**：中。记录和指令原文是确定的；“模型为什么这次选了候选”没有看当次请求原文，是推断。

### 4 助手说“已经把这一场换成了版本一”，正文里还只是候选

**记录原句**

- `GOAL.md`：
  > 任何由 Agent、Tool、MCP App 或其他扩展产生的创作改动，都必须先成为可检查、可修改、可拒绝的 Proposal；只有作者明确接受后，才能改变小说项目的权威状态。
- `docs/adr/0111-…`「Considered options」：
  > The Host checks or cuts a long answer after a suggestion. Rejected by the author: … **the Host does not change the text of the model.**
- `docs/adr/0142-…`「Considered options」：
  > Find internal names in the text and remove them in the Host. Rejected: the Host does not change the text of the model (ADR 0111).

**代码位置与机制**

- 助手指令 `wire.rs:50–53`：
  > When StoryOS accepted a propose_edit call for this author request, the answer is short: say in one or two sentences **what you changed** and why. Do not repeat the candidate text, because the author sees that text in the suggestion.
  
  这句话让模型用“我改了什么”的口吻收尾；同一指令开头（`wire.rs:14–15`）虽然写了 `you only suggest, and the author decides`，但收尾句没有要求说明“这还只是建议、等你决定”。
- 工具返回给模型的话（`crates/storyos-core/src/propose_edit.rs:19–20`）是准确的：`StoryOS opened the Proposal of this change, and the Proposal waits for the decision of the author.`
- 界面自己加的一句（`apps/web/src/assistant-run-outcome.ts:77`）也是准确的：`这次修改涉及 N 个章节、M 处文字，具体建议在下方。`
- 所以：系统自己的话都说“建议”，说“已经换成了”的是模型的回答，而系统按记录不检查、不修改模型的回答。

**判定**：回答与正文的实际状态不符，也与 `GOAL.md` 的意图不符；“系统不改模型的话”是有记录的决定，但没有任何记录说这种说法可以接受。归为“很可能是缺陷”。
**把握**：中。指令原文确定；“是这句指令造成了这种措辞”是推断，没有做对照实验。

### 5 没有把一章移到另一卷的入口

**记录原句**

- `docs/design/ui-standards.md`「Manuscript tree」（第 123 行）列出目录菜单的全部行：
  > 在上方创建章 and 在下方创建章 …, 创建章 …, 创建卷 …, 重命名 a pen, 上移 and 下移 arrows, a delete a bin
  
  其中没有“移到另一卷”。`AGENTS.md` 规定界面新增部件“needs a decision of the author”。
- 基线文档 S2-REQ-003：
  > Create, rename, reorder, remove, and navigate volumes and chapters without losing pending editor work.
- 没有找到明确写“不做跨卷移动”或“计划做”的记录。术语表「Manuscript Structure Transition」把 `parentage`（所属卷）列为可变化的结构事实之一，说明领域模型留了位置，但没有对应命令。

**代码位置**

- `crates/storyos-contracts/src/release1_update_chapter.rs:42–49`：`UpdateChapterInput` 只有 `title`、`order`、`expected_tree_revision`，没有卷字段。
- `crates/storyos-core/src/update_chapter.rs:13–22`：次序在 `chapter_count`（本卷章数）范围内变化。
- `apps/web/src/tree-item-actions.tsx:151–160`：菜单只有 重命名、上移、下移（外加创建行和删除行）；上移在本卷第一位时禁用（`currentOrder <= 1`），下移在本卷最后一位时禁用，所以也不能靠连续上移/下移跨卷。

**把握**：高。

### 6a 搜索稿件没有替换

**记录原句**

- 基线文档 S2-REQ-006：
  > Search the full manuscript with bounded results and directly replace one visible match. A broader, multi-match, or cross-location change reaches the existing Core classification and returns the approved typed refusal with zero direct authority effect. Stage 2 does not add the full Proposal experience or a second direct-write path.
  
  也就是说：记录里要求的是“直接替换**一处**看得见的结果”，批量替换被明确排除在直接写入之外。
- `docs/design/ui-standards.md`「Manuscript tree」（第 122 行）描述的搜索只有搜索框和结果，没有替换框：
  > Enter and a click open a match of the text in the field, and the matches stay. The editor selects the match by the rule of the focus at the open of a Chapter
- 偏旧的说法：`docs/glossary/editor-and-author-commands.md:19` 仍写 `navigate, search and replace`。

**代码位置**

- `apps/web/src/manuscript-search.tsx:201–239`：搜索区只有一个输入框和关闭按钮；`:241–271` 是结果列表。全文件没有替换相关的代码。
- `apps/web/src/manuscript-editor.tsx:741–745`：点开一处结果后，编辑器选中这段文字——作者此时打字就覆盖它，这是“替换一处”的实际做法。

**把握**：高。

### 6b 改完正文后搜索结果列表不更新

**记录**：没有找到写明“应刷新”或“不刷新”的记录。界面规范只写了 `the matches stay`（点开一处后列表保留）。

**代码位置与机制**

- `apps/web/src/manuscript-search.tsx:111–139`：搜索请求由 `run()` 发出，平时只经 `schedule()` 触发；`schedule()` 只在搜索框文字变化（`:208–211`）和输入法上屏结束（`:214`）时调用。组件没有订阅正文变化。
- `:227–236`：对同一关键词按回车，如果已有结果，就是“打开高亮的结果”，不会重搜；只有在 200 毫秒等待期内、或上次搜索失败时，回车才重新搜索。
- 代码预料到列表会过时：`apps/web/src/manuscript-editor.tsx:728–739` 在点开结果时比对该处文字，若已不是关键词，就只把光标放到该段开头、不选中任何文字（注释：`The Block of the place gets the landing mark, also when its text changed.`）。

**作者现在能用的刷新办法（由代码推出）**：改一下搜索框里的字（例如删一个字再补上），或关掉搜索再打开。
**把握**：高。

### 7 没有版本历史 / 回收站入口

**记录**

- `docs/design/ui-standards.md` 列出的界面（目录、正文、候选、助手、设置卡、导出、主页）里没有版本历史或回收站。目录底部只写：`The bottom has the settings symbol and 导出稿件.`
- 没有找到“计划做版本历史/回收站”的记录，`Todos.md` 里也没有。
- 记录里现有的找回手段：
  - 删章、删卷后按 ⌘Z 撤销：`docs/adr/0155-…`（`The author deleted the only Chapter of a Project, and ⌘Z could not bring it back … Now the same command can come with no Editor Session`）和 `docs/adr/0030-…`（撤销按原来的身份恢复结构）。
  - 本机未保存文字：界面规范里的「本地恢复内容」。
  - 作品：可归档、可恢复；删除是永久的——`docs/adr/0120-…`：`A delete is one transaction in which the owner function … removes each row of the Project Scope`，并写明否决了保留墓碑记录的旧方案，理由是 `one author with a few Projects needs no Deletion Settlement, Tombstone, or kept evidence`。同一记录提到个人实例的每日备份最多保留 14 天，这是运维层面的，不是界面入口。
  - 被助手删掉的段：`docs/adr/0116-…` 承认在正文又有变化之后，`the removed text stays only in the earlier Authoritative Revision`——服务端留着旧版本，但作者没有界面可以看。

**代码位置**：`apps/web/src` 下搜不到“版本历史 / 历史版本 / 回收站”；与“历史”相关的只有助手的历史对话列表（`project-conversation-list.tsx`）。

**把握**：“界面里没有入口”高；“这是有意不做”是从界面规范的穷举和 ADR 0120 的理由推出来的，没有一句话直接这么写。

### 8a 每个作品每分钟约 10 次的命令限制

**记录原句**

- `docs/adr/0038-separate-author-edit-challenge-admission-from-shared-command-admission.md`：
  > One Command Challenge budget of 10 for each minute served each project command, so normal writing stopped after a few sentences and the 11th Author Undo in one minute made the editor read-only. … `applyAuthorEdit` and `undoLatestAuthorAction` share the `author_edit` class with its own counter and a capacity of 120 for each 60-second window, and **the other project commands stay in the `shared` class**
- 协议文档 `docs/foundation/versioned-command-query-artifact-event-protocol.md` §5.2（约第 375–395 行）：
  > Every other command kind uses `storyos.project-command-challenge-rate.fixed-window.v1` with an inclusive capacity of 10. The key of each counter is the Server-derived `(owner_user_id, project_id, client_session_generation, policy_revision)` tuple. PostgreSQL database time assigns each new logical challenge to one UTC-aligned one-minute half-open window. … an insertion over the capacity … returns `429 rate_limited` with a `Retry-After` delta-seconds value rounded up to the end of that database-time window.

**代码位置**

- `crates/storyos-application/src/challenge_rate_class.rs:18–23, 52–57`：正文输入和撤销 120；其余 10。
- `crates/storyos-adapter-postgres/src/project_command_challenge_issue.rs:284–290`：超过额度返回“限流”，等待时间算到这一整分钟结束。
- `crates/storyos-server/src/lib.rs:961–983`：HTTP 429，带 `Retry-After`。

**要点**

- 是按“整分钟”计（例如 15:02:00–15:03:00），不是滑动的 60 秒；超限后要等到下一个整分钟。
- 额度按“作者 + 作品 + 这次登录会话”计。
- 占用这 10 次的命令包括：切换章节、创建/重命名/移动/删除章和卷、**接受、拒绝候选**、给助手发消息、追加指示、暂停、取消、导出、改作品设置和记忆等（`crates/storyos-contracts/src/command_kind.rs:32–57` 里除 `applyAuthorEdit`、`undoLatestAuthorAction` 之外的全部）。
- 同一条命令原样重试不再占额度（协议文档同段：`An eligible exact retry returns the original challenge and does not consume another unit.`）。

**把握**：高。

### 8b 超出限制后的界面表现

**记录**：`docs/design/ui-standards.md` 里搜不到“操作有些频繁”这类句子，也没有写超限时各界面该怎么表现。只有代码注释引用了工单 #1679、#1689。

**代码位置：三种做法并存**

| 命令 | 超限时的做法 | 作者看到什么 | 位置 |
|---|---|---|---|
| 切换章节 | 按 `Retry-After` 等待后自动重发 | “操作有些频繁，稍等片刻会自动打开这一章。” | `apps/web/src/chapter-navigation.ts:128`；`apps/web/src/stage1-view.tsx:984, 1025`；`apps/web/src/challenge-admission-wait.ts:35–52` |
| 接受、拒绝候选 | 同上，自动重发 | “操作有些频繁，稍等片刻会自动继续。” | `apps/web/src/proposal-decision-status.tsx:16`；`apps/web/src/proposal-decision-flow.ts:71–81` |
| 给助手发消息 | 同上，自动重发 | 没有专门的句子（发送一直处于等待） | `apps/web/src/assistant-request-record.ts:604, 1179` |
| 删除章/卷、导出、无章作品里的撤销 | 等 `Retry-After` 再加 1 秒，然后重试一次 | 没有句子；菜单动作看上去迟迟没反应 | `apps/web/src/owned-command.ts:74–81`；`delete-chapter.ts:40`、`delete-volume.ts:40`、`export-human-readable.ts:38`、`undo-tree-action.ts:33` |
| **创建章/卷、重命名、上移/下移** | **不等待，立刻重试一次，再次被限流后报错** | “创建未确认，标题已保留。请按 Enter 重试。” / “重命名未确认，标题已保留。请按 Enter 重试。” / “移动未确认。请重试。” | `apps/web/src/owned-command.ts:87–108`（没有 `beforeRetry` 时直接重发）；`create-chapter.ts`、`create-volume.ts`、`update-chapter.ts`、`update-volume.ts` 都没有传 `beforeRetry: waitAfterRateLimit`；句子在 `inline-create-chapter.tsx:42`、`tree-item-actions.tsx:113–116` |

**本研究数据的对照**（只读 `sessions/R12/net.jsonl`、`events.jsonl`）

- 15:02:45.129 切章的口令请求得到 429，15:03:00.139 自动重发成功——与“等到下一整分钟”一致；页面显示了“操作有些频繁，稍等片刻会自动打开这一章。”（21 次）。
- 15:06:08.634 和 15:06:08.638 两次口令请求相隔 4 毫秒都得到 429——与“创建/重命名/移动不等待、立刻重试一次”一致；页面显示了“创建未确认，标题已保留。请按 Enter 重试”（16 次）和“移动未确认。请重试。”（1 次）。

**判定**

- “显示‘操作有些频繁’并自动等待”这一类：代码明显有意如此（有工单号），界面规范没有记录。
- “创建、重命名、上移/下移显示‘未确认’”：很可能是缺陷。这几条命令与删除、导出走同一个发送函数，只是没有带上等待这一步；“未确认”的说法也不准确——限流发生在要口令这一步，命令本身没有发出去，结果是确定的“没有执行”。在限流的这一分钟里，作者按提示重试会一直得到同一句话。

**把握**：高（代码＋网络记录相互印证）。

### 9 章节上移后标题里的“第几章”不跟着变

**记录原句**

- `docs/adr/0156-make-the-first-chapter-of-a-new-project-with-the-project.md`：
  > A new Project opened with the first Volume 第一卷 and the first Chapter 第一章. … Create Project takes the optional field `first_chapter` with **the titles** of the first Volume and of its one Chapter.
  
  “第一章”在记录里就是一个标题。
- `docs/adr/0018-…` 和术语表「Canonical Sibling Order」：章的次序是独立于标题的一个数字（`The 1-based rank … of one live Chapter among the live Chapters of its parent Volume`）。
- 没有找到说“标题应自动编号”或“明确不编号”的记录。

**代码位置**

- `apps/web/src/stage1-view.tsx:1928`：新作品时发送 `first_chapter: { volume_title: "第一卷", chapter_title: "第一章" }`，是写死的文字。
- `apps/web/src/inline-create-chapter.tsx:60–64`：之后创建章时，标题框是空的（占位文字“章标题”），标题完全由作者输入。
- `apps/web/src/tree-item-actions.tsx:155–158`：上移/下移调用 `submitUpdate(title, 新次序)`，标题原样带回，只改次序。

**由代码推出的连带影响（未实测）**：系统在别处会自己算“第 N 章”——助手面板里引用段落的标签是 `第 ${index + 1} 章 ${title}`（`apps/web/src/selection-reference.ts:230`），交给模型的章节列表也带按位置算的章号（`wire.rs:179–183`）。如果标题本身写着“第三章”而位置是第 2，标签会显示成“第 2 章 第三章”，模型也会同时看到两个不一致的编号。

**把握**：高。

### 10 删除章节后页面又请求一次刚删掉的章，得到 404

**记录**：ADR 里没有；机制写在代码注释里。

**代码位置与机制**

- `apps/web/src/stage1-view.tsx:1286–1364`（`removeFromTree`、`removeChapter`）：删除章节的命令成功后重新打开作品；重新打开都走 `reopenControlledProject`（`stage1-view.tsx:753, 770`）。
- `apps/web/src/boot.ts:181–210`（`reopenControlledProject`）的注释：
  > The reopen sends four reads at the same time: the Project, the list of Projects, the Chapter `chapterId` (the Current Chapter that the command gave, else **the Current Chapter of the page**), and the Editor Session. The Project read stays the authority: when it names another Chapter, or an empty Project, the open discards the early Chapter read and the early Editor Session read and reads as the first open does.
- 删的是当前打开的这一章时，“页面的当前章”就是刚删掉的那一章，于是这次抢先的读取得到 404；`boot.ts:259–262` 在作品读取指明了另一章之后把它丢弃，再按新的当前章读取。

**本研究数据的对照**（`sessions/D03/net.jsonl` 14:28:50，`sessions/D-seq-explore/net.jsonl` 13:32:19）：`DELETE …/chapters/A` 200 之后约 10 毫秒内，同时出现 `GET /projects/{id}`、`GET /projects`、`GET …/chapters/A` 404、`GET …/editor-sessions/…`，随后是 `GET …/chapters/B` 200。四个读取同时发出，与注释一致。

**判定**：这是为加快重新打开而做的抢先读取，404 被有意丢弃，不影响页面结果；作者界面上没有可见表现。只有在删除的是当前章时才会出现。
**把握**：高。

---

## 顺带看到、不在原清单里的一处

- `crates/storyos-adapter-postgres/src/open_block_proposal.rs:126, 220–225`：一次改稿是否“整组一起决定”、是否“按顺序”，取决于**作者消息里是否含英文 `as a bundle` 或 `in order`**。这是用作者的自然语言当开关，中文消息永远不会触发；如果作者碰巧用英文写了这两个词组，改稿的决定方式会变（整组一起接受/拒绝；一处开不了则整组都不开）。没有找到说明这条规则的记录。只读代码得出，未实测；把握：中。
