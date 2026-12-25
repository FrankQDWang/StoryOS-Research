# 写作助手对话的延续与等待：设计意图与原因核对

被测版本：`b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`（`/home/user/StoryOS`，只读）。
方法：只读仓库里的 ADR、界面规范、术语表、研究记录和源码；只读本研究已有的会话记录（`sessions/`、`evidence/`）。没有运行产品代码，没有做新实验，没有改产品仓库。

## 总表

“是否有意”一列的五种取值：**有记录的有意设计**（记录里写明就是要这样）／**有意但没找到记录**（代码明显是故意这样写，但没找到说明）／**记录承认的限制**（记录里写了这是已知限制）／**疑似缺陷**／**不确定**。

| # | 观察 | 是否有意 | 记录 | 最可能原因 | 把握 |
|---|---|---|---|---|---|
| 1 | 换标签页或换浏览器后助手面板是空白新对话，要点只有图标的“历史对话”才回来；空白面板里接着说会另开新对话，助手看不到之前的讨论 | 有意但没找到记录（按钮只有图标、刷新保留、新对话不带旧对话内容这三点有记录；“新标签页显示什么”没有记录） | `docs/design/ui-standards.md`「Writing assistant」「Button, symbol, and symbol button」；`docs/glossary/artifact-and-provenance.md` Project Conversation；ADR 0053、0102、0137 | “面板正在看哪段对话”只存在浏览器的 `sessionStorage`（每个标签页一份，按作品分键）；服务端不记这件事；打开作品时也不会自动打开最近一段对话 | 高 |
| 2a | 等待时屏幕只有“正在处理…”和“停止”，等待 10 秒到 3 分钟 | 有记录的有意设计 | ADR 0040、0109、0143；`ui-standards.md`「Writing assistant」 | 这一行只在“没有步骤在跑、没有文字在长”时显示；等待 ＝ 排队 ＋ 模型出第一个可见字之前的思考 ＋ 一次请求里的多轮模型调用 | 行的显示规则：高；时间构成：中 |
| 2b | 回复不是逐步出现 | 不确定（与记录不符，也与本研究自己的对照测量不符） | ADR 0109、0145；`ui-standards.md`「Writing assistant」 | 记录和代码都是“逐字放出”；本研究 R14 的页面记录器实测到逐字增长。盲测作者是用“等到‘正在处理’消失再看屏幕”的方式观察的，看不到中间过程。改稿类请求的修改文字按设计折叠在一行里 | 中 |
| 3 | 一次请求约 8 分钟后显示“没有收到这次的结果，正文没有改动。请开始新对话重试。”，同一条消息下“重新生成”一次成功 | 有记录的有意设计（提示语与“重新生成”并存这一点没有记录） | ADR 0052、0057、0111；`ui-standards.md`「Writing assistant」重新生成一条；`assistant-run-outcome.ts` 注释 #1132 | 模型这一次输出写到了上限 32,768 个 token 被截断；被截断的回复按规则不产生任何结果，任务以“无结果”结束；这句提示语早于“重新生成”功能 | 中高（截断与规则）；低（模型为何写满上限） |
| 4 | 发消息偶发被拒“本次请求未被接收。请检查当前章节和写作助手状态。”（422 `conversation_busy`），原样重发成功 | 有记录的有意设计（这句提示语对数据库冲突的情形有误导，这一点没有记录） | ADR 0137、0138、0058 | 服务端把“数据库事务冲突”也改写成 `conversation_busy`；服务端不自动重试；页面对这个代码只有一句通用提示，也不自动重发 | 中高（改写和提示：高；每一次具体是哪种情况：中） |
| 5a | 点“停止”后显示“任务已取消。”，刷新后这句话消失 | 有意但没找到记录 | 无直接记录；相关：`ui-standards.md`「Principles」、ADR 0143 | 这句话是“停止”命令得到答复后放在面板底部的一句临时状态，只在内存里；刷新后面板只按服务端的任务数据画，被取消且没有结果的任务没有任何句子 | 高 |
| 5b | 被停止的对话再发消息提示“上一条请求还没有结果，请开始新对话。” | 记录承认的限制 | ADR 0057；`docs/research/stage4-real-author-journey-2026-10-14.md` Step 5 | 模型服务没有“取消”接口，被停止时那次模型调用的结果永远是“未知”；同一对话的下一条请求发现上一轮结果未知，在发给模型之前就被拒绝 | 高（机制）；中（本次确实是在模型输出途中停止的） |
| 6 | 点“拒绝”候选时提示“拒绝结果尚未确认。请重试同一操作。” | 有记录的有意设计 | ADR 0123 规则 5 及其后果条目 | “拒绝”请求撞上数据库冲突得到 503；该命令服务端不重试；页面把 503 当作“结果未知”，保留这次操作并显示重试 | 高 |
| 7 | 助手在同一对话里连续三次说“没能成功提交／已被锁定为不能再提交”，换新对话后成功 | 不确定（“锁定”是有记录的有意设计；为什么每次提交都被拒没有查明） | ADR 0091、0117；`docs/research/agent-tool-loop-live-run-2026-11-14.md`；`docs/research/proposal-edit-trial-2026-12-20.md` | 每个任务里“提交修改”被系统校验拒绝满 3 次后，之后的提交一律拒绝并让助手如实告诉作者；三次请求各自都拒满了 3 次。拒绝的具体理由本研究的记录里没有 | 高（锁定机制）；低（被拒的根因） |

