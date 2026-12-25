# 设计意图与原因核对：记忆与跨对话的连续性

核对对象：StoryOS 仓库 `/home/user/StoryOS`，提交 `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`（与本研究 BASELINE.md 的冻结基线相同）。
方法：只读查看仓库的记录（`docs/adr/`、`docs/design/ui-standards.md`、`GLOSSARY.md`、`docs/glossary/`、`docs/foundation/`、`docs/research/`、`Todos.md`）和源码；没有运行构建或测试，没有改动仓库。
“把握”指只读代码得出的原因有多可靠：高 = 代码路径唯一且直接读到；中 = 机制读到了，但本次实验里具体走了哪条分支没有运行数据佐证；低 = 推测。

分类用语（每个一行）：
- 有记录的有意设计：仓库里有文档明说要这样做。
- 记录里承认的限制：文档写了“应当不这样”，同时写了目前做不到或还没做。
- 很可能是缺陷：与记录的意图不符，且没有记录承认。

## 总表

| # | 观察 | 是否有意 | 记录 | 最可能原因 | 把握 |
|---|---|---|---|---|---|
| 1 | 作者只说“师父真心护徒、没有暗中图谋、这一点定了”，人物档案却记成“作者已定：……大火、灵根被取走均与他无关……幕后原因须指向别处”；新对话把展开部分当已定设定 | 记录里承认的限制（行为本身违反记录的意图；承认“模型不一定照做、服务端查不了文字含义”） | ADR 0101「Consequences」；`docs/research/agent-plan-live-memory-rules-2026-11-18.md` L1、N1；`docs/research/agent-plan-live-stage7-journey-2026-11-17.md` O1；`docs/research/character-file-live-run-2026-11-22.md` F2 | 模型没有遵守“条目只写作者说过的话”这条指令；服务端写入时只查格式、长度、重名、容量，不查内容；写入后来源固定为“作者要求”，后台工作不能改它，新对话的指令又说这类条目“只有作者要求才改” | 高 |
| 2 | 作者没说“记住”，来源仍标“你让助手记住的” | 标签本身：有记录的有意设计（来源 = 写入途径）。助手在没人要求时就写记忆：记录里承认的限制 | ADR 0094；ui-standards「Memory page」；`agent-plan-live-memory-rules-2026-11-18.md` L2 | 对话中助手调用 `write_memory` 写的每一条，来源都硬编码为 `author_request`，界面把它显示为“你让助手记住的”；服务端不判断作者是否说过“记住” | 高 |
| 3 | 只在对话里说定、没被助手写入记忆的规则，新对话查不到；“不要替我写正文”没带过去 | 有记录的有意设计 | 交付文档 S7-REQ-001、S7-REQ-003；ADR 0035；ADR 0094；ADR 0102 | 新对话的上下文里没有别的对话的内容；长期指令只有“项目指令”；对话里的决定要等对话安静 30 分钟后由后台整理进记忆，而且记忆对助手“只是参考，不是指令” | 设计：高；本次是否已过 30 分钟、后台是否记了这条：中 |
| 4 | 正文改了早期设定，记忆条目仍是旧值；助手指出但不更新，要作者再说一次 | 有记录的有意设计 | ADR 0094；交付文档 Stage 7 旅程第 4 步；`wire.rs` 中 2026-11-16 作者批准的指令段 | 指令要求助手对“作者要求”的条目只提示冲突并询问，得到回答后才改；后台也只能给它打“可能已过时”标记；其他来源的条目由后台在章节安静 1 小时后更新，助手不得自行写记忆 | 机制：高；本次条目属于哪种来源：中 |
| 5a | 点“已记住”会离开稿件、打开项目设置的记忆页 | 有记录的有意设计 | ADR 0130；ui-standards「Memory line of an answer」「Settings card」 | 这一行是按钮，点击就打开设置卡片并定位到该条目；卡片盖在写作区上，地址变为 `/projects/{id}/settings` | 高 |
| 5b | 记忆页不能手动新增条目 | 有记录的有意设计（记录规定了条目只有两种来源和页面上有哪些控件；没找到“考虑过新增按钮后否决”的原句） | `docs/glossary/context-and-memory.md`「Agent Memory」；ADR 0094；ADR 0132；ui-standards「Memory page」 | 接口只有列出、修改、删除三个记忆操作，没有新增；页面只有 编辑、删除、撤销 | 高 |
| 6 | 预置（通过接口导入）的章节，记忆/摘要何时生成 | 有记录的有意设计 | ADR 0094；`docs/research/stage7-memory-calibration-2026-11-17.md`「Defaults」4–7；`docs/research/agent-plan-live-chapter-capture-2026-11-17.md` O3 | 每章在最后一次改动正文后满 1 小时才到期；项目里必须先有一次完成的助手回答；同一项目每 2 分钟最多开始一章，按章节顺序；整理进条目的“合并”每 30 分钟最多一次。产品里没有“章节摘要”这种东西 | 规则：高；本次实验中的实际时刻：中 |
| 7 | 改掉早期设定后，产品不主动提示后文哪些地方不一致 | 记录里承认的限制（列为“还没做的想法”） | `Todos.md` 4.2「A conflict notice in the text」；ADR 0100 与技能包 `conflict-check`；ADR 0101 | 没有任何代码拿后面的章节去对照改过的前文并在稿件里提示；现有的只有：作者主动选用的“核对前后矛盾”技能（只报告），以及“作者要求”的记忆条目与章节冲突时在设置页打的“可能已过时”标记 | 高 |

