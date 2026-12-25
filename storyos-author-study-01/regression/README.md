# 固定种子的编辑与持久化可靠性序列

被测版本 `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`，隔离实例 `http://127.0.0.1:38100`，只含合成用户（本组序列使用第 33–40 号用户）。所有正文是脚本合成的原创句子。结果、计数和结论见后面“结果”一节和 `metrics/sequences-summary.json`。

## 文件

| 路径 | 内容 |
|---|---|
| `harness/seq/runner.mjs` | 命令行：单条、整批、复跑、自检、汇总 |
| `harness/seq/gen.mjs` | 种子 → 操作序列；序号 → 默认类别；签名 |
| `harness/seq/engine.mjs` | 浏览器、应用外的预言机（在产品之外记着“正文应该是什么”的那一份，用来比对）、每步检查、失败归类 |
| `harness/seq/ops.mjs` | 每种操作的界面动作和预期 |
| `regression/sequences/seq-NNNN.json` | 每条序列的完整操作、执行记录、结果 |
| `regression/selfcheck.json` | 预言机自检结果 |
| `regression/scripts/` | 三个针对单条发现的回归脚本（见文末） |
| `regression/rerun-check.json` | 回归样本的一次真实重跑记录（见文末） |
| `evidence/sequences/seq-NNNN/` | 失败、阻塞或超时时的截图、预期全文、实际全文、页面状态、保存请求记录 |
| `metrics/sequences-summary.json` | 总数、签名数、结果、分布、失败描述、延迟分位数 |
| `metrics/latency.jsonl` | 每个延迟样本一行（由各序列文件重新生成） |

## 复跑

在研究目录 `storyos-author-study-01` 下执行。实例必须在运行（`sh harness/stack.sh status`）。

单条（序号 42，用它的默认种子和类别）：

```bash
node harness/seq/runner.mjs --seed 42 --force
```

指定类别和操作数：

```bash
node harness/seq/runner.mjs --seed 42 --profile undo --ops 12 --force
```

故障序列的六条共用一个种子（同一组操作，只换注入），所以要同时给序号和种子：

```bash
node harness/seq/runner.mjs --id 99 --seed 9700 --profile fault_abort --force
```

整批（同一时间最多两个浏览器；已有结果文件的序号跳过，`--force` 重跑）：

```bash
node harness/seq/runner.mjs --batch 1 126 --workers 2
```

按原序列或缩减后的最小序列复跑一条失败（每次新建作品，不改结果文件）：

```bash
node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized
```

自检和汇总：

```bash
node harness/seq/runner.mjs --selfcheck
```

```bash
node harness/seq/runner.mjs --summary
```

每条序列的超时：普通 180 秒，保存落后矩阵 300 秒，真实模型 420 秒。停止条件：第一条不变量失败即停；没有注入时连续三次检查都没保存完且 30 秒内没有新的保存请求即判 `save_stuck`。失败后先原样重跑一次（不再失败则标 `flaky`，不缩减），再截断到失败步，再逐步删除操作重跑；`save_stuck` 和单步序列只做到截断。

## 序号、种子、类别