## 等待协调者处理的事项：4 项

1. 现象 2b“回复不是逐步出现”与本研究 R14 的对照测量相矛盾，建议改写为“出第一个字之前只有‘正在处理…’”，或用真人肉眼／录屏再确认一次。
2. 现象 7 的根因需要一条数据：D01 第一段对话三个任务里被拒的“提交修改”调用各自的拒绝标签（服务端 `tool_calls.refusal` 列，或 Agent Trace 的 steps 明细）。没有它只能确认“锁定”，不能确认“为什么被拒”。
3. 现象 4、6 都由数据库事务冲突引起，冲突主要来自多位合成作者并发（已有 `evidence/diagnosis/save-pipeline.md` 的日志统计）。是否按“单用户也会遇到”上报，取决于那份文件里提出的单作者对照实验。
4. 现象 3、5b 的提示语都叫作者“开始新对话”，但同一轮下面有“重新生成”。3 已实测“重新生成”可用；5b 是否可用只是按记录推断，未实测。需要决定是否把“提示语没有提到重新生成”单独上报。

## 术语（每条一行）

- **Project Conversation（对话）**：服务端保存的一段对话，有固定编号；“历史对话”列出的就是它们。
- **Run／AgentRun（任务）**：作者发一条消息后助手做的一次工作；一段对话里有多个任务。
- **Model Attempt（模型调用）**：任务里向模型发的一次请求；一个任务通常有好几次。
- **request record（请求记录）**：页面里“面板正在显示哪段对话、哪个任务”的那条记录，存在浏览器里。
- **`sessionStorage`**：浏览器给每个标签页单独保留的小存储；刷新还在，新开标签页或换浏览器就没有。
- **Run Preview（工作中预览）**：任务还在跑时，服务端把模型正在写的文字先给页面看的那部分；只是显示，不算结果。
- **Run Watch**：页面为正在工作的任务保持的一条推送连接，服务端有变化就推过来。
- **`propose_edit`（提交修改）**：助手用来把修改放到正文上、等作者确认的内部工具。
- **Proposal（待确认修改）**：`propose_edit` 成功后正文上出现的候选文字，带“接受／拒绝”。
- **40001／序列化冲突**：数据库判定两个同时进行的事务不能都算数，让其中一个失败。
- **`conversation_busy`**：服务端拒绝一条新消息时用的代码，含义见现象 4。
- **previous response（上一轮回复引用）**：同一对话的下一次请求让模型服务接着上一轮回复往下说的引用。
- **unknown outcome（结果未知）**：请求发出去了，但没有拿到可以确认成败的答复。
- **worker**：在后台真正执行任务的进程；一个进程一次只做一件事。

---

## 1. 换标签页或换浏览器后面板是空白新对话

### 是不是有意

**分类：有意但没找到记录。** 没有找到任何记录说明“新标签页或换浏览器后面板应该显示什么”。下面三点有记录：

- 按钮只有图标：`docs/design/ui-standards.md`「Writing assistant」：
  > The top is one row of 40 px: the title 写作助手, then the plus (新对话), the clock (历史对话), and the panel symbol. 历史对话 is a menu with relative times.

  同文件「Button, symbol, and symbol button」：
  > A symbol button is 28 x 28 px … Its name shows at hover and is its accessible name.

  也就是说“历史对话”四个字只在鼠标悬停时出现，这是规范写明的。
