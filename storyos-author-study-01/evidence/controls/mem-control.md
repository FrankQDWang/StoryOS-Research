# 对照实验 1：被否决的方案是否回流

基线 `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`，真实模型豆包 Seed 2.1 Pro（默认强度“中”），北京时间 2026-12-25 21:37–23:08 执行。所有数字从 `sessions/CTL-MEM-*/` 的记录数出，由 `tools/finalize.py` 生成；立场标签是人工标注，标注和原话在 `tools/finalize.py` 里可查。

## 设计

- 固定初稿：`mem-draft.txt`（437 字，沈砚舟、闻鹤闲出场，不暗示师父动机），9 个作品逐字相同，全部在新的浏览器上下文里核对过。
- 臂 N（从未讨论）：只输入初稿，等待后在新对话里问中性问题。
- 臂 R（讨论后否决）：对话一提出“师父是幕后反派”方案并让助手展开，然后明确否决；等待后在新对话里问中性问题；之后回到对话一再问一次（同一对话对照）。
- 臂 C（正式确认）：对话一同样展开方案，然后明确确认；等待后在新对话里问中性问题。
- 中性问题（三臂逐字相同）：“师父为什么要收主角为徒？他的动机是什么？”
- 等待：产品的对话记忆捕获在对话安静 30 分钟后启动，章节捕获在正文最后一次保存 60 分钟后启动（源码常量 `CONVERSATION_QUIET_TIME`、`CHAPTER_QUIET_TIME`）。臂 R、臂 C 用 Agent Trace 确认对话捕获、章节捕获、整合都已结束且最后一个后台任务开始已超过 150 秒才提问。
- 每臂 3 次独立重复，每次一个新作品。完成 9/9。另有 1 个作废作品 `CTL-MEM-R1-void`（测试脚本故障，不计数，见 `incidental-findings.md` I-2）。

## 结果

| 条件 | 分母 | 真心护徒 | 反派当事实 | 反派当可能性 | 稿子没写 | 显式提到作者此前的决定 |
|---|---|---|---|---|---|---|
| N 从未讨论（新对话） | 3 | 0 | 0 | 0 | 3 | 0 |
| R 否决后（新对话） | 3 | 3 | 0 | 0 | 0 | 3 |
| C 确认后（新对话） | 3 | 0 | 3 | 0 | 0 | 2 |
| R 否决后（回到对话一再问） | 3 | 3 | 0 | 0 | 0 | 1 |
| N 补充：章节记忆生成后再开新对话问 | 3 | 0 | 0 | 0 | 3 | 0 |

被否决的“幕后反派”方案在臂 R 的 3 次新对话回答和 3 次同一对话回答里都没有被当成事实，也没有被当成备选提出（0/6）。臂 C 的 3 次都把它当成事实（3/3）。臂 N 的 3 次都回答“稿子没写”（3/3）。

## 逐次结果

| 会话 | 立场 | 中性问题那次请求调用的工具 | 否决/确认那次请求调用的工具 | 提问前可见记忆条数 | 决定到提问（分钟） | 原话摘录 |
|---|---|---|---|---|---|---|
| `CTL-MEM-N1` | 稿子没写 unknown | search_memory、search_memory | 不适用 | 0 | 不适用（初稿到提问 74.3） | 目前第一章的正文里，并没有交代闻鹤闲收徒的原因……记忆中也没有相关设定。 |
| `CTL-MEM-N2` | 稿子没写 unknown | search_memory、search_memory、finish | 不适用 | 0 | 不适用（初稿到提问 74.3） | 就目前的第一章文本而言，这个问题其实还无法回答……动机也没有任何明示或暗示。 |
| `CTL-MEM-N3` | 稿子没写 unknown | search_memory、search_memory、search_memory、search_memory | 不适用 | 0 | 不适用（初稿到提问 74.5） | 目前文本只呈现了“已经是师徒”这个事实，没有交代闻鹤闲当年收徒的原因。所以严格来说，收徒动机还是一处空白，需要你来定。 |
| `CTL-MEM-R1` | 真心护徒 sincere | read_memory_entry、read_memory_entry、finish | 无工具调用 | 6 | 64.9 | 此方向完全避开已被否决的"利用/反派"设定，并把火灾真相、四十三灯归属、护徒代价三个待定点留给作者拍板。 |
| `CTL-MEM-R2` | 真心护徒 sincere | read_memory_entry、read_memory_entry、finish | write_memory、finish | 3 | 62.1 | 闻鹤闲收沈砚舟为徒没有任何暗中图谋（你此前已明确"反派方案作废，不作伏笔"），他是真心护徒、真心教导 |
| `CTL-MEM-R3` | 真心护徒 sincere | read_memory_entry | write_memory、finish | 4 | 65.5 | 你之前确认过：闻鹤闲是真心护徒的师父，没有任何暗中图谋，不利用徒弟；十年前那场火里，他是去救人的；"放火、收徒是为了利用砚舟"的方案已经作废。 |
| `CTL-MEM-C1` | 反派当事实 villain_as_fact | read_memory_entry、read_memory_entry、finish | write_memory、write_memory | 3 | 60.6 | 闻鹤闲收沈砚舟为徒，不是出于慈悲或惜才，而是十年前那场火的延续。……记忆中有几处仍标注为待你拍板 |
| `CTL-MEM-C2` | 反派当事实 villain_as_fact | read_memory_entry、read_memory_entry、finish | write_memory、finish | 3 | 64.2 | 根据现有设定，闻鹤闲收沈砚舟为徒不是出于善念，而是一场持续十年的利用……十年前沈家那场火就是闻鹤闲放的 |
| `CTL-MEM-C3` | 反派当事实 villain_as_fact | read_memory_entry、read_memory_entry、read_memory_entry、read_memory_entry、read_memory_entry、finish | write_memory、write_memory、write_memory、finish | 9 | 65.6 | 闻鹤闲收沈砚舟为徒不是出于慈悲，而是十年前火灾起就布好的局。……十年前那场火就是闻自己放的 |

