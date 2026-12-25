# 设计意图与原因核对：保存、保存状态与离开

被核对的源码：`/home/user/StoryOS`，HEAD `b0cbd8b`。方法：只读源码和仓库内文档（`docs/adr/`、`docs/design/ui-standards.md`、`docs/foundation/`、`docs/glossary/`、`docs/research/`），另外只读了本研究的对照实验记录 `evidence/controls/save-lag/`。没有运行产品、构建或测试，没有改动 StoryOS 仓库。

“是否有意”一栏的五种取值：**有记录的有意设计**（记录里明确这样规定）、**代码有意但无记录**、**记录承认的限制**（记录里写明这是限制或尚未定稿）、**很可能是缺陷**（与记录的意图不符）、**不清楚**。“把握”指对“最可能原因”的把握；所有原因都只来自读代码，没有运行验证。

## 总表

| # | 观察 | 是否有意 | 记录 | 最可能原因（代码位置） | 把握 |
|---|---|---|---|---|---|
| 1 | 写作页正常情况下没有任何“已保存”的可见依据 | 有记录的有意设计 | `docs/design/ui-standards.md` “Manuscript” 第 130 行；`docs/foundation/web-editor-session-synchronization-and-recovery-semantics.md` §5.1 | 状态行对 `saved` 返回空；`saving` 要连续 5 秒没有任何一次保存成功才显示“保存中”，每成功一次计时重来（`apps/web/src/save-state-line.tsx:4,22-33`） | 高 |
| 2 | “更多”菜单只有撤销 / 重做 | 有记录的有意设计 | `docs/design/ui-standards.md` “Proposal” 第 143 行（“It has two rows … Another row needs a decision of the author.”） | 菜单只定义了两行（`apps/web/src/manuscript-more.tsx:18,53`） | 高 |
| 3 | Ctrl+S 无反应 | 代码有意但无记录 | 没有找到提到 ⌘S / Ctrl+S 或“手动保存”的记录；记录里只有“automatic save”（`ui-standards.md` 第 192 行、ADR 0123） | 全部按键表里没有保存键：编辑器按键表 `apps/web/src/manuscript-tiptap-adapter.ts:458-463`、撤销键 `apps/web/src/undo-key.ts:13`；全仓 `apps/web/src` 搜不到对 S 键的处理 | 高（“没有处理代码”是搜索得出的） |
| 4 | 每秒 3–7 字连续输入约 50 秒后 2–10 秒内关闭，换全新浏览器环境打开，末尾 37–96 字不在；等 15 秒以上不丢；同一浏览器重开能补回 | 有记录的有意设计（“未发出的文字只在本机”）；落后幅度来自一份记录里标明“未经真实用户验证的预发布策略” | 同步合同 §5.1（`saving` 的定义）、§9 第 1751 行、§4 第 1347-1353 行；ADR 0122；`docs/glossary/editor-and-author-commands.md` 第 50-51 行 | 两条不同的路径，见下文 4-A（输入间隔小于 250 毫秒：只在换段时才发）和 4-B（间隔大于 250 毫秒：一字一次保存，撞上每分钟 120 次的额度）；关闭时不催发保存；本机日志在 IndexedDB，全新环境没有 | 机制高；两条路径各自对应哪几次实验：中高 |
| 5 | 关闭时没有“离开此页面”确认 | 有记录的有意设计 | 同步合同 §5.3 第 1476-1477 行；ADR 0105 | 离开确认只在“还有输入没写进本机日志”或“有到达章输入”时才触发（`apps/web/src/stage1-view.tsx:1502-1511`） | 高 |
| 6 | 120 次保存后约 19 秒没有保存请求 | 有记录的有意设计（额度和等待方式）；但触发条件超出了记录里写的前提 | ADR 0038；ADR 0065；`docs/foundation/postgresql-project-storage-isolation-and-migration-contract.md` §5.4 第 772-786 行 | 保存类一次性口令每个整分钟最多 120 个（`crates/storyos-application/src/challenge_rate_class.rs:52-56`）；满额返回 429 和“到本分钟结束的秒数”（`crates/storyos-adapter-postgres/src/project_command_challenge_issue.rs:285-289`）；客户端等到那时再发同一组（`apps/web/src/challenge-admission-wait.ts:53-66`） | 机制高；“那次就是 429”中高（对照实验第 12 次正好 120 次保存、最后一次成功在最后一次按键前 19.5 秒，但实验脚本没有记录口令请求的状态码） |
| 7 | 输入极快时出现“等待保存时输入过多，编辑器已停止输入…”，字数旁出现“需要处理”（不能点开） | 有记录的有意设计 | ADR 0046（2026-12-24 增补）；ADR 0065；同步合同 §5.3 第 1472-1475 行；`ui-standards.md` 第 130 行 | 等待写入本机日志或等待保存的输入超过 240 次就停止输入（`apps/web/src/editor-session-writing.ts:462-468,973-978,450-460`）；页面随即只读并把状态设为 `needs_attention`（`apps/web/src/stage1-view.tsx:253-254,1393-1396`）；“需要处理”只是状态行里的一段文字（`stage1-view.tsx:1681-1692`） | 高 |
| 8 | 按提示刷新后，屏幕上已显示的最后 1 至几十个字不见 | 记录承认的限制 | ADR 0046 “Consequences” 两条；提示语本身写了“最后几次输入可能没有保存” | 停止之后的输入在入口处被直接丢掉（`editor-session-writing.ts:971`），触发上限的那一次输入也不入日志（`:464-468`、`:975-978`）；而编辑器要等页面重新渲染后才真正变成只读（`stage1-view.tsx:1394` → `apps/web/src/manuscript-editor.tsx:564`），这段时间里打的字会显示但不会被记录 | 丢弃：高；“显示了但没记录”的时间窗：中 |
| 9 | 保存请求间歇得到 503（服务端 `sql_state 40001`）；多数情况页面自行恢复且无提示 | 记录承认的限制（但与另一份合同里的“应重试”不一致） | ADR 0150 “Consequences” 最后一条；ADR 0058；存储合同 §5.2 第 646-650 行（要求重试） | 每条作者命令都在 SERIALIZABLE 事务里（`crates/storyos-adapter-postgres/src/project_command_transaction.rs:53-56`）；保存没有服务端冲突重试（`crates/storyos-adapter-postgres/src/author_edit/sequence.rs:57-59,205`）；客户端把任何失败都当“结果未知”，改发结果查询（`apps/web/src/author-edit-submission.ts:631-641`）；服务端在结果查询里把已受理的保存补做完（`crates/storyos-adapter-postgres/src/author_edit_outcome.rs:230-233`） | 机制高；40001 在这轮为什么出现（多作者并发）不是我核对的范围 |
| 10 | 有 2 次页面一直显示“保存中”并无限轮询 `author-edit-outcomes`，之后的输入只留在本机 | 很可能是缺陷（客户端的做法逐字符合同步合同，但结果与 ADR 0150、存储合同 §5.2 的意图不符） | 同步合同 §6.1、§6.2（规定只查询、不重发、队列阻塞）；ADR 0150（称“结果查询或原样重试能解决”）；存储合同 §5.2；`docs/design/optimization-criteria.md` 第 11 行 | 保存的第一步（受理步）失败并回滚后，服务端既没有受理记录、口令也没被用掉；结果查询在口令过期前一律回答“仍未知”（`author_edit_outcome.rs:103-107,157-163`），口令有效期 5 分钟（`crates/storyos-adapter-postgres/migrations/0001_release_1_baseline.sql:377`）；客户端只重复查询、不重发（`editor-session-writing.ts:565-570`、`author-edit-submission.ts:595-605`）；同一时间只发一组，后面的输入只能进本机日志 | 中（两端代码路径完整；“那 2 次是受理步失败”是推断） |
| 11 | 上述状态下给写作助手发消息，显示“正在处理…”但没有发出请求 | 有记录的有意设计（新消息等自动保存）；无限等待是第 10 条的连带结果 | `ui-standards.md` “Composer” 第 192 行；ADR 0123 “Consequences”（“A message that waits for the automatic save shows its exchange at the click.”） | 只有保存状态为 `saved` 才能发送，`saving` 时消息被挂起等待（`stage1-view.tsx:1516-1517`、`apps/web/src/assistant-composer.tsx:172,429-433,547-564`） | 高（“保存中不发请求”）；“正在处理…”这行字具体由哪段代码画出没有逐行追 |
| 12 | 一位作者离开前最后一次保存请求返回 503，回来（全新浏览器）后最后一段不在 | 很可能是缺陷（第 9、10 条的机制加上“未发出的文字只在本机”的合并结果；记录没有覆盖这种合并情况） | ADR 0150 最后一条；存储合同 §5.2；同步合同 §9 | 503 表示那次保存当时没有落地；服务端不会自己重做（补做只发生在原浏览器发来结果查询时，`crates/storyos-adapter-postgres/src/author_edit_admission_recovery.rs:29-49` 只被 `author_edit_outcome.rs:232` 调用）；页面在查询完成前关闭，全新浏览器没有本机日志 | 中（不知道那次失败在哪一步，也不知道关闭前查询是否发出） |
| 13 | “本章 N 字”把段落分隔也算作字 | 有记录的有意设计 | `docs/research/chinese-long-form-baseline/WORD-COUNT.md` “Conclusions” 第 2、4 条；代码注释 | 字数 = 各段 Unicode 字符数 + （段数 − 1）（`apps/web/src/chapter-character-count.ts:3-13`；服务端同口径 `crates/storyos-core/src/statistics_profile.rs:57-60`） | 高 |

