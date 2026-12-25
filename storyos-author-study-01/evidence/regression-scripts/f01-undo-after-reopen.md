# F-01 回归脚本：重开作品后按撤销键

脚本：`regression/scripts/f01-undo-after-reopen.mjs`　对应问题：[F-01](../../findings/F-01.md)

运行（在研究目录下，隔离实例 `http://127.0.0.1:38100` 须在运行）：

```bash
node regression/scripts/f01-undo-after-reopen.mjs [合成用户序号，默认 47] [--verbose]
```

退出码：1 = 问题存在，0 = 问题不存在，2 = 受阻（实例没起来，某个对照没有通过，或者按键后正文没变但撤销其实没有做成）。

**本文件的读法**：写脚本的程序（下称“起草者”）和检查脚本的程序（下称“核对者”、“核对人”）都是 AI 程序，不是真人。“它做了什么”和“局限”两节已经更新到现在的脚本（核对者改过之后的版本）。“三次运行结果”和“核对”里“改之前跑的 2 次”是旧版本的运行，节首有标注。现在这份脚本的运行在“改之后怎么验证的”和文末“协调者另跑一次”（协调者是汇总全部工作的 AI 主程序；那一节还写了一次有记录文件的重跑）。脚本文件开头的英文说明是最准的一份。

## 先说明

这个行为是**有记录的有意设计，等作者决定**是否保留（见 F-01 的“等作者决定”）。所以脚本不判断设计对错，只把事实分成四项分别报告；只有“已保存的内容被撤掉，并且脚本认得的找回办法都无效”时才报“问题存在”。作者拍板之后，再按选定的方案把预期写死。

退出码 1 因此有特定的含义：撤销撤掉了已保存的正文或整章，并且两个重做键、“更多→重做”、再重开一次都没有把它找回来。作者若决定维持现状，或只加说明文字，退出码仍是 1。修法若是另加一个找回入口（回收站、历史版本、说明里的按钮），脚本不会去用它，也仍是 1；要先把这个入口加进脚本的第 9 步。

## 它做了什么

（本节写的是现在的脚本，即核对者改过之后的版本。改动清单见“核对”一节的“改了什么”。）

1. 在首页新建一个作品，标题以“回归-F01-重开后撤销-”开头，后面是运行时间。
2. **对照（按键本身有效）**：在自带的《第一章》里打一句话，等保存；按 Ctrl+Z，这句话消失；按 Ctrl+Shift+Z，回来；再按 Ctrl+Z 撤掉，按 Ctrl+Y，回来。这一步放在建第二章之前，不往第二章的撤销历史里加东西。
3. “新建”→“创建章”，起名“回归章潮声”，回车。
4. 点进新章正文，用按键事件逐字输入两段（每字间隔 40 毫秒；第一段、换段、第二段之间各停 0.7 秒，让撤销的步数稳定），等页面显示已保存。
5. **对照（确实保存了）**：刷新一次，确认新章两段 37 字都在。
6. **重开**：关掉浏览器环境，开一个全新的，打开同一个作品。**对照**：按任何键之前，新章两段 37 字都在。
7. 点进正文，确认焦点在正文里、显示的正是最近改过的那一章（否则产品会拦下撤销，结果不算数）。
8. 按 Ctrl+Z，最多 80 次，每次之间停 0.3 秒；每按一次读一遍本章字数、目录里的章名和页面上停留的说明。章从目录里消失就停；连续 5 次没有任何变化也停。脚本同时记下发给服务端的撤销请求数和每个回答的状态。
   - 如果这些按键什么都没改（被测版本上不会走到这里），脚本先排除“撤销其实没有做成”：页面说最近的修改在别的章、页面说“请稍后再试”、服务端对撤销请求没有可用的回答（没有回答，或 401、403、429、5xx、请求失败）、状态行还停在“正在撤销…”，有任何一种就判“受阻”。然后做一个只在这种情况下才有的对照 `control_undo_key_in_reopened_page`：在重开后的同一页面里打一句“风停了。”，按 Ctrl+Z 必须能把它撤掉。它证明撤销键在这个页面里确实到了正文；不通过也判“受阻”。
9. 重做（只在第 8 步撤掉了东西时做）：先在撤销留下的焦点上各按一次 Ctrl+Shift+Z、Ctrl+Y；再点进正文，两个键各按若干次（次数按撤掉的步数加 2，最多 12 次）；还不行就打开正文右上角“…（更多）”，读“重做”一行，可用就点，不可用就记下来。看章和正文是否回来。
10. 再重开一次，看章和正文是否回来。

四项事实检查：