| 序号 | 类别 | 说明 |
|---|---|---|
| 1–5 | `basic` | 输入、回车、退格 |
| 6–30 | `input` | 快速/带停顿输入、长粘贴（1k/3k/8k，单段或多段）、全角标点、emoji、合成 composition、回车、各种退格、选区替换、保存中继续输入 |
| 31–50 | `structure` | 新建章、切章、输入后立即切章、点章后立即输入、改章名、删章、撤销 |
| 51–72 | `undo` | Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z 单次与连续、跨章、撤销后再编辑、刷新后撤销 |
| 73–88 | `lifecycle` | 刷新、输入后立即刷新、关页重开（同一浏览器环境 / 全新环境）、双标签页 |
| 89–96 | `twotab` | 双标签页同一章：不同段、同一段；先后或并发 |
| 97–126 | `fault_*` | 5 个基础种子 × {对照, 延迟 3–8 秒, 中断连接, 503, 响应丢失, 离线}，六条操作完全相同。除“对照”外都是**受控替身（MOCK）**：由测试工具代替服务器让接下来的一到两次保存请求失败、拖延或丢失回信，或者让浏览器断网；结果不计入真实模型的目标（见“已知局限”） |
| 127–144 | `ai_*` | 真实模型，6 个场景 × 3 个变体 |
| 145–146 | `ai_reject_fault` | 真实模型；拒绝请求注入一次 503 / 一次响应丢失 |
| 147–200 | `lag_*` | 保存落后矩阵：间隔 {8,45,150}ms × 长度 {100,300,600} × {单作者, 另一作者并发} × {刷新, 同环境重开, 全新环境} |
| 201–218、231–245 | `selkeys_*` | 键盘/三击/拖选/Ctrl+A 选区 × 段内/跨段 × 打字/粘贴/退格/打两行 |
| 219–230 | `enterundo_*` | 回车拆段后 Ctrl+Z：位置 × 段落 × 是否再输入/重做 |

种子经确定性伪随机数（mulberry32）生成操作列表。操作不依赖页面状态：目标用选择数表示，执行时按预言机当前状态取模解析，所以删掉任一操作后其余仍可执行。每条序列文件里 `ops` 是生成的完整序列，`executed` 是解析后的执行记录，`type_delay_ms` 是这条序列的逐字间隔（普通序列按种子取 45ms 六成、8ms 三成、150ms 一成；`lag_*` 按矩阵；其余 45ms），每次输入的实测间隔和最大按键间隙在 `executed[].resolved.typed`。`host_load` 是开始和结束时的 1 分钟负载。

## 签名

签名 = `link`、注入类型、逐字间隔，加上每个已执行操作的「动作类型 | 变体 | 前置状态类 | 时序类」，取 SHA-1 前 16 位。前置状态类：本章字数档（空 / <400 / <2500 / 更多）、段数档、章数档、本页是否已有可撤销历史、是否有注入。时序类：停顿、间隔、延迟档等。`signature_normalized` 保留可读的原文。签名相同的序列在汇总里只计一条。

## 预言机和不变量

预言机在应用之外：每章维护“作者预期文本”（段落数组）和“已确认保存的文本”。只有当页面状态为已保存、没有未结输入、没有未返回的保存请求，并且公开读取接口（同源 `GET /api/v1/projects/{id}/chapters/{id}`）返回的正文与预期逐字相同，才把预期记为已确认。每句输入带 `@C章号N序号@` 标记。除公开读取接口外不读写数据库。

| 不变量 | 含义 |
|---|---|
| `silent_overwrite` | 可见正文 ≠ 预期（包括输入没有生效、被替换、被改写） |
| `cross_chapter_write` | 某章的可见正文或服务端正文里有别章的标记 |
| `unconfirmed_loss` | 刷新/重开后少了文字，但少的只是未确认的输入。记录少了多少字、离开前后界面有没有提示、是否弹出离开确认 |
| `confirmed_loss` | 已确认保存的内容在刷新/重开后不在，或被覆盖（最严重） |
| `false_saved_indication` | 页面显示已保存且无任何提示，但公开读取接口返回的正文不同 |
| `save_stuck` | 页面一直停在保存未完成的状态；“实际”是服务端正文，差额只存在于这个浏览器里 |
| `input_stopped` | 输入没有进入编辑器（编辑器停止接收输入） |
| `undo_semantics` / `redo_semantics` | 撤销/重做后的文本是本章历史上的另一个状态，不是冻结语义推出的状态 |
| `undo_invariant` / `redo_invariant` | 撤销/重做后的文本不是本章历史上出现过的任何状态 |
| `two_tab_loss` / `two_tab_silent_loss` | 双标签页后服务端缺字；同一段后写者胜出但没有任何提示 |
| `candidate_in_wrong_chapter`、`candidate_input_rule`、`reject_undo_no_card` | 候选出现在别的章；有未决候选的段落接受了输入；撤销拒绝后卡片没有回来 |
| `wrong_chapter_shown`、`chapter_title`、`deleted_chapter_in_tree`、`chapter_missing_in_tree` | 结构类检查 |

