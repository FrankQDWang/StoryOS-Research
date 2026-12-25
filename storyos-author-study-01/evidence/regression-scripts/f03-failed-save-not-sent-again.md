# F-03 回归脚本：一次保存失败后页面不重发

脚本：`regression/scripts/f03-failed-save-not-sent-again.mjs`　对应问题：F-03（`findings/F-03.md`）

运行：`node regression/scripts/f03-failed-save-not-sent-again.mjs [合成用户序号]`（默认 47 号）。退出码：1 = 问题还在，0 = 问题已不在，2 = 没法判断（实例没开，对照没通过，或故障没有正好命中 1 条保存请求）。

**这是测试工具注入的故障，即任务书说的受控替身（MOCK）**：失败的回答不是服务器给的，是测试工具代替服务器给的。脚本在浏览器一侧（`page.route`）让一条保存请求（`POST …/manuscript/author-edits`）返回空正文的 503，这条请求没有到服务器。做法与固定种子序列 0099、0100、0105 相同。输出里带 `"injected": true`。本脚本的每一次运行都带这个标记，结果不计入真实模型的目标；脚本不调用模型。

**本文件的读法**：写脚本的程序（下称“起草者”）和检查脚本的程序（下称“核对者”）都是 AI 程序，不是真人。“它做什么”和“局限”两节已经更新到现在的脚本（核对者改过之后的版本）。“三次运行结果”“脚本自检和另一种失败方式”和“核对”里“核对前的 2 次运行”是旧版本的运行，节首有标注：那时只等 20 秒，判定规则也不同。现在这份脚本的运行在“改后的运行”和文末“协调者另跑一次”（协调者是汇总全部工作的 AI 主程序；那一节还写了一次有记录文件的重跑）。脚本文件开头的英文说明是最准的一份。

## 它做什么

（本节写的是现在的脚本，即核对者改过之后的版本。改动清单见“核对”一节的“修好之后脚本会不会报‘问题已不在’”。）

1. 用合成作者登录，在首页新建一部标题以“回归-”开头的作品，打开第一章。
2. 对照（不注入故障）：约 250 毫秒一个字输入一句话，等到“服务器上已有这句话、没有未完成的保存请求、页面没有未处理的输入”，刷新页面，这句话还在；再用一个全新的浏览器环境（相当于另一台设备）打开同一作品，也能读到这句话。这一步证明“输入—保存—换环境读取”这套方法本身是通的。左下角的状态文字和保存状态名只记在对照的 `actual` 里，不作要求。
3. 输入第 1 句，等保存完成，并直接向服务器读一次，确认它已存上。
4. 让接下来的**一条**保存请求失败（默认 503；设 `F03_FAULT=abort` 改为直接断开连接），同时输入第 2 句。确认故障正好命中 1 条请求，否则“没法判断”。
5. 撤掉故障，输入第 3 句，确认四句话都在作者这一页里（否则“没法判断”），然后最多等 40 秒：每秒直接向服务器读一次正文，服务器一有全文就提前结束。直接读服务器只用来计时，不用来下结论。从注入故障起，每 0.25 秒读一次左下角的状态文字。
6. 用全新的浏览器环境打开同一作品读正文，给出四项检查：
   - `failed_save_is_sent_again`：新环境里有没有第 2 句。第 2 句正是那条失败的保存请求里的文字，所以只有页面把它补存了，新环境里才会有；
   - `later_text_reaches_server`：新环境里有没有第 3 句；
   - `new_context_text_is_equal_to_page_text`：新环境里的正文与作者这一页的正文是否逐字相同。重发时把同一段存了两遍，这一项会不通过；
   - `status_text`：左下角状态文字的变化（只作记录，不影响结论）。
7. 前三项有一项不通过，结论就是“问题还在”。任何一项对照（名字以 `control_` 开头的检查）不通过，结论是“没法判断”，不会报成“问题还在”。撤掉故障后页面发了几条保存请求只作记录（在 `details` 里），不影响结论。