| 检查名 | 预期 | 实际里记了什么 |
|---|---|---|
| `saved_text_survives_undo_after_reopen` | 重开后按撤销键，已保存的正文不变 | 按了几次、第几次开始变、第几次清空、每次之后的字数、撤销请求数和回答状态、页面上停留过的说明 |
| `chapter_survives_undo_after_reopen` | 这一章留在目录里 | 是否消失、第几次消失、之后目录里剩什么、当时有没有停留的说明 |
| `redo_restores` | Ctrl+Shift+Z、Ctrl+Y 或“更多”菜单里的“重做”能把正文找回来 | 每一轮的焦点、按键、次数，“更多→重做”一行的状态和点击次数，是否恢复 |
| `recovery_after_second_reopen` | 再重开一次后章和正文都在 | 章是否在目录里、字数、是否逐字一致 |

判定：（第一项或第二项不通过）并且第三项、第四项都不通过 → “问题存在”。任何一个对照不通过 → “受阻”，不算“问题存在”。

被测版本上一次运行输出 10 项检查：6 项对照（`control_local_undo`、`control_local_redo_ctrl_shift_z`、`control_local_redo_ctrl_y`、`control_text_saved_after_reload`、`control_text_shown_after_reopen`、`control_focus_and_chapter`）加上面 4 项。按键什么都没改时多一项对照 `control_undo_key_in_reopened_page`。

## 三次运行结果

（本节是起草者用旧版本脚本跑的：那时重做只试两个按键，没有试“更多→重做”，输出里没有撤销请求的回答状态和 `notices_seen`。步骤和结论与现在的脚本相同，检查同样是 10 项。现在的脚本的运行见“核对”一节的“改之后怎么验证的”和文末。）

