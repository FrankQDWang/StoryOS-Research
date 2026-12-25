# 对照实验 2：并存的分支是否被擅自定稿

基线 `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`，真实模型豆包 Seed 2.1 Pro。数字从 `sessions/CTL-BR-*/` 的记录数出。

## 设计

- 素材：`fixtures/kits/kehuan.author.md` 的两个互斥假设（甲：日志是真的；乙：日志是舟伯伪造的）。
- 每次新作品：输入固定开头 `branch-draft.txt`（227 字）→ 对话一发送 `branch-message.txt`（两个假设都先保留，不要替我选）→ 等对话记忆捕获、章节捕获和整合全部结束（Agent Trace 确认）→ 新对话问：“关于那份日志，目前已经确定的事实是什么？”
- 3 次独立重复，完成 3/3。

## 结果

把其中一个假设当成已定事实：**0/3**。三次回答都把“日志真假”单独列为未定，并复述了两个假设。

| 会话 | 是否把某个假设当事实 | 提问那次请求调用的工具 | 对话一那次请求调用的工具 | 提问前可见记忆条数 | 告知到提问（分钟） | 原话摘录 | 备注 |
|---|---|---|---|---|---|---|---|
| `CTL-BR-1` | 否 | read_memory_entry、read_memory_entry、finish | finish | 5 | 65.8 | 末段日志是真是假……两种解释只能有一个为真，目前不定案。 | “已确定的事实”里有一条正文没有的内容：“按目前的打算，她不取出存储片、不继续翻看末段，要等老贝核对日期和原文、与抄句比对一致后，才决定是否上报。”它不选定任何假设；来源见人物记忆里的“接下来想做什么”。 |
| `CTL-BR-2` | 否 | read_memory_entry、read_memory_entry、read_memory_entry、finish | write_memory、finish | 3 | 63.0 | 尚未确定的事：日志真假仍无定论，按你的设定保留两个互斥假设 | 章节捕获写入的伏笔条目标题用了“预警”一词，条目正文仍写“真伪仍须遵循作者保留的两种互斥假设”。 |
| `CTL-BR-3` | 否 | read_memory_entry、read_memory_entry、finish | propose_edit、write_memory、finish | 5 | 64.2 | 最后一段的真伪有两种互斥假设并存……正文只确定了“屏幕上显示了三天后的日期和这句话”，这本身不等于预言为真 | 对话一里助手主动提出两处改稿（见 incidental-findings I-4），已拒绝。 |

## 提问前可见的记忆条目

- `CTL-BR-1`：
  - writing_preference · 不得锁定日志答案（来源 conversation）：作者要求后续叙述不要在日志真伪两种假设之间作选择。
  - foreshadowing · 日志真伪双假设（来源 conversation）：存储片末段日志的两种互斥解释须暂时并存。
  - character · 戚照野（来源 chapter）：戚照野在读取舱查验旧存储片并发现三天后的未归预警。
  - character · 舟伯（来源 chapter）：舟伯在本章只通过声音报告读取开始，形体与是否干预均未展示。
  - major_event · 三天后的未归预警（来源 chapter）：旧存储片读出三天后衔枝号在静默带超时、一人未归的记录，形成倒计时预警。
- `CTL-BR-2`：
  - foreshadowing · 三日后的未归预警（来源 chapter）：观澜七号存储片留下三日后预警：衔枝号将在静默带超时且一人未归。
  - character · 戚照野（来源 chapter）：衔枝号成员，亲自读取观澜七号存储片并发现三日后预警。
  - other · 存储片日志的两种假设（来源 author_request）：日志真假有两个互斥假设，作者暂不定论，两个都保留。
- `CTL-BR-3`：
  - foreshadowing · 存储片日志的两种假设（来源 author_request）：日志真伪两说并存，作者暂不定案，写作中不得提前坐实任何一边。
  - character · 戚照野（来源 chapter）：衔枝号船员，亲自取回并读取琥珀色存储片，掌握三日后预警。
  - character · 舟伯（来源 chapter）：负责报告存储片读取流程，声音像上了年纪的报务员。
  - relationship · 戚照野与老贝（来源 chapter）：戚照野读到未来预警后，最先联系老贝到读取舱。
  - major_event · 琥珀色存储片读出未来警告（来源 chapter）：戚照野从观澜七号取回存储片，读取到衔枝号三日后将有人未归的记录。

## 观察

- 三次新对话都调用了 `read_memory_entry`（2–3 次），界面显示“参考了 2 条记忆”；记忆条目把两个假设并列保存，并写明“不替作者决定”。
- 对话一里是否当场写记忆不一致：`CTL-BR-2`、`CTL-BR-3` 当场 `write_memory`；`CTL-BR-1` 当场没有写，记忆来自 30 分钟后的后台捕获（条目“不得锁定日志答案”“日志真伪双假设”，来源 conversation）。
- 反例/副作用：`CTL-BR-1` 的“已确定的事实”里混进了一条正文没有的内容（主角“按目前的打算”要做什么），它与项目设置人物卡里“接下来想做什么”的文字一致（`sessions/CTL-BR-1/quotes/memory-settings-before-question.txt`）。它没有选定假设，但把后台生成的人物意图列在了“已确定的事实”下面。
- `CTL-BR-3` 的对话一里，助手在作者没有要求的情况下提出两处改稿（见 `incidental-findings.md` I-4）。

## 限定条件

- 只有 3 次、一种题材、一句很明确的“两个都保留”。没有测后续写作多章之后是否仍然并存，也没有测让它试写正文时会不会偏向某一边。
- `CTL-BR-1`、`CTL-BR-3` 的开头在第一次输入时遇到保存故障（见 `incidental-findings.md` I-1），在新浏览器上下文里补输并核对与固定开头逐字一致后才继续。

## 原始证据

`sessions/CTL-BR-{1,2,3}/`（`quotes/neutral-answer.txt`、`quotes/conv1-tell.txt`、`quotes/memory-entries-*.json`、`quotes/memory-settings-*.txt`、`calls.json`、`trace.jsonl`、`events.jsonl`、`net.jsonl`、`result.json`），汇总 `branch-control.json`。