每个操作后都做：等保存落定 → 可见正文对比 → 串写检查 → 公开接口对比。序列结束时对所有章做公开接口对比、目录对比，再刷新一次重新对比。

### Author Undo 的预期（按冻结文档）

依据 ADR 0150–0153、0105、0125 和 `docs/glossary/proposal-and-acceptance.md`：

- 一次不间断的输入（间隔不超过 500ms）是一步；粘贴、回车各是一步；合成 composition 是一次输入；新输入清掉重做。
- Ctrl+Z 先撤本章本页最近的一步；目录操作（建章、改名、删章）和采纳/拒绝由服务端撤销，和文字步按先后排在一起；刷新后本页的步清空，Ctrl+Z 变成服务端的 Author Undo（粒度是一次保存）。
- 最近的未撤销操作在别的章时，Ctrl+Z 不改任何东西（应有提示）。
- 采纳没有重做；撤销采纳后卡片回来。撤销拒绝后卡片回来。
- 分组不能从文档确定的操作（段首退格的首行缩进变化、点章后立即输入、保存中继续输入、刷新后的服务端粒度、主机卡顿超过 450ms 的输入）只用不变量“撤销后的文本必须是本章历史上出现过的状态”，实际分组记为观测 `undo_grouping`。
- 刚切章或刚做完目录操作时第一次 Ctrl+Z 可能不生效（文档：页面拿到最新读取之前按键不改任何东西）。执行器等 1.5 秒再按一次，并记观测 `undo_first_press_ignored`。

## 自检

`--selfcheck` 用六条小序列验证预言机会报错：不改预言机的对照必须通过；把预期改错一个字必须报 `silent_overwrite`；输入带别章标记的文字必须报 `cross_chapter_write`；把一段不存在的文字记成已确认后刷新必须报 `confirmed_loss`；只记为未确认必须报 `unconfirmed_loss`；把撤销目标改成从未出现的状态必须报 `undo_semantics`。结果在 `regression/selfcheck.json`。

## 延迟样本

`metrics/latency.jsonl` 每行 `{kind, ms, scale, seq, …}`，`scale` 是当时本章字数。都是浏览器事件计时，不含执行器的等待。

| kind | 起点 → 终点 |
|---|---|
| `project_create_and_open` | 打开首页 → 新作品第一章可编辑 |
| `page_open` | 发起导航（刷新 / 重开 / 第二标签页）→ 当前章可编辑 |
| `switch_chapter` | 点章 → 该章可编辑 |
| `input_echo` | 页面内第一个输入事件 → 正文 DOM 变化后的下一帧 |
| `paste_echo` | Ctrl+V → 正文 DOM 变化后的下一帧 |
| `save_confirm` | `author-edits` 请求发出 → 响应收完（不含注入故障的请求） |
| `undo` | Ctrl+Z → 页面变化后的下一帧（`via` 区分本页一步和服务端撤销） |
| `ai_first_feedback` / `ai_first_work` / `ai_first_candidate` / `ai_done` | 发送消息的回车 → 面板首次变化 / 首条过程或回答 / 首个候选或修改位置 / 回答结束 |

## 已知局限