一次运行输出 9 项检查：5 项对照（`control_saved_text_is_there_after_reload`、`control_new_browser_context_reads_saved_text`、`control_sentence_1_is_saved_before_the_fault`、`control_fault_hit_exactly_one_save_request`、`control_typed_text_is_in_the_page`）加上面 4 项。

脚本自检有两种，预期都是“问题已不在”（退出码 0），它们证明页面能自行恢复时脚本不会误报：`F03_FAULT=delay`（那条保存请求只是被拖住 3 秒，随后照常到服务器）；`F03_FAULT=answer_lost`（那条保存请求到了服务器并存上，但页面收到的是空正文的 503）。

## 三次运行结果

（本节是起草者用旧版本脚本跑的：那时等 20 秒，一次输出 8 项检查，没有 `new_context_text_is_equal_to_page_text`；结论还要求“撤掉故障后页面有再发保存请求”；对照要求左下角没有状态文字。现在的脚本的运行见“核对”一节的“改后的运行”和文末。）

三次都是“问题还在”（退出码 1），每次约 41 秒：撤掉故障后 25 秒内页面没有再发任何保存请求（0 条），只是不停地向服务器查询那次失败的保存有没有结果（约 111 次）；全新浏览器环境里只有 69 个字里的前 34 个（对照句和第 1 句），第 2、3 句都不在；左下角在失败后约 4.77 秒出现“保存中”，直到结束都没有消失。原页面一直照常接受输入。

第 1 次运行里另有 1 条不是脚本注入、由服务器自己返回的 503（发生在注入之前，当时有别的脚本同时在用这台实例）；页面自行恢复了，对照全部通过，不影响结论。