- 刷新保留：同文件「Writing assistant」：
  > A reload shows the version that the panel showed.
- 新对话看不到旧对话的讨论：`docs/glossary/artifact-and-provenance.md` **Project Conversation**：
  > A new Project Conversation has a separate identity and Provider continuation boundary without changing Project Agent identity; no AgentRun, browser session, or Provider reference defines that identity.

  ADR 0137「Readers」表，“The prior response”一行：
  > the nearest completed Run before the Run on the path, only of the same Conversation — a response of another Conversation is never continued

  ADR 0102 只在同一对话内补发早先的轮次（“the earlier turns of the Conversation”）。跨对话的延续靠项目记忆，不靠对话内容。

### 最可能原因（把握：高）

- `apps/web/src/assistant-request-record.ts:262-264`：键名 `prose_request:{作者}:{作品}`。
- 同文件 `:199`、`:568-571`：模块启动时从 `page.sessionStorage` 读这条记录；读不到就是没有记录。`:80-81` 的注释称它为 “a request of this browser session”。
- 同文件 `:670-673`：每次变化只写回 `sessionStorage`，没有任何写服务端的请求。
- 没有记录时不会自动打开最近的对话：唯一的自动打开是地址里带了对话编号时的 `openAddressed`（`:1341-1345`，由 `apps/web/src/writing-assistant-panel.tsx:422-425` 调用），普通的作品地址不带。
- 没有记录时发送的消息走“新对话”：ADR 0137「Writers」表，“The admission of the first message of a new Conversation that is not a branch”一行，前一个任务为空。
- “历史对话”按钮：`writing-assistant-panel.tsx:588-590`，`SymbolButton name="历史对话"`，内容只有时钟图标。
- “同一标签页内切换作品不受影响”与键名按作品区分一致；“刷新不受影响”与 `sessionStorage` 的性质一致。

`evidence/diagnosis/save-pipeline.md` 的现象 9 已得出同一结论，本文与它一致。

## 2a. 等待时只有“正在处理…”和“停止”，等待 10 秒到 3 分钟

### 是不是有意

**分类：有记录的有意设计。**

- `ui-standards.md`「Writing assistant」：
  > When no step works, the model writes no change, and no text grows, the live line is `正在处理…` at the end of the work. `正在处理…` does not show above a text that grows.
- ADR 0040（不给作者看内部过程）：
  > it shows no Run internals, for example manifests, wire payloads, opaque references, cache behavior, compaction, recovery paths, or usage details.

  模型的思考过程不在“可以显示”的清单里，所以思考期间屏幕上没有新内容。
- 等待时长在记录里被当作已知情况：ADR 0109 开头 “An Assistant Run on the personal instance took 60 to 80 seconds”；ADR 0143 开头 “A Run of 60 seconds or more …”。
- 没有找到“最长等待多久要提示作者”的记录。

### 最可能原因

- 显示规则（把握：高）：`apps/web/src/run-work-list.tsx:24`（文字）、`:264`（`processing && changes.length === 0 && 没有正在跑的步骤` 才显示）、`:295`；`writing-assistant-panel.tsx:516-519`（有文字在长时不显示）。“停止”按钮在 `apps/web/src/assistant-composer.tsx:636`。
- 时间构成（把握：中，由代码和本研究的记录推出）：
  1. 排队。worker 是一个顺序循环，一次做一件事（`crates/storyos-worker/src/lib.rs:88-105`）。R14 的 q1 实测：发出后 12.1 秒一直是 `queued`（`sessions/R14/polls/q1-three-directions.jsonl` 的 observer 记录）。本研究有多位合成作者共用 4 个 worker，`protocol/PROTOCOL.md` 第 9 节也写了 21:33 前只有 1 个 worker。这部分**被测试方法放大**。
  2. 第一个可见字之前的模型思考。R14 三次测量里，从任务被领取到第一个字分别约 11.6 秒、18.4 秒、7.1 秒。
  3. 一个任务有多次模型调用（读章节、查记忆、提交修改、收尾各一次或多次）。D01 的任务每个有 4 次以上模型调用（`sessions/D01/trace.jsonl`）。每次调用的上限是 600 秒（`crates/storyos-core/src/deployment_destination.rs:152-155`）。

## 2b. 回复不是逐步出现

### 是不是有意