---

## 1. 展开后的“作者已定”进入人物档案，并被新对话当作已定设定

**是否有意**：不是有意的结果。记录的意图正相反，同时记录承认目前做不到保证。

记录原句：
- `crates/storyos-adapter-volcengine-responses/src/wire.rs:221-230`（发给模型的指令 `WRITE_MEMORY_WORDS_INSTRUCTION`）：
  “An entry holds only what the author said in this Conversation. Do not add a quotation, a clue, a name, a relation, or another fact that you read in the manuscript or in Memory and that the author did not say. Do not add a label, an explanation, or the title of another entry: write the fact as the author said it. If such a fact can help the author, say it in your answer and do not put it in the entry.”
- ADR 0101（`docs/adr/0101-deliver-stage-11-…md`）Consequences：
  “The limit of knowledge of the two parts is a rule of the instructions of the model that writes a part. The Host cannot examine the meaning of a text, so it does not refuse a text that breaks the rule.”
- `docs/research/agent-plan-live-memory-rules-2026-11-18.md` L1：
  “The entry of Part A still holds facts of the manuscript that the author did not say. … The new sentences of `write_memory` were in the request, and they did not stop this addition.”
  同文件 N1：“The rule ‘only what the author said’ is thus not fully obeyed.” 结尾：“This is one run of each message, so it does not show how often the model obeys these rules.”
- `docs/research/agent-plan-live-stage7-journey-2026-11-17.md` O1：
  “The entry that `write_memory` made in step 1 has a detail that the author did not say … When the author changed Chapter 3, this detail made the entry of the author wrong. P3 flagged it and did not change it, as ADR 0094 requires for an entry of the author.”（归属：Observation for the coordinator）
- `docs/research/character-file-live-run-2026-11-22.md` F2 标题：“The entry of the author has words that the author did not say”。

最可能原因（把握：高）：
1. 模型在写条目时加了作者没说的推论。“大火、灵根与他无关”“幕后原因须指向别处”正是上面指令禁止的“另一条事实”和“解释”。
2. 服务端不拦。`crates/storyos-core/src/write_memory.rs:290-441` 的 `decide_memory_write` 只检查：参数形状、控制字符、长度（人物条目正文上限 4000 字）、同类同名、记忆索引容量。没有任何内容检查。
3. 写入后它成了“作者的条目”。`crates/storyos-adapter-postgres/src/agent_run_write_memory.rs:49-51` 把来源固定写成 `origin: "author_request"`。人物档案里这一类排在最前（`apps/web/src/character-section.tsx:31`）。
4. 这类条目受保护。ADR 0094：“background work cannot change or delete an entry whose origin is a request of the author and can only flag a conflict on it”。所以错误的展开不会被后台纠正。
5. 新对话会信它。新对话的指令（`wire.rs:242-249`）：“An entry with the origin author_request changes only when the author asks.” 条目正文自己又写着“作者已定”，助手读到后当作已定设定是符合指令的行为。

补充：作者可以在设置页删除这条（人物条目不能编辑，只能删除：ADR 0132 “A character entry is refused before Admission with `memory_entry_character`”），或在对话里让助手改。