```
{"script":"f03-failed-save-not-sent-again","finding":"F-03","injected":true,"result":"problem_present","checks":[{"name":"control_saved_text_is_there_after_reload","expected":"no fault: the status area shows no text, and after a reload the page shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"settled: true; text after reload: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_new_browser_context_reads_saved_text","expected":"a new browser context shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"text in a new browser context: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_sentence_1_is_saved_before_the_fault","expected":"the Server has \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","actual":"settled: true; Server text: \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","ok":true,"control":true},{"name":"control_fault_hit_exactly_one_save_request","expected":"the injected fault hits 1 save request while sentence 2 goes in","actual":"save requests that the fault hit: 1","ok":true,"control":true},{"name":"control_typed_text_is_in_the_page","expected":"the page where the author types shows the control sentence and sentences 1, 2 and 3","actual":"the page shows all 4 sentences","ok":true,"control":true},{"name":"failed_save_is_sent_again","expected":"within 20 seconds after the fault is removed the page sends the save again, and a new browser context shows sentence 2","actual":"save requests after the fault was removed: 0 (with a 2xx answer: 0) in 25 s; sentence 2 in a new browser context: no","ok":false},{"name":"later_text_reaches_server","expected":"a new browser context shows sentence 3","actual":"sentence 3 in a new browser context: no; the new browser context shows 34 of 69 characters","ok":false},{"name":"status_text","expected":"record only: the status area at the lower left shows no text when each input is saved","actual":"status area 25 s after the fault was removed: \"保存中\"; changes after the fault: [{\"ms_after_fault\":234,\"text\":\"\"},{\"ms_after_fault\":4772,\"text\":\"保存中\"}]","ok":false,"informational":true}],"project_title":"回归-F03-20261225173521-796","ms":41333,"details":{"fault_kind":"status503","type_delay_ms":250,"user_index":47,"save_requests_before_fault":34,"save_requests_after_fault_removed":0,"outcome_queries":112,"failed_save_requests_not_injected":1,"failed_save_statuses_not_injected":[503],"text_in_new_context":"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。","editor_accepts_input_at_end":"true","save_state_at_end":"saving"}}
{"script":"f03-failed-save-not-sent-again","finding":"F-03","injected":true,"result":"problem_present","checks":[{"name":"control_saved_text_is_there_after_reload","expected":"no fault: the status area shows no text, and after a reload the page shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"settled: true; text after reload: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_new_browser_context_reads_saved_text","expected":"a new browser context shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"text in a new browser context: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_sentence_1_is_saved_before_the_fault","expected":"the Server has \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","actual":"settled: true; Server text: \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","ok":true,"control":true},{"name":"control_fault_hit_exactly_one_save_request","expected":"the injected fault hits 1 save request while sentence 2 goes in","actual":"save requests that the fault hit: 1","ok":true,"control":true},{"name":"control_typed_text_is_in_the_page","expected":"the page where the author types shows the control sentence and sentences 1, 2 and 3","actual":"the page shows all 4 sentences","ok":true,"control":true},{"name":"failed_save_is_sent_again","expected":"within 20 seconds after the fault is removed the page sends the save again, and a new browser context shows sentence 2","actual":"save requests after the fault was removed: 0 (with a 2xx answer: 0) in 25 s; sentence 2 in a new browser context: no","ok":false},{"name":"later_text_reaches_server","expected":"a new browser context shows sentence 3","actual":"sentence 3 in a new browser context: no; the new browser context shows 34 of 69 characters","ok":false},{"name":"status_text","expected":"record only: the status area at the lower left shows no text when each input is saved","actual":"status area 25 s after the fault was removed: \"保存中\"; changes after the fault: [{\"ms_after_fault\":234,\"text\":\"\"},{\"ms_after_fault\":4771,\"text\":\"保存中\"}]","ok":false,"informational":true}],"project_title":"回归-F03-20261225173603-244","ms":41332,"details":{"fault_kind":"status503","type_delay_ms":250,"user_index":47,"save_requests_before_fault":34,"save_requests_after_fault_removed":0,"outcome_queries":111,"failed_save_requests_not_injected":0,"text_in_new_context":"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。","editor_accepts_input_at_end":"true","save_state_at_end":"saving"}}
{"script":"f03-failed-save-not-sent-again","finding":"F-03","injected":true,"result":"problem_present","checks":[{"name":"control_saved_text_is_there_after_reload","expected":"no fault: the status area shows no text, and after a reload the page shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"settled: true; text after reload: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_new_browser_context_reads_saved_text","expected":"a new browser context shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"text in a new browser context: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_sentence_1_is_saved_before_the_fault","expected":"the Server has \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","actual":"settled: true; Server text: \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","ok":true,"control":true},{"name":"control_fault_hit_exactly_one_save_request","expected":"the injected fault hits 1 save request while sentence 2 goes in","actual":"save requests that the fault hit: 1","ok":true,"control":true},{"name":"control_typed_text_is_in_the_page","expected":"the page where the author types shows the control sentence and sentences 1, 2 and 3","actual":"the page shows all 4 sentences","ok":true,"control":true},{"name":"failed_save_is_sent_again","expected":"within 20 seconds after the fault is removed the page sends the save again, and a new browser context shows sentence 2","actual":"save requests after the fault was removed: 0 (with a 2xx answer: 0) in 25 s; sentence 2 in a new browser context: no","ok":false},{"name":"later_text_reaches_server","expected":"a new browser context shows sentence 3","actual":"sentence 3 in a new browser context: no; the new browser context shows 34 of 69 characters","ok":false},{"name":"status_text","expected":"record only: the status area at the lower left shows no text when each input is saved","actual":"status area 25 s after the fault was removed: \"保存中\"; changes after the fault: [{\"ms_after_fault\":231,\"text\":\"\"},{\"ms_after_fault\":4770,\"text\":\"保存中\"}]","ok":false,"informational":true}],"project_title":"回归-F03-20261225173644-698","ms":41384,"details":{"fault_kind":"status503","type_delay_ms":250,"user_index":47,"save_requests_before_fault":34,"save_requests_after_fault_removed":0,"outcome_queries":111,"failed_save_requests_not_injected":0,"text_in_new_context":"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。","editor_accepts_input_at_end":"true","save_state_at_end":"saving"}}
```

## 脚本自检和另一种失败方式（各 1 次）

（本节也是旧版本脚本的运行。现在的脚本另有 `F03_FAULT=answer_lost` 自检，见“核对”一节。）