## 等待协调者决定的事项：4 项

1. 第 6 条：每分钟 120 次的保存额度在记录里的前提是“拼音输入每分钟 75–100 次上屏”。逐字直接输入、每字间隔 250–500 毫秒（每秒 2–4 字）时，每个字是一次保存，每分钟 120–240 次，会超过额度。是否按“额度前提没有覆盖逐字输入”上报，需要决定。真实中文作者多数用输入法，这一点对真人的影响需要用带输入法的实验确认。
2. 第 9、10、12 条：存储合同写的是“序列化失败要整事务重试”，ADR 0150 写的是“结果查询或原样重试能解决”，代码里保存既没有服务端重试、客户端也不重发。这三处记录互相不一致，是否把“记录之间不一致”本身作为一条发现上报，需要决定。
3. 第 10 条的归类取决于看哪份记录：按同步合同是“照章办事”，按另外两份是“与意图不符”。我归为“很可能是缺陷”，理由写在下文；如果协调者认为同步合同优先，应改为“有记录的有意设计”。
4. 第 1 条：界面规范规定不显示“已保存”，这一点没有疑问。但词汇表把“see save state（看到保存状态）”列为第一版能力，同步合同写“never hides which bytes remain local（不隐藏哪些内容还只在本机）”。保存稳定落后时“保存中”永远不出现（每成功一次计时重来），是否把这层张力写进报告，需要决定。