**分类：不确定。** 记录写的是相反的意图：

- ADR 0109 标题和正文：“Show the Text That the Model Writes in the Assistant Panel While a Run Works”；“The author chose this option to see the work early”。
- ADR 0145：
  > the page now releases the characters that the author sees at a rate of the waiting characters in 500 ms (10 to 300 each second)
- `ui-standards.md`「Writing assistant」同样写明答案文字、修改文字、工作说明都按恒定速度放出。

如果这条观察属实，它就与记录不符，应算疑似缺陷。但本研究自己的数据不支持它，所以标为不确定。

### 最可能原因（把握：中）

- **本研究的对照测量看到了逐字增长。** `sessions/R14/polls/` 的页面变化记录器（MutationObserver）在同一版本上记到：q1 从 23.7 秒起每 0.1 秒多 1–4 个字，到 32 秒结束；q2 从 18.6 秒到 22.3 秒逐字增长；q3 先逐字出现工作说明“先加载核对矛盾的…”，再出现“做了 1 步”“搜索了 1 次”，最后答案逐段增长。
- **盲测作者的观察方式看不到中间过程。** `protocol/PROTOCOL.md` 第 9 节：`idle` 命令在屏幕上有“正在处理”或“停止”时视为仍在忙，等它们消失才返回；更早的会话用固定等待。作者拿到的是结束后的屏幕。
- 按设计确实“整块出现”的三种情况（都有记录）：
  1. 改稿类请求：修改文字折叠在一行“正在写修改建议…”里，默认收起（ADR 0109，2026-12-22 的修改：“the live line `正在写修改建议…`, closed at first, which a click opens to the texts”）。作者不点开就只看到一行字，然后候选文字整块出现在正文上。
  2. `ui-standards.md`：“more than 400 waiting characters, and an answer that comes whole at the end of the Run show at once”。
  3. 模型在调用工具之前写的话会先显示、工具调用一开始就消失（ADR 0142：“a text before a function call shows while the model writes it and goes when the call starts”）。
- 代码路径：服务端在模型输出途中就提交临时内容（ADR 0109 “the Worker already commits the provisional items of each Model Attempt while the model writes”；`crates/storyos-application/src/model_stream_commit.rs`），页面通过 Run Watch 收到（`crates/storyos-server/src/run_watch.rs`，静默 15 秒会重读一次，`:23`），再由 `apps/web/src/paced-text.ts` 逐字放出。本研究环境里浏览器直连服务端，没有反向代理会攒住推送。

## 3. 约 8 分钟后“没有收到这次的结果…”，“重新生成”一次成功

### 是不是有意

**分类：有记录的有意设计**（“无结果”这条路径和这句话）。**提示语与“重新生成”并存**这一点没有找到记录。