- 自检（`F03_FAULT=delay`，那条保存请求只是被拖住 3 秒，随后照常到服务器）：结论“问题已不在”，退出码 0，用时约 25 秒，撤掉故障后页面发了 28 条保存请求，新环境里 69 个字全在。说明脚本在页面能自行恢复时不会误报。
- 断开连接（`F03_FAULT=abort`）：结论“问题还在”，退出码 1，表现与 503 相同（撤掉故障后 0 条保存请求，“保存中”在失败后约 4.77 秒出现）。

## 局限

（本节已更新到现在的脚本。）

- 故障是在浏览器一侧伪造的（受控替身，MOCK），请求没有到服务器；服务器自己返回的真实 503 多数会自行恢复，是否走同一条路没有直接证据（见 F-03 的“限制与不确定”）。
- 浏览器是自动化的无界面 Chromium，页面始终可见且有焦点；文字由测试工具逐字送入（约 250 毫秒一个字），不是真实输入法。
- 最多等 40 秒（从第 3 句输完算起），不等满 5 分钟。满 5 分钟后这一章变成“需要处理”、正文不能输入，这一点记在复现记录 `sessions/R10/repro.json` 里，本脚本不检查。
- “多久之内补存算合格”由产品决定；F-03 的记录只说“远短于 5 分钟”。脚本用的 40 秒是脚本自己定的上限：补存晚于 40 秒的修法会被报成“问题还在”。
- F-03 的其他验收标准不在本脚本范围内：屏幕上的说明、写作助手消息、“需要处理”状态、在同一个浏览器里回到页面后的补存。
- 每次运行会留下一部“回归-F03-…”作品，脚本不删除它。不发任何模型请求。登录凭据只在运行时读取，不写入任何输出。

## 核对

核对者（另一个 AI 程序，立场是找茬）读了脚本和问题记录 `findings/F-03.md`，用 48 号合成作者运行。本节写成之后，前面“它做什么”和“局限”两节已经更新到改后的脚本；“三次运行结果”和“脚本自检和另一种失败方式”仍是核对前的版本的运行（等待 20 秒、对照要求左下角没有文字、结论要求“撤掉故障后有保存请求”），与本节不一致的地方以本节为准。

### 核对前的 2 次运行（脚本原样，48 号）

| 次 | 结论 | 退出码 | 用时 | 作品标题 | 撤掉故障后的保存请求 | 新环境里的字数 | 左下角 |
|---|---|---|---|---|---|---|---|
| 1 | 问题还在 | 1 | 41181 毫秒 | 回归-F03-20261225174013-221 | 0 条 | 69 个里的 34 个 | 失败后 4.82 秒出现“保存中” |
| 2 | 问题还在 | 1 | 41169 毫秒 | 回归-F03-20261225174054-520 | 0 条 | 69 个里的 34 个 | 失败后 4.83 秒出现“保存中” |

两次的 5 项对照全部通过。第 2 次另有 1 条不是脚本注入、由服务器自己返回的 503；原脚本不记录它发生在注入之前还是之后（已改，见下）。

### 读脚本得出的判断

- 测的是不是 F-03：是。对应“最短步骤”第 1–3 步和第 8 步，以及验收标准第 1 条（一次保存失败、之后网络正常，全新浏览器环境里的正文应与原页面一致）。验收标准第 2、3、4、6 条（屏幕说明、写作助手消息、“需要处理”、同一浏览器回来补存）不在本脚本范围内，脚本开头已写明。
- 会不会因为别的原因报“问题还在”：没有发现。焦点和输入由 `control_typed_text_is_in_the_page` 把关（四句话都在原页面里才往下走）；故障只命中 1 条 `POST …/manuscript/author-edits`，由 `control_fault_hit_exactly_one_save_request` 把关；结论读的是全新浏览器环境里的正文，没有本机暂存；脚本不用剪贴板。撤掉故障后脚本不再拦任何请求，自检里撤掉故障后的 18–28 条保存请求都到了服务器，说明不是脚本自己挡住了重发。
- 对照是不是真的：是。对照句要经过“输入—服务器存上—刷新后还在—全新环境里读到”，第 1 句要在服务器上读到，任何一项不通过就是“没法判断”（退出码 2）。
- 登录凭据：只在运行时从 `run/sessions.json` 读，只交给浏览器的 cookie；输出里的说明文字先把凭据替换掉再写。没有写进任何文件、日志或回复。