## 2. 没说“记住”，来源仍是“你让助手记住的”

**是否有意**：标签是有意的；“没被要求就写记忆”不是有意的，是记录里承认的限制。

记录原句：
- ADR 0094：“Agent Memory is a set of short Memory Entries with a type and an origin, which the Agent … writes with a Host Tool when the author asks for it.”
- `docs/design/ui-standards.md`「Memory page」：“The origin line is one item and the time: the source as a link, 你让助手记住的 as a link to its Conversation, or 你改过的 as text with no link.”
- `wire.rs:204-206`：“Call write_memory only when the author asks you to remember something, to change what you remember, or to forget something, and never on your own decision.”
- `wire.rs:229-230`：“A decision that the author states with no request to remember it is not a request: do not call write_memory for it, because the Memory work of the Host records it later.”（作者的“这一点定了”正是这种情况。）
- `docs/research/agent-plan-live-memory-rules-2026-11-18.md` L2：“In Part B, the model called `write_memory` when the author did not ask it to remember. The author wrote ‘我定下一件事’, and the model made an entry from the decision. … The call is against the existing rule of the paragraph.” 第二次运行标为 “Changed”，但同文件说明一次运行不能说明模型多常遵守。

最可能原因（把握：高）：
- `apps/web/src/memory-section.tsx:22`：`ORIGIN_LINES = { author_request: "你让助手记住的", author_edit: "你改过的", conversation: "来自对话" }`。
- `agent_run_write_memory.rs:49-51`：对话中的每一次 `write_memory` 都写 `origin: "author_request"`。来源表示“经哪条途径写入”，不表示“作者是否说过记住”。服务端无法判断后者。
- 所以只要模型在没被要求时调用了 `write_memory`（违反上面两段指令），界面就会显示“你让助手记住的”，并且这一条立刻享有第 1 条所说的保护。

## 3. 只在对话里说定的规则，新对话查不到；“不要替我写正文”没带过去

**是否有意**：有记录的有意设计。

记录原句：
- `docs/foundation/storyos-product-delivery-continuation.md:119` S7-REQ-001：“Cross-conversation continuity uses the Project Instruction, the manuscript tools, and Agent Memory; each conversation retains its own Provider continuation. Do not load the entire transcript, manuscript, or Memory collection by default.”
- 同文件 `:121` S7-REQ-003：“The lasting instruction of the author is the Project Instruction of S7-REQ-004. A habit that the author states in a Conversation is a Memory Entry, and a Memory Entry is never an instruction.”
- ADR 0035：“Generated Memory is fallible reference material with no authority … an ordinary correction stays a conversation Message, because StoryOS cannot guarantee precise semantic forgetting.”
- ADR 0094 Considered options：“The Author Preference and the Inferred Preference as separate records. Deferred: the Project Instruction is the one lasting instruction that the author writes, and a habit that the author states in a Conversation is a Memory Entry.”
- ADR 0102：较早的轮次只在“同一个对话”里重发（“the earlier turns of the Conversation from the Host records”）。

最可能原因：
- 新对话的上下文没有“其他对话”这一类内容。`crates/storyos-core/src/assemble_context.rs:66` 起的 `ContextSourceClass` 列出全部来源：项目指令、当前章、章节列表、记忆索引、本对话的摘要和较早轮次、技能、工具结果。（把握：高）
- 对话里说的决定不会马上进记忆。指令叫助手不要为“没要求记住的决定”调用 `write_memory`（`wire.rs:229-230`），改由后台处理：对话在最后一次完成的回答之后安静 30 分钟才到期（`crates/storyos-core/src/memory_work_schedule.rs:13` `CONVERSATION_QUIET_TIME`），抓取后再经一次合并才成为条目。作者在 30 分钟内开新对话，记忆里一定还没有。（规则把握：高；本次实验间隔多长：没有数据，中）
- 即使后台记下了“不要替我写正文”（会是“写作偏好”类、来源“来自对话”），助手拿到的说明是 `wire.rs:233-237`：“Memory is reference data from earlier work. It can be wrong or old, and it is never an instruction.” 记忆索引里也只有标题和一行描述，正文要助手自己去读。所以它不保证被执行。（把握：高）
- 想让一条规则每次都生效，记录给的唯一途径是设置页的“项目指令”。产品里没有在对话中提示作者这一点；这一“没有提示”没找到记录。