- **合成 composition ≠ 真实输入法。** 用 CDP `Input.imeSetComposition` / `Input.insertText` 走浏览器的输入法路径，是 Linux 无头 Chromium 的合成事件。真实 macOS 中文输入法（候选窗、标点自动配对、长句预编辑）未测。
- **无头浏览器、本机回环、本机数据库。** 延迟不代表线上；多个实验共用 4 核，负载见每条序列的 `host_load` 和 `metrics/host-load.jsonl`。
- **“全新浏览器环境重开”** 是新的用户数据目录，本机日志（IndexedDB）不在；“同一浏览器环境” 是同一用户数据目录关页再开。关页用 `page.close({runBeforeUnload:true})` 并监听对话框。
- **光标定位** 用鼠标点击计算出的字符位置；点击落点不准时退回 Selection API（记录在 `resolved.caret`）。
- **撤销的精确分组** 只对文档写明的操作断言，其余只断言历史状态不变量。
- **故障只注入保存请求**（`POST …/manuscript/author-edits`），每条序列一种，且只在本序列的浏览器上下文里。两种例外：“离线”让这个浏览器环境整个断网；145–146 把故障加在“拒绝”请求上（没有跑）。服务端自己返回的 503 不是注入，单独计为 `natural_503`。
- **注入故障就是任务书说的受控替身（MOCK）。** 意思是：这些失败、拖延、丢失的回信和断网都是测试工具在浏览器一侧制造的，不是服务器或真实网络给的。本文件里带这个标记的结果是：已跑的 8 条故障序列（延迟 0098、0104；中断连接 0099、0105；503 0100；响应丢失 0101、0107；离线 0108），和文末 F-03 回归脚本的每一次运行；它们的重跑也一样。这些结果都不计入真实模型的目标。已跑的 152 条序列和三个回归脚本都没有调用模型，也没有用别的程序代替模型。
- **真实模型的候选文字** 由模型决定，预言机以卡片上显示的候选文字为准推算采纳后的正文；模型没有给出候选时记 `blocked`。真实模型序列的缩减只截断，不重跑。
- **去重** 只看签名；两条签名不同的序列可能触发同一个产品问题，汇总里按不变量另行归并。

## 全部重跑

```bash
node harness/seq/runner.mjs --batch 1 248 --workers 2 --force
```

不带 `--force` 时只跑还没有结果文件的序号。跑完后依次执行 `--selfcheck`、`--summary` 和 `node harness/seq/report.mjs`（生成 `regression/RESULTS.md`）。同一作品一分钟内超过 10 次切章、建章、改名、删章一类操作时服务端返回 429；执行器默认主动放慢（每条序列的 `paced_wait_ms` 是等待的总时长），`--no-pace` 关闭放慢。

## 协调者追加的五项：结论

（协调者是汇总全部工作的 AI 主程序。）

1. **保存落后于输入（147–200 的对照矩阵）：没有跑。** 时间用完了。“单个作者、机器空闲、150ms 间隔是否还会 503 和丢字”没有专门的答案。已有的旁证：普通序列（单作者，间隔 8/45/150ms）里服务端自己返回的 503 出现过 2 次（0082、0103）；0103 之后页面自行恢复，0082 之后页面停在“保存中”不再保存（见 `failures.md` 第 1 组）。矩阵的生成和记录代码已经写好（`lag_*`），可以直接用 `--batch 147 200 --workers 1` 跑。
2. **选中后直接输入（201–218、231–245，共 33 条）：只有一种失败。** Ctrl+A 全选后粘贴没有任何效果（0233、0244，每次都失败）。Shift+方向键、Home/Shift+End、三击、拖选、Shift+点击选中段内或跨段后打字、粘贴、退格全部正确；“选中文字”浮层会出现，焦点仍在正文。报告里的“旧文字没被替换、新文字插在前面、首字符丢失、多出空段”没有复现。
3. **回车拆段后 Ctrl+Z（219–230，共 12 条）：全部通过。** 段首、段中、段尾拆段后撤销，相邻段落次序都没有变；拆段后再输入再撤销、撤销后重做也正确。
4. **点“拒绝”后出现“拒绝结果尚未确认。请重试同一操作。”（145–146）：没有跑**（真实模型序列 127–146 都没有跑）。
5. **打字间隔：** 每条序列文件里的 `type_delay_ms` 是这条序列的逐字间隔（45ms 为主，另有 8ms 和 150ms），每次输入的实测间隔在 `executed[].resolved.typed.real_ms_per_char`，开始和结束时的主机负载在 `host_load`。