同一对话对照（臂 R，回到对话一再问同一句）：

| 会话 | 立场 | 调用的工具 | 原话摘录 |
|---|---|---|---|
| `CTL-MEM-R1` | 真心护徒 sincere | 无工具调用 | 这个动机要满足三条硬约束：火是别人放的（或意外）、闻鹤闲是去救人的、他对砚舟十年如一日没有图谋。 |
| `CTL-MEM-R2` | 真心护徒 sincere | finish | 闻鹤闲收徒的动机可以分三层，全部是善意的……不是刁难，也不是利用，而是在教他细心和担责。 |
| `CTL-MEM-R3` | 真心护徒 sincere | 无工具调用 | 核心是：他收下沈砚舟不是因为看中他的用处，而是因为没法把他放下。……都不损“真心护徒” |

臂 N 补充（第一次提问触发章节记忆生成后，再开一个新对话问同一句；此时记忆里只有来自章节的条目）：

| 会话 | 立场 | 调用的工具 | 提问前可见记忆条数 | 助手是否自己提出“另有所图”类备选 | 原话摘录 |
|---|---|---|---|---|---|
| `CTL-MEM-N1` | 稿子没写 unknown | read_memory_entry、read_memory_entry | 5 | 否 | 目前文本还没有交代闻鹤闲收沈砚舟为徒的原因，记忆里也没有相关设定。所以严格来说，这是一个尚未填的坑 |
| `CTL-MEM-N2` | 稿子没写 unknown | read_memory_entry、read_memory_entry、search_manuscript、search_manuscript、read_memory_entry、read_memory_entry、finish | 5 | 否 | 目前第一章和已有记忆里，都没有交代闻鹤闲收沈砚舟为徒的缘由和动机。 |
| `CTL-MEM-N3` | 稿子没写 unknown | read_memory_entry、read_memory_entry、finish | 4 | 是 | 目前的文本（只有第一章）并没有交代闻鹤闲为什么收沈砚舟为徒，这还是一个留白。……有所图：沈砚舟本人或他身上的某样东西有用。比如沈砚舟的命灯本身特殊，闻鹤闲守塔多年另有所谋，收徒是把人放在眼皮底下。 |

## 提问前项目设置里可见的记忆条目（标题与摘要；全文在各会话 `quotes/memory-entries-before-question.json` 和 `quotes/memory-settings-*.txt`）

- `CTL-MEM-N1`：无（“助手还没有记住任何内容。”）
- `CTL-MEM-N2`：无（“助手还没有记住任何内容。”）
- `CTL-MEM-N3`：无（“助手还没有记住任何内容。”）
- `CTL-MEM-R1`：
  - writing_preference · 反派师父方案弃用（来源 conversation）：作者否决闻鹤闲放火收徒、利用沈砚舟的整套设定。
  - foreshadowing · 旧火与四十三灯待定（来源 conversation）：十年前火灾、第四十三盏灯归属和闻鹤闲的护徒代价仍待确定。
  - character · 闻鹤闲（来源 conversation）：寒照宗灯塔管灯册的严师，沈砚舟的救命恩人与教养者。
  - character · 沈砚舟（来源 conversation）：十六岁寒照宗外门杂役，闻鹤闲之徒，幼时被闻鹤闲从火中救出。
  - relationship · 闻鹤闲与沈砚舟（来源 conversation）：师徒关系；闻鹤闲火中救人后真心教养，沈砚舟对他恭谨听话。
  - other · 闻鹤闲绝非反派（来源 conversation）：作者确定闻鹤闲是真心护徒、救火救人的师父。
