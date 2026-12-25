# 序列结果（由 `node harness/seq/report.mjs` 生成）

生成时间 2026-12-25T15:13:41.086Z，被测版本 `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`。

共 152 条序列，152 个不同签名（目标 100，差额 0）。结果：pass 127，fail 24，blocked 1。

## 按类别

| 类别 | 条数 | 通过 | 失败 | 阻塞 | 超时 |
| --- | --- | --- | --- | --- | --- |
| basic | 5 | 5 | 0 | 0 | 0 |
| input | 25 | 25 | 0 | 0 | 0 |
| structure | 20 | 19 | 1 | 0 | 0 |
| undo | 22 | 22 | 0 | 0 | 0 |
| lifecycle | 16 | 6 | 10 | 0 | 0 |
| twotab | 8 | 0 | 8 | 0 | 0 |
| fault | 11 | 7 | 3 | 1 | 0 |
| selkeys | 33 | 31 | 2 | 0 | 0 |
| enterundo | 12 | 12 | 0 | 0 | 0 |

## 失败清单

| 序列 | 类别 | 注入 | 不变量 | 现象 | 稳定复现 | 最小步数 | 复跑命令 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| seq-0048 | structure | none | wrong_chapter_shown | wrong_chapter_shown：第 11 步 type_then_switch(other_chapter) 后，C1 第一章 预期「第一章」实际「旧票2」 | 否 | 12 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0048.json --minimized` |
| seq-0075 | lifecycle | none | two_tab_silent_loss | two_tab_silent_loss：第 12 步 two_tab 后，C2 夜航2 预期「阿禾在灯塔底下的石阶上把半截蜡烛按灭在碗里，钟敲了四下。@C2N9@」实际「」 | 否 | 14 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0075.json --minimized` |
| seq-0076 | lifecycle | none | unconfirmed_loss | unconfirmed_loss：第 9 步 type_then_reopen 后，C1 第一章 预期「@」实际「」，少 1 字，离开前页面无提示，离开确认框出现 | 是 | 5 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0076.json --minimized` |
| seq-0077 | lifecycle | none | unconfirmed_loss | unconfirmed_loss：第 1 步 type_then_reopen 后，C1 第一章 预期「修表匠在灯塔底下的石阶上看着雾一寸一寸地退，谁也没有说话。@C1N1@」实际「」，少 35 字，离开前页面无提示，离开确认框出现 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0077.json --minimized` |
| seq-0078 | lifecycle | none | two_tab_loss | two_tab_loss：第 5 步 two_tab 后，C1 第一章 预期「阿禾在晒网的空场边翻出一张褪色的海图，水面起了一层细纹。@C1N3@守灯的人在旧」实际「」 | 否 | 12 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0078.json --minimized` |
| seq-0080 | lifecycle | none | two_tab_silent_loss | two_tab_silent_loss：第 8 步 two_tab 后，C2 长堤2 预期「修表匠在退潮后的滩涂上翻出一张褪色的海图，门在身后合上。@C2N8@」实际「」 | 否 | 11 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0080.json --minimized` |
| seq-0081 | lifecycle | none | two_tab_silent_loss | two_tab_silent_loss：第 8 步 two_tab 后，C1 第一章 预期「船上的少年在挂着铜铃的门廊下听见有人喊自己的小名，风忽然停了。@C1N7@」实际「」 | 是 | 3 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0081.json --minimized` |
| seq-0082 | lifecycle | none | new_chapter | new_chapter：第 11 步 new_chapter 后，C1 第一章 预期「潮信2」实际「第一章」 | 否 | 13 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0082.json --minimized` |
| seq-0083 | lifecycle | none | two_tab_silent_loss | two_tab_silent_loss：第 11 步 two_tab 后，C2 回声2 预期「测绘员在漏雨的候船室里把半截蜡烛按灭在碗里，门在身后合上。@C2N3@」实际「」 | 是 | 6 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0083.json --minimized` |
| seq-0085 | lifecycle | none | unconfirmed_loss | unconfirmed_loss：第 11 步 type_then_reopen 后，C2 夜航2 预期「C2N4@」实际「」，少 5 字，离开前页面无提示，离开确认框出现 | 是 | 7 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0085.json --minimized` |
| seq-0087 | lifecycle | none | unconfirmed_loss | unconfirmed_loss：第 7 步 type_then_reload 后，C1 第一章 预期「上。@C1N9@」实际「」，少 8 字，离开前页面无提示，离开确认框出现 | 是 | 2 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0087.json --minimized` |
| seq-0089 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 4 步 two_tab 后，C2 空舱2 预期「测绘员在晒网的空场边用粉笔在地上画了一条线，没有回头。@C2N7@」实际「」 | 是 | 3 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0089.json --minimized` |
| seq-0090 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 5 步 two_tab 后，C1 第一章 预期「守灯的人在旧仓库的二楼用粉笔在地上画了一条线，水面起了一层细纹。@C1N6@」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0090.json --minimized` |
| seq-0091 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 8 步 two_tab 后，C2 雾灯2 预期「没有路牌的岔口把半截蜡烛按灭在碗里，门在身后合上。@C2N6@老周在」实际「」 | 是 | 3 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0091.json --minimized` |
| seq-0092 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 3 步 two_tab 后，C1 第一章 预期「她的弟弟在堤岸尽头替别人守了一夜的炉火，雨点落在铁皮上。@C1N2@」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0092.json --minimized` |
| seq-0093 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 3 步 two_tab 后，C1 第一章 预期「灯塔底下的石阶上替别人守了一夜的炉火，没有回头。@C1N3@送信的邮差在」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0093.json --minimized` |
| seq-0094 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 4 步 two_tab 后，C1 第一章 预期「灯塔底下的石阶上用粉笔在地上画了一条线，门在身后合上。@C1N2@修表匠在」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0094.json --minimized` |
| seq-0095 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 10 步 two_tab 后，C2 石阶2 预期「她的弟弟在旧仓库的二楼等一艘迟到了三天的船，没有回头。@C2N11@」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0095.json --minimized` |
| seq-0096 | twotab | none | two_tab_silent_loss | two_tab_silent_loss：第 2 步 two_tab 后，C1 第一章 预期「测绘员在旧仓库的二楼替别人守了一夜的炉火，天就亮了。@C1N2@」实际「」 | 是 | 1 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0096.json --minimized` |
| seq-0099 | fault_abort | abort | save_stuck | save_stuck：第 10 步 收尾检查 后，C1 第一章 预期「@C1N3@阿禾在晒网的空场边等一艘迟到了三天的船，雨点落在铁皮上。老周在晒网的」实际「」 | 是 | 8 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0099.json --minimized` |
| seq-0100 | fault_status503 | status503 | save_stuck | save_stuck：第 10 步 收尾检查 后，C1 第一章 预期「@C1N3@阿禾在晒网的空场边等一艘迟到了三天的船，雨点落在铁皮上。老周在晒网的」实际「」 | 是 | 8 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0100.json --minimized` |
| seq-0105 | fault_abort | abort | save_stuck | save_stuck：第 12 步 收尾检查 后，C1 第一章 预期「 船上的少年在漏雨的候船室里把怀表贴在耳朵上，雨点落在铁皮上。@C1N1@卖盐的」实际「船上的少年在漏雨的候船室里把怀表贴在耳朵上，雨点落在铁皮上。@C1N1@卖盐的女」 | 是 | 11 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0105.json --minimized` |
| seq-0233 | selkeys_ctrl_a_cross_paste_dwell | none | silent_overwrite | silent_overwrite：第 2 步 select_keys(ctrl_a:cross:paste:dwell3000) 后，C1 第一章 预期「守灯的人在漏雨的候船室里把怀表贴在耳朵上，谁也没有说话。@C1N3」实际「@C1N1@船上的少年在灯塔底下的石阶上把一封没有署名的信折了又折，没有回头。老」 | 是 | 2 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized` |
| seq-0244 | selkeys_ctrl_a_cross_paste | none | silent_overwrite | silent_overwrite：第 2 步 select_keys(ctrl_a:cross:paste:dwell350) 后，C1 第一章 预期「测绘员在晒网的空场边等一艘迟到了三天的船，门在身后合上。@C1N3」实际「@C1N1@修表匠在旧仓库的二楼等一艘迟到了三天的船，钟敲了四下。船上的少年在晒」 | 是 | 2 | `node harness/seq/runner.mjs --replay regression/sequences/seq-0244.json --minimized` |

## 阻塞与超时

| 序列 | 类别 | 结果 | 原因 |
| --- | --- | --- | --- |
| seq-0108 | fault_offline | blocked | 执行器错误：page.reload: net::ERR_INTERNET_DISCONNECTED |

## 保存请求异常：同一组操作，只换注入

| 基础种子 | 对照 | 延迟 3–8 秒 | 中断连接 | 503 | 响应丢失 | 离线再恢复 |
| --- | --- | --- | --- | --- | --- | --- |
| 9700 | 0097 通过 | 0098 通过 | 0099 失败 save_stuck | 0100 失败 save_stuck | 0101 通过 | 未跑 |
| 9701 | 0103 通过 | 0104 通过 | 0105 失败 save_stuck | 未跑 | 0107 通过 | 0108 阻塞 |
| 9702 | 0109 通过 | 未跑 | 未跑 | 未跑 | 未跑 | 未跑 |

## 保存落后于输入（间隔 × 长度 × 并发 × 离开方式）

每条序列：新作品里一次连续输入，每约 100 字回车分段，最后一次按键后页面静止 8 秒，然后离开并重开。“末键→末次保存成功”是最后一次按键到最后一个成功保存响应的毫秒数（负数表示最后一次成功保存早于最后一次按键，之后再没有成功的保存）。

| 序列 | 间隔 | 字数 | 并发作者 | 离开方式 | 实测 ms/字 | 保存请求 | 503 | 末键→末次保存成功 | 静止后落定 | 停止输入提示 | 离开确认框 | 重开后少字 | 服务端一致 | 结果 | 负载 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

## 选中后直接输入（选区方式 × 范围 × 动作）

| 序列 | 选区方式 | 范围 | 动作 | 选中字数 | 跨段数 | 浮层 | 动作前焦点 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0201 | shift_arrows | within | type | 122 | 1 | 出现 | editor | 通过 |
| 0202 | shift_arrows | within | paste | 122 | 1 | 出现 | editor | 通过 |
| 0203 | shift_arrows | within | backspace | 122 | 1 | 出现 | editor | 通过 |
| 0204 | shift_arrows | cross | type | 451 | 2 | 出现 | editor | 通过 |
| 0205 | shift_arrows | cross | paste | 451 | 2 | 出现 | editor | 通过 |
| 0206 | shift_arrows | cross | backspace | 451 | 2 | 出现 | editor | 通过 |
| 0207 | home_shift_end | within | type | 39 | 1 | 出现 | editor | 通过 |
| 0208 | home_shift_end | within | paste | 39 | 1 | 出现 | editor | 通过 |
| 0209 | home_shift_end | within | backspace | 38 | 1 | 出现 | editor | 通过 |
| 0210 | home_shift_end | cross | type | 369 | 2 | 出现 | editor | 通过 |
| 0211 | home_shift_end | cross | paste | 368 | 2 | 出现 | editor | 通过 |
| 0212 | home_shift_end | cross | backspace | 367 | 2 | 出现 | editor | 通过 |
| 0213 | triple_click | within | type | 329 | 1 | 出现 | editor | 通过 |
| 0214 | triple_click | within | paste | 329 | 1 | 出现 | editor | 通过 |
| 0215 | triple_click | within | backspace | 329 | 1 | 出现 | editor | 通过 |
| 0216 | triple_click | cross | type | 661 | 2 | 出现 | editor | 通过 |
| 0217 | triple_click | cross | paste | 661 | 2 | 出现 | editor | 通过 |
| 0218 | triple_click | cross | backspace | 661 | 2 | 出现 | editor | 通过 |
| 0231 | ctrl_a | cross | type | 992 | 3 | 出现 | editor | 通过 |
| 0232 | ctrl_a | cross | type_two_lines | 992 | 3 | 出现 | editor | 通过 |
| 0233 | ctrl_a | cross | paste | 992 | 3 | 出现 | editor | 失败 silent_overwrite |
| 0234 | shift_up_backward | cross | type | 426 | 3 | 出现 | editor | 通过 |
| 0235 | shift_up_backward | cross | type_two_lines | 426 | 3 | 出现 | editor | 通过 |
| 0236 | shift_up_backward | cross | paste | 426 | 3 | 出现 | editor | 通过 |
| 0237 | mouse_drag | cross | type | 702 | 3 | 出现 | editor | 通过 |
| 0238 | mouse_drag | cross | type_two_lines | 702 | 3 | 出现 | editor | 通过 |
| 0239 | mouse_drag | cross | paste | 702 | 3 | 出现 | editor | 通过 |
| 0240 | shift_click | cross | type | 952 | 3 | 无 | editor | 通过 |
| 0241 | shift_click | cross | type_two_lines | 952 | 3 | 无 | editor | 通过 |
| 0242 | shift_click | cross | paste | 952 | 3 | 无 | editor | 通过 |
| 0243 | ctrl_a | cross | backspace | 992 | 3 | 出现 | editor | 通过 |
| 0244 | ctrl_a | cross | paste | 992 | 3 | 出现 | editor | 失败 silent_overwrite |
| 0245 | ctrl_a | cross | type | 992 | 3 | 出现 | editor | 通过 |

## 回车拆段后撤销

| 序列 | 变体 | 执行的操作 | 结果 |
| --- | --- | --- | --- |
| 0219 | mid_first_plain | paste(1000_multi) → enter(mid:first_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0220 | mid_middle_plain | paste(1000_multi) → enter(mid:middle_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0221 | mid_last_plain | paste(1000_multi) → enter(mid:last_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0222 | start_first_plain | paste(1000_multi) → enter(start:first_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0223 | start_middle_plain | paste(1000_multi) → enter(start:middle_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0224 | start_last_plain | paste(1000_multi) → enter(start:last_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0225 | end_first_plain | paste(1000_multi) → enter(end:first_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0226 | end_middle_plain | paste(1000_multi) → enter(end:middle_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0227 | end_last_plain | paste(1000_multi) → enter(end:last_para) → undo(x1:page_step) → reload(settled) | 通过 |
| 0228 | mid_first_typed | paste(1000_multi) → enter(mid:first_para) → type_fast(start) → undo(x2:page_step+page_step) → reload(settled) | 通过 |
| 0229 | mid_middle_redo | paste(1000_multi) → enter(mid:middle_para) → undo(x1:page_step) → redo(ctrl_yx1:page_step) → undo(x1:page_step) → reload(settled) | 通过 |
| 0230 | mid_last_typed | paste(1000_multi) → enter(mid:last_para) → type_fast(start) → undo(x2:page_step+page_step) → reload(settled) | 通过 |

## 一分钟内超过 10 次切章

| 序列 | 间隔 | 切章次数 | 成功打开 | 第几次起被拒 | 429 次数 | 被拒时界面文字 | 结果 |
| --- | --- | --- | --- | --- | --- | --- | --- |

## 真实模型候选

| 序列 | 场景 | 执行的操作 | 首个可见反馈 | 首个候选 | 结束 | 结果 |
| --- | --- | --- | --- | --- | --- | --- |

## 撤销的实测分组

| 按键时的情况 | 次数 | 其中第一次按键无效后重按成功 |
| --- | --- | --- |
| act_create | 6 | 0 |
| act_delete | 2 | 0 |
| act_rename | 4 | 0 |
| blocked_other_chapter | 3 | 0 |
| nothing | 42 | 0 |
| page_step | 130 | 0 |
| server_step | 5 | 0 |

分组与预测不同但仍是历史状态的观测 13 次：seq-0058:undo_grouping:page_step:other_history_state，seq-0075:undo_grouping:server_step:other_history_state，seq-0079:undo_grouping:server_step:other_history_state，seq-0079:undo_grouping:nothing:other_history_state，seq-0082:undo_grouping:server_step:no_change，seq-0232:undo_grouping:page_step:other_history_state，seq-0232:redo_grouping:nothing_to_redo:other_history_state，seq-0235:undo_grouping:page_step:other_history_state，seq-0235:redo_grouping:nothing_to_redo:other_history_state，seq-0238:undo_grouping:page_step:other_history_state，seq-0238:redo_grouping:nothing_to_redo:other_history_state，seq-0241:undo_grouping:page_step:other_history_state。

段首退格合并：22 次观测，需要的按键次数分布 {"2":22}。

## 观测计数

| 观测 | 次数 |
| --- | --- |
| abort | 1 |
| backspace_join_presses | 22 |
| fault_window_end | 5 |
| input_not_kept_during_switch | 1 |
| not_settled | 32 |
| redo_grouping | 4 |
| selection | 33 |
| status503 | 1 |
| two_tab | 10 |
| undo | 192 |
| undo_grouping | 9 |
| warning_after_reload | 1 |
| warning_after_reload_after_input | 3 |
| warning_after_reopen_same | 3 |

## 延迟

| kind | 样本数 | 中位数 ms | P90 ms | 最大 ms |
| --- | --- | --- | --- | --- |
| input_echo | 465 | 9.3 | 15.2 | 41.6 |
| page_open | 296 | 139 | 280 | 536 |
| paste_echo | 83 | 15.2 | 19.7 | 35.2 |
| project_create_and_open | 152 | 312.5 | 450.9 | 942 |
| save_confirm | 1264 | 15.8 | 26.9 | 79.1 |
| switch_chapter | 32 | 41 | 87.6 | 121 |
| undo | 144 | 6.8 | 11.6 | 19.9 |