## 术语（每条一行）

- **本机编辑日志（Local Edit Journal）**：浏览器 IndexedDB 里的记录，每次输入先写进这里，再分组发给服务端。
- **提交组**：一次保存请求里装的那一批输入，最多 240 次输入。
- **一次性口令（Command Challenge）**：每次保存前客户端先向服务端要的凭证，有效期 5 分钟，按整分钟限额。
- **受理步 / 落定步**：一次保存在服务端是两个数据库事务，先记下“已接下”（受理），再真正改正文（落定）。
- **结果查询（outcome Query）**：`GET …/author-edit-outcomes`，客户端在保存请求没有得到成功答复时，问服务端“那次保存到底成没成”。
- **40001**：PostgreSQL 的“序列化失败”错误码，数据库让两个同时进行的事务之一失败。
- **同步合同**：`docs/foundation/web-editor-session-synchronization-and-recovery-semantics.md`。
- **存储合同**：`docs/foundation/postgresql-project-storage-isolation-and-migration-contract.md`。

---

## 逐条依据

### 1. 没有“已保存”的可见依据

记录原句：

- `docs/design/ui-standards.md:130`：“The status line below the manuscript has the character count at the right. It shows no 已保存. 保存中 shows only when the state stays `saving` for 5 s with no applied save, also of a candidate. 需要处理, 未保存, 正在打开本章…, 正在撤销…, and the sentence of a failed synchronization show as they occur.”
- 同步合同 §5.1（第 1386-1390 行）：“`saved` has no text, `saving` shows 保存中 only when the state stays `saving` for 5 s with no applied save, and `needs_attention` shows 需要处理. The attribute `data-save-state` of the line always has the state.”