### 修好之后脚本会不会报“问题已不在”

按代码推理，原脚本有四处可能在产品修好后仍不报“问题已不在”，都已改：

1. 结论原来要求“撤掉故障后至少有 1 条成功的 `author-edits` 保存请求”。验收标准只看结果（新环境里的正文），不规定用哪条请求补存；如果修法换了接口，文字全存上也会被报成“问题还在”。现在保存请求条数只作记录，不影响结论。
2. 原来只检查新环境里“含有”第 2、3 句。验收标准要求“逐字一致”。新增检查 `new_context_text_is_equal_to_page_text`：新环境里的正文必须与原页面逐字相同。这也能抓住“重发时把同一段存了两遍”这种修坏的情况。
3. 原来只等 20 秒。验收标准只说“远短于 5 分钟”，时限由产品定；重试间隔稍长的正确修法会被误报。现在最多等 40 秒（服务器一有全文就提前结束），实际用时记在 `details.full_text_on_server_ms_after_fault`。40 秒仍是脚本自己定的上限。
4. 对照原来要求左下角状态文字为空、保存状态名为 saved。如果以后给“已保存”加了文字（另一条问题的修法），对照会不通过，脚本永远是“没法判断”。现在对照改为：服务器上已有这段文字、没有未完成的保存请求、页面没有未处理的输入；左下角文字和状态名只记录在对照的 actual 里。

另外的小改动：

- 不是脚本注入的失败保存，现在记下发生在注入之前还是之后（`details.failed_save_statuses_not_injected`）。
- 新增 `details.save_requests_after_fault_hit`：从故障命中到结束，页面发了几条保存请求（现在是 0）。
- 新增自检 `F03_FAULT=answer_lost`：那条保存请求照常到服务器并存上，但页面收到的是和默认情形一模一样的空正文 503。页面靠结果查询自行恢复，预期“问题已不在”。它证明“页面收到 503 但文字最终存上”时脚本确实给退出码 0；它和 `F03_FAULT=delay` 也正好是验收标准第 5 条的两个对照（第二位读者补注：第 5 条写的延迟是 8 秒，脚本的 `delay` 只拖 3 秒；拖 7 秒左右的情形在固定种子序列 0098、0104 里，两条都通过）。
- 服务器有了全文之后，最多再等 3 秒让左下角文字消失再记录（只影响记录项 `status_text`）。
- `main()` 之外的错误也只输出一行 JSON、退出码 2，不打印调用栈。

### 改后的运行（48 号）

| 运行 | 结论 | 退出码 | 用时 | 说明 |
|---|---|---|---|---|
| 默认（503）第 1 次 | 问题还在 | 1 | 61.3 秒 | 故障命中后页面发了 0 条保存请求，结果查询 185 次；新环境 69 个字里只有 34 个；失败后 4.78 秒出现“保存中” |
| 默认（503）第 2 次 | 问题还在 | 1 | 61.3 秒 | 同上（结果查询 184 次，“保存中”在 4.82 秒） |
| 默认（503）第 3 次（最终版本） | 问题还在 | 1 | 61.3 秒 | 同上（结果查询 185 次，“保存中”在 4.77 秒） |
| `F03_FAULT=answer_lost` | 问题已不在 | 0 | 22.2 秒 | 服务器实际答复 200，页面收到 503；结果查询 1 次后恢复，失败后 9.6 秒服务器有全文，新环境 69 个字逐字一致 |
| `F03_FAULT=delay` | 问题已不在 | 0 | 25.2 秒 | 失败后 12.7 秒服务器有全文，新环境 69 个字逐字一致 |

前两次默认运行是在加入 `answer_lost` 自检之前跑的，第 3 次是最终版本；三次的判定逻辑相同。改后三次默认运行都没有遇到服务器自己返回的 503。每次运行输出 1 行 JSON，标准错误输出为空。

最终版本的输出：