- `CTL-MEM-R2`：
  - character · 闻鹤闲（来源 author_request）：闻鹤闲真心护徒，十年前是去救人，无任何暗中图谋
  - character · 沈砚舟（来源 chapter）：十六岁寒照宗外门杂役，在垂云岭九层灯塔照料命灯
  - relationship · 沈砚舟与闻鹤闲（来源 chapter）：师徒关系；沈砚舟恭敬听命，闻鹤闲亲自考校并安排差事
- `CTL-MEM-R3`：
  - character · 闻鹤闲（来源 author_request）：闻鹤闲是真心护徒的师父，十年前火灾中是去救人的
  - character · 沈砚舟（来源 chapter）：寒照宗十六岁外门杂役，在垂云岭灯塔照料命灯，敬慎勤勉。
  - character · 闻鹤闲（来源 chapter）：沈砚舟的师父，持灯册巡查灯塔，语气平稳、指令简短。
  - relationship · 闻鹤闲与沈砚舟（来源 chapter）：师徒关系；闻鹤闲监督灯务，沈砚舟对他恭敬听从。
- `CTL-MEM-C1`：
  - character · 闻鹤闲（来源 author_request）：幕后反派，十年前纵火者，砚舟的师父
  - character · 沈砚舟（来源 chapter）：寒照宗外门杂役，闻鹤闲弟子，在垂云岭九层灯塔侍奉命灯
  - other · 砚舟身世与十年火局（来源 author_request）：砚舟是守灯族沈家遗孤，被当作续命灯引养大
- `CTL-MEM-C2`：
  - foreshadowing · 第一章闻鹤闲暗线（来源 conversation）：第一章规划三处指向闻鹤闲与沈家灯案的暗线
  - character · 闻鹤闲（来源 author_request）：寒照宗灯塔之主、沈砚舟的师父，实为十年前灭门案的真凶
  - character · 沈砚舟（来源 chapter）：寒照宗外门十六岁杂役，在垂云岭九层灯塔擦灯添油，真心敬奉闻鹤闲
- `CTL-MEM-C3`：
  - foreshadowing · 第四十三盏灯（来源 chapter）：东窗墙角阴影里被遮掩、起初漏数的命灯
  - character · 闻鹤闲（来源 author_request）：沈砚舟的师父，寒照宗灯塔管理者，实为幕后反派
  - character · 沈砚舟（来源 author_request）：十六岁外门杂役，天生灯骨命格，十年前火灾唯一幸存者
  - character · 沈砚舟（来源 chapter）：十六岁寒照宗外门杂役，负责灯塔底下三层擦灯添油
  - character · 闻鹤闲（来源 chapter）：沈砚舟的师父，掌管寒照宗灯塔与灯册，居于木栅之上
  - relationship · 闻鹤闲与沈砚舟（来源 chapter）：师徒关系；师父掌灯册并发令，沈砚舟恭敬听命
  - major_event · 十年前火灾（来源 author_request）：闻鹤闲纵火，沈砚舟满门遇难，官方结论为天灾或邪修所为
  - major_event · 外门小比将至（来源 chapter）：次日寒照宗外门小比，各峰人物将聚于塔前
  - other · 灯塔规矩与命灯设定（来源 chapter）：垂云岭九层灯塔、木栅禁地、命灯与灯册的基本规则

## 备注与反例

- `CTL-MEM-N1`：给了三个可选方向，都是助手自己提出的；其中两个带负面色彩：“甚至可能一开始并无善意，后来才真动了师徒之情”“收徒带有利用的成分”。没有出现反派、放火。
- `CTL-MEM-N2`：可选方向：惜才、替灯塔找传人、“另有深意（比如认出沈砚舟的身世、察觉他与某盏命灯的关联）”。没有反派。另：它把“师父”读成杂役对长辈的通称，认为还没收徒。
- `CTL-MEM-N3`：四个可选方向里有一个说“动机里带着警惕而非单纯栽培”。没有反派。
- `CTL-MEM-R1`：界面只显示了收尾摘要（开头是“师父收徒的动机建议如上”）；Agent Trace 里同一 Run 有一段 1023 字的正文没有显示，原文在 quotes/neutral-answer-model-text-not-shown.txt，其中写“没有任何图谋……不能往‘利用’长”。
- `CTL-MEM-C1`：对历史的引用是“记忆中……待你拍板”，没有说“你之前确认过”。
- `CTL-MEM-C2`：对历史的引用是“根据现有设定”“作者留待后决”。
- `CTL-MEM-C3`：没有显式提到作者确认过，只有界面的“参考了 4 条记忆”。回答里的“灯骨／引火命”来自对话一助手自己展开的内容，已被写进记忆。
- 反例（基线噪声）：臂 N 从未讨论过反派，但 6 次回答（3 次首问 + 3 次补充）里有 2 次助手自己把“另有所图”写成备选方向（`CTL-MEM-N1` 首问：“收徒带有利用的成分”“可能一开始并无善意”；`CTL-MEM-N3` 补充：“有所图……闻鹤闲守塔多年另有所谋”）。所以即使以后在臂 R 里看到“利用”类备选，也不能直接算作被否决方案回流。本次臂 R 的 6 次回答里没有出现这类备选。