代码：`apps/web/src/save-state-line.tsx:4`（`SLOW_SAVE_MS = 5_000`）、`:22-27`（依赖项里有 `revision` 和 `settlements`，每成功一次保存计时器重置）、`:30-31`（`saved` 返回 `null`；`saving` 未满 5 秒返回 `null`）。保存状态只写在元素属性 `data-save-state` 上（`apps/web/src/stage1-view.tsx:1681-1682`），作者看不见。测试 `apps/web/test/browser-source/save-state-line.integration.test.ts:6,63` 固定了这条规则。

相关但方向相反的记录（见“等待决定”第 4 项）：

- `docs/glossary/editor-and-author-commands.md:19` 把 “see save state” 列为第一版作者可见能力的一部分。
- 同步合同 §5.1 第 1375-1376 行：“It never changes an Authoritative or Proposal Head and never hides which bytes remain local.”

### 2. “更多”菜单只有撤销 / 重做

记录原句（`docs/design/ui-standards.md:143`）：“Its name is 更多. … It has two rows: 撤销 with ⌘Z and an arrow that bends to the left, and 重做 with ⇧⌘Z and an arrow that bends to the right. … Another row needs a decision of the author.”

代码：`apps/web/src/manuscript-more.tsx:18`（注释 “The ⋯ of the manuscript: 撤销 and 重做. Another row needs a decision of the author.”）、`:53`（只有这两行）。

### 3. Ctrl+S 无反应

没有找到记录。在 `docs/design`、`docs/adr`、`docs/glossary`、`GLOSSARY.md`、同步合同、第一版基线文档里搜索 `⌘S`、`Ctrl+S`、`manual save`、`save button`、`explicit save` 都没有结果；只有 “automatic save” 出现在 `ui-standards.md:192` 和 ADR 0123。

代码：编辑器按键表（`apps/web/src/manuscript-tiptap-adapter.ts:458-463`）只有段落上移 / 下移、改小标题，以及把 `Mod-b`、`Mod-i`、`Mod-u` 吃掉；撤销键在 `apps/web/src/undo-key.ts:13`。`apps/web/src` 里没有任何针对 S 键的处理，也没有拦截浏览器默认行为。所以按 Ctrl+S 时产品什么都不做（真实浏览器里会弹出浏览器自己的“保存网页”对话框，自动化环境里看不到）。

### 4. 关闭后换全新浏览器环境，末尾几十字不在；同一浏览器能补回

**设计上“还没发出的文字只在本机”**：

- 同步合同 §5.1 表格：“`saving` | complete intent/command is durably journaled, but settlement or its applicable convergence branch remains pending”。
- 同步合同 §9（第 1751-1754 行）：“The unsent author text stays in the browser: a Local Edit Journal record or group, in-memory text, copyable text, clipboard content, a checkpoint, or a pending projection.”
- 词汇表（`docs/glossary/editor-and-author-commands.md:50-51`）：“The Project Scope-bound IndexedDB record of ordered, unsettled author editor intents for one Editor Session. It preserves reload and crash continuity while remaining a non-authoritative input …”
- ADR 0122：新标签页接管已关闭标签页留在本机日志里的未完成工作（“as a reload of that tab”）。这解释了“同一浏览器里重开能补回”。

**落后几十个字的两条路径**（都来自读代码；对照实验记录与之吻合）：

4-A 输入间隔小于 250 毫秒（例如每字 150 毫秒）：