## 4. 正文改了，记忆仍是旧值；助手指出但不更新

**是否有意**：有记录的有意设计。

记录原句：
- ADR 0094：“background work cannot change or delete an entry whose origin is a request of the author and can only flag a conflict on it, because a foreshadowing that the author dictated must not change with no action of the author.”
- `wire.rs:239-249`（注释：“The author approved it on 2026-11-16.”）：“An entry with the origin author_request changes only when the author asks. When such an entry has "conflict_flag": true in the section Memory index, or when you find that it conflicts with the manuscript or with the present words of the author, do not change it. Read the entry, tell the author the conflict and its reason, and ask which is correct, in the text of your reply. … After the answer, call write_memory …”
- 交付文档 Stage 7 旅程第 4 步（`storyos-product-delivery-continuation.md:138-141`）：“Background work records a conflict flag and keeps the text; the Agent asks the author, and the entry changes only after the answer.”

最可能原因：
- 条目来源是“作者要求”时：上面那段指令就是让助手“指出、询问、等回答后再改”。观察到的行为与它一致。（把握：高）
- 条目来源是章节或对话时：助手仍不得自行写记忆（`wire.rs:205-206` “never on your own decision”）；后台要等该章最后一次改动后满 1 小时才重新读这一章（见第 6 条），再经合并更新条目。实验时间内看到旧值是预期的。（把握：高）
- 本次那条条目属于哪种来源，我没有运行数据。（中）
- 与第 1、2 条相连：助手擅自写下的条目也算“作者要求”，于是也落进“只提示、不自动改”这条规则。

## 5a. 点“已记住”打开项目设置的记忆页

**是否有意**：有记录的有意设计。

记录原句：
- ADR 0130：“In the UI standards that the author approved on 2026-12-17, the writes of an answer are one grey line below it, and a press opens the entry in the settings card.”
- ui-standards「Memory line of an answer」：“A press on an entry opens the settings card at 记忆, or at 人物 with its character selected, with the entry in view, the focus on it, and the landing mark on it.”
- ui-standards「Settings card」：“The settings are a card of 920 x 680 px … The address `/projects/{id}/settings` opens the workspace with the card open.”

代码位置（把握：高）：`apps/web/src/memory-line.tsx:111-115`（按钮的 `onClick` 调 `onOpen`）；`apps/web/src/settings-card-host.tsx:101-105`（打开时 `history.pushState` 到设置地址）。设置是盖在写作区上的卡片，不是另一个页面；关闭后回到稿件。“离开稿件”的感受来自卡片盖住稿件和地址变化。

## 5b. 记忆页不能手动新增条目

**是否有意**：有记录的有意设计。说明：记录规定了条目的来源和页面的控件，但我没找到“考虑过新增按钮并否决”的原句。

记录原句：
- `docs/glossary/context-and-memory.md:28`「Agent Memory」：“An entry comes from a request of the author or from background capture.”
- ADR 0132：“ADR 0094 deferred a direct edit of a Memory Entry, because the author could correct an entry in a Conversation. The memory page of the UI standards edits an entry in place …” 该 ADR 只增加“改标题和正文”一个命令；“A deleted entry stays deleted: the page cannot bring it back with this command.”
- ui-standards「Memory page」：条目上的控件只有 编辑、删除，列表底部有 撤销。
- `apps/web/src/memory-section.tsx:26`：页面说明文字“助手会在与你的对话和书稿中记下人物和事实；你也可以在对话中告诉助手要记住什么。”

代码位置（把握：高）：`crates/storyos-contracts/src/release1_operation_rows_memory_entries.rs` 只有 `listMemoryEntries`、`deleteMemoryEntry`、`updateMemoryEntry`，没有新增操作；`memory-section.tsx` 里也没有新增控件。作者想加一条，只能在对话里让助手记。

## 6. 预置（通过接口导入）章节的记忆/摘要何时生成

**是否有意**：有记录的有意设计。

先说“摘要”：产品里没有章节摘要。助手看到的章节列表只有序号、字数、标题（`wire.rs:179-184`）；“summary”只指同一对话过长时的压缩摘要。章节内容进入记忆的唯一途径是后台的“章节抓取 → 合并”。