- 这句话是作者批准的固定用语：`apps/web/src/assistant-run-outcome.ts:16-17`：
  > The sentence for a request whose result did not arrive. The author approved it (#1132).
- 什么算“无结果”：同文件 `:129-133` 的注释：
  > A request that stopped without a result: an unknown outcome that waits, a paused successor, or a completed Run with no result, for example a `finish` call with an empty answer (ADR 0111). Nothing changes it later.
- 输出上限和时限是有意选定的：ADR 0052：
  > the request bounds `agent_plan_request_v2` give 32,768 output tokens and a timeout of 600 seconds, which a reply reaches after the token bound at the measured output rate.

  也就是说设计上就是“先到 token 上限，再到 600 秒时限”。
- “重新生成”对这类任务可用是规范写明的：`ui-standards.md`「Writing assistant」：
  > 重新生成 shows only on the last turn of the shown path, when the Server counts its Run as ended (completed, refused, or cancelled; …)

  ADR 0138「The Prior Response」：重新生成的版本不接着被替换的那一轮往下说（“So it does not get R”），所以不受那一轮坏结果的影响。
- “重新生成”来自 ADR 0137–0139，晚于这句提示语（#1132，见 `docs/research/agent-plan-recovery-qualification-2026-10-13.md:122`）。没有记录说明提示语为什么仍只说“开始新对话”。这是推断，不是记录里的话。

### 最可能原因

- 【本研究记录】`sessions/E02/review.json`：这个任务只有 1 次模型调用，服务端上报 `output_tokens=32768`、`output=partial`、`task_outcome=unknown`。32768 正好等于上限。
- 【代码，把握：中高】被截断的回复不产生任何结果，也不再开下一步：`crates/storyos-core/src/finish_rule.rs:307-316`：
  > A response that is cut before its first Tool item, or that has an incomplete item, makes no Agent Decision, as such a response of the last RunStep, and opens no next RunStep (ADR 0111).

  上限数值：`crates/storyos-core/src/deployment_destination.rs:152-155`。页面把“已完成但没有结果”的任务显示成这句话：`assistant-run-outcome.ts:134-149`（`stoppedWithoutResult`）和 `apps/web/src/assistant-request-record.ts:357-358`。
- 8 分钟期间屏幕没有文字：如果模型在写答案，Run Preview 会显示出来；没有显示，说明这 32,768 个 token 不是答案正文（多半是思考）。**这是推断，把握低**；记录里没有这次输出的内容分类。
- 模型为什么这一次写满上限：没有依据，不下结论。E02 其余 10 次请求在 26–173 秒内完成。

## 4. 发消息偶发被拒（422 `conversation_busy`），原样重发成功

### 是不是有意

**分类：有记录的有意设计**（用同一个代码表示冲突、让作者重发）。**提示语对冲突情形有误导**这一点没有记录。

- ADR 0137：
  > the admission refuses it as `conversation_busy` (422, the answer of a Conversation with a live Run and of a contention) and writes no Run. This present answer is sufficient, and no new problem code is necessary: the page puts the message back in the composer, and the next request gets a new `run_id`
- ADR 0138 拒绝次序表第 6 行：
  > A Run of the Conversation is live, or the new `run_id` is not above each Run of the Conversation and the named Run (ADR 0137). — 422 `conversation_busy`
- 服务端给这个代码的说明文字把三种情况都写了：`crates/storyos-server/src/create_agent_run.rs:940-944`：
  > The request cannot get its place: the Conversation has a Run in work, the new Run identity is not above an earlier Run, or the Server found a database conflict.
- 不同任务之间在共享数据页上误判冲突，项目自己记录过：ADR 0058：
  > the predicate locks of serializable snapshot isolation (SSI) on shared pages made a read-write cycle with no shared row.
- 没有找到记录说明页面应当对这个代码显示哪句话，或是否应当自动重发。

### 最可能原因（改写和提示：高；每一次是哪种情况：中）

- 所有作品命令都在最严格的事务级别里跑：`crates/storyos-adapter-postgres/src/project_command_transaction.rs:55`。
- 发消息这条命令声明了“遇到冲突就改写成 `ConversationBusy`”：`crates/storyos-adapter-postgres/src/create_agent_run.rs:179-181`。改写发生在 `command_sequence/skeleton.rs:109-114`（`refused_on_contention`）。“冲突”的定义是序列化失败、唯一键冲突、死锁三种：`command_sequence/contention.rs:128-148`。
- 这条命令不做服务端重试：`create_agent_run.rs:89` 用的是 `settle_project_command`，不是带重试的 `settle_project_command_after_contention`（暂停、追加指示、改记忆条目用的是后者）。
- 页面对这个代码只有通用提示，并把消息放回输入框，不自动重发：`apps/web/src/assistant-versions.ts:13`、`:101-106`；`assistant-request-record.ts:1237-1245`。
- 三个出现场景都与“冲突”相符，与“对话里有任务在跑”不符：
  - 两位不同作者几乎同时发第一条（`evidence/controls/incidental-findings.md` I-2）：被拒的作品此前没有任何对话，不可能有任务在跑；230 毫秒前另一部作品的同类命令成功。
  - “新建空章后同一对话发第二条”“从历史对话回到旧对话发第一条”：原样重发成功，说明不是持续状态。`save-pipeline.md` 现象 5a 的日志统计是 6 次里 4 次与另一部作品的命令重叠。单作者时同一作品的后台工作是否也会造成冲突，那份文件标为推断，本文没有新证据。
- 一个相关的持续情形（只读代码发现，本次没有观察到）：服务端把 `waiting` 状态的任务也算作“在跑”（`crates/storyos-adapter-postgres/src/create_agent_run_place.rs:49-53`），而页面把“等待且无结果”的任务当作已结束（`assistant-run-outcome.ts:157-163` 的注释）。这种对话里再发消息会一直得到 `conversation_busy`，重发也不会成功。

## 5a. “任务已取消。”刷新后消失

### 是不是有意

**分类：有意但没找到记录。** 没有找到任何记录规定被停止的任务在刷新后应当显示什么。

- 代码把它写成一句临时状态，和“任务已暂停，候选文字保持原样。”“操作已确认，任务状态暂不可读取。”同一类。测试 `apps/web/test/browser-source/assistant-cancel-run.integration.test.ts:149-163` 只在“停止的答复丢失、刷新后重发停止”这一种情况下期望刷新后出现这句话。
- 相关的原则（不直接规定这件事）：ADR 0143：“A turn must not change its look when the next turn starts or at a reload”——这句是针对工作步骤的显示写的；`ui-standards.md`「Principles」：“A surface has no switch, label, or status that the author did not approve.”
- 规范里提到被停止的任务只有一处：“A failure sentence, and a stopped Run with only steps, is not an answer, so it has no 复制.”

### 最可能原因（把握：高）

- `apps/web/src/assistant-composer.tsx:255-257`：停止命令得到答复后调用 `onStatus("任务已取消。")`。
- `writing-assistant-panel.tsx:742` → `assistant-request-record.ts:1427`：`setStatus` 只改内存里的 `status`。
- `assistant-request-record.ts:670-673`：写进浏览器存储的只有请求记录本身，不含 `status`。
- 刷新后面板按服务端的任务数据画。被取消且没有结果的任务，`resultText` 返回空（`:385-386`），所以没有任何句子；这一轮只剩作者的消息、已做的步骤和“重新生成”。

## 5b. 被停止的对话再发消息：“上一条请求还没有结果，请开始新对话。”

### 是不是有意

**分类：记录承认的限制。**

- ADR 0057：
  > The route has no usable cancel operation, so the adapter refuses each Abort before its dispatch claim, and the cancelled Attempt keeps its unknown outcome until a retrieved result reconciles its usage as evidence only.

  同一份 ADR 的后果：流断开的回复在模型服务那边取不回来（“gave `http_404:ResourceNotFound` also after 8.5 minutes”）。
- `docs/research/stage4-real-author-journey-2026-10-14.md` Step 5：
  > the next request in Conversation 1 was refused before dispatch (`expiry_rebuild_unknown_create`), and the panel showed "上一条请求还没有结果，请开始新对话。". This is contract behavior.

  > Cancellation prevents a successor: R10 was cancelled during the stream through the public Host. The worker saw a stale fence, the Attempt stayed unknown, and no successor started.

  > Conversation 2 ends in a cancelled Run with an `uncertain` Attempt. Neither can show a confirmed expiry
- 提示语是作者批准的：`assistant-run-outcome.ts:19-20`（#1132）。

### 最可能原因（机制：高；本次确实是在模型输出途中停止：中）

- `crates/storyos-adapter-postgres/src/agent_run_expiry.rs:321-362`（`load_latest_attempt`）：新任务开始前，取同一对话里它前面那个任务的最后一次模型调用，不管那个任务是完成还是被取消。
- 同文件 `:68-69`：那次调用的状态是 `uncertain` → `UnknownCreate`。`crates/storyos-core/src/rebuild_expired_reference.rs:70-73`：`UnknownCreate` 既不续接也不重建。`agent_run_expiry.rs:139`：任务以 `expiry_rebuild_unknown_create` 被拒，不发给模型。
- 页面：`assistant-request-record.ts:378-379` 把这个代码显示成这句话。
- 本研究记录相符：`incidental-findings.md` I-5，该任务在 Agent Trace 里状态为 `refused`。
- 推论（未实测）：如果“停止”发生在两次模型调用之间，上一轮没有“未知”的调用，对话应当可以继续；被停止那一轮下面的“重新生成”按 ADR 0138 不接着那一轮（“a version of a cancelled Run is admitted”），应当可用。

## 6. 点“拒绝”时“拒绝结果尚未确认。请重试同一操作。”

### 是不是有意

**分类：有记录的有意设计。**

- ADR 0123 规则 5：
  > When the result is not known (no answer), the paths for a result that is not confirmed stay as before.
- ADR 0123 后果：
  > After the limit the decision has no known result, as after a lost connection: rule 5 applies, and the retry shows.
- 重试用同一个幂等键发同一条命令，不会拒绝两次（ADR 0123 规则 3：“the same idempotency key”）。

### 最可能原因（把握：高）

- 【本研究记录】`sessions/C06/review.json`：`POST …/rejections` 在 13:46:56.978Z 返回 503，耗时 23 毫秒；约 11 秒后作者点“重试拒绝”，同一请求返回 200。服务端日志同一时刻是 `sql_state 40001`（`evidence/notes/candidates.md` 第 19、26 条）。
- 【代码】“拒绝”命令没有声明冲突改写，也不重试：`crates/storyos-adapter-postgres/src/reject_proposal_operations.rs:130`（`contention_refusal: None`）、`:35`（`settle_project_command`）。所以数据库冲突变成 503。
- 页面把这种 503 当作“什么都证明不了”，保留这次操作：`apps/web/src/proposal-decision-flow.ts:378-394`：
  > Each other HTTP error answer proves nothing: the flight stays, and a later call sends the same command again (#2186).

  只有“请求发出去后没有任何答复”才会自动再发一次（`:430-441`）；503 是有答复的，所以不自动重发。
- 显示：`apps/web/src/proposal-decision-status.tsx:69-70`（这句话）、`:99-101`（“重试拒绝”按钮）；未落定的拒绝从本机日志读出，`apps/web/src/acceptance-journal.ts:467`。
- 冲突来源与现象 4 相同，主要是多位合成作者并发，**被测试方法放大**。

## 7. 同一对话里连续三次“没能成功提交／已被锁定为不能再提交”，换新对话后成功

### 是不是有意

**分类：不确定。** 分两层：

- “锁定”和“如实告诉作者没能提交”是**有记录的有意设计**。
  - ADR 0091：
    > a call that fails its own validation is a refused ToolCall whose result gives the reason, so that the model can correct the call.
  - `docs/research/agent-tool-loop-live-run-2026-11-14.md`（同样的现象在项目自己的实测里出现过）：
    > The model did not correct the call: it sent the same block identity again … After the third refusal it called `finish` and told the author in the final answer that no Proposal opened, as ADR 0091 section 5 asks.
  - `docs/research/proposal-edit-trial-2026-12-20.md`：
    > This trial gives no reason to change the prompt, the registered profile, validation or the three-refusal limit.
- “为什么这段对话里每次提交都被拒”**没有查明**，不能判断是有意、限制还是缺陷。

### 最可能原因

- 锁定机制（把握：高）：
  - `crates/storyos-core/src/propose_edit.rs:14-16`：`MAX_REFUSED_PROPOSE_EDIT_CALLS = 3`，“The Host refuses each later call”。
  - 同文件 `:204-211`，超过上限后给模型的原话：
    > The Host refused this call because this Run already has 3 refused propose_edit calls, so call finish and tell the author in the final answer that you could not make the change.

    助手说的“前三次提交格式未被系统接受，之后本次尝试已被锁定为不能再提交”就是这句话的转述。
  - 计数按任务算，不按对话算：`crates/storyos-adapter-postgres/src/agent_run_propose_edit.rs:58-64`（`call.run_id = $3`）。所以三次请求是各自都拒满了 3 次，不是累计。`sessions/D01/trace.jsonl` 相符：三个失败的任务各有 4 次以上模型调用，两个成功的任务各只有 2 次。
- 被拒的根因（把握：低）：
  - 校验会拒绝的情形列在 `propose_edit.rs:144-190`：没有改动、同一段改了两次、段落不在这个任务读到的章节文字里（`unread_block`）、说明为空、文字过长、参数格式不符等。本研究的记录里没有这三个任务的拒绝标签，无法指出是哪一条。
  - 不是“选中文字”本身造成的：新对话里的第一次请求同样是三击选中一段（`sessions/D01/events.jsonl` seq 152–154）并且成功。
  - 可以解释“同一对话反复失败、新对话成功”的一个机制：同一对话的下一个任务接着上一轮的回复往下说（ADR 0053），模型的上下文里带着之前被拒的调用，容易照原样再发；新对话没有这段上下文（ADR 0137：“a response of another Conversation is never continued”）。项目的实测记录里有“模型不改正、原样重发”的先例（见上）。**这是推断，没有本次的证据。**
  - 两个只列出、不下结论的情况：第一次失败的请求之前，作者刚做过一串撤销和重做（seq 96–121）；第一个失败的任务里助手自己加载了技能“局部去机器腔”。
- 作者这边看不到原因是有意的：被拒的调用不显示为步骤（`ui-standards.md`：“a refused call is no step”），内部名称不出现在回复里（ADR 0142）。