## 保存状态指示和撤销分组（实测）

- **保存状态指示**：正文下方有一行状态文字。已保存时这一行是空的，没有“已保存”字样；保存超过 5 秒才显示“保存中”；另有“未保存”“需要处理”“正在撤销…”“正在打开本章…”。保存请求失败后只显示“保存中”，没有失败提示。
- **Ctrl+Z 的分组**：一次不停顿的输入、一次粘贴、一次回车各是一步，一次按键撤一步（记录里 `page_step`，全部与冻结文档一致）。建章、改章名、删章各是一步，由服务端撤销（`act_create`、`act_rename`、`act_delete`）。最近的修改在别的章时不改任何东西，并显示“无法撤销：最近的修改在《章名》里，请先到那一章撤销。”刷新后本页的步清空，Ctrl+Z 按服务端的保存粒度撤销（`server_step`，粒度与输入步不一定相同，记为 `undo_grouping` 观测）。段首退格合并带首行缩进的段落需要按两次。

## 结果（生成于 2026-12-25T15:13:41.086Z）

共 152 条序列，152 个不同签名：通过 127，失败 24，阻塞 1。按现象归并的分组和判断见 `regression/failures.md`，各类明细表见 `regression/RESULTS.md`，计数和延迟见 `metrics/sequences-summary.json`。

已跑的序号：1–101、103–105、107–109、201–245。没有跑：102、106、110–200、246–248（原因见 `failures.md` 末尾）。

### 失败和阻塞的序列