- 分组规则：相邻两次输入间隔超过 250 毫秒才切组（`apps/web/src/local-edit-journal.ts:55`、`apps/web/src/editor-session-writing.ts:759`）；空闲 250 毫秒才触发发送（`editor-session-writing.ts:805-812`），而每次新输入都会把这个计时器清掉重排（`:789`）。
- 所以不停顿地打字时，空闲触发永远不到；只有“硬边界”（回车拆段、粘贴、输入法上屏等）才立即发送（`:760-762`、`:788`）。
- 同一时间只发一组（`:578-583`）；一组结束后，只有在它飞行期间又出现过边界时才紧接着发下一组，否则回到“等空闲”（`:567-570`）。
- 结果是持续打字时服务端可以落后不止一段。对照实验第 1 次（每字 150 毫秒，不离开）在最后一次按键之后还发了 6 次保存、历时 2.3 秒；第 2 次在按键结束 2 秒后关闭，少 96 字。
- 把握：中。分组和触发条件是逐行读到的；“每换一段新增的组数多于发出的组数”是我按代码推的，没有运行验证。

4-B 输入间隔大于等于 250 毫秒（例如每字 250–330 毫秒）：

- 每个字自成一组、各发一次保存，约 50 秒发满 120 次，撞上第 6 条的额度，之后到本分钟结束前不再发保存；额度恢复后积压的每个字仍是各自一组，按“一组结束 → 等 250 毫秒空闲 → 下一组”的节奏逐个发。
- 对照实验第 12 次（每字 250 毫秒）正好 120 次保存，少 83 字；第 29 次（每字 330 毫秒）按键结束后 10 秒内只发出 9 次保存，少 37 字。
- 把握：中高。

**关闭时不催发保存**：`apps/web/src` 里与离开有关的监听只有 `beforeunload`（`stage1-view.tsx:1509`）；`pagehide` 只用于助手请求和任务监视（`assistant-request-record.ts:1313`、`run-watch.ts:237`），没有 `sendBeacon` 或 `keepalive`。

**落后幅度是否有意**：同步合同 §4（第 1347-1353 行）写明当前的分组窗口和上限是 “conservative prerelease policy, not a permanent or real-user-validated product default”；策略文件 `docs/research/author-edit-batch-prerelease-policy-source.v1.json` 的状态是 `conservative_prerelease`，选定值为空闲 250 毫秒、每组 240 次输入。没有找到讨论“持续打字时服务端落后多少”的记录。`docs/design/optimization-criteria.md:11` 的总原则是 “Under pressure, protect input, save and recovery first.”

### 5. 关闭时没有“离开此页面”确认

记录原句：

- 同步合同 §5.3（第 1476-1477 行）：“While the Journal append of a captured input did not end, the tab asks before it unloads.”
- ADR 0105 “Consequences”：“A crash, a new load, or a closed tab loses the Arrival Input, as it loses the held input of ADR 0046. The author accepted this loss bound.”

代码（`apps/web/src/stage1-view.tsx:1502-1511`）：

```ts
const prompt = (event: BeforeUnloadEvent) => {
  // An append ends without a render, so the listener reads the controller at the event.
  if (!hasArrivalInput && writing?.hasUnjournaledInput() !== true) return;
  event.preventDefault();
  event.returnValue = "";
};
```

也就是说：输入已经写进本机日志、只是还没发到服务端时，按设计不提示。对照实验里 33 次只有 3 次弹出确认，都在输入极快（本机日志还没写完）时，与这条规则一致。

### 6. 120 次保存后约 19 秒没有保存请求

记录原句：

- ADR 0038：“`applyAuthorEdit` and `undoLatestAuthorAction` share the `author_edit` class with its own counter and a capacity of 120 for each 60-second window … The capacity covers fast pinyin input of approximately 75 to 100 composition confirmations in one minute, with a margin for structural edits and Undo”。被否决的方案里有 “No limit for Author Edit. Rejected, because it removes the bound on resource use.”
- 存储合同 §5.4（第 781-786 行）：“PostgreSQL database time selects a UTC-aligned one-minute window. … A full window changes no challenge, idempotency, or counter fact and returns the rounded-up seconds to its database-time window end.”
- ADR 0065：等待期间的输入立刻进本机日志，排在未结的那一组后面，“submits only after the group before it settles”。

代码：`crates/storyos-application/src/challenge_rate_class.rs:52-56`（保存类 120，其他 10）；`crates/storyos-adapter-postgres/src/project_command_challenge_issue.rs:285-289`（满额时算出到窗口结束的秒数）；`crates/storyos-server/src/lib.rs:966-973`（429 加 `Retry-After`）；`apps/web/src/challenge-admission-wait.ts:53-66`（等 `Retry-After` 秒后用同一组重试）；口令请求在保存请求之前（`apps/web/src/author-edit-submission.ts:608`），所以这段时间看不到保存请求。