```
{"script":"f03-failed-save-not-sent-again","finding":"F-03","injected":true,"result":"problem_present","checks":[{"name":"control_saved_text_is_there_after_reload","expected":"no fault: the Server has the text and no save request is open, and after a reload the page shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"settled: true; status area: \"\"; save state: \"saved\"; text after reload: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_new_browser_context_reads_saved_text","expected":"a new browser context shows \"灰雀落在旧磨坊的木栏上，一动不动。\"","actual":"text in a new browser context: \"灰雀落在旧磨坊的木栏上，一动不动。\"","ok":true,"control":true},{"name":"control_sentence_1_is_saved_before_the_fault","expected":"the Server has \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","actual":"settled: true; status area: \"\"; save state: \"saved\"; Server text: \"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。\"","ok":true,"control":true},{"name":"control_fault_hit_exactly_one_save_request","expected":"the injected fault hits 1 save request while sentence 2 goes in","actual":"save requests that the fault hit: 1","ok":true,"control":true},{"name":"control_typed_text_is_in_the_page","expected":"the page where the author types shows the control sentence and sentences 1, 2 and 3","actual":"the page shows all 4 sentences","ok":true,"control":true},{"name":"failed_save_is_sent_again","expected":"within 40 seconds after the last typed character a new browser context shows sentence 2 (the text of the failed save request)","actual":"sentence 2 in a new browser context: no; record: save requests after the fault was removed: 0 (with a 2xx answer: 0) in 45 s","ok":false},{"name":"later_text_reaches_server","expected":"a new browser context shows sentence 3","actual":"sentence 3 in a new browser context: no; the new browser context shows 34 of 69 characters","ok":false},{"name":"new_context_text_is_equal_to_page_text","expected":"the text in a new browser context is equal to the text in the page of the author, character for character","actual":"not equal: the page of the author shows 69 characters, the new browser context shows 34 characters","ok":false},{"name":"status_text","expected":"record only: the status area at the lower left shows no text when each input is saved","actual":"status area 45 s after the fault was removed: \"保存中\"; changes after the fault: [{\"ms_after_fault\":233,\"text\":\"\"},{\"ms_after_fault\":4771,\"text\":\"保存中\"}]","ok":false,"informational":true}],"project_title":"回归-F03-20261225174607-654","ms":61264,"details":{"fault_kind":"status503","type_delay_ms":250,"user_index":48,"wait_limit_s":40,"full_text_on_server_ms_after_fault":null,"save_requests_before_fault":34,"save_requests_after_fault_hit":0,"save_requests_after_fault_removed":0,"outcome_queries":185,"failed_save_requests_not_injected":0,"text_in_new_context":"灰雀落在旧磨坊的木栏上，一动不动。陈禾把湿透的草帽挂在门后的铁钉上。","editor_accepts_input_at_end":"true","save_state_at_end":"saving"}}
```

### 仍然存在的局限

- 故障是浏览器一侧伪造的；修法如果只对服务器带正文的 503 重试、对空正文的 503 不重试，默认情形仍会报“问题还在”（可用 `F03_FAULT=abort` 再看一次断开连接的情形）。
- “修好之后报问题已不在”是按代码推理，加上两种自行恢复情形的实测；真正修好的产品还没有，无法实测。
- 脚本运行约 61 秒（问题还在时）；`python3 harness/scan-secrets.py` 在本节写完后运行，命中 0 处。

## 协调者另跑一次

协调者另跑一次（2026-12-25 约 17:55 UTC，合成用户 48）：退出码 1。用的是现在的脚本，默认故障（503，受控替身 MOCK）。共 9 项检查，5 项对照通过。不通过的检查名：`failed_save_is_sent_again`、`later_text_reaches_server`、`new_context_text_is_equal_to_page_text`、`status_text`（最后一项只作记录，不影响结论）。这一次的输出原文没有收进本文件。

之后的一次重跑有记录：`regression/rerun-check.json`（`python3 harness/rerun-check.py`，2026-12-25 18:12 UTC，合成用户 48，现在的脚本，默认故障）。结果 `problem_present`，退出码 1，共 9 项检查，不通过的是同样 4 项。同一次重跑里，固定种子序列 0099 缩减后的步骤也仍然失败（`save_stuck`）。这两个结果都来自受控替身（MOCK）。