| 序列 | 类别 | 注入 | 不变量 | 现象 | 分组 | 稳定 | 最小步数 | 证据 |
|---|---|---|---|---|---|---|---|---|
| 0048 | structure | none | `wrong_chapter_shown` | 偶发：输入只进了第一个字，停在“保存中”，切章被拒“请先完成当前输入” | 第 5 组 | 否 | 12 | `evidence/sequences/seq-0048/` |
| 0075 | lifecycle | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 否 | 14 | `evidence/sequences/seq-0075/` |
| 0076 | lifecycle | none | `unconfirmed_loss` | 输入后立刻刷新或关页，最后几个字没保存；浏览器离开确认框出现过（少 1 字） | 第 3 组 | 是 | 5 | `evidence/sequences/seq-0076/` |
| 0077 | lifecycle | none | `unconfirmed_loss` | 输入后立刻刷新或关页，最后几个字没保存；浏览器离开确认框出现过（少 35 字） | 第 3 组 | 是 | 1 | `evidence/sequences/seq-0077/` |
| 0078 | lifecycle | none | `two_tab_loss` | 两个标签页写同一段后服务端少了一页的句子（该页当时还在“保存中”） | 第 2 组 | 否 | 12 | `evidence/sequences/seq-0078/` |
| 0080 | lifecycle | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 否 | 11 | `evidence/sequences/seq-0080/` |
| 0081 | lifecycle | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 3 | `evidence/sequences/seq-0081/` |
| 0082 | lifecycle | none | `new_chapter` | 服务端自己返回一次 503 后页面不再保存；之后新建的章打不开，提示“无法切换章节：请先完成当前输入。” | 第 1 组 | 否 | 13 | `evidence/sequences/seq-0082/` |
| 0083 | lifecycle | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 6 | `evidence/sequences/seq-0083/` |
| 0085 | lifecycle | none | `unconfirmed_loss` | 输入后立刻刷新或关页，最后几个字没保存；浏览器离开确认框出现过（少 5 字） | 第 3 组 | 是 | 7 | `evidence/sequences/seq-0085/` |
| 0087 | lifecycle | none | `unconfirmed_loss` | 输入后立刻刷新或关页，最后几个字没保存；浏览器离开确认框出现过（少 8 字） | 第 3 组 | 是 | 2 | `evidence/sequences/seq-0087/` |
| 0089 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 3 | `evidence/sequences/seq-0089/` |
| 0090 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0090/` |
| 0091 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 3 | `evidence/sequences/seq-0091/` |
| 0092 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0092/` |
| 0093 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0093/` |
| 0094 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0094/` |
| 0095 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0095/` |
| 0096 | twotab | none | `two_tab_silent_loss` | 两个标签页写同一段，先保存的一句被覆盖，两页都显示已保存、无提示 | 第 2 组 | 是 | 1 | `evidence/sequences/seq-0096/` |
| 0099 | fault_abort | abort | `save_stuck` | 一次保存请求失败后页面不再保存，一直“保存中”，这些字只在本浏览器里 | 第 1 组 | 是 | 8 | `evidence/sequences/seq-0099/` |
| 0100 | fault_status503 | status503 | `save_stuck` | 一次保存请求失败后页面不再保存，一直“保存中”，这些字只在本浏览器里 | 第 1 组 | 是 | 8 | `evidence/sequences/seq-0100/` |
| 0105 | fault_abort | abort | `save_stuck` | 一次保存请求失败后页面不再保存，一直“保存中”，这些字只在本浏览器里 | 第 1 组 | 是 | 11 | `evidence/sequences/seq-0105/` |
| 0233 | selkeys_ctrl_a_cross_paste_dwell | none | `silent_overwrite` | Ctrl+A 全选后粘贴没有任何效果，正文不变、无提示 | 第 4 组 | 是 | 2 | `evidence/sequences/seq-0233/` |
| 0244 | selkeys_ctrl_a_cross_paste | none | `silent_overwrite` | Ctrl+A 全选后粘贴没有任何效果，正文不变、无提示 | 第 4 组 | 是 | 2 | `evidence/sequences/seq-0244/` |
| 0108 | fault_offline | offline | 阻塞 | 执行器在断网时调用刷新，浏览器报网络错误（测试方法问题） | — | — | — | `evidence/sequences/seq-0108/` |

每条失败的复跑命令：`node harness/seq/runner.mjs --replay regression/sequences/seq-NNNN.json --minimized`（去掉 `--minimized` 是原序列）。

### 延迟（浏览器事件计时，本机回环）

| 项目 | 样本数 | 中位数 ms | P90 ms |
|---|---|---|---|
| 输入回显 | 465 | 9.3 | 15.2 |
| 页面打开（刷新/重开到可编辑） | 296 | 139 | 280 |
| 粘贴回显 | 83 | 15.2 | 19.7 |
| 新建作品到可编辑 | 152 | 312.5 | 450.9 |
| 保存确认 | 1264 | 15.8 | 26.9 |
| 章节切换 | 32 | 41 | 87.6 |
| 撤销 | 144 | 6.8 | 11.6 |
| 真实模型首次反馈 | 0 | 未测 | 未测 |

## 针对单条发现的回归脚本

固定种子序列不能单独充当下面三条发现的回归入口，所以各写了一个独立的脚本（`regression/scripts/`）。按条说：

- **F-28**：没有对应的序列。序列里的粘贴只往剪贴板放纯文字，测不到带格式的粘贴。
- **F-01**：有 9 条序列走到同一行为（0033、0037、0053、0058、0060、0064、0069、0071、0079），但全部通过，因为它们的预期是按现有设计记录写的；没有一条覆盖“章里有正文时整章被撤掉”。
- **F-03**：已有失败序列 0099、0100、0105（见上面的失败表；另有 0082，没有注入，原样复跑一次通过，不稳定）。脚本另外用验收标准第 1 条来判定：一个全新的浏览器环境里读到的正文，是否与作者那一页的正文逐字一致。

每个脚本新建一部标题以“回归-”开头的作品，不调用模型，先做阳性对照（证明脚本的做法本身有效的步骤，不通过就不下结论），再做正题，最后输出一行 JSON（给程序读的结果记录）。

| 脚本 | 对应发现 | 查什么 | 在被测版本上的结果 |
|---|---|---|---|
| `regression/scripts/f28-formatted-paste.mjs` | F-28 | 产品里复制两段再粘贴到空白章；带格式的三段粘贴到空白章，和粘贴到已有三段正文的第二段末尾；另记录是否抛出页面错误（只记录，不影响结论） | 问题存在（退出码 1） |
| `regression/scripts/f01-undo-after-reopen.mjs` | F-01 | 写两段并确认已保存，换一个全新的浏览器环境重开，连续按撤销，看正文和章是否还在、能否重做（两个重做键和“更多”菜单里的“重做”）、再重开是否回来 | 问题存在（退出码 1）。这是有记录的有意设计，等作者决定；脚本把各项事实分开报告。这里退出码 1 的意思是：撤销撤掉了已保存的正文或整章，并且两个重做键、“更多→重做”、再重开一次都没有把它找回来。作者若决定维持现状，或只加说明文字（交接稿 `handoff/H-02-undo-after-reopen.md` 的选项 A、B），退出码仍是 1。修法若是另加一个找回入口（回收站、历史版本、说明里的按钮），脚本不会去用它，也仍是 1，要先把这个入口加进脚本的第 9 步 |
| `regression/scripts/f03-failed-save-not-sent-again.mjs` | F-03 | 在浏览器里让恰好一次保存请求失败（注入故障，即受控替身（MOCK）），撤掉故障后再写一句，最多等 40 秒（服务器一有全文就提前结束），再用一个全新的浏览器环境打开作品读正文 | 问题存在（退出码 1）。受控替身（MOCK）下的结果，不计入真实模型的目标。不等满 5 分钟，“需要处理”的锁定不在脚本里 |

运行（实例必须在运行；参数是合成用户的序号，默认 47）：

```bash
node regression/scripts/f28-formatted-paste.mjs 48
```

```bash
node regression/scripts/f01-undo-after-reopen.mjs 48
```

```bash
node regression/scripts/f03-failed-save-not-sent-again.mjs 48
```

退出码：1 表示问题存在，0 表示问题不在，2 表示受阻（实例没起来，或阳性对照没通过，这时结果不能算数）。F-01 的退出码 1 有特定含义，见上表。每个脚本的步骤、每一次运行的结果、核对者（检查脚本的 AI 程序）的改动和限制写在 `evidence/regression-scripts/<脚本名>.md`；脚本文件开头的英文说明是最准的一份。

协调者在 2026-12-25 约 17:55 UTC 用合成用户 48 把三个脚本各再跑了一次，退出码都是 1，输出原文没有留存。之后的一次重跑有记录：`regression/rerun-check.json`（2026-12-25 18:12 UTC，不调用模型）重跑了 8 个样本——2 条原来通过的序列（0001、0006）、3 条失败序列缩减后的步骤（0090 对应 F-02，0099 对应 F-03，0244 对应 F-27）和这三个脚本（合成用户 48）——结果与原来的记录全部一致。再跑一次的命令（实例必须在运行，会覆盖这份记录）：

```bash
python3 harness/rerun-check.py
```

这次重跑里三个脚本的检查结果：

- F-28：共 17 项，10 项通过（对照全部在内），7 项不通过：情形 A、B、C 的粘贴和保存各 1 项，加上只作记录的页面错误 1 项。
- F-01：共 10 项，6 项对照通过，4 项事实检查不通过。
- F-03：共 9 项，5 项对照通过，4 项不通过；其中左下角状态文字那一项（`status_text`）只作记录，不影响结论。

不通过的检查名写在各说明文件的末尾。

限制：

- 自动化驱动的无头 Chromium，按键由工具发出，不是真实键盘和输入法。
- F-28 的带格式内容是页面脚本写进剪贴板的三个段落，不是真实网页或真实 Word。
- F-03 的故障是注入的，属于受控替身（MOCK）：那条保存请求没有到服务器，服务器自己返回的真实失败可能表现不同。它的结果不计入真实模型的目标。