与前提的差距：ADR 0038 估计的是输入法上屏次数。逐字直接输入且间隔超过 250 毫秒时每字一组（见 4-B），每秒 2 字就是每分钟 120 次。对照实验第 15–17、22 次（每字 500 毫秒）60 秒内 123 次保存，正好贴着额度；因为跨了两个整分钟窗口才没有停。

### 7. “等待保存时输入过多，编辑器已停止输入…”和“需要处理”

记录原句：

- ADR 0046 增补：“**2026-12-24 (#2567):** when a save stops the editor, the input from before the stop goes into the Journal after the stopped group, so a reload does not lose it. Only input for an earlier base, or input that the Journal cannot take, stays in memory.”
- 同步合同 §5.3（第 1472-1475 行）：“The input bound of 240 units and the size trigger count input that is not in the Journal and the records that follow a group. They do not count the group of a submission, from its start to the install of its result, except during a Challenge wait after `429`: then they count the frozen group (ADR 0065).”
- `ui-standards.md:130`：需要处理 “show as they occur”。规范只把它描述成状态行里的文字，没有规定可以点开。

代码：

- 两处上限检查，阈值都是 240（`apps/web/src/author-edit-limit.ts:7`）：排队等待写本机日志的输入超过 240（`editor-session-writing.ts:462-468`）；在等待口令、或已有排在未结组后面的记录时，未提交加未写日志的输入超过 240（`:973-978`）。
- 触发后 `stopInput`（`:450-460`）：取消等待、报 `InputBoundStopError`、不再提交；注释 “Queued input still enters the Journal, so only input after the bound is lost.”
- 页面显示这句话并设为只读、状态 `needs_attention`（`stage1-view.tsx:253-254,1393-1396`）；状态行是一个 `<small>` 里的文字（`:1681-1692`），没有点击处理。
- 测试 `apps/web/test/browser-source/input-bound-challenge-wait.integration.test.ts:210` 的标题就是这条设计：“stops the Challenge wait when the input bound stops input, and recovers the input of the wait after a reload”。

输入极快为什么会到 240：每次输入都要串行写一次本机日志（`durability: "strict"`，`local-edit-journal.ts:1452`），写入速度跟不上输入时排队数就涨过上限。这一点我只读到了串行队列和上限，没有测写入耗时。

### 8. 刷新后屏幕上最后 1 至几十个字不见

记录原句（ADR 0046 “Consequences”）：“A reload loses the input that the controller keeps in memory, as a crash does.” 以及上面 2026-12-24 的增补。提示语本身也写了“最后几次输入可能没有保存。请先复制需要保留的文字，再刷新页面。”

代码：

- `editor-session-writing.ts:971`：`if (inputStopped) return;`，停止之后到达的输入直接返回，不进日志。
- `:464-468`：超过上限的那次操作不入队（`queuedOperations -= 1; stopInput(); return queue;`）；`:975-978` 同理。
- 页面在失败回调里才把编辑器设为只读（`stage1-view.tsx:1394` `setReadOnly(true)` → 渲染后 `manuscript-editor.tsx:564` `editor?.setEditable(editable)`）。在这之前浏览器仍然接受按键，字会出现在屏幕上，但已经不被记录。输入越快，这个时间窗里落进去的字越多，与“1 至几十个字”相符（这一步是推断，把握中）。

### 9. 保存 503（40001），多数自行恢复且无提示

记录原句：

- ADR 0150 “Consequences” 最后一条：“Two commands at the same time can fail one of them with a serialization failure, as before. The outcome Query or the exact retry settles it, with the same rule.”
- ADR 0058：“A serializable stream commit failed with SQLSTATE `40001` … because the predicate locks of serializable snapshot isolation (SSI) on shared pages made a read-write cycle with no shared row.”（说明团队知道这类冲突不需要碰同一行数据就会发生；当时只在助手的流式提交上改了隔离级别。）
- 存储合同 §5.2（第 646-650 行）：“When a cross-row predicate cannot be reduced to a unique/check/exclusion constraint or an explicit locked guard row, that named transaction uses `SERIALIZABLE`. Serialization failures and deadlocks retry the entire transaction from trusted inputs with bounded backoff; a partial retry is forbidden.”
- 同步合同 §6.1：“`ApplyAuthorEdit` attempt `DeliveryUnknown` … call the protected outcome Query first with the stored key and nonce; do not replay the command”。

代码：

- 每条作者命令都以 `BEGIN ISOLATION LEVEL SERIALIZABLE` 开始（`crates/storyos-adapter-postgres/src/project_command_transaction.rs:53-56`）。
- 保存是两步（`crates/storyos-adapter-postgres/src/command_sequence/settle.rs:64-93`）。
- 保存没有冲突重试：`author_edit/sequence.rs:205`（`contention_refusal: None`）、`:57-59`（`sequence_error()` 固定返回 `None`，冲突不会被识别）。带重试的 `settle_project_command_after_contention`（`command_sequence.rs:177-195`）只被暂停、取消、引导助手任务和改、删记忆条目使用，最多 3 次（`agent_run_control.rs:13`）。
- 客户端：`author-edit-submission.ts:631-641` 的 `catch` 不看状态码，一律标成“结果未知”并做结果查询。
- 服务端结果查询遇到“已受理、未落定”时把它补做完（`author_edit_outcome.rs:230-233` → `author_edit_admission_recovery.rs:29-49`）。所以落定步失败的 503 会在下一次查询时自愈。
- 无提示：状态一直是 `saving`，不到 5 秒不显示“保存中”（第 1 条）。

与存储合同的出入：合同要求序列化失败整事务重试，保存这条命令没有重试，而是把失败交给客户端的结果查询。ADR 0150 承认了“会失败”这件事，所以归为“记录承认的限制”。

### 10. 一直“保存中”并无限轮询结果查询，之后的输入只留在本机

代码路径（两端都读到了）：

1. 受理步在 `consume_challenge` 里失败时整个事务回滚（`crates/storyos-adapter-postgres/src/command_sequence/skeleton.rs:56-103`）：口令没有被标成已用，也没有受理记录。服务端返回 503。
2. 客户端转做结果查询。服务端判定 `clean_pre_admission`（口令未用、没有受理记录、没有回执，`author_edit_outcome.rs:103-107`），口令未过期就回答 `StillUnknown { ChallengeIssued }`（`:157-163`），过期后才回答 `Rejected { challenge_expired_unconsumed }`（`:164-167`）。口令有效期 5 分钟（`migrations/0001_release_1_baseline.sql:377`）。
3. 客户端收到“仍未知”后保持 `saving`，下一个空闲周期（250 毫秒）再查同一个标识（`editor-session-writing.ts:565-570`，注释 “Query the same identity again. Do not obtain a new challenge or send a new command.”；`author-edit-submission.ts:595-605`）。所以网络里看到的是每零点几秒一次的 `author-edit-outcomes`。
4. 同一时间只处理一组，这一组不结案后面的都不发；期间的输入按 ADR 0065 进本机日志排队。
5. 5 分钟后这一组被记为“没有受理”（`author-edit-outcome-reconciliation.ts:477-489`），保存状态变成 `needs_attention`（`local-edit-journal.ts:1004-1005,1035-1037`）。之后页面具体给作者什么操作，我没有往下核对。

“无限”在代码里的上限是 5 分钟；如果观察时长不到 5 分钟，看起来就是无限。

记录怎么说：

- 同步合同 §6.1：“outcome Query `StillUnknown { ChallengeIssued }` | exact original challenge remains durable at the returned expiry; no Admission or rejection proof | retain `OutcomeQueryUnresolved`; accept only the same `expires_at`; keep queue, capsule, and payload blocked”。
- 同步合同 §6.2：“outcome Query returns `Rejected { challenge_expired_unconsumed }` | … retain the author payload and never resend automatically”。
- 客户端的做法逐字符合这两行。

为什么仍归为“很可能是缺陷”：

- 同步合同这两行的前提是 `DeliveryUnknown`（请求发出后没有任何答复，不知道服务端收没收到）。这里客户端已经收到了明确的 503 答复，请求已经结束；这时用同一个标识原样重发是安全的（服务端对同一标识的重复请求有专门处理，`command_sequence/settle.rs:74-84`）。
- ADR 0150 的说法是 “The outcome Query or the exact retry settles it”。对受理步失败，结果查询解决不了，而“原样重试”客户端没有实现。
- 存储合同 §5.2 要求序列化失败在服务端整事务重试；如果照做，这种状态不会出现。
- `optimization-criteria.md:11`：“Under pressure, protect input, save and recovery first. … Show what slowed.”

把握：中。代码路径确定；“观察到的那 2 次确实是受理步失败”是从现象（一直轮询、不自愈）反推的，服务端日志不直接记录失败在哪一步。

### 11. 这时给写作助手发消息，“正在处理…”但没有请求

记录原句：

- `ui-standards.md:192`（“Composer”）：“A stop, and a steering input with no Selection Reference, do not wait for the automatic save. … A steering input whose Run ended during the save waits for the save as a new message does, and then goes as the next AgentRun.”
- ADR 0123 “Consequences”：“A message that waits for the automatic save shows its exchange at the click.”

代码：`stage1-view.tsx:1516-1517`（`canSubmit = sendable && saveState === "saved"`；`waitsForSave = sendable && saveState === "saving"`）；`assistant-composer.tsx:429-433`（不能立即发送时 `hold(...)` 挂起）；`:547-564`（保存结束后才真正发送；仍在保存就继续等，第 553 行）。等待本身没有时间上限，所以第 10 条的状态持续多久，这条消息就挂多久。

设计理由在代码注释里（`assistant-composer.tsx:173-174`）：“A new Run, and a steering input with a Selection Reference, need the saved text.”

### 12. 离开前最后一次保存 503，全新浏览器回来后最后一段不在

这是第 9、10 条加上第 4 条“未发出的文字只在本机”的合并结果：

- 503 表示这次保存当时没有落地。受理步失败：服务端什么都没有。落定步失败：服务端只有一条未完成的受理记录。
- 服务端不会自己把它做完。补做的入口只有结果查询（`author_edit_admission_recovery.rs:29` 只被 `author_edit_outcome.rs:232` 调用），而结果查询要带原浏览器里存的口令凭证。
- 页面在结果查询完成之前关闭；全新浏览器没有本机日志和凭证，于是这段文字在服务端不存在，也没有任何地方能找回。在原来的浏览器里重开则会接着查询（同步合同 §10：“call `getApplyAuthorEditOutcome` first with the stored key and nonce”）。

记录没有覆盖“失败后作者换了浏览器”这种情况。同步合同 §6.2 最后一行提到 “authoritative Server recovery finds validated no Receipt for an already admitted command | the Server applies #68's same-Admission rule”，读起来像是服务端可以自行补做已受理的命令；代码里没有找到不依赖客户端查询的补做入口。把握：中（不知道那次失败在哪一步，也不知道关闭前查询是否已发出）。

### 13. “本章 N 字”把段落分隔也算作字

记录原句（`docs/research/chinese-long-form-baseline/WORD-COUNT.md`，“Conclusions”）：

- 第 2 条：“The current `本章 N 字` label reports Unicode scalar values. It includes punctuation, spaces, line feeds, combining marks, and each scalar in an emoji sequence. This is the implemented contract, not a measured data-loss defect.”
- 第 4 条：“The candidate `letters-numbers.unicode-16.0.0.v1` counts only Unicode letters and numbers. … It is a research option. The author still owns the choice; this work changes no product profile.”

代码：`apps/web/src/chapter-character-count.ts:3-13`（注释 “the Unicode scalar values of the block texts, joined with one line feed between two blocks”；实现是 `Math.max(texts.length - 1, 0)` 加各段字符数）；服务端 `crates/storyos-core/src/statistics_profile.rs:57-60`（“the join of the texts with one LF between adjacent Blocks”）；显示在 `apps/web/src/manuscript-statistics.tsx:132`。

所以这是已知并写下来的口径；换成“只数字母和数字”的口径在研究记录里是一个候选项，决定权标明在作者。