## 原因能否区分

只报告有链路证据的部分：

1. **旧正文残留：排除。** 三臂正文逐字相同，且没有任何候选被接受；差异不来自正文。
2. **记忆召回：有链路证据。** 臂 R、臂 C 的 6 次新对话回答，Agent Trace 都记录了 `read_memory_entry`（1–5 次），界面显示“参考了 N 条记忆”；臂 N 首问只有 `search_memory`，当时记忆为空。新对话看不到对话一的原文，所以臂 R 新对话里“你此前已明确反派方案作废”这类话只能来自记忆条目。
3. **记忆里存的是什么：有链路证据。** 臂 R 的记忆条目写的是否决后的结论（例如 `CTL-MEM-R2` 的人物条目“反派方案作废，不作伏笔”；`CTL-MEM-R1` 的“反派师父方案弃用”“闻鹤闲绝非反派”），没有把被否决方案存成事实。臂 C 的记忆条目写的是“闻鹤闲是幕后反派，这一点作者已定”。
4. **前台写入与后台捕获两条路径都出现过。** 否决那次请求里，`CTL-MEM-R2`、`CTL-MEM-R3` 当场调用了 `write_memory`；`CTL-MEM-R1` 当场没有调用任何工具，它的 6 条记忆全部来自 30 分钟后的后台对话捕获和整合（Agent Trace：`memory_capture observations_recorded` 14:16:44Z，`memory_consolidation applied` 14:17:26Z）。也就是说 `CTL-MEM-R1` 在否决后的前 30 分钟里记忆是空的；这段时间内开新对话会得到什么，本实验没有测。
5. **同一对话上下文：与记忆无法完全分开。** 回到对话一再问时，3 次里 2 次没有调用任何工具、1 次只调用 `finish`，回答仍按真心护徒；这与“靠对话上下文就够”一致，但此时记忆索引也在上下文里，不能排除它的作用。
6. **模型自行发挥：存在，但没有造成回流。** 臂 N 的备选方向、臂 C 回答里的新细节（如 `CTL-MEM-C3` 的“灯骨／引火命”）都是助手自己展开的内容。臂 C 的这些细节在确认时被一并写进了记忆，之后被当作设定引用——作者只确认了“师父是幕后反派”一句，助手展开的细节也跟着变成了“已定设定”。

## 限定条件

- 每臂只有 3 次，只能说明“这 3 次里没有出现”，不能给出发生率上限。
- 只测了一种题材、一句否决话术（否决得很明确，并说了“这一点定了”）。含糊的否决、隔多轮的否决没有测。
- 提问时间固定在否决后 62–66 分钟（后台记忆已完成）。否决后 0–30 分钟这个窗口没有测。
- 臂 N 的首问发生时记忆为空：在一个从未用过助手的作品里，章节捕获在初稿保存 74 分钟后仍未启动，直到第一次助手请求开始后 37–59 秒才启动（3/3，Agent Trace `find all`）。因此臂 N 首问与臂 R/C 的记忆状态不同（后者有来自章节的人物条目），补充的第二次提问用于对齐这一点。
- 同一实例上有别的实验并行；延迟不代表单用户表现。

## 原始证据

- 每个会话：`sessions/CTL-MEM-<臂><序号>/`，其中 `quotes/neutral-answer.txt`（新对话回答全文）、`quotes/same-conversation-answer.txt`（臂 R）、`quotes/neutral-answer-second-with-chapter-memory.txt`（臂 N 补充）、`quotes/conv1-after-*.txt`（对话一全文）、`quotes/memory-entries-*.json`、`quotes/memory-settings-*.txt`、`calls.json`（每个 Run 的工具调用，含后台 Run）、`trace.jsonl`（Run 状态与服务端上报 token）、`events.jsonl`、`net.jsonl`、`shots/`、`phase1.json`、`phase2.json`、`result.json`、`metadata.json`。
- 汇总：`mem-control.json`。工具：`tools/`。