记录原句：
- ADR 0094：“Background work captures typed observations from the Project Conversations that permit contribution and from the Chapters, and a consolidation pass applies them as typed operations that the Host validates.”
- `docs/research/stage7-memory-calibration-2026-11-17.md`「Defaults」：“5. A Chapter capture after 1 hour, one in 6 hours: kept, not measured.” “6. At most one pass in 30 minutes: kept.” “7. At most one Chapter capture in 2 minutes: kept, not measured.” “4. A Conversation capture after 30 minutes: kept, not measured.”
- `docs/research/agent-plan-live-chapter-capture-2026-11-17.md` O3：“A commit writes no `held` row. A row becomes `held` only at its due time, 1 hour after the commit, when the Project has no completed Run. A Run that completes before that time finds no `held` row, and the row keeps its due time.”

规则与代码位置（把握：高）：
1. 通过接口导入没有专门路径。本研究的预置工具走公开命令接口，每次写入正文都是一次正式提交，经 `crates/storyos-adapter-postgres/src/command_sequence/authoritative_revision.rs:303` 调 `mark_chapter_due`。
2. 到期时间 = 该章最后一次正文提交 + 1 小时；同一章两次抓取至少隔 6 小时（`crates/storyos-core/src/chapter_capture_schedule.rs:12、16、25-31`）。之后再改这一章会把到期时间往后推。
3. 到期时若项目里还没有一次“完成的助手回答”，这一章被搁置（`chapter_capture_schedule.rs:135-154` `NoCompletedRun`）；第一次回答完成时放开（`crates/storyos-adapter-postgres/src/agent_run_work.rs:425` → `chapter_capture_schedule.rs:94`），此时提交已过 1 小时，立即到期。
4. 同一项目每 2 分钟最多开始一章，章节顺序靠前的先做（`chapter_capture_schedule.rs:20、46-63`）。空章跳过。
5. 抓取得到的是“观察”，要经合并才成为条目：有观察等待时立即到期，但距上一次合并开始至少 30 分钟（`crates/storyos-core/src/memory_work_schedule.rs:119、126-133`）。人物档案变化后还会有一次“意图”处理（间隔 1 分钟，`crates/storyos-core/src/intent_pass.rs:221`）。

推论：预置 N 章后，最早在提交后 1 小时、且有过一次完成的回答之后，第 1 章开始抓取；第 k 章不早于再过 2×(k−1) 分钟；条目成批出现，批与批之间至少 30 分钟。预置后 1 小时内做的实验，记忆里不会有这些章节的内容，助手只能靠读章节和搜索稿件。
本次实验中各章实际何时抓取、是否有抓取被拒（会转为搁置），我没有运行数据。（中）

## 7. 改掉早期设定后，不主动提示后文哪里不一致

**是否有意**：记录里承认的限制，列为“现在不做的想法”。

记录原句：
- `Todos.md:49`（4.2，标题“Ideas that are not built now”之下）：“A conflict notice in the text. When a new passage is in conflict with Agent Memory, for example a dead character who comes back or an age that does not fit, the editor marks the passage.”
- `Todos.md:50`：“Sleeping threads. …”（同样未做）
- 技能包 `skill-packages/conflict-check/SKILL.md`：“核对前后矛盾：把当前章节（或你选中的文字）与前面的章节和记忆逐项对照，列出人物、时间、地点、物件、情节上的矛盾及出处。只报告，不改稿。” 这是作者主动选用或提出时才做的检查（ADR 0100）。
- ADR 0101 Considered options：“A list of the intents in the writing workspace. Refused by the author: an intent is context for the assistant, not a notice to the author.”（作者对写作区里的主动提示持保留态度的一处记录。）

最可能原因（把握：高）：
- 没有对应的代码。后台的章节抓取只做两件事：记下这一章的人物、关系、大事；发现与“作者要求”的记忆条目冲突时提交冲突项（`crates/storyos-core/src/memory_conflict_flag.rs:24-52`，只接受作者条目）。它不拿后面的章节对照改过的前文。
- 冲突标记只出现在设置页（“可能已过时”，`apps/web/src/memory-section.tsx:36-39`）和下一次对话里助手的询问，不出现在稿件里。
- `Todos.md` 那一条即使做了，对照的也是“新段落与记忆”，不是“改了前文后扫描后文”；后者没找到任何记录或计划。