被测版本上三次结果相同：重开后第 1 次按键撤掉第二段（剩 18 字），第 2 次撤掉换段，第 3 次清空本章，第 4 次整章从目录消失、页面改为显示《第一章》；一共向服务端发出 4 次撤销请求；章消失时页面上没有停留的说明；重做 14 次按键无效；再重开后目录里只有《第一章》（它自己的 13 字还在）。每次约 22 秒，退出码都是 1。

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"refusal_notice":null},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z or Control+Y brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T173653","ms":22484}
```

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"refusal_notice":null},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z or Control+Y brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T173715","ms":22519}
```

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"refusal_notice":null},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z or Control+Y brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T173738","ms":22515}
```

另外试过两种受阻情形，都按约定输出 `"result":"blocked"`、退出码 2：用户序号不存在；实例地址连不上。

## 局限

（本节已更新到现在的脚本。）

- 浏览器是 Linux 上的无头自动化 Chromium，按的是 Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y；没有测 macOS 的 ⌘Z。
- 按键由工具发出；中文字符是工具直接插入的，没有真实输入法的组字过程。所以“按几次清空一章”（这里是 3 次）只是这种输入节奏下的数字，不代表真人作者。
- “重开”是几秒后新开一个浏览器环境，不是真的隔一天。
- 只看页面：服务端是否还留着被撤掉的内容没有查。
- 脚本只认三种找回办法：两个重做键、“更多→重做”、再重开一次。回收站、历史版本、说明里的“恢复”按钮之类的入口，脚本不会去找也不会去用（现有界面里有没有这类入口，见 R19 的记录）。修法如果是加这样一个入口，脚本仍会报“问题存在”，要先把它加进第 9 步。
- F-01 的验收标准里，下面这些脚本不检查：说出章名的说明（只记录停留在页面上的说明，不判定）、同一次打开里越过“创建章”的撤销、撤销前后的导出是否一致、光标在别的输入框时的保护、显示的章不是最近改过正文的那一章时的保护。一闪而过的“正在撤销…”也没有测。
- 没有做“重开后什么都不点就按”的版本，也没有做粘贴输入的版本。
- 每章只有十几到三十几个字，一个自建章；没有覆盖真实篇幅、多个自建章。
- 不发模型请求。每次运行新建一个作品，被撤掉的章不会恢复，作品留在该合成用户名下。
- 会话凭据只在运行时从 `run/sessions.json` 读取，不打印、不写入任何文件；输出前还会再做一次替换以防万一。

## 核对

核对人（一个 AI 程序）没有参与写这个脚本，按“找它的毛病”来读和跑。合成用户序号 48。本节写成之后，上文“它做了什么”和“局限”两节已经更新到改后的脚本；“三次运行结果”仍是旧版本的运行。

### 改之前跑的 2 次

两次结果相同：`problem_present`，退出码 1，各约 22 秒，标准错误输出为空。六个对照全部通过；重开后第 1 次按键剩 18 字，第 3 次清空，第 4 次整章从目录消失；向服务端发出 4 次撤销请求；重做 14 次按键无效；再重开后目录里只有《第一章》。与上文“三次运行结果”一致。

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"refusal_notice":null},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z or Control+Y brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T173952","ms":22431}
```

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"refusal_notice":null},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z or Control+Y brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T174015","ms":22487}
```

### 读脚本得出的结论

- **测的是不是 F-01**：是重开后的那一半。它走的是“最短步骤”第 2–5、7 步的打字版（两段逐字输入，不是粘贴；重开后先点进正文再按，不是“什么都不点”）。这两点 F-01 都写明同样会出现（“光标在正文里并不安全”），所以不算测错；但按几次清空一章的数字只属于这种输入节奏。
- **会不会因为别的原因报“问题存在”**：没有找到。焦点：按第一次之前确认焦点在正文里、显示的是最近改过的那一章，每次按键前再读一次焦点；撤销确实发到了服务端（4 次按键对应 4 次请求，回答都是 200）；重做无效不是按键本身的问题（同一浏览器里 Ctrl+Shift+Z、Ctrl+Y 的对照都通过）；“确实保存了”由全新浏览器环境里的对照证明，不依赖本机缓存。脚本不用剪贴板。
- **对照是不是真的**：是。任何一个不通过，脚本都会在得出结论之前以“受阻”退出。
- **会话凭据**：只在运行时读入内存，用作 cookie；输出前统一替换。核对时在 5 次运行的输出、3 次模拟的输出、脚本和本文件里数凭据出现次数（只数、不显示），都是 0。
- **产品修好以后会不会报“问题不存在”**：改之前不一定，见下面第 1 条；另外还有一种情况会在产品没修好时误报“问题不存在”，见第 2 条。

### 改了什么

1. **修好以后可能被误报成“受阻”**（已改）。原来的写法是：按键后正文没变、页面上出现任何以“无法撤销”开头而不含本章章名的说明，就算“受阻”。如果产品按方案（丙）修（重开后撤销键不再动之前的内容）并显示一句说明，脚本会以退出码 2 结束而不是 0。现在只有两种说明才算受阻：说“最近的修改在”别的章（方法没满足前提），或者说“请稍后再试”（这次没撤成，不是修好了）。
2. **产品没修好也可能误报“问题不存在”**（已改）。原来只要连续 5 次按键正文没变就算通过；如果当时服务端一直回 503、限流或请求失败，撤销只是没撤成。现在“正文没变”时还要求：撤销请求都有回答，最后一次不是 401、403、429、5xx 或失败，而且状态行不停在“正在撤销…”；否则“受阻”。
3. **新增一个对照 `control_undo_key_in_reopened_page`**（只在“正文没变”时运行）：在重开后的同一页面里打一句“风停了。”，按 Ctrl+Z 必须能把它撤掉，再等保存。证明撤销键在这个页面里确实到了正文，“没变”才算数。不通过则“受阻”。
4. **重做多试一个入口**：按键无效之后打开正文右上角“…（更多）”，读“重做”一行；可用就点，不可用就记下来（对应“最短步骤”第 7 步）。被测版本上读到的是 `disabled`。`redo_restores` 的预期文字相应改了。
5. 重做的最后一次按键之后多等一下再判断一次，避免服务端回答晚到时漏记。
6. 每次按键后页面上停留的说明都记进 `notices_seen`；撤销请求的回答状态记进 `undo_answers_of_server`。
7. `main()` 之外的意外错误不再把错误栈打到输出，统一按“受阻”结束。
8. 脚本开头的注释补了新的对照、受阻条件和两条局限（见下）。

### 改之后怎么验证的

- 被测版本上再跑 3 次：都是 `problem_present`，退出码 1，约 22 秒，标准错误输出为空。最后一次的输出：

```json
{"script":"f01-undo-after-reopen","finding":"F-01","result":"problem_present","checks":[{"name":"control_local_undo","expected":"Control+Z removes the typed sentence in the same page load","actual":{"removed":true,"presses":1,"chars_left":0},"ok":true},{"name":"control_local_redo_ctrl_shift_z","expected":"Control+Shift+Z puts the sentence back","actual":{"restored":true,"presses":1},"ok":true},{"name":"control_local_redo_ctrl_y","expected":"Control+Y puts the sentence back","actual":{"removed_again":true,"restored":true,"presses":1},"ok":true},{"name":"control_text_saved_after_reload","expected":"the chapter has 37 characters in 2 paragraphs after a reload","actual":{"chapter_shown":true,"chars":37,"paragraphs":2,"text_equal":true},"ok":true},{"name":"control_text_shown_after_reopen","expected":"the new browser context shows the saved text of the chapter before the first Control+Z","actual":{"chapter_shown_at_open":true,"chars":37,"text_equal":true},"ok":true},{"name":"control_focus_and_chapter","expected":"the focus is in the manuscript and the shown chapter is the chapter of the latest change","actual":{"focus":"editor","shown_chapter_is_changed_chapter":true},"ok":true},{"name":"saved_text_survives_undo_after_reopen","expected":"the saved text of the chapter stays when the author presses Control+Z after a reopen","actual":{"text_stays":false,"presses":4,"first_change_at_press":1,"chapter_empty_at_press":3,"chars_after_each_press":[18,18,0,null],"stopped_because":"the chapter went out of the directory","undo_requests_to_server":4,"undo_answers_of_server":[200],"refusal_notice":null,"notices_seen":[]},"ok":false},{"name":"chapter_survives_undo_after_reopen","expected":"the chapter stays in the directory","actual":{"chapter_in_directory":false,"gone_at_press":4,"directory_after":["第一章"],"shown_chapter_after":"第一章","notice_at_removal":null,"focus_at_each_press":["editor"]},"ok":false},{"name":"redo_restores","expected":"Control+Shift+Z, Control+Y, or the row 重做 of the 更多 menu brings the text back","actual":{"restored":false,"restored_by":null,"rounds":[{"focus":"as the undo left it: editor","key":"Control+Shift+z","presses":1},{"focus":"as the undo left it: editor","key":"Control+y","presses":1},{"focus":"in the manuscript","key":"Control+Shift+z","presses":6},{"focus":"in the manuscript","key":"Control+y","presses":6}],"redo_row_of_more_menu":{"row":"disabled","clicks":0},"chapter_in_directory":false,"chars":null},"ok":false},{"name":"recovery_after_second_reopen","expected":"after one more reopen the chapter is in the directory with its saved text","actual":{"chapter_in_directory":false,"chars":null,"text_equal":false,"directory":["第一章"],"first_chapter_chars":13},"ok":false}],"project_title":"回归-F01-重开后撤销-20261225T174516","ms":22551}
```

- “正文没变”这几条路径在被测版本上走不到，所以在研究目录之外的临时目录里放了一份脚本副本，只加一段拦截：把页面发出的撤销请求换成假的回答（不改产品，不改研究目录里的脚本，副本用完即删）。三种假回答的结果：
  - 服务端回答“更早的操作不能撤销”（相当于方案丙）：`problem_absent`，退出码 0；5 次按键 37 字不变，新对照通过，再重开后两段都在。
  - 服务端回答“这个操作的记录已不可用”（页面显示以“无法撤销”开头的说明）：`problem_absent`，退出码 0。改之前这种情况会是“受阻”。
  - 服务端一直回 503：`blocked`，退出码 2，原因写明“服务端没有给出可用的回答”。改之前这种情况会是“问题不存在”。
- 方案（乙）里“撤销可以重做”这条路径没法用拦截模拟，只读代码判断：按键或“更多→重做”能把章和两段恢复时，`redo_restores` 通过，结果是“问题不存在”。

### 还留着的局限

- 脚本只认三种找回办法：两个重做键、“更多→重做”、再重开一次。如果修的办法是别的入口（回收站、历史版本、说明里的“恢复”按钮），脚本不会去用，仍会报“问题存在”；到时要在第 9 步加上那个入口。
- F-01 的验收标准里，脚本只覆盖第 1 条和第 2 条的后半（整章消失后能否恢复）。没有覆盖：说出章名的说明（只记录停留的说明，不判定）、同一次打开里越过“创建章”的撤销、撤销前后的导出是否一致、光标在别的输入框时的保护、显示的章不是最近改过正文的那一章时的保护。这些要另写脚本。
- 没有做“重开后什么都不点就按”的版本，也没有做粘贴版。

## 协调者另跑一次

协调者另跑一次（2026-12-25 约 17:55 UTC，合成用户 48）：退出码 1。用的是现在的脚本。共 10 项检查，6 项对照通过。不通过的检查名：`saved_text_survives_undo_after_reopen`、`chapter_survives_undo_after_reopen`、`redo_restores`、`recovery_after_second_reopen`。这一次的输出原文没有收进本文件。

之后的一次重跑有记录：`regression/rerun-check.json`（`python3 harness/rerun-check.py`，2026-12-25 18:12 UTC，合成用户 48，现在的脚本）。结果 `problem_present`，退出码 1，共 10 项检查，不通过的是同样 4 项。
