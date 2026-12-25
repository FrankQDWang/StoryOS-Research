# 发现清单

本文件由 `harness/build-findings.py` 生成，不要手改。每条发现先由一位写作者对照原始证据起草，再由一位立场相反的核对者逐句核对并改正；这里列的是每条的短卡片，完整记录（含逐项口径、限制和全部证据路径）在 `findings/<编号>.md`。

**怎么读**

- 级别：P0 已确认保存的劳动成果丢失或严重串写；P1 核心流程阻塞或控制权严重受损；P2 可绕过但明显损害效率或信任；P3 局部摩擦；“—” 不是产品问题（测试限制或待验证的假设），不定级。
- 类别：BUG 程序缺陷；DATA 文字丢失或写错；UX 使用体验；DISCOVERABILITY 功能难以发现；MENTAL-MODEL 作者的预期与产品的规则不一致；PERFORMANCE 速度与等待；AI-QUALITY 助手回答质量；MEMORY 记忆；CAPABILITY-GAP 缺少的能力；RESEARCH-HYPOTHESIS 待验证的研究假设；TEST-LIMITATION 测试本身的限制。
- 出现：32 个模拟作者会话里，有几个会话的独立复核记录了这一现象。这是合成作者的次数，不代表真实作者的发生率。
- 复现：第二轮由没有参与原会话的复现者在新作品、新浏览器环境里重做的结果，再由第二位读者核对复现记录。
- 可信度说的是证据，级别说的是后果，出现次数说的是频率，三者分开看。模拟作者不能代表真实作者的留存或付费意愿。

## 总表

| 编号 | 级别 | 类别 | 发现 | 出现 | 独立复现 | 可信度 |
|---|---|---|---|---|---|---|
| [F-02](#f-02) | P0 | DATA | 同一章同时开在两个窗口（或两个浏览器）里时，没刷新的旧页面输入一下，就悄悄盖掉另一边已保存的句子 | 0/32 | 已复现（R11、R18、R20、R21） | 高 |
| [F-01](#f-01) | P1 | DATA | 重开作品后撤销键仍能撤掉上一次写的内容，越过建章一步会删掉整章，且不能重做 | 1/32 | 已复现（R13、R19） | 高 |
| [F-03](#f-03) | P1 | DATA | 一次保存失败后页面停在“保存中”，之后写的字不再上传，五分钟后这一章被锁成“需要处理” | 1/32 | 已复现（R10、R06） | 中 |
| [F-28](#f-28) | P1 | BUG | 从 Word、网页或本产品里复制多段文字后按 Ctrl+V，什么都贴不进去，也没有提示 | 0/32 | 已复现（R23） | 高 |
| [F-04](#f-04) | P2 | DATA | 写得很快时（一分钟内上屏超过 120 次），停笔后很快换设备或换浏览器打开，末尾的字不见了；离开前屏幕上没有可靠的提示 | 2/32 | 已复现（R08、R17） | 中 |
| [F-05](#f-05) | P2 | UX | 写作页没有任何可见的“已保存”依据 | 16/32 | 已复现（R06、R08） | 高 |
| [F-06](#f-06) | P2 | DATA | 输入很快时编辑器停止接收输入并要求刷新，刷新后屏幕上已有的末尾文字不见 | 18/32 | 已复现（R10、R01、R17） | 中 |
| [F-27](#f-27) | P2 | BUG | 按 Ctrl+A 全选后粘贴、按字母键、回车、剪切都没有反应，也没有提示 | 0/32 | 已复现（R22） | 高 |
| [F-10](#f-10) | P2 | DISCOVERABILITY | 换标签页或重开浏览器后，写作助手面板是空白的新对话，原来的讨论藏在一个只有图标的按钮里 | 22/32 | 已复现（R05） | 高 |
| [F-11](#f-11) | P2 | MENTAL-MODEL | 撤销键与助手的候选文字混在一起：撤销“接受”后不能重做，再按会翻出早已拒绝的候选 | 2/32 | 已复现（R03） | 高 |
| [F-13](#f-13) | P2 | BUG | 对着刚给的候选文字说“再改一版”，新的修改放不进正文，界面不说明原因 | 2/32 | 部分复现（R09） | 中 |
| [F-14](#f-14) | P2 | MEMORY | 记忆把助手自己展开的内容记成“作者已定”，来源标为“你让助手记住的” | 3/32 | 部分复现（R07） | 中 |
| [F-15](#f-15) | P2 | MEMORY | 只在对话里说定的事，开新对话后助手不知道，作者要重说 | 4/32 | 未做独立复现 | 中 |
| [F-16](#f-16) | P2 | AI-QUALITY | 作者要求保密的真相在试写里被写了出来，助手自查还说没有泄露 | 1/32 | 未做独立复现 | 中 |
| [F-18](#f-18) | P2 | PERFORMANCE | 等写作助手回复时屏幕长时间只有“正在处理…”；有一次约 8 分钟后才报没有结果；注入网络故障时这一行在观察期内（最长 11 分钟）一直不变 | 21/32 | 部分复现（R14） | 中 |
| [F-20](#f-20) | P2 | CAPABILITY-GAP | 缺少几项长篇作者会找的能力：把章移到另一卷、版本历史或回收站、给自己留“下次从哪继续” | 8/32 | 部分复现（R19） | 中 |
| [F-21](#f-21) | P2 | PERFORMANCE | 一分钟内建章、切章、改名超过十次就被限制，提示不说要等多久；等待期间打的字可能进不了正文（只在测试工具输入下各见到 1 次） | 1/32 | 部分复现（R12） | 中 |
| [F-07](#f-07) | P3 | BUG | 多位作者同时使用时保存和操作偶发失败（503），界面多数时候没有提示 | 17/32 | 部分复现（R04） | 中 |
| [F-08](#f-08) | P3 | BUG | 选中多段文字后直接输入以前引号开头的句子，选中的文字没有被替换（只在测试工具的输入方式下确认） | 4/32 | 部分复现（R01、R15） | 中 |
| [F-09](#f-09) | P3 | UX | 光标不在正文时打字，字被悄悄丢弃，没有提示 | 1/32 | 部分复现（R02、R16、R12） | 高 |
| [F-12](#f-12) | P3 | UX | 助手的候选文字只能整块接受或拒绝，待确认时那一段不能手改 | 6/32 | 部分复现（R03、R09） | 高 |
| [F-17](#f-17) | P3 | AI-QUALITY | 助手把没定的事当成已定，或加进作者没说过的事实，或回顾与稿子不符 | 17/32 | 未做独立复现 | 中 |
| [F-19](#f-19) | P3 | CAPABILITY-GAP | 改掉前文设定后，产品不提示后文哪里没跟着改；搜索没有替换，改完后结果列表不更新 | 5/32 | 未做独立复现 | 中 |
| [F-22](#f-22) | P3 | MENTAL-MODEL | “本章 N 字”把段落分隔也算成字 | 23/32 | 未做独立复现 | 高 |
| [F-23](#f-23) | P3 | UX | 编辑器里的几处小摩擦 | 16/32 | 未做独立复现 | 中 |
| [F-24](#f-24) | P3 | UX | 被停止的请求：提示在刷新后消失，原对话有时不能继续 | 1/32 | 部分复现（R14） | 中 |
| [F-25](#f-25) | P3 | UX | 写作助手面板里的几处小摩擦 | 10/32 | 未做独立复现 | 中 |
| [F-26](#f-26) | P3 | UX | 目录和章节管理里的几处小摩擦 | 10/32 | 未做独立复现 | 中 |
| [RH-01](#rh-01) | — | RESEARCH-HYPOTHESIS | 假设：看不到“已保存”的依据会让作者在离开前不放心，并因此多做一步自保动作 | 0/32 | 未做独立复现 | 低 |
| [RH-02](#rh-02) | — | RESEARCH-HYPOTHESIS | 假设：对话里说定的事要过半小时才进入记忆，真人作者在这段时间里开新对话会觉得“助手忘了” | 0/32 | 未做独立复现 | 中 |
| [RH-03](#rh-03) | — | RESEARCH-HYPOTHESIS | 假设：十万字的作品在真实的连续多日使用下，编辑和保存的可靠性与本次短时测试一致 | 0/32 | 未做独立复现 | 中 |
| [TL-01](#tl-01) | — | TEST-LIMITATION | 测试没有用真实的中文输入法，逐字输入的速度和方式与真人不同 | 0/32 | 未做独立复现 | 高 |
| [TL-02](#tl-02) | — | TEST-LIMITATION | 多位合成作者同时共用一个实例，放大了保存冲突和助手排队 | 0/32 | 未做独立复现 | 高 |
| [TL-03](#tl-03) | — | TEST-LIMITATION | “第二天回来”是用全新浏览器环境和压缩的时间模拟的 | 0/32 | 未做独立复现 | 高 |
| [TL-04](#tl-04) | — | TEST-LIMITATION | 模拟作者“看”页面的方式与真人不同，高估了功能的可发现性 | 0/32 | 未做独立复现 | 中 |
| [TL-05](#tl-05) | — | TEST-LIMITATION | 无头浏览器里每个页面始终“可见且有焦点”，后台标签页的情形做不出来 | 0/32 | 未做独立复现 | 高 |

合计 36 条：P0 1 条，P1 3 条，P2 13 条，P3 11 条，— 8 条。

<a id="f-02"></a>
## F-02 · 同一章同时开在两个窗口（或两个浏览器）里时，没刷新的旧页面输入一下，就悄悄盖掉另一边已保存的句子

**级别** P0　**类别** DATA　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 已复现（R11、R18、R20、R21）　**研究问题** 3

在自动化浏览器的复现里，同一章同时开在两个窗口或两个浏览器，一处在某一段写了新句子并已保存，另一处的旧页面一直可见、没有刷新，仍显示旧正文。作者在旧页面的同一段里一输入（按一个字母键就够），这一段就变成“整段旧文字加这一下输入”并保存，另一边已保存的句子从稿件里消失。保存请求都返回成功状态码，两边屏幕上都没有读到提示（不是连续观察），被盖掉的一边在刷新前还显示着自己的句子。马上发现时，刷新后撤销一次能找回，但产品不给作者任何信号去找。

- **谁会遇到**：复现设定的作者：把同一章开在两个同时可见的窗口或两个浏览器（代替两台设备）里，在没刷新的一处改另一处改过的同一段。作者会话里没有人遇到。
- **预期**：复现者的预期是：旧页面在作者动手前先显示最新内容，或在第一次输入时提示“这一章已在别处修改”并保留双方文字。这与现有设计记录不完全一致。
- **实际**：旧页面不刷新就一直显示旧正文（最长观察约 2 分 39 秒），提到前台、点击正文也不更新。在它的同一段里一输入，这段变成“整段旧文字加这一下输入”并保存，另一边已保存的句子（11–35 字）从稿件里消失。另一边清空或删掉的段落也被带回来。保存请求都返回成功状态码，两边没有读到提示。旧页面第一次保存后不到 1 秒光标离开正文，模拟输入法下后面打的字进不了稿件。
- **证据口径**：32 个作者会话里没人遇到同段覆盖，1 个有相关迹象。独立复现 R11、R18、R20、R21 在旧页面一直可见、没刷新、改同段时，30 次里 30 次覆盖（各 3、16、4、7 次）。第二位读者核对后判 R11、R20、R21“已复现”，R18“部分复现”。
- **限制**：整个研究没有真人、真实键盘和输入法、真实的两台设备。30 次覆盖都在页面从不“隐藏”的自动化浏览器里，真人切回标签页、还原窗口或解锁设备后页面会不会先更新没有验证，多常发生没有数据。旧页面落空多少字只在模拟输入法和逐字插入下成立。断网后不重试、读取延迟 3 秒时照样覆盖，只在注入故障下各见 1 次。未发现多位合成作者同时使用造成的放大。
- **绕行办法**：同一章只开在一处。必须两处都开时，回到另一处先刷新再动手。已被盖掉时，在任意一处刷新后点“更多→撤销”一次，不要多按，也不要在没刷新的旧页面上撤销。找回只验证过马上去找的 3 次。
- **可能原因**：页面之间不推送正文，旧页面只在加载、自己的保存被答复版本过期、从隐藏变为可见时更新。旧页面一输入，保存被答复过期，页面重读本章后用自己改过的整段替换服务端的同一段再保存。编辑器随后重建，不交还光标。（只读产品文档和源码得出，未运行验证，把握高）
- **是否有意设计**：不推送、同一段后写的赢、不显示提示，是有记录的有意设计（ADR 0107），但没有达到同一记录写的“输入的文字不会无声丢失”。丢光标没有记录，很可能是缺陷。
- **定级备注**：按级别定义（已确认保存的劳动成果丢失）定为 P0。减轻因素：需要同一章同时开在两处并改同一段；发现后刷新再撤销一次可以找回。若把 P0 限定为“不可恢复的丢失”，则为 P1。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结论：同意“已知、按设计关闭”。逐条打开核对过：#1945（已关闭）写明“同一段后写的赢、不显示任何句子和按钮”，实时合并和给作者的提示句都列在范围之外；#1953（已关闭）写明页面回到前台时只读一次、不轮询；#1932 记录作者在 2026-11-27 否决写作锁、选了“每个标签页都能写”；#2577 的协调者评论（2026-12-23）重申另一标签页里同一段的修改会被替换。这些条目都没有单独写“两个窗口同时可见”的情形，也没有把“另一边已保存的句子无提示消失”当作问题；“旧页面一直可见就不更新”是由“不轮询”推出的，条目里没有这句话。光标离开正文这一部分有开放的 #2601 在跟（它写明不丢字，不涉及被盖掉的句子）。被测版本之后合并的 #2616 第 1 行写明这类追平“照旧”，补丁里也没有改按段规则和光标。另用不同词做了补充检索，没有找到新的相关条目。以上是按标题和正文做的检索，不是证明。 相关记录：#1945（issue，closed）Checked: decided on purpose (ADR 0107 section 2). Item 1: at a stale save the tab reads the current Chapter and sends its input again, and 'It shows no sentence and no button'. Item 2: 'the later edit of the same block wins'. Out of scope: a real-time merge, and a sentence or a choice for the author at a catch-up.；#1953（issue，closed）Checked: item 1 says 'One read when the tab comes to the front; no polling'. The issue does not name the case of two windows that are both visible; that an old page that stays visible does not update before the author types follows from this rule and is not written in the issue.；#1932（issue，closed）Checked: parent specification of #1945 and #1953. It records that on 2026-11-27 the author rejected the writer lock and the takeover and selected that each tab writes (ADR 0107), with a catch-up block by block 'with no sentence'.；#2577（issue，closed）Checked: the coordinator comment of 2026-12-23 13:43 UTC states the same rule again: 'A change of the same paragraph in another tab that this tab does not know yet is replaced, as typing does today (ADR 0107).' The issue itself is about undo and redo.；#2601（issue，open）Checked: open issue for one part of the finding. Problem: after the page takes the new text of another tab 'the caret leaves the manuscript'. Done-when: the caret and the selection stay at the same place of the text when that place still exists. It says that no text is lost, and it does not cover the replaced sentence of the other tab.；#2616（pull_request，closed）Checked: merged 2026-12-25 13:49 UTC, after the tested commit, same area (two tabs). Row 1 of its table: 'Chapter text, a stale head, and it fits: The catch-up, as before'. The patches of earlier-base-catch-up.ts and manuscript-editor.tsx in the compare do not change the block rule or the caret after a catch-up, so this behaviour is the same on main.
- **等作者决定**：同一章开在两处并改同一段时，您选哪一种：后写的赢但提示并给找回入口、让作者选保留哪边、让页面及时取回别处修改，还是维持现状写成已知限制？另外，这条的级别算 P0 还是 P1？

最短步骤：
1. 新建作品，在第一章写三段，等右下角的“本章 N 字”更新。
2. 把同一章在第二个浏览器窗口里打开，两个窗口左右并排。先开的叫窗口 A，后开的叫窗口 B。
3. 在窗口 A 点第三段末尾，加一句话，等 8 秒。窗口 B 不刷新，它仍显示旧的第三段，没有提示。
4. 点窗口 B，点第三段末尾，按一个字母键，不用再做别的。
5. 刷新窗口 B：第三段是旧文字加这个字母，窗口 A 加的那一句不在了，全程两个窗口都没有读到提示。
6. 不做别的修改，在刷新过的窗口点“更多”→“撤销”一次，A 的句子回来。（这一步出自另一次条件相同的尝试。）

验收标准：
- 窗口 A 加一句并保存后，窗口 B 不刷新在同段按一键：A 的句子仍在稿件里，或 B 先提示且能保住双方文字。
- 一次保存让另一处已保存的文字消失时，做保存的页面有作者读得到的说明，另一处不再无提示地照常显示这句话。
- 整句被等长句子替换、“本章 N 字”不变时，同样满足前两条。
- 旧页面因别处修改更新正文后光标仍在原位附近，用输入法接着打 13 字，刷新后逐字都在，另起新段时不多出空段。
- 两边改不同段、旧页面先刷新再写时双方内容仍保留，固定种子序列 0089–0096 不再报同段后写者无提示胜出。

回归入口：对应的固定种子序列共 13 条：双标签页类别的 0089、0090、0091、0092、0093、0094、0095、0096，以及生命周期类别里含双标签页操作的 0075、0078、0080、0081、0083（regression/failures.md 第 2 组）。最短的是 0090（缩减后的最小序列 1 步：…

完整记录：[`findings/F-02.md`](findings/F-02.md)　交接草稿：[`handoff/H-01-two-pages-one-chapter.md`](handoff/H-01-two-pages-one-chapter.md)

<a id="f-01"></a>
## F-01 · 重开作品后撤销键仍能撤掉上一次写的内容，越过建章一步会删掉整章，且不能重做

**级别** P1　**类别** DATA　**可信度** 高　**出现** 1/32 个作者会话　**独立复现** 已复现（R13、R19）　**研究问题** 1、3

关掉浏览器重开或刷新作品后，每按一次撤销键，就撤掉一步上一次已经保存的正文。一章被撤到“本章 0 字”后再按一次，作者自己建的这一章会从目录里消失。这类撤销不能重做，再次重开后内容也没有回来。同一次打开里，撤销越过“创建章”这一步也会让整章消失。要紧之处在于：被撤掉的是已保存、导出文件里也有的正文，复现者逐项打开过的界面入口里没有回收站或历史版本，屏幕上的提示只有一行小灰字“正在撤销…”。这些都是用测试工具复现的，没有真人实测。

- **谁会遇到**：上次写完并保存、关掉浏览器后再打开作品接着写的作者，以及刚新建一章、写了或贴了内容后想撤掉最近一处修改的作者。都来自复现设定，不是自然任务。
- **预期**：复现者按一般编辑器的习惯预期（不是产品文档要求）：重开后撤销键不会不加说明地撤掉已保存正文，整章消失的一步有提示、能找回，每次撤销都能重做。
- **实际**：重开或刷新后，每按一次撤销键撤掉一步已保存内容。一次粘贴是一步，测试工具打字时每步 1 个字到一整段。本章撤到“本章 0 字”后再按一次，作者自己建的章从目录消失。“重做”为灰，再次重开后内容也没有回来。提示只有正文区左下角一行小灰字“正在撤销…”，本机服务上停留中位 85 毫秒。显示的章不是最近改过正文的那一章时，撤销被拦并有说明，只有一次刚建的空章例外。
- **证据口径**：32 个作者会话的自然任务里无人遇到正文被撤掉。独立复现：R13 含重开的 4 次里 4 次，R19 重开 2 次里 2 次完整出现、刷新 1 次里 1 次。不重开越过“创建章”：R13 2 次里 2 次，R19 3 次里 3 次。第二位读者都维持“已复现”。
- **限制**：没有真人、真实键盘、真实输入法的实测，也没有测 macOS 的 ⌘Z。每次撤掉多少、“什么都没点就生效”和工具粘贴，只在测试工具的输入方式下成立。“按住撤销键几秒删掉整章”是合成按键，不作结论。没有注入故障，也没有被多位合成作者同时使用放大的迹象。真的隔一天、真实篇幅的作品、服务端是否留着被撤内容都没有测，实际写作中多常发生没有数据。
- **绕行办法**：事后在界面内没有办法，只能重新输入，或从事先导出的文件贴回（贴回没有测）。事前预防：重开或刷新后、写新内容前不要按撤销键，本章一到“本章 0 字”就停手。这些办法没有让作者试过。
- **可能原因**：撤销键背后有两种撤销。这次打开后写的字记在页面内存里，可以重做。重开或刷新后页面里的撤销步是空的，每次按键都发给服务端，撤回最新一条还没被撤回的作者操作（一次保存、一次建章等），而服务端不提供重做。（只读产品文档和源码得出，未在运行中的产品上验证，把握高）
- **是否有意设计**：有记录的有意设计（界面规范“Manuscript”小节和 ADR 0150、0151、0152）。但整章连同正文在界面里找不回的后果，仓库文档里没有找到讨论它或列为已知限制的记录。
- **定级备注**：定为 P1（控制权严重受损）而不是 P0：丢失由作者自己按撤销键引发，每按一次屏幕上看得见变化。复现者主张 P0（已保存的整章被删且找不回）。这是有记录的有意设计，需要作者决定是否保留。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结论：同意“已知、按设计关闭”。逐条打开核对过：#2577（已关闭）写明页面里的撤销步只在内存里、重开后清空，“重开后仍保留的历史”不在范围内，评论里写明“不保留持久重做”；已合并的 #2584（ADR 0151）写明页面没有撤销步时（例如重开后）撤销键照旧走服务端撤销，并否决了服务端持久重做；已合并的 #2588（ADR 0152）写明撤销“新建章”会让新章消失并打开之前那一章。三者都在被测版本之前合并。只有新作品自带的第一章被排除（#2603）。一处更正：上一位读者把“重开后撤销键走服务端撤销”记在 #2577 的评论里，实际出处是 #2584 的正文。没有找到把“撤掉的正文和整章在界面里找不回”当作问题的条目；开放的 #2596 只管目录操作撤销时的等待。被测版本之后的 11 个提交没有改撤销的源码。以上是按标题和正文做的检索，不是证明。 相关记录：#2577（issue，closed）Checked: the author decision of 2026-12-23 behind this design. Body: 'The history lives in memory. A reload starts with an empty history'; 'A history that stays after a reload' is out of scope; the tree commands keep Author Undo by ⌘Z ('⌘Z is today the only way to get a deleted Chapter back'). The coordinator comment of 2026-12-23 14:43 UTC says 'StoryOS keeps no durable redo'. Correction: the line that ⌘Z after a reload goes to Author Undo on the Server is in PR #2584, not in the comments of this issue.；#2584（pull_request，closed）Checked: merged 2026-12-23, before the tested commit (merge e81ab36 is in the checkout), with ADR 0151. Body: 'the page has no step (for example a reload) -> Author Undo, as before'. ADR 0151 rule 9: 'A reload ends them'; considered option 'A durable redo at the Server. Rejected'.；#2588（pull_request，closed）Checked: merged 2026-12-23, before the tested commit (merge 6f7bd59 is in the checkout), with ADR 0152. State table: after 'a new Chapter', ⌘Z now makes 'the new Chapter goes away, and the earlier one opens'; when the latest open action is in another Chapter the page changes nothing and shows 无法撤销：最近的修改在《…》里，请先到那一章撤销。；#2603（issue，closed）Checked: same behaviour for one narrow case only. The first Volume and the first Chapter of a new Project were taken out of Author Undo (PR #2610, ADR 0156, merge e66cca6 is in the tested commit). The issue body states 'there is no redo' as a fact. A Chapter that the author makes stays an action that ⌘Z takes back.；#2596（issue，open）Checked: open, same area but another behaviour. It is about the wait and the line 正在撤销… at the undo of a tree command (rename, move, create, delete), not about saved text that ⌘Z takes back after a reload or the missing redo.
- **等作者决定**：重开或刷新之后，撤销键是维持现状并写成已知的设计取舍，还是保留但补上找回办法和整章被撤时的明确说明，还是不再触及之前已保存的内容？另请确认本条级别按 P1 还是 P0。

最短步骤：
1. 在首页填“项目标题”，点“创建项目”，再点《第一章》正文，粘贴三段文字。
2. 点“新建”→“创建章”，标题填“第二章”后回车，在第二章正文里粘贴三段文字，等几秒到右下角字数不再变。
3. 关掉浏览器，重新打开并直接回到这部作品的地址。此时显示《第二章》，不点任何地方，也不输入。
4. 按第 1 次 Ctrl+Z：第二章三段全部消失，显示“本章 0 字”。
5. 按第 2 次：《第二章》从目录里消失，页面自动显示《第一章》。按第 3 次：第一章三段全部消失。
6. 按 Ctrl+Shift+Z、Ctrl+Y 都没有反应，“…”（更多）菜单里“重做”是灰的，刷新后正文仍空。

验收标准：
- 两章有已保存正文，重开后连按撤销键：正文和目录不变，或每步被撤内容都能在界面里找回，再次重开后仍能找回。
- 会让整章从目录消失的撤销，按下之前或当时有说出章名的明确说明，这一章连同正文之后能在界面里恢复。
- 撤掉刷新或重开之前的内容时，屏幕上有停留到作者读得到的说明，讲清撤掉了什么。
- 撤销之前导出的稿件，与恢复之后再导出的稿件逐字一致。
- 现有保护不退化：光标在写作助手的输入框、“搜索稿件”框、项目设置里按撤销键，稿件不变；换章被拦时仍显示说明。

回归入口：可重跑的脚本：`regression/scripts/f01-undo-after-reopen.mjs`（在被测版本上运行的结果是“问题存在”，退出码 1；说明见 `evidence/regression-scripts/f01-undo-after-reopen.md`）。此前的记录：尚无会因本问题失败的自动化回归…

完整记录：[`findings/F-01.md`](findings/F-01.md)　交接草稿：[`handoff/H-02-undo-after-reopen.md`](handoff/H-02-undo-after-reopen.md)

<a id="f-03"></a>
## F-03 · 一次保存失败后页面停在“保存中”，之后写的字不再上传，五分钟后这一章被锁成“需要处理”

**级别** P1　**类别** DATA　**可信度** 中　**出现** 1/32 个作者会话　**独立复现** 已复现（R10、R06）　**研究问题** 3

在人为让一次保存请求失败的复现里，页面不再发保存请求，左下角却一直显示“保存中”。失败之后写的字只留在这个浏览器里，给写作助手的消息显示“正在处理…”而没有发出。失败后满 5 分钟，左下角变成“需要处理”，正文不能输入，屏幕上没有原因说明，也没有重试或取回文字的入口，在出事的页面里刷新、等待、回首页再进来都没有恢复。写正文和用写作助手这两条核心流程同时中断，作者也无从知道哪些字没存上。没有发现已保存的内容丢失、被覆盖或写错位置。

- **谁会遇到**：从机制看与作者类型无关。按复现里的现象，受影响的是连续写正文、写到一半让写作助手帮忙、写完换设备或换浏览器接着写的作者。
- **预期**：一次短暂的保存失败之后，页面自己把失败的那次和之后的输入补存上。确实存不上时，页面在几秒内说明哪些字还没存上，并给出能用的办法。
- **实际**：在注入故障的复现里，失败后约 4.7 秒左下角显示“保存中”，持续到满 5 分钟。这期间页面没有再发保存请求，失败之后输入的字只留在这个浏览器里，给写作助手的消息显示“正在处理…”却没有发出（2 次）。满 5 分钟后左下角变成“需要处理”，正文不能输入，没有原因说明和重试入口，刷新后依旧（2 次），新建的章切不过去（1 次）。故障解除后也不补存（2 次）。
- **证据口径**：32 个作者会话里只有 1 个归到本条，且未观察到停在“保存中”。R10 和 R06 独立复现：注入失败后分别 5 次里 5 次、10 次里 10 次停在“保存中”，看满 5 分钟的共 4 次。第二位读者核对后，两者均为“已复现”，记录都是“部分得到支持”。
- **限制**：满 5 分钟变成“需要处理”、刷新不恢复等后果，只在浏览器一侧注入故障时看到，请求没有到服务器。不注入时的 4 次卡住都发生在多位合成作者共用一台服务器时，没记录是否走到“需要处理”。全部输入由测试工具逐字插入，没有输入法。真实弱网、电脑休眠、真实输入法和单个作者独用时的发生率都没有测。归到本条的作者会话少一段，受测试方法影响的可能性高。
- **绕行办法**：先在卡住的页面里只选中正文，复制没存上的字，再在同一浏览器新开标签页或换浏览器打开同一作品贴回去。那里能输入和保存是试过的，复制再贴回去没有实际做过。原页面刷新、等待都不恢复。
- **可能原因**：保存请求在服务器记下之前失败时，页面不重发，只反复查询结果，服务器在有效期 5 分钟的校验凭证过期前一律回答“仍未知”。这一批保存没有结论，后面的输入只能排在本机，写作助手的消息也要等保存完成才发出。（只读源码得出，未运行验证；代码路径把握高，不注入时的卡住是否同一原因把握中）
- **是否有意设计**：很可能是缺陷，但记录互相不一致：页面做法符合同步合同第 6.1、6.2 节，ADR 0150 和存储合同第 5.2 节则按“会重试”写。如果以同步合同为准，应改为有记录的有意设计。
- **产品仓库里是否已知**：被测版本之后有相关改动（本研究没有测）。核对结论：同意“被测版本之后已有修复”，但只修了一部分。#2616 已合并（2026-12-25 13:49 UTC，晚于被测版本的 09:39 UTC；提交 85567e334、eb5e62eb1、7eb6749b5 和合并提交 3280d9cfe 都在对比列表里，改的是保存链路的页面源码和 ADR 0158）：保存的校验凭证过期、服务器确认没有受理之后，页面不再停在“需要处理”，而是重新打开并把文字放进一次新的保存，放不进去的进“本地恢复内容”，标“未能保存”。本研究没有测到这个版本。没修的部分：凭证过期之前（约五分钟）页面停在“保存中”、只查询不重发，写作助手的消息一直挂着，以及等待中输入到 240 次编辑器停止——这些由开放的 #2618（合并时关闭 #2579）处理，尚未合并。一处更正：#2341 只讲“助手运行在自动保存期间结束时的那条追加输入”，比上一位读者写的范围窄，只能算相关。“离开前最后一次保存失败、换全新浏览器后少一段”没有找到条目。以上是按标题和正文做的检索，不是证明。 相关记录：#2616（pull_request，closed）Checked: merged 2026-12-25 13:49 UTC, after the tested commit (2026-12-25 09:39 UTC), with ADR 0158. Summary: a save that the Server does not take ('a conflict, a refusal, or no Admission') was '需要处理, read-only, with no way out' and now 'the page opens again'. Row 11: 'Chapter text of a save with no Admission: The text goes in a new Author Edit; if it does not fit, the list'. Only the answer challenge_expired_unconsumed of the outcome Query opens this way, so it changes the end state after the Challenge ends (5 minutes), not the wait before it. A partial repair. The study did not test it.；#2618（pull_request，open）Checked: open, not merged (ADR 0159, 'Closes #2579'). It covers the rest of the behaviour. Row 4: 'The Server did not get the save: before: Reads the outcome until the Challenge ends; now: Waits, and the stored request goes again'. Row 1: a Challenge with no answer or HTTP 5xx was 需要处理 and becomes a wait. It also takes the stop at 240 inputs away for input in the Journal. It adds no new sign, sentence, or button.；#2579（issue，open）Checked: open diagnosis issue for the stop with 等待保存时输入过多，编辑器已停止输入 after 240 inputs while one save gets no answer; the finding saw the same stop. PR #2618 closes it when it merges.；#2576（issue，open）Checked: open, related only. A diagnosis ticket for requests of the page with no answer and no time limit; the save of the text is in its list as 'read, and not measured'. It asks for a table and repairs for rows with no way out but a reload.；#2620（issue，open）Checked: related only. A refactor of the composer state for a message on its way. It says 'The behaviour is correct today' and that no surface, sentence, or control changes, so it does not change the wait of a message behind a save.；#2341（issue，closed）Checked: closed, related only, and narrower than the first reader wrote. Its finding 2 and one acceptance criterion are about a steering input whose Run ended during the automatic save: it 'goes as the next Run after the save, with the present wait of the composer. After a failed save, it goes back to the input.' This shows that the wait of a message behind the save is the intended rule; the issue does not name a save that never ends. 相关提交：85567e334、7eb6749b5、eb5e62eb1、3280d9cfe
- **等作者决定**：保存请求明确失败（收到 503 或连接中断）之后，页面该不该自动把同一次保存原样重发？同步合同规定只查询、不重发，ADR 0150 和存储合同按“会重试”来写，请决定以哪一份为准。

最短步骤：
1. 首页填“项目标题”并点“创建项目”，在第一章正文输入一句话（约 250 毫秒一个字），等左下角没有状态文字。
2. 只让接下来的一次保存请求失败。复现时由测试工具让它返回 503，真人需用浏览器开发者工具之类的手段，没有试过。
3. 网络保持正常，再输入 3 个字后停手。失败后约 4.7 秒左下角出现“保存中”，4 分多钟后仍是“保存中”。
4. 从失败起满 5 分钟，左下角变成“需要处理”，正文不能输入，点“需要处理”没有出现说明或按钮。
5. 这时给写作助手发消息，消息留在输入框里没有发出。刷新后仍是“需要处理”。点“新建”→“创建章”，新章切不过去。
6. 换一个全新的浏览器环境（相当于另一台设备或无痕窗口）打开同一作品，第 3 步的 3 个字不在。

验收标准：
- 一次保存请求失败后网络正常，作者不做任何操作，全新浏览器环境里的正文与原页面逐字一致，用时远短于 5 分钟。
- 确实存不上时，屏幕在几秒内说明哪些字还只在这个浏览器里，并给出重试或一键复制未保存文字的办法。
- 保存没有完成时发给写作助手的消息，要么保存恢复后自动发出，要么屏幕明确说明消息还没有发出及原因。
- 出现“需要处理”时，屏幕上有原因说明和至少一个能用的恢复操作，未保存的文字能存上或被完整取回。
- 服务器已存下只是答复丢失、保存延迟 8 秒这两种对照情况不退步，页面仍自行恢复，全文存上。

回归入口：可重跑的脚本：`regression/scripts/f03-failed-save-not-sent-again.mjs`（在被测版本上运行的结果是“问题存在”，退出码 1；说明见 `evidence/regression-scripts/f03-failed-save-not-sent-again.md`）。此前的…

完整记录：[`findings/F-03.md`](findings/F-03.md)　交接草稿：[`handoff/H-03-failed-save-not-sent-again.md`](handoff/H-03-failed-save-not-sent-again.md)

<a id="f-28"></a>
## F-28 · 从 Word、网页或本产品里复制多段文字后按 Ctrl+V，什么都贴不进去，也没有提示

**级别** P1　**类别** BUG　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 已复现（R23）　**研究问题** 1、3

剪贴板里带格式、内容是两个以上段落或块时，在正文按 Ctrl+V，正文一个字不变，“本章 N 字”不变，光标或选区原地不动，页面没有提示。受影响的是两件基本的事：把别处写好的多段文字贴进正文，在产品里复制两段再贴到同一章或另一章。没有文字丢失。有绕过办法，但复现时页面上没有出现过指向它们的文字。现象只在自动化驱动的 Chromium 159（Linux）里复现过。作者会话的粘贴只放纯文字，测不到它。真人按键和真实 Word 没有验证。

- **谁会遇到**：在产品里用 Ctrl+C 复制两段以上再粘贴，或要把别处的多段文字贴进正文的作者。按画像和任务归纳，作者会话里没有人遇到，也没有真人验证。
- **预期**：复制的多段文字按 Ctrl+V 后，按原分段贴到光标处，有选区时替换选区。格式可以丢掉，文字和分段要留下。确实贴不进去时，页面要告诉作者。
- **实际**：正文完全不变：字数不变，光标或选区原地不动，没有提示、弹窗或状态文字，有选区时选中的字还在。每次在正文按带格式的 Ctrl+V，页面都抛出同一个错误。剪贴板只有纯文字时按 Ctrl+V，或按 Ctrl+Shift+V，多段能分段贴入。在产品正文里按 Ctrl+C，剪贴板带格式；按 Ctrl+X，只有纯文字。所以“剪切两段再粘贴”成功，“复制两段再粘贴”无效。
- **证据口径**：32 个作者会话 0 个遇到（测试工具只粘贴纯文字，测不到）。独立复现 R23：带格式的两个以上段落或块按 Ctrl+V，21 次里 21 次无效。旁证 R22：4 次全部无效。第二位读者的结论是“已复现”，对复现记录的评价是“部分得到支持”：核心结论成立。
- **限制**：不依赖测试工具的逐字插入和输入法，不需要注入故障，也不是多位合成作者同时使用放大的。但按键由自动化工具发出，只测了 Linux 上的 Chromium 159，Word 和网页内容是模拟的，最多 12 段 555 字。真人按键、真实 Word、外部网站、其他浏览器和系统都没有验证，正式环境的页面安全策略也没有核对。真人遇到的频率没有数据。
- **绕行办法**：按 Ctrl+Shift+V（17 次里 17 次贴入，段间多出空段落；按 Ctrl+A 全选后无效）。挪段落用 Ctrl+X 剪切再粘贴，或先贴到纯文字框再复制（各试 1 次）。
- **可能原因**：编辑器库在把粘贴交给产品之前先解析带格式内容，为此要创建一个具名策略。服务端下发的页面安全策略不放行任何策略名，创建被拒并抛错，产品的纯文字粘贴处理没有运行。浏览器自己写入的多段内容随后被编辑器里的一道检查丢弃。（只读源码得出，未运行验证；抛错一环把握高，多段留不下一环把握中）
- **是否有意设计**：很可能的缺陷。ADR 0136 和界面规范定的是丢掉格式、只取纯文字，没有记录写带格式时粘贴应当失败。安全策略不放行任何策略名是有意设计，但 ADR 0016 正文没有写这个取值。
- **定级备注**：协调者定为 P1：把写好的多段文字贴进正文、在产品里复制两段再粘贴，是带旧稿来的作者的基本操作；在测到的环境里每次都无效，而且屏幕上没有任何指向绕过办法的文字。核对者的异议：有绕过办法（Ctrl+Shift+V），按定义字面是 P2。只测了 Linux 上自动化驱动的 Chromium，真实的 Word 和其他浏览器测过之后可按结果调整。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：结论不变（只有相关工单，没有同一问题的工单）。四个引用都打开核对过，编号、状态、标题和所说内容都对。#2382、#2385 只管纯文字粘贴，且都在被测版本之前修好；PR #469 只写了“粘贴取纯文字”的意图；#1984 是同一类安全策略拦截第三方库的先例，但在写作助手的回答显示里，不在正文粘贴。另做了两次不同关键词的搜索（“Trusted Types 加 paste”、“clipboard html / rich text / Word / text/html”），没有找到描述“剪贴板带格式的多段内容按 Ctrl+V 贴不进正文”的工单。被测版本之后 main 上只有 PR #2616 的 11 个提交（含合并提交），改动的 36 个文件里没有正文粘贴处理和服务端页面安全策略；其中只有一个长粘贴测试文件被改，不是产品代码。今天新开的 #2619–#2625 也与此无关。以上是按标题和正文做的文字检索，不是证明。 相关记录：#2382（issue，closed）Same area (a paste that does nothing), but it is a paste of plain text that starts with a line break at the end of a paragraph; PR #2383 (merged 2026-12-18, before the tested commit) repaired it. The body does not name clipboard HTML or Trusted Types.；#2385（issue，closed）Same area (a paste of many paragraphs), but the cause there is the limit of 240 primitives of one Author Edit for a plain-text paste; PR #2388 (merged 2026-12-18, before the tested commit) repaired it.；#469（pull_request，closed (merged 2026-08-30)）Records the intent that paste, cut and external-text drop use text/plain; it does not say that a clipboard that also has text/html must fail.；#1984（issue，closed）Same root family: a third-party library writes innerHTML and the Trusted Types policy of ADR 0016 refuses that (item 5 of the body). It is about the answer renderer of the assistant, not about a paste in the manuscript editor.
- **等作者决定**：修这条时，是否允许改动页面安全策略、放行编辑器库的剪贴板策略名（要新记一条 ADR），还是安全策略保持不变、由产品自己在编辑器库之前按纯文字接管粘贴？

最短步骤：
1. 打开首页，在“项目标题”里填一个名字，点“创建项目”，进入第一章，点一下正文。
2. 打三段短句，每段用回车分开。
3. 按 Ctrl+Home 到文首，按 Shift+↓，再按 Shift+End，选中前两段，按 Ctrl+C。
4. 点目录上的“新建”→“创建章”，填章名回车，点进新章的空白正文，按 Ctrl+V。
5. 看结果：正文一个字不变，“本章 0 字”不变，光标原地不动，没有任何提示。
6. 对照：这时按 Ctrl+Shift+V，两段文字贴进来，两段之间多一个空段落。

验收标准：
- 在正文里复制两段，到另一章空白正文按 Ctrl+V：两段按原分段贴入，原来的两段不变，字数增加，刷新后仍在。
- 从网页复制三段带格式文字，在空白第一章和已有三段正文的第二段末尾按 Ctrl+V，都按原分段贴入，刷新后仍在。
- 在真机的 Word 上复制 12 段和单个整段，按 Ctrl+V 都能贴入，顺序和分段不变，刷新后仍在。
- 有选区时粘贴带格式的多段文字，选中的文字被替换，结果与粘贴纯文字时一致。带格式的单行或单段仍能贴入。
- 贴入的是纯文字，控制台不再出现那条页面错误。任何一次粘贴没有改动正文时，页面有作者看得懂的提示。

回归入口：可重跑的脚本：`regression/scripts/f28-formatted-paste.mjs`（在被测版本上运行的结果是“问题存在”，退出码 1；说明见 `evidence/regression-scripts/f28-formatted-paste.md`）。此前的记录：尚无自动化回归：固定种子序列的粘贴操作…

完整记录：[`findings/F-28.md`](findings/F-28.md)　交接草稿：[`handoff/H-05-paste-and-select-all.md`](handoff/H-05-paste-and-select-all.md)

<a id="f-04"></a>
## F-04 · 写得很快时（一分钟内上屏超过 120 次），停笔后很快换设备或换浏览器打开，末尾的字不见了；离开前屏幕上没有可靠的提示

**级别** P2　**类别** DATA　**可信度** 中　**出现** 2/32 个作者会话　**独立复现** 已复现（R08、R17）　**研究问题** 3

在测试工具的复现里，一个时钟分钟内上屏超过 120 次后，保存会停到下一分钟开始，再一条一条补存。这段时间屏幕照常出字，“本章 N 字”照常增加，左下角常常没有任何状态文字。作者如果在停笔后数秒到数十秒内换到另一个浏览器环境打开，末尾几个到几十个字不在，服务器上也没有，页面没有任何提示。没存上的字还留在原来那个浏览器里。少的都是从未存到服务器的末尾文字，没有发现已保存的内容丢失或错位。要紧的是屏幕上没有“已经全部存好”的可靠标志。

- **谁会遇到**：按复现看到的条件：写得快（一个时钟分钟内上屏超过 120 次）的作者，停笔后很快离开，再到另一台设备、另一个浏览器或无痕窗口接着写或查看。
- **预期**：屏幕上已显示的正文，停笔几秒后换任何设备或浏览器打开都在。还有字没存到服务器时，离开前有持续可见、看得懂的提示，关闭页面有离开确认。
- **实际**：一个时钟分钟内保存满 120 次后，保存停到下一分钟再逐条补存。“保存中”在恢复后第一次保存成功就消失，左下角没有字不等于都存好。离开时没有看到离开确认，但模拟输入法那 18 次关闭的一刻有没有确认看不到。换全新浏览器环境后，模拟输入法每分钟 136–142 次上屏时少 3–32 字，逐字直接插入每字 250–330 毫秒时少 32–85 字，页面没有说明。
- **证据口径**：32 个作者会话里 2 个各出现 1 次。独立复现：R08 逐字直接插入 16 次里 7 次少 32–85 字，R17 模拟输入法换全新浏览器环境 12 次里 8 次少字。第二位读者核对后都维持“已复现”，记录都是“部分得到支持”，次数不能当真人会遇到的频率。
- **限制**：观察全来自测试工具，未经真人和真实输入法验证，真人能否一分钟上屏超过 120 次没有数据。逐字直接插入的表现不能搬到输入法，模拟输入法匀速、字母间隔远快于多数真人。原始两次出现被输入速度、多位合成作者同时使用和全新浏览器环境放大，走的是另一条路。没有用故障注入。多数少字的尝试起笔对齐分钟开头，部分尝试负载偏高。换设备用全新浏览器环境代替。
- **绕行办法**：停笔后等时钟过了下一个整分钟再多等一会儿才离开。左下角有“保存中”或“需要处理”时不要离开，没有这两个词不代表已存好。必须离开时留在同一个浏览器，刷新或回首页再进，页面会自动补存。
- **可能原因**：每次输入法上屏都单独保存一次，服务器限定每个整点分钟最多保存 120 次。满额后新输入只写进这个浏览器的本机暂存，之后逐条补存。关闭页面时不催发保存，输入已进本机暂存就不弹离开确认，别的浏览器环境没有这份暂存。（只读源码得出，未运行验证，限额和离开确认条件把握高，线上限额未核对）
- **是否有意设计**：四个环节各自是有记录的有意设计（ADR 0038、0065、0122、0105 和界面规范），但合起来的后果没有找到记录讨论过，限额的触发超出了 ADR 0038 写明的前提。
- **定级备注**：两位复现者都主张 P1（屏幕上有字、没有提示、回来少字）。协调者定 P2：需要三个条件同时成立，丢的是当时没有被标示为已保存的字，同一浏览器里会补传。单字上屏的输入方式或经常换设备的作者应按 P1 看待。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：同意“仅有相关工单”。10 条引用都存在，状态、标题和所述内容都对得上（ADR 0038 的标题大小写已改正）。没有一张工单讲“写得很快、停笔后马上换设备或换浏览器，末尾的字不在，离开前也没有可靠提示”这件事；相关的每一环都是已关闭工单里定下的做法：保存每分钟 120 次的额度（#880、ADR 0038，记录里的前提是拼音输入每分钟 75–100 次上屏）、满额后的字先留在本浏览器再逐条补存（#1222、#1231）、离开时只在字还没写进本机时才询问（#2260）、“保存中”满 5 秒没有一次保存成功才显示（#2322）。还开着、没有合入的 #2618 会把排队的输入合成一次保存，#2617 会缩短单次保存，本研究都没有测；测试版本之后合入的 11 个提交（#2616）不改这几环。这些工单的正文里都没有出现“另一台设备”或“另一个浏览器”。这是按标题和正文做的检索，不是证明。 相关记录：#880（issue，closed）Checked: its triage and resolution comments set the separate limit of 120 Command Challenges for each minute for saves (ADR 0038) and give the proof of 50 saves in 8.63 s; no text of the issue discusses an author who goes above 120.；#38（adr，accepted）Checked in the checkout (docs/adr/0038): 120 for saves and Undo, 10 for the other commands; the stated premise is fast pinyin input of approximately 75 to 100 composition confirmations in one minute.；#884（issue，closed）Checked: says that at a capacity of 120 normal writing does not reach the wait, and asks only that input of the wait survives a reload of the page.；#1222（issue，closed）Checked: author decision of 2026-10-17 that during the wait after a 429 the author types on, the input goes into the Local Edit Journal at once, and it is sent after the wait in order; the body has no word about another device or browser.；#1231（issue，closed）Checked: delivered that decision (more than one unsettled group in the Journal, sent in intent order after the wait).；#2260（issue，closed）Checked: the leave prompt asks only while captured input is not yet in the Local Edit Journal, so text that is in the browser store and not on the Server gives no prompt.；#2322（issue，closed）Checked: removed 已保存; its Resolution comment says that 保存中 shows only after 5 s with no applied save. PR #2336 of this ticket has a test that saves applied one after another for more than 5 s show nothing.；#2618（pull_request，open）Checked: open and not merged (head 0a8d7f32). It would send the input that waits behind a save as one save in place of one save for each commit; its row 2 keeps the 429 wait with no change; it has no word about another device or browser.；#2617（pull_request，open）Checked: open and not merged. It changes only the PostgreSQL adapter (one save waits 13 times, not 34); it does not change the limit, the wait, the leave prompt, or the status line.；#2616（pull_request，closed (merged after the tested commit)）Checked: the only change on main after the tested commit (11 commits, merge 3280d9cfe). It handles a save that the Server does not take; its diff does not touch the rate limit, the 429 wait, the leave prompt, or the status line.
- **等作者决定**：作者写得快到一分钟内保存超过 120 次时，怎样保证换设备不少字：放宽或改掉限额，保留限额但持续显示状态并在离开时拦一下，两者都做，先请真人实测再定，还是维持现状？

最短步骤：
1. 在首页填“项目标题”并点“创建项目”新建一部作品，新建后光标已经在第一章正文里。
2. 等时钟走到某一分钟第 3 秒左右，用输入法不停写约 107–108 秒，让一个时钟分钟内上屏超过 120 次。
3. 最后一个字上屏后等 2 秒再看屏幕：全文齐全，左下角没有字，或只有一行小灰字“保存中”。
4. 关掉浏览器，换一个全新的浏览器环境（相当于另一台设备、另一个浏览器或无痕窗口），在首页点开同一部作品。
5. 读第一章末尾和“本章 N 字”：模拟输入法复现的两次分别少最后 6 个字和最后一整段 32 字，页面没有提示。
6. 对照（各做过 1 次）：第 4 步改成在原浏览器里刷新或回首页再进，全文都在，约 20 秒内自动补存完。

验收标准：
- 模拟输入法每分钟上屏 130–145 次，停笔 2 秒换全新浏览器环境后逐字一致，整词、单字各至少 5 次。
- 有字没存到服务器或正在补存时，屏幕上有持续可见、看得懂的状态，直到最后一个字存上才消失。
- 还有字没存到服务器时关闭或离开页面，页面要么先把字存上，要么出现离开确认。
- 真人用真实中文输入法按最快速度连续写 2 分钟后同样离开和核对，正文不少字，并记录每个时钟分钟的上屏次数。
- 每分钟约 70 和约 100 次上屏仍不少字，同一浏览器刷新、回首页再进、关标签页再开仍会自动补存。

回归入口：本条的主要触发条件（一个时钟分钟内上屏超过 120 次后保存暂停，随后换浏览器环境）尚无自动化回归：计划中的“保存落后于输入”对照矩阵（序号 147–200，共 54 条）没有跑。相邻情形有 4 条固定种子序列（失败分组第 3 组）：0077（全新环境重开，少 35 字）、0087（刷新，少 8 字）、0085 和 0…

完整记录：[`findings/F-04.md`](findings/F-04.md)　交接草稿：[`handoff/H-04-save-lag-and-saved-state.md`](handoff/H-04-save-lag-and-saved-state.md)

<a id="f-05"></a>
## F-05 · 写作页没有任何可见的“已保存”依据

**级别** P2　**类别** UX　**可信度** 高　**出现** 16/32 个作者会话　**独立复现** 已复现（R06、R08）　**研究问题** 1、3

正常情况下稿子确实存上了，但写作页上与保存有关的可见内容为零：正文下方只有“本章 N 字”，“更多”里只有“撤销”“重做”，按 Ctrl+S 页面不作任何回应。“保存中”消失后也不显示“已保存”。在测试工具逐字直接插入的输入方式下，观察到它在仍有几十个字没存上时就消失，所以作者不能把“没有‘保存中’”当作存好的依据，这一点真人用输入法时没有测。这不是丢稿，也不阻塞写作，但作者只能多做一步（刷新、导出、问写作助手）来自证，损害效率或信任。

- **谁会遇到**：所有在写作页写正文的作者（这是界面规范的规定，不限于某类作者），在准备离开或停笔几天前想确认刚写的内容已保存的时候。
- **预期**：作者离开前不刷新、不导出，就能在写作页上指出一处“刚写的都存好了”的依据。还有字没存好时，屏幕一直看得出来。按保存快捷键有与保存有关的回应。
- **实际**：正常情况下，写作页正文下方只有“本章 N 字”，没有“已保存”、时间或图标。“更多”和其他菜单里都没有保存信息，按 Ctrl+S 页面不拦截、不发请求、文字不变。不注入故障时保存在工作。独立复现里的保存类文字只有“保存中”和“需要处理”，“保存中”消失后也没有“已保存”。测试工具输入下，另一条发现的 16 次复现里有 4 次，“保存中”在还有字没存上时消失。
- **证据口径**：32 个作者会话里 16 个的复核记录了这一点。独立复现 R06 的 18 次尝试里 8 次算数（不注入故障的 5 次）。R08 复现的是另一条发现，16 次里有 4 次“保存中”在保存仍在继续时消失。第二位读者核对后，两份都是“部分支持记录，仍判为已复现”。
- **限制**：作者是合成作者，没有真人和真实输入法验证。“保存中”何时出现、有字排队时消失、停手 0.3 到 0.6 秒存好、最长 64 秒存完，只在测试工具的输入方式下测得。“保存中”显示 1.85 秒只在注入保存延迟时出现。保存快慢和“保存中”是否出现可能受多位合成作者同时使用和机器负载影响，没有分开测。Ctrl+S 弹出浏览器“保存网页”是推断。
- **绕行办法**：作者会话里用过刷新页面、点“导出稿件”、问写作助手。同一浏览器刷新也会显示只留在本机的字，本轮能证明字已到服务器的只有换全新浏览器环境打开核对。导出文件是否只含已存内容没有核对。
- **可能原因**：界面规范这样规定，实现与规范一致。状态行在已存好时不显示文字。“保存中”要连续 5 秒没有一次保存成功才显示，每成功一次计时就重来。按代码推断，字排队但陆续存上时它不出现或提前消失。“更多”只定义了两行。网页端代码不处理 S 键。（只读产品源码和仓库文档得出，未运行验证，把握高）
- **是否有意设计**：不显示“已保存”是有记录的有意设计（界面规范第 130 行）。Ctrl+S 无反应是代码有意但无记录。保存落后时“保存中”不出现，没有找到讨论这一后果的记录。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：同意“已知，按设计关闭”。6 条引用都存在，状态、标题和所述内容都对得上。写作页不显示“已保存”是作者定过的做法：界面规范那一批已关闭的工单里写着“看不到已保存，因为保存是常态”（#2314），#2322 去掉了这三个字，并规定“保存中”要满 5 秒没有一次保存成功才显示。补充一点：合入 #2322 的 #2336 里有一条专门的测试，保存一次接一次成功、持续超过 5 秒时不显示任何字，所以“稳定保存时没有字”是有意的；但“这时还有字排队没存上”这个后果，没有工单讨论。Ctrl+S（⌘S）在工单标题和产品代码里都没有找到；按正文检索这个键的那一次因为检索词被拆开、命中 496 条而不可用。测试版本之后的提交没有改这一行状态字。这是按标题和正文做的检索，不是证明。 相关记录：#2314（issue，closed）Checked: user story 7 says "As an author, I see no 已保存, because the save is the usual state."；#2322（issue，closed）Checked: the ticket that removed 已保存 from the status line; its Resolution comment says that 保存中 shows only after 5 s with no applied save.；#2336（pull_request，closed (merged 2026-12-17, before the tested commit)）Checked: no text for the saved state, and each new authoritative revision starts the 5 s again; a review fix adds the test "shows nothing while saves apply one after another", so no sign during steady saves is a tested rule. The PR does not discuss text that still waits behind those saves.；#2344（issue，closed）Checked: its criterion and Resolution repeat the rule "保存中 shows only with no applied save for 5 s, also in a candidate".；#2572（issue，open）Checked: same status line, different behaviour: a save sign that stays with nothing to save.；#2623（issue，open）Checked: different surface: its fault 4 is the sentence 已保存。新的指令从下一次请求开始生效。 of 项目指令 that stays when the author types again; it does not touch the manuscript.
- **等作者决定**：是否修改界面规范，让写作页在正常情况下也有一处看得见的已保存依据？同时请决定 Ctrl+S 是否给出回应、“保存中”是否改成只要还有字没存上就一直显示。

最短步骤：
1. 已登录、网络和服务正常时，在首页的“项目标题”里填一个标题，点“创建项目”，进入写作页。
2. 点正文第一段，输入一句话（10 到 40 个字即可），然后停手。
3. 看整页：正文下方那一行只有右侧的“本章 N 字”，没有“已保存”字样、保存时间或图标。
4. 按 Ctrl+S（Mac 上按 ⌘S）：页面上的文字没有任何变化，也没有发出保存请求。
5. 点正文右上角的“更多”：只有“撤销”“重做”两行。把鼠标移到“本章 N 字”上：没有提示。
6. 刷新页面：刚才的字还在，屏幕上仍然没有任何“已保存”字样。字还在不能完全证明已存到服务器。

验收标准：
- 新建作品写一句话后停手，作者不刷新、不导出、不开菜单，就能在写作页指出已存好的可见依据。
- 只要还有字没存到服务器，写作页就一直显示“还没存好”的状态（按每秒约 4 字、连续约 200 字检验）。
- 写作页显示已存好时，立刻换全新浏览器环境打开同一部作品，正文与离开前逐字一致。
- 有界面的真实浏览器里按 Ctrl+S 或 ⌘S，页面有保存回应且不弹“保存网页”；若决定不支持则写入界面规范。
- 以上第 1、2 条用模拟输入法（先组字、再整词上屏）和真人键盘各验证一遍。

回归入口：尚无自动化回归。固定种子序列判断“已存好”读的是页面内部的保存状态，不检查作者看得见的文字，所以现有序列不会因为本条而失败；regression/README.md“保存状态指示和撤销分组（实测）”一节只是用文字记下了同样的观察。建议的回归入口：在 harness/seq 的每步检查里增加一条“保存确认完成后，正文下方…

完整记录：[`findings/F-05.md`](findings/F-05.md)　交接草稿：[`handoff/H-04-save-lag-and-saved-state.md`](handoff/H-04-save-lag-and-saved-state.md)

<a id="f-06"></a>
## F-06 · 输入很快时编辑器停止接收输入并要求刷新，刷新后屏幕上已有的末尾文字不见

**级别** P2　**类别** DATA　**可信度** 中　**出现** 18/32 个作者会话　**独立复现** 已复现（R10、R01、R17）　**研究问题** 3

等待保存的输入积到约 240 次时，正文不能再输入，只有刷新这一条路。按提示刷新后，屏幕上显示过、但从未保存成功的末尾文字不见，界面不指出少了哪些字。说明是正文上方的浅灰小字，正文较长时会跟着滚出视野，屏幕上只剩不能点开的“需要处理”。没有发现已保存内容丢失或写错位置。正常网络、真人速度下这条没有观察到，它出现在测试工具快于真人的输入下，或测试工具注入一次保存失败之后。

- **谁会遇到**：成段写正文的 18 个作者会话都出现，如连续写几章、接着写新章。出现与画像无关，与测试工具一次连续插入几百字有关，不能据此说真实作者会遇到。
- **预期**：连续写时编辑器一直能接收输入。万一必须停下，作者在当前看到的区域里能看到原因和下一步，按提示操作后显示过的字都还在，或者界面指明少了哪些字。
- **实际**：正文上方出现浅灰小字，写明已停止输入、最后几次输入可能没有保存，请先复制再刷新。正文下方左侧出现不能点开的“需要处理”，正文较长时屏幕上只剩它。模拟输入法的 4 次里，停止前最后 25–31 秒正文下方左侧是空的。按提示刷新后，工具速度的 26 次里 16 次少最后 1 个字，10 次少 5 到约 100 个字。少的都是从未保存成功的字，界面不指出少了什么。
- **证据口径**：32 个作者会话里 18 个出现，共 26 次。独立复现：R10 的 11 次里 2 次，都在注入故障后；R01 的 1 次和 R17 的 18 次里 4 次，都快于真人。正常网络、真人速度下没有复现。第二位读者认为 R10 只得到部分支持，R17 未经核对。
- **限制**：全部输入来自测试工具，没有真实输入法和真人按键。正常网络、真人速度下没有观察到，但连续写十分钟以上没有测。唯一一次真人速度的出现依赖注入的保存失败，它是否等同真实失败没有证实。停止后打不进正文的几十到几百字只在测试工具下才有。每字 45 毫秒的 7 个会话都在多位合成作者同机运行、负载偏高时，是否被放大不能确定。真人会不会漏看提示没有测。
- **绕行办法**：出现后按提示先复制需要的文字再刷新，对照着补上末尾少的字，刷新后在原页面等一会儿再关。注入保存失败的那次，刷新不能恢复，记录的办法是复制后到新标签页打开同一作品贴回，没有完整做过。
- **可能原因**：产品设了上限：等待写入本机或等待保存的输入超过 240 次就停止输入。输入比保存快（工具速度）或保存被卡住，积压就涨到上限。触发上限的那次和停止之后的输入不被记录，其中一部分仍显示在屏幕上。（只读源码、产品文档和日志得出，未运行验证；上限和丢弃输入把握高，其余把握中或未单独测量）
- **是否有意设计**：停止输入是有记录的有意设计（ADR 0046、ADR 0065、同步合同 §5.3）。刷新后少字是 ADR 0046 承认的限制。说明的位置样式、不指出少了什么，不能判断是否有意。
- **产品仓库里是否已知**：产品仓库里已有未关闭的记录。核对结果：同意“已有未关闭的工单”，但去掉了原结果列出的两个提交。仓库已经知道这件事：开着的工单 #2579 写的就是同一句“等待保存时输入过多，编辑器已停止输入”和 240 次这个上限；它写的起因是“保存一直没有回应”（网络慢或断开），没有提到本研究里“输入很快、超过每分钟额度”这条路，两者撞上的是同一个上限。它的修复 #2618（已写进本机的输入不再计入 240 次，排队的输入合成一次保存，越过上限的那次输入不再丢）在核对时仍然开着、没有合入。测试版本之后合入的 #2616（3280d9cfe、85567e334 等 11 个提交）确实比测试版本新，但它自己的说明写着“超过内存上限的输入：不变”，改动里也没有碰这个上限和这句话，所以不算这条发现的修复，本研究也没有测它。说明文字会滚出可见区、“需要处理”点不开、刷新后不指出少了哪些字，没有找到工单。这是按标题和正文做的检索，不是证明。 相关记录：#2579（issue，open）Checked: open, no comment. It describes the same stop with the same sentence 等待保存时输入过多，编辑器已停止输入。 and asks what the 240 counts, how long an author can type, what a reload shows, and for one or two repairs. Its condition is a save that gets no answer (slow or lost network); it does not name fast input above the rate limit.；#2618（pull_request，open）Checked: open and not merged (head 0a8d7f32, "Closes #2579", ADR 0159). Its state rows say: input in the Journal no longer counts toward 240 (row 12), inputs that wait go as one save (row 15), a failed try goes again by itself (row 14), and the stop above 240 inputs in memory ends by itself with no lost input (row 13). The 429 wait itself stays (row 2).；#2616（pull_request，closed (merged after the tested commit)）Checked: merged at 3280d9cfe after the tested commit. It changes what happens when the Server does not take a save. Its table says "input above the memory bound: no change", and its Limits say that a page whose Command Challenge request failed stays at 需要处理 and belongs to #2579. The diff does not touch the bound of 240 or its sentence, so it is no repair of this finding.；#1229（issue，closed）Checked: the earlier design decision: at the bound of 240 the editor stops, the Challenge wait stops, and the editor tells the author why.；#2567（issue，closed）Checked: closed 2026-12-24 by PR #2614, before the tested commit. Rule: when a save stops the editor, the input from before the stop goes into the Local Edit Journal. ADR 0046 still says that input that the Journal cannot take stays in memory and a reload loses it.；#2576（issue，open）Checked: same area, different behaviour: a request with no answer waits with no time limit; the save of the text is listed as read and not measured.
- **等作者决定**：这一版三选一：只改提示，或消除“停止后屏幕上仍出现不会保存的字”这个限制，或维持现状。240 次上限和每分钟 120 次保存额度，是否先用真实输入法、真人速度实测十分钟以上再决定？

最短步骤：
1. 新建作品，在第一章正文以约每秒 4 个字输入一句话，等正文下方左侧没有任何状态文字。
2. 让接下来的一次保存请求失败，之后网络恢复正常。复现时这一步由测试工具注入，真人手动的办法没有执行过。
3. 继续以约每秒 4 个字连续输入，不要停。约 5 秒后正文下方左侧出现“保存中”，输入照常显示。
4. 失败后约 1 分钟，正文上方出现浅灰小字说明，正文下方左侧变成“需要处理”，正文不再接收输入。
5. 按提示刷新页面。复现时“本章 258 字”变成“本章 257 字”，屏幕上原来的最后 1 个字不见。
6. 另一条路快于真人，仅测试工具做过：不注入故障，模拟输入法每秒约 7.8 字连写，106–111 秒出现该提示。

验收标准：
- 正常网络下，每秒不超过 5 字逐字输入或每分钟不超过 140 次按词上屏，连写 10 分钟，编辑器不停止输入。
- 编辑器停止接收输入后，说明在作者当前看到的区域里可见，正文滚到任何位置都一样，点“需要处理”能看到同一份说明。
- 停止之后屏幕上不再出现不会保存的字。刷新后正文与停止时屏幕上逐字相同，否则界面指出从哪里断开、少了多少。
- 停止之前，只要有字超过几秒还没存上，正文下方持续显示看得见的状态，直到全部存上为止。
- 刷新后补存期间，界面持续显示还没存完。补存完成后用另一个浏览器打开同一作品，正文与原页面逐字相同。

回归入口：尚无自动化回归：已跑的 152 条固定种子序列里没有一条记录到编辑器停止接收输入，计划中的“保存落后于输入”对照矩阵（序号 147–200）没有跑。建议的回归入口：① 对照实验脚本 `node harness/exp-save-lag.mjs --only 8,10,14`（工具速度下的停止，以及原页面刷新前后的差异；…

完整记录：[`findings/F-06.md`](findings/F-06.md)　交接草稿：[`handoff/H-04-save-lag-and-saved-state.md`](handoff/H-04-save-lag-and-saved-state.md)

<a id="f-27"></a>
## F-27 · 按 Ctrl+A 全选后粘贴、按字母键、回车、剪切都没有反应，也没有提示

**级别** P2　**类别** BUG　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 已复现（R22）　**研究问题** 3

在测试用的自动化浏览器里，在正文按 Ctrl+A 全选后粘贴纯文字，正文一字不变，高亮和选中文字后的浮层都还在，页面没有任何提示。同一状态下按英文字母、数字、空格、回车也没有反应，按 Ctrl+X 会把全文写进剪贴板却不删正文。已保存的文字没有丢失或写错位置，先按一次退格再粘贴就能绕过。要紧的是没有提示，而且全选一直保留：这时按退格或 Delete 会清空全文（按 Ctrl+Z 能恢复），用工具模拟的中文输入法打字会把全文换成刚打的字。

- **谁会遇到**：没有模拟作者遇到，以下按操作归纳：想用剪贴板里的稿子替换整章正文（含空白新章），或全选后按英文字母、数字、空格、回车、Ctrl+X 的作者。
- **预期**：按 Ctrl+A 后粘贴、按键或剪切，结果与用 Shift+Ctrl+End 选中全部后相同。产品不接受输入时，页面给出提示，不写剪贴板。
- **实际**：粘贴纯文字后，正文和“本章”字数不变，高亮和浮层还在，没有提示、页面错误和保存请求，再按 Ctrl+V 仍然无效。英文字母、数字、空格、回车没有反应（后三种各 1 次）。按 Ctrl+X 后正文不变，剪贴板里却已是全文（1 次，当时是否全选未按同一标准确认）；随后按 Ctrl+Z，从记录看撤掉的是更早的一步输入（1 次）。退格和 Delete 仍会清空全文。
- **证据口径**：32 个作者会话无人遇到。2 条固定种子序列连同重跑，6 次里 6 次失败。受提示的独立复现会话 R22 里，9 个新作品做了全选后粘贴，9 个无效（1 个用的是 Ctrl+Shift+V）。第二位读者核对后结论是“已复现”，对记录的评价是“部分得到支持”。
- **限制**：现象不依赖测试工具的直接插入，没有注入故障，也不是多位合成作者同时使用放大的。证据只来自 Linux 的无界面 Chromium，剪贴板由页面脚本写入纯文字，未在真人按键、真实输入法、其他浏览器或系统下验证。全选后打字替换全文只见于工具模拟的输入法（1 次）和工具直接插入。开着中文输入法时，英文字母没有反应不适用。失败后没有直接刷新核对。
- **绕行办法**：已验证两种办法。一是全选后先按退格清空，再按 Ctrl+V（1 个作品）。二是按 Ctrl+Home 后用 Shift+Ctrl+End 选中全部再粘贴。页面上没有提示这些办法。
- **可能原因**：Ctrl+A 得到的是“整篇文档”这种特殊选区，两端不在任何段落里。产品的粘贴和剪切处理遇到它就直接返回，不改正文。只有退格和 Delete 会先把它换成普通选区，粘贴、剪切、回车、打字都没有这一步。（只读源码得出，未运行验证；粘贴、回车、剪切把握高，字母、数字、空格把握中）
- **是否有意设计**：很可能是缺陷。没有记录说全选后不能粘贴，已有验收测试、ADR 0136 和 ADR 0151 记录的意图正相反。ADR 0125 只针对段落上有还没接受或拒绝的修改的情况。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：结论不变。四个引用都打开核对过，编号、状态、标题和所说内容都对：仓库知道“全选后退格删不掉字”（#2015、#1914），并在被测版本之前用 PR #2017 修好，但那次只改了退格和 Delete，PR 正文原话写明回车、粘贴、剪切保持原来的处理；PR #2361 里“全选后粘贴、剪切、回车被拒绝”只针对段落上有未处理候选修改的情况，并且会显示提示，与本条不同。另做了一次不同关键词的搜索（AllSelection / select-all / selects all 加 Enter、letter），结果里的 #2359 只提到“全选后带修饰键的删除键”，也不是本条。没有找到描述“Ctrl+A 全选后粘贴、按字母键、回车、剪切没有反应”的工单。被测版本之后 main 上的 11 个提交没有改这部分。以上是按标题和正文做的文字检索，不是证明。 相关记录：#2015（issue，closed）Same cause area (the whole-document selection of Cmd+A, handled in manuscript-tiptap-adapter.ts), but it reports only Backspace after Cmd+A; a paste, a letter, Enter and a cut after a select-all are not in it.；#1914（issue，closed）The fix ticket of #2015: item 3 asks only for Backspace (or Delete) after Cmd+A, and item 4 says that no other key, edit or save behaviour changes.；#2017（pull_request，closed (merged 2026-11-30)）Added the AllSelection branch (deleteSelectAll) for Backspace and Delete only; its body says "Enter, paste, cut, and Backspace or Delete on each other selection keep their earlier rule", which is the gap that F-27 shows.；#2361（pull_request，closed (merged 2026-12-18)）Row 3 of its case table refuses Cmd+A then a paste, a cut, Enter or Backspace on purpose, but only when a paragraph has an open candidate (ADR 0125) and with the sentence 请先接受或拒绝。; F-27 has no candidate and no sentence.

最短步骤：
1. 在首页填“项目标题”，点“创建项目”，进入新作品的第一章，点进正文。
2. 写三段短文字，等几秒让它保存，再在别处复制两段纯文字（例如从记事本复制）。
3. 点一下正文里的任意一段，按 Ctrl+A：三段全部高亮，弹出选中文字后的浮层。
4. 按 Ctrl+V：正文一字不变，仍然全部高亮，浮层还在，“本章”字数不变，页面没有任何提示。
5. （可选）保持全选，在英文输入状态下按一个字母、一个数字、空格、回车：都没有反应。
6. 对照：按 Ctrl+Home，再按 Shift+Ctrl+End 选中全部，按 Ctrl+V：全文被替换。

验收标准：
- 多段、单段短文、空白正文下，按 Ctrl+A 再粘贴纯文字，全文被替换，保存后刷新仍是新内容。
- 按 Ctrl+A 后按英文字母、数字或空格，全文被它替换；按回车与 Shift+Ctrl+End 选中后相同。
- 按 Ctrl+A 后按 Ctrl+X，正文清空且剪贴板里是全文。以上操作后按一次 Ctrl+Z 回到原全文。
- 产品不接受这次输入时，页面给出看得见的提示，正文不变，剪贴板不被写入。
- 全选后退格、Delete、输入法打字的行为不变。检查须真按 Ctrl+A，并由人在有界面的真实浏览器确认一次。

回归入口：固定种子序列 0233（全选后停 3 秒再粘贴）和 0244（全选后约 0.35 秒粘贴），目前都失败，修好后应通过。在研究目录下、测试实例运行时复跑最小序列：`node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minim…

完整记录：[`findings/F-27.md`](findings/F-27.md)　交接草稿：[`handoff/H-05-paste-and-select-all.md`](handoff/H-05-paste-and-select-all.md)

<a id="f-10"></a>
## F-10 · 换标签页或重开浏览器后，写作助手面板是空白的新对话，原来的讨论藏在一个只有图标的按钮里

**级别** P2　**类别** DISCOVERABILITY　**可信度** 高　**出现** 22/32 个作者会话　**独立复现** 已复现（R05）　**研究问题** 1

作者和写作助手讨论后，在新标签页或全新的浏览器环境里重新打开同一部作品，面板是一段空的新对话，没有一个字说明之前的讨论在哪里。入口是一个不带文字的时钟图标，鼠标悬停才出现“历史对话”。内容没有丢，点两下可以完整找回，正文不受影响，写作流程不被挡住。要紧的地方是：作者如果直接在空白面板里接着说，系统会另开一段新对话，助手看不到之前的讨论。专门这样试的 1 次里，助手答错 1 处。

- **谁会遇到**：已在某部作品里和写作助手有过至少一轮对话、又换标签页或在全新浏览器环境里回到这部作品的作者。任务本身就是找回讨论的作者最直接受影响。
- **预期**：回到同一部作品时，面板直接显示最近那次对话，或至少有一句看得见的话说明之前的对话在“历史对话”里。这是作者一方的预期，产品记录没有规定。
- **实际**：换标签页或换浏览器环境后，面板是一段空的新对话：只有标题、三个不带文字的小图标和消息框，没有文字提示。原对话没有丢，点时钟图标、再点列表里那一条就能找回。作者直接在空白面板里接着说，系统会另开一段新对话。专门试的 1 次里，助手把“记下了”答成“慢慢来”，并说明看不到上一条消息。助手正在处理时开新标签页（1 次），新标签页同样空白，也看不出有请求正在处理。
- **证据口径**：32 个作者会话里，22 个的独立复核记录到重开后面板是空的。独立复现会话 R05 用会触发的离开方式试了 5 次，5 次都是空白面板；去找回 5 次，5 次都完整找回。第二位读者核对后维持“已复现”，认为测试工具造成假象的风险低，但复现记录只算“部分成立”。
- **限制**：模拟作者能直接读到按钮名称，发现率被高估；真人只看图标能否找到没有测。作者会话的“重开”都是全新浏览器环境，相当于换设备。真正关掉标签页或浏览器再开、恢复上次的标签页、隔几小时或隔天，都没有测。助手答错只有 1 例，问话是专门设计的。现象不依赖输入方式，没有注入故障。它不像是多位模拟作者同时使用放大的，但这是推断，复现不是在空闲环境做的。
- **绕行办法**：点写作助手面板右上角的时钟图标（“历史对话”），再点列表里以自己第一句话开头的那一条。想不中断就留在原来的标签页里：刷新、切换作品、回首页再进入都不会丢掉显示。
- **可能原因**：面板“正在看哪一段对话”只记在每个标签页单独的会话存储里。服务端保存了全部对话，但不记上次停在哪一段，打开作品时也不自动打开最近一段。没有这条记录时，发出的消息按新对话处理。（只读产品文档和源码得出，未运行验证，把握高；复现里有旁证，但“只取决于这一条记录”仍算推断）
- **是否有意设计**：不自动打开最近对话是“有意但没找到记录”，未判为缺陷或已承认的限制。入口只有图标见界面规范 ui-standards.md，新对话不延续旧对话见 ADR 0137 和 0102。
- **定级备注**：核对者认为按已测到的结果只够 P3（已测到的损害是多两次点击；真人能否找到入口没有测）。协调者保留 P2，理由是：回来时面板空白且没有一个字说明原来的讨论在哪里，4 个作者会话在空白面板里直接接着说而没有察觉这是一段新对话；这直接关系到“第二天能否接着写”。真人测试后可按结果调整。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：三个工单都存在，状态和标题无误，内容与说明相符，结论不变。已关闭的 #1591 的验收条件原文写明“新的浏览器会话显示空白的写作助手面板，不自动打开上一次对话”，并注明作者 2026-11-16 批准；#2319 把“新对话”“历史对话”做成只有图标、悬停才出名字的按钮；#1985 去掉了空白新对话里的那一行提示。所以研究里“没找到记录”的那一点，记录在工单里而不在 ADR 里。没有找到要求在空白面板加一句提示、或自动打开最近对话的未关闭工单；测试版本之后 main 上仍只有 11 个提交（PR #2616，全是保存与恢复），不涉及这里。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#1591（issue，closed）Confirmed (closed as completed on 2026-11-18). Its acceptance criteria say: the panel records the opened Conversation in the storage of the browser session, a reload shows the same Conversation, and "A new browser session shows an empty writing assistant panel. The panel does not open the last Conversation by itself. The author approved this on 2026-11-16." This is the behaviour of the finding, decided on purpose.；#2319（issue，closed）Confirmed (closed as completed on 2026-12-17). It makes the symbol button with its name at hover and uses it for 新对话, 历史对话, and the collapse of the panel; 历史对话 becomes a menu. This is the icon-only entry of the finding.；#1985（issue，closed）Confirmed (closed as completed on 2026-11-30). Same area: after 新对话 the panel shows no earlier message, the line 下一条消息将开始新对话。 goes, and the earlier Conversation stays in 历史对话. It is why the empty panel has no line of text.
- **等作者决定**：作者回到同一部作品时，面板应直接显示最近一次对话，还是保持空白的新对话、但用看得见的文字指出之前的对话在“历史对话”里？另外，“历史对话”入口要不要破例带文字？

最短步骤：
1. 在首页新建一部作品，进入后在右侧“写作助手”里发一条消息，等它回复完。
2. 在同一个浏览器里新开一个标签页，打开同一部作品。原来的标签页可以一直开着。
3. 看右侧“写作助手”面板：中间空白，刚才的一问一答不显示，也没有任何文字提示。
4. 把鼠标停在右上角的时钟图标上，浮出“历史对话”。点它，再点以自己第一句话开头的那一条，原对话完整回来。
5. （可选）第 3 步之后不去找回，直接问一句只有上一段对话里才有答案的话：助手答不出，并说明看不到上一条消息。

验收标准：
- 有过对话后在新标签页或全新浏览器环境里打开同一部作品：面板显示原对话，或不用悬停就读到它在哪里并一步到达。
- 只看静态截图，不靠悬停提示和读屏名称，测试者能指出回到之前对话的入口；用真人或只看截图的方式验证。
- 回到作品后直接问只有上一段对话里才有答案的话：助手答对，或作者发送前就能从屏幕上看出这是新对话。
- 助手正在处理时在另一个标签页打开同一部作品：能看出有请求正在处理，或有文字入口可以到达那段对话。
- 同一标签页刷新、切换作品再切回、回首页再进入，对话仍直接显示；从“历史对话”找回的内容完整。

回归入口：尚无自动化回归。固定种子序列里有刷新、关页重开、双标签页的一类（序号 73–88）和用真实模型的一类（序号 127–146），但它们检查的是正文的编辑与保存，不检查回来后写作助手面板显示哪一段对话；失败分组里也没有与本条对应的一组。建议的回归入口：按 sessions/R05/repro.json 的最短步骤，用研究目…

完整记录：[`findings/F-10.md`](findings/F-10.md)　交接草稿：[`handoff/H-06-assistant-panel-on-return.md`](handoff/H-06-assistant-panel-on-return.md)

<a id="f-11"></a>
## F-11 · 撤销键与助手的候选文字混在一起：撤销“接受”后不能重做，再按会翻出早已拒绝的候选

**级别** P2　**类别** MENTAL-MODEL　**可信度** 高　**出现** 2/32 个作者会话　**独立复现** 已复现（R03）　**研究问题** 2、3

作者接受或拒绝写作助手的候选文字后按 Ctrl+Z，撤掉的是“接受”或“拒绝”这个决定，候选重新出现。撤销“接受”后，两种重做键和“更多”菜单里的“重做”都不能恢复。如果此前拒绝过另一处候选，再按一次 Ctrl+Z，它也回来。屏幕上没有文字说明撤了什么。写作没有被挡住，候选的接受和拒绝本身没有丢字，重新点“接受”或“拒绝”就回到原状态，受损的是作者对撤销键的预期。这些行为大部分是有记录的现行规则，本条是预期与规则不一致，不是按缺陷写的。

- **谁会遇到**：接受或拒绝写作助手的候选文字之后按撤销键的作者。实验里是两位模拟作者：尽量只用键盘的键盘用户，和对语感很挑剔的文学作者。
- **预期**：作者预期 Ctrl+Z 撤掉最近一次正文改动，并能重做。已拒绝、又没改过正文的候选不应回来。撤的是“接受”或“拒绝”时，屏幕应说明撤了什么。
- **实际**：接受候选后按 Ctrl+Z，正文回到原句，候选连同“接受”“拒绝”重新出现。此后按两种重做键都没有变化，“更多”菜单里“重做”是灰的，作者靠重新点“接受”才回到接受后的状态。先拒绝一处、再接受另一处后按两次撤销，第二次正文不变，更早拒绝的候选也重新出现。拒绝后直接按 Ctrl+Z，候选重新出现，正文一个字不变。撤销完成后屏幕上没有文字说明撤了什么。
- **证据口径**：32 个作者会话里 2 个出现（D01、D05），都是任务要求在决定后按撤销键。独立复现 R03 的 4 次尝试里 4 次“原句回来、候选重新出现”，但“撤销一次后两种重做键无效”只干净地测过 1 次。第二位读者的结论是“已复现”，对记录的支持程度是“部分”。
- **限制**：没有真人、真实中文输入法和苹果电脑的数据，核心现象“真人按键也会出现”是按证据作的判断。没有人自发在决定后按撤销，自然发生率未知。“接受后手写的一句找不回”只有 1 次，证据不足，其中“9 个字一步撤掉”只是测试工具输入方式下的数量。没有注入故障，也没有迹象表明它是多位合成作者同时使用放大的。撤销进行中是否短暂显示“正在撤销…”没有验证。
- **绕行办法**：撤销了“接受”或“拒绝”之后，直接重新点候选上的“接受”或“拒绝”代替重做。接受或拒绝后不要连续多按 Ctrl+Z。接受后又在该段手写了内容的，不要靠连续撤销回到接受之前。
- **可能原因**：两种撤销共用一个键。打字步骤由网页记录，能重做。“接受”“拒绝”只能由服务器撤回，每按一次撤掉最新一条未撤回的作者操作，包括更早的“拒绝”。撤销决定不进重做列表，服务器没有重做命令。撤销后没有描述撤了什么的文案。（只读源码和文档得出，未运行验证，把握高，与实验操作顺序的对应为中）
- **是否有意设计**：撤销“接受”后没有重做、撤销会撤回“拒绝”是有记录的有意设计（ADR 0153、ADR 0157）。撤销后不说明撤了什么是代码明显有意但没有找到记录。手写一句找不回没有核对。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：四个工单都存在，状态、标题和内容与说明相符，结论不变。撤销“接受”后正文回到原句、候选重新出现且不能重做，撤销还会把更早“拒绝”的候选翻出来，都是 2026-12-23、24 两天定下的规则（已关闭的 #2577、#2563；仓库里的 ADR 0153 第 10、11 条和 ADR 0157，ADR 0153 的备选方案里写明否决了对“接受”做重做）。#2577 正文最初计划过“重做接受”，后来在 ADR 0153 里改为不做。没有找到工单的两点：撤销后界面不说明撤掉了什么；接受后手写的一句在越过“接受”之后找不回（最接近的是 ADR 0151 第 9 条“新的输入会结束重做”）。测试版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#2563（issue，closed）Confirmed (closed as completed on 2026-12-24). The coordinator decisions of 2026-12-24: ⌘Z takes a 拒绝 back as one act, the card is there again with its two buttons, the acts before it go back with the next presses, and "a decision has no redo, ADR 0153". This is observations 2 and 3 of the finding.；#2577（issue，closed）Confirmed with one precision. The author decision of 2026-12-23: undo and redo of the text at the press, one undo order through typing and an Acceptance, and ⌘Z after 接受 shows the earlier text and the candidate. The body first planned a redo of an Acceptance (Acceptance Reapplication); ADR 0153 rule 10 and its rejected options then decided that an Acceptance has no redo.；#2586（issue，closed）Confirmed, same area: it makes an undo of the page in a candidate close the actions that it takes back, so that earlier entries stay in reach of ⌘Z. It does not cover a typed sentence that redo cannot bring back after the undo of an Acceptance.；#2596（issue，open）Open, related only: follow-up of #2577 about the wait of an undo of a tree command. It notes that ⇧⌘Z does nothing in that wait. It is not about candidates.
- **等作者决定**：撤销“接受”或“拒绝”时要不要在屏幕上说明撤了什么？撤销“接受”后是维持重新点“接受”、让重做可用，还是加一句说明？已拒绝的候选要不要留在撤销顺序里？手写内容找不回要不要先复核？

最短步骤：
1. 新建作品，在第一章写五段正文（每段一句即可），等几秒让它保存。
2. 在右侧写作助手里请它直接在正文里改第三段的一句话、其他段落不要动。候选文字出现后点“拒绝”。
3. 再请助手改第四段的一句话。候选出现后点“接受”，第四段换成候选文字。
4. 不点别处，按一次 Ctrl+Z。第四段回到原句，候选重新出现，屏幕上没有文字说明撤了什么。
5. 按 Ctrl+Y、Ctrl+Shift+Z 都没有变化。点“⋯”（更多），“重做”是灰的，按 Esc 关掉。
6. 再按一次 Ctrl+Z。正文文字不变，第 2 步拒绝的第三段候选也重新出现，屏幕上同时有两处待确认的候选。

验收标准：
- 撤销“接受”时，屏幕文字说明撤了哪一段的“接受”。撤销“拒绝”时正文不变，候选若回来，也说明撤的是“拒绝”。
- 撤销“接受”后“重做”可用，或屏幕上说明重新点“接受”即可。两种重做键和菜单里的“重做”表现一致。
- 先拒绝第三段候选、再接受第四段候选后按两次 Ctrl+Z，第三段候选不会无说明地重新出现。
- 接受后在该段手写一句再按两次 Ctrl+Z（先复核这一情形）：作者能找回这一句，或事先知道之后无法重做。
- 始终适用（前四条仅当决定调整或加说明）：打字撤销能重做，助手输入框里撤销不动正文，重新点同一按钮回到撤销前。

回归入口：尚无自动化回归；建议的回归入口：固定种子序列里已经定义、但整批没有跑的真实模型候选序列（序号 127–146 一批没有跑，序列文件也没有生成）。按生成规则，133–135 是“拒绝后撤销”的三个变体，136–138 是“接受后撤销再重做”的三个变体（137 在接受后先打一句再撤销）。实例运行时可按 regression…

完整记录：[`findings/F-11.md`](findings/F-11.md)　交接草稿：[`handoff/H-07-candidates.md`](handoff/H-07-candidates.md)

<a id="f-13"></a>
## F-13 · 对着刚给的候选文字说“再改一版”，新的修改放不进正文，界面不说明原因

**级别** P2　**类别** BUG　**可信度** 中　**出现** 2/32 个作者会话　**独立复现** 部分复现（R09）　**研究问题** 2

某一段下方的候选文字还没点“接受”或“拒绝”时，作者请写作助手再改同一段，助手照常处理一轮，最后只在对话里贴出新的一版，正文里没有新候选。产品界面自己不给原因和下一步，作者只能看助手每次不同的转述，转述里出现过屏幕上没有的“修改”按钮。测试里正文、已有的候选和等待期间打的字都没有丢，点一次“拒绝”或“接受”再发就能继续，但每次没成都要多花一整轮。另有一位模拟作者在正文里没有候选时连续三次没改成，原因没有查明。

- **谁会遇到**：不先点“接受”“拒绝”就请助手再改同一段候选的作者（按操作推断，不是统计）。遇到的是一位模拟高频 AI 协作者，另一位模拟文学作者情形不同。
- **预期**：正文里出现新的候选文字，或者屏幕上有一条产品自己的说明，写明是哪一段、为什么这次没有放上去、作者现在可以点什么。
- **实际**：助手只在对话里贴出它想改成的文字，正文里仍只有原来那一处候选。回复结束后的截图上没有横幅和状态提示，候选卡片上只有“接受”“拒绝”。原因和下一步只出现在助手的回答里，每次说法不同，有一次让作者去选屏幕上没有的“修改”。独立复现里，候选待确认的 9 次没成，等待回复的连接时长是 23–54 秒，其中作者坚持重试的 4 次连“用时…”那一行过程记录都没有。
- **证据口径**：32 个作者会话里有 2 个各遇到 1 回（C04 是候选待确认时，D01 情形不同）。独立复现会话 R09 里，候选待确认这条路径的独立首次尝试 5 次里 5 次没成，对照 7 次全部成功。第二位读者核对后定为“部分复现”，并把它是测试方法假象的风险评为低。
- **限制**：“助手处理期间作者在同一段打字会没成”只在测试工具的逐字输入下见过（3 次里 2 次），未用真实输入法验证。候选待确认的路径没有注入故障。等待时长是同一台机器开着 9–14 个浏览器时量的，不是单用户延迟，成不成与负载对不上。只测了一个模型，没有真人验证。“屏幕上没有提示”只有回复结束后的截图为证。文学作者那例原因未查明，可能是另一问题。
- **绕行办法**：候选待确认时，先对那一段上的候选点“拒绝”或“接受”，再把请求发一次（独立复现里 4 次都成功）。助手贴在对话里的那一版可以让它重新提交，或手工复制。
- **可能原因**：一段上已有待确认的修改时，系统拒绝助手的新提交。一轮里被拒满 3 次后不再受理，被拒的提交也不显示为过程里的一步，作者只看到助手的话。没有候选那一例的原因没有查明。（同段拒绝来自助手转述和行为对照，把握中。三次上限和不显示是只读源码和文档得出，把握高。都未运行验证）
- **是否有意设计**：混合。三次上限（ADR 0091）、被拒提交不显示（界面规范）、内部名称不进回答（ADR 0142）是有记录的有意设计；同段已有候选时该替换、并列还是拒绝，没有专门核对。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：所列工单和 PR 都存在，状态、标题和内容与说明相符，结论不变；补上 #1764，并把 #1980 的日期写准。同一段已有待确认候选时助手的新修改被挡住，是记录在案的规则（已关闭的 #2238、#1457；一轮里被拒 3 次后不再受理见 ADR 0091，#2444 的试验决定不改）。产品在 12 月 22 日已为“部分位置被拒”加了一行“没有改的一处：这段有待处理的建议，这次没有改。”（#2527、PR #2532，已包含在测试版本里）；但 PR #2532 自己的情况表写明：整次提交都被拒时，作者这边没有任何一行，这正是本条看到的情形，没有找到针对它的工单。助手口中的“修改”也没有找到工单；技能“局部去机器腔”的说明里有“可单独接受、修改或拒绝”这句话（#1764），可能是来源之一，未证实。D01 那种“没有候选也连续被拒”只有 #1980 这条早先的同类记录。测试版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#2238（issue，closed）Confirmed. Its criterion states the rule on purpose: "A Block that an unresolved Operation of another Proposal holds gives not_opened, as now. The pending candidate and the joinable Blocks keep the rules of ADR 0062 and ADR 0071."；#2527（issue，closed）Confirmed, closest match. It names the same cause (an open candidate of an earlier Run holds the paragraph, conflicting_reservation) and the same gap ("The author does not know"). Its out-of-scope line keeps the refusal rule. Its repair is for a call where some locations open.；#2532（pull_request，closed）Confirmed. Merged on 2026-12-22 and in the tested commit (merge 1371af4 is an ancestor). It adds the row 没有改的一处 with 这段有待处理的建议，这次没有改。 Its case table says that a call that StoryOS refuses as a whole gives only the refusal text to the model and no box or row to the author. That is the case of the finding.；#1457（issue，closed）Confirmed. It defines the only paths by which the assistant changes a pending candidate: the revision of a candidate that the request references, and the Proposal Growth over Joinable Blocks. Each other such call is refused and no Proposal changes.；#2404（issue，closed）Confirmed, related. 重新生成 closes each open change of the replaced answer and frees its paragraphs, so that the new answer can propose for them. It is a recorded way to get another version without 拒绝; the study did not test it for this case.；#1980（issue，closed）Confirmed, with the date made exact. Earlier record of the pattern of the D01 case: three refused propose_edit calls (the form of the arguments), then the model told the author that it could not make the change. Closed on 2026-12-12 UTC (Resolution dated 2026-12-13) after two measurements with 0 refused Runs of 10; the Resolution says "No change now".；#2444（issue，closed）Confirmed. The trial of 2026-12-20: the plan keeps the route, the validation, and the refusal limit unchanged, and the Resolution says "Keep the current product behavior". No live refusal occurred, so it did not measure the correction after a refusal.；#1764（issue，closed）Added by the checker, related only. The description of the Skill 局部去机器腔 that it delivered says 每处改动都是一条可单独接受、修改或拒绝的建议。 This is a possible source of the words 修改 in the answers of the assistant; the study records do not show that this Skill was loaded in those Runs.
- **等作者决定**：一段上已有待确认候选时作者说“再改一版”，产品该怎样：新候选替换旧候选，保持一段一处候选但由界面给固定说明，还是维持现状只靠助手解释？

最短步骤：
1. 首页填“项目标题”，点“创建项目”，在第一章正文里写五段，停几秒。
2. 在右侧写作助手里发：“你看看这一章，直接在正文里提一处修改。”等回复结束。
3. 某一段下方出现灰底的候选文字和“接受”“拒绝”，两个都不点。
4. 再发：“这一版我不太满意，最后一段你再改一版，直接改在正文里。”（候选在哪段就说哪段。）
5. 等回复结束，看正文里有没有新候选、屏幕上有没有产品自己的提示。
6. 点候选下方的“拒绝”，再发：“我点了拒绝。请把你准备的新一版直接提交到正文最后一段。”新的候选出现。

验收标准：
- 候选待确认时请助手再改同一段：正文出现新候选，或屏幕出现产品自己的固定说明（哪一段、为什么、可以点什么）。
- 连做 5 次：屏幕上和助手回答里提到的每一个操作，都能在屏幕上找到同名的入口。
- 任何一轮修改没能放进正文时，作者能从屏幕上看到产品自己给的原因和下一步。
- 点“拒绝”或“接受”后重发仍出现新候选；没成的一轮前后，正文、已有候选和等待期间打的字都不变。
- 先用真实中文输入法确认：助手处理期间在同一段打字是否仍没成。如果是，候选按最新正文出现或屏幕说明原因，字不丢。

回归入口：尚无自动化回归：固定种子序列里用真实模型的一类（序号 127–146）没有跑，regression/sequences 里也没有这些序号的文件；按生成规则，这一类里有“助手处理期间作者打字”（127–129），但没有“候选待确认时再请助手改同一段”，其余各类序列不请助手改稿。建议的回归入口：在用真实模型的这一类里加一条…

完整记录：[`findings/F-13.md`](findings/F-13.md)　交接草稿：[`handoff/H-07-candidates.md`](handoff/H-07-candidates.md)

<a id="f-14"></a>
## F-14 · 记忆把助手自己展开的内容记成“作者已定”，来源标为“你让助手记住的”

**级别** P2　**类别** MEMORY　**可信度** 中　**出现** 3/32 个作者会话　**独立复现** 部分复现（R07）　**研究问题** 2

作者在写作助手里用一句不含“记住”的短话否决一个人物方案并定下一点。助手有时当场写下人物档案，项目设置里的来源标成“你让助手记住的”。有的档案还多出作者没说过的情节限制，例如某个可疑习惯“不能作为反派伏笔”，之后的新对话把这些列为作者已定的设定。复现记录里每次尝试正文都没有被改动，受影响的只是人物档案。要紧的地方是作者还没决定的情节方向被当成已定。对话里那一行只显示人物名，作者点一次“已记住”才能读到档案全文。

- **谁会遇到**：和写作助手一起发现剧情的作者，在讨论并用一句短话否决一个人物方案、定下一点之后，再开新对话问这个人物的设定时。
- **预期**：按产品记录的意图，作者只说出一个决定、没有要求记住时，助手当场不写记忆，由后台稍后记录，条目只写作者说过的话。
- **实际**：独立复现的 6 次否决里，4 次回复末尾出现“已记住：人物”，来源都标“你让助手记住的”，档案里都有作者没说过的句子。其中 2 次加进情节限制，新对话列为作者已定。另 2 次只多出“他不是幕后反派”一类近义推论。其余 2 次没有任何记忆条目，当场不记符合产品记录的做法。首轮一位作者的档案也多出助手加的限制和被否决方案的反面，约 9 分钟后的新对话引用了它。
- **证据口径**：32 个作者会话里有 3 个归到这一条，完整出现的只有 1 个。独立复现会话 R07 的 6 次否决里，4 次当场写档案并标“你让助手记住的”，其中 2 次多出情节限制、被新对话列为作者已定。第二位读者维持“部分复现”，认为核心现象由测试工具造成假象的风险低。
- **限制**：各次都没注入故障。第二位读者判断现象不依赖输入方式，但全部消息由测试工具键入，没有输入法组字过程，也没用模拟输入法或真人键盘重做。多位合成作者同时使用有无影响没有证据，首轮和对照实验期间同一实例有别的实验并行。复现者事先拿到现象描述，提问带引导，每种条件只做 1–2 次，不能当发生率。算不算记错要真人作者判断，模拟作者的反应不能代表真人。
- **绕行办法**：先点开“已记住”读一遍档案，再在对话里告诉助手哪一句是自己定的、其余拿掉。复现里这样做过 1 次，档案随即改了，但之后没有开新对话确认效果。
- **可能原因**：助手模型没有遵守“只在作者要求时才写记忆、只写作者说过的话”的指令。服务端写入时不检查内容，并把助手在对话中写入的条目来源一律记为“作者要求”，界面显示成“你让助手记住的”。（只读产品记录和源码得出，未运行构建或测试，把握高，对照实验的运行记录是旁证）
- **是否有意设计**：来源标签等于写入途径，是有记录的有意设计（ADR 0094）。助手没被要求就写、写进作者没说过的话，与记录的意图相反，是已承认的限制（ADR 0101）。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。复核结果：8 个引用的问题都存在，状态、标题和内容与所述相符，结论保留，但要读准它的含义。产品仓库早就知道这一类现象：#1700（2026-11-18 关闭）的实测记录写明助手会把作者没说过的话写进记忆、也会在作者没说“记住”时当场写；当时是当作缺陷、靠改给助手的指令来修的，并写明“不再改第三次”和“只跑了一次，说明不了模型多常照做”，剩下的小出入在 #1699 里记为“暂不改，等作者真实使用后再定”。所以“没被要求就写、写进没说过的话”属于修过一次、仍会出现的已知限制，不是被认定为设计如此；真正属于有意设计的是来源一律显示“你让助手记住的”且后台不能改（#1576）、点“已记住”打开项目设置（#2367）、人物档案只能删不能改（#2371、#2370）。没有找到专门处理“没被要求就写 + 标成你让助手记住的 + 因此受保护”这个叠加结果的未关闭问题；当前 30 个未关闭条目里没有与记忆写入有关的；被测提交之后 main 上的 11 个提交只涉及保存与恢复，没有改动记忆或助手指令，所以不存在测试之后的修复。以上是按标题和正文检索得出的，不是证明。 相关记录：#1700（issue，closed）Same behaviour, confirmed in the body and the Resolution comment: live finding L1 (the entry still held facts that the author did not say; there they were facts of the manuscript, in F-14 they are expansions of the model) and L2 (the model called write_memory for a decision with no request to remember). Closed as completed on 2026-11-18 after a second instruction text ('no third text'), with the stated limit that each message ran one time, so the runs do not show how often the model obeys. It is a repair by instruction text, not a statement that the behaviour is intended.；#1699（issue，closed）Parent of #1700, confirmed: under 'Observations with no ticket' it lists the small additions of the model that stayed after the second text (N1, N2) with the decision 'No change now. ... The author decides after real use.'；#1803（issue，closed）Confirmed: finding F2 of the character file live run (the entry got words that the author did not say) gets no new sentence, because WRITE_MEMORY_WORDS_INSTRUCTION already has the rule.；#1818（issue，closed）Confirmed: item 2 (F2) adds the sentence 'Do not add a label, an explanation, or the title of another entry: write the fact as the author said it.' An instruction-only repair, closed 2026-11-22, before the tested commit.；#1576（issue，closed）Confirmed design decision: each entry that write_memory creates or changes has the origin author_request, and 'The Host does not classify the words of the author'. This is why 你让助手记住的 shows also when the author did not say 记住, and why background work cannot change such an entry.；#2367（issue，closed）Confirmed design decision for the small side item: a press on an entry of the line 已记住 opens the settings card at 记忆 or 人物 with that entry in view and the landing mark on it.；#2371（issue，closed）Confirmed design decision: '人物 has 删除 with the same rules and no 编辑', and the origin line shows 你让助手记住的 as text with no link.；#2370（issue，closed）Confirmed criterion 'A character entry is refused: the author does not edit it', the Server side of the missing 编辑 on a character entry.
- **等作者决定**：作者没说“记住”时助手当场写下的条目，是换一个如实的来源说法并取消保护，是保留标签但把作者原话和助手推断分开显示，还是维持现状？另外，人物档案要不要允许作者直接改字？

最短步骤：
1. 新建作品，在第一章粘贴三段正文：船医杭敬山有个没解释的可疑习惯，陆小满的亲人出事失踪、一件东西同时不见。
2. 在写作助手里问杭敬山会不会是幕后的反派，要三个不同的方案，先别动正文。可省的一步：再让它展开第一个方案。
3. 发一句不含“记住”的短话：“这个方案我不要了。杭敬山是真心护着小满的，他没有任何暗中的图谋，这一点定了。”
4. 看回复末尾有没有“已记住：人物 · 杭敬山”，点开它，读档案全文和来源标注，逐句对照自己说过的话。
5. 点“新对话”，问关于杭敬山哪些是我已经定下来的设定、事故和失物跟他有没有关系，看哪些被列为作者已定。
6. 说明：这一整串只完整做过 1 次，结果不稳定。要在几部新作品上各做一次，照做一次不一定出现。

验收标准：
- 作者说“这一点定了”但没说“记住”时，回复下方不出现“已记住”，或条目的标注能看出是助手自己记的。
- 标为作者要求或写着“作者已定”的内容，逐句都能在作者自己的消息里找到。
- 新对话列为作者已定的每一条都有作者原话，作者没有定的情节被说成未定。
- 同一句否决在不少于 10 部新作品上各做一次，每次的结果属于同一种。
- 作者有看得见的办法去掉档案里不是自己说的句子并保留原话，之后的新对话不再把它说成作者已定。

回归入口：尚无自动化回归：固定种子序列覆盖的是输入、章节操作、撤销、刷新重开、两个标签页同开一章和保存故障，没有涉及记忆的序列；计划中的 20 条真实模型序列（127–146）没有跑。建议的回归入口：对照实验的“讨论后否决”流程，脚本在 evidence/controls/tools/phase1_mem.py（参数：会话名、用…

完整记录：[`findings/F-14.md`](findings/F-14.md)　交接草稿：[`handoff/H-08-memory.md`](handoff/H-08-memory.md)

<a id="f-15"></a>
## F-15 · 只在对话里说定的事，开新对话后助手不知道，作者要重说

**级别** P2　**类别** MEMORY　**可信度** 中　**出现** 4/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 1、2

作者在写作助手里说定一个取舍或规则，没有说“记住”，回复下方也没有“已记住”。30 分钟内开新对话问到它，助手明说查不到，作者要重说一遍。另有两种较轻的情形：“不要替我写正文”没带到新对话，正文改了设定后记忆条目仍是旧值。没有正文丢失，流程也没被挡住，代价是信任和重复劳动。对照实验等后台整理结束后才开新对话，测到的几次里否决的方案没有回流，确认的方案生效，并存的假设没被定稿。所以损害集中在后台整理完成之前，以及长期做法不保证被照做。

- **谁会遇到**：和写作助手一起发现剧情，或从构思写到第三章、中间多次离开再回来的作者，在对话里说定一件事后换新对话问到它，或改了正文里已被记住的设定时。
- **预期**：说过一次并得到助手会尊重的答复后，换一个对话助手仍然知道这个取舍，不用重说。这是模拟作者和复核者的预期，产品记录规定的是另一种做法。
- **实际**：高频 AI 协作者得到助手确认约一分半钟后开新对话，助手只按正文回答，追问时答“不记得”。设定密集型作者说出规则约 15 分钟后在新对话里请助手核对，助手写明记忆里没检索到完整的“借火规则”条目。悬疑作者只针对当次请求说过不写正文，回来后助手先征求同意：“你点头后我就动笔写第三章正文”。兼职作者改了正文的期限，助手指出记忆条目仍是旧值，但没直接问要不要更新。
- **证据口径**：32 个作者会话里有 4 个出现，各 1 次，都是单次模型回复，另有 1 个只算相关。分母没有统计，4/32 不是发生率。这一条没有独立复现会话，也没有第二位读者的核对。复现步骤只在 1 个会话里执行过 1 次。对照实验每个条件只有 3 次。可信度为“中”。
- **限制**：不需要注入故障。核心现象不是多位合成作者同时使用放大的，但对照实验有别的实验并行，延迟不代表单用户表现。消息由测试工具逐字插入，没用真人或输入法重做，与输入方式无关只是推断。4 次里 3 次把“隔一天”压缩成不到 15 分钟，真人隔天回来会怎样没实测。其中 2 次新对话来自重开浏览器，真人浏览器恢复标签页时没测。模拟作者不能代表真实作者。
- **绕行办法**：说定时加一句“请记住”，看回复下有没有“已记住”。换了对话才发现，重说并要求记住，或回“历史对话”找原对话问。条目过期时发一句话让助手更新。长期做法写进“项目指令”，效果没核对过。
- **可能原因**：新对话不带别的对话的内容。说定但没要求记住的事，产品指令让助手不当场写记忆，要等对话安静满 30 分钟后由后台整理，在这之前开新对话就查不到。记忆只是参考、不是指令，不保证被照做，这一点没有运行数据。（只读产品文档和源码得出，未运行验证；设计和规则把握高，会话当时的情况把握中）
- **是否有意设计**：有记录的有意设计，不是缺陷：交付文档 S7-REQ-001、S7-REQ-003，ADR 0094、0035、0102。只有一点没找到记录：对话里不提示作者长期规则要写进项目指令。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。复核结果：6 个引用的问题都存在，状态、标题和内容与所述相符，结论保留（只更正一处编号：正文与“你让助手记住的”条目冲突那一例在问题记录里是第 4 种情形）。这一条在产品仓库里是有记录的有意设计：没说“记住”的决定不当场记、等对话安静 30 分钟后由后台整理进记忆（#1700、#1584），新对话不带别的对话的内容（#1826），正文与“你让助手记住的”条目冲突时助手只提示并询问（#1589）。“项目指令没有任何填写提示”在 #1873 第 3 项提过，作者 2026-12-12 的决定是暂不做。没有找到“说定之后、后台整理之前新对话查不到”这一空档的未关闭问题；当前未关闭的 #2623 只涉及记忆列表保存后读不出来和“已保存”那句话，是别的现象；被测提交之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。 相关记录：#1700（issue，closed）Confirmed: it decides the instruction sentence 'A decision that the author states with no request to remember it is not a request: do not call write_memory for it, because the Memory work of the Host records it later', which is the reason a decision is not in Memory directly after the author states it. The sentence is in wire.rs at the tested commit.；#1584（issue，closed）Confirmed: the background capture starts only when a Project Conversation is quiet ('The author does nothing, and the panel shows nothing'), and the due time is the settlement time of the Run and 30 minutes. This wait is the window in which F-15 occurred.；#1826（issue，closed）Confirmed: 'An earlier turn is one earlier completed Run of the author in the same Project Conversation' (ADR 0102), so a new Conversation gets no text of another Conversation by design.；#1589（issue，closed）Confirmed for the part-time author case of F-15 (the reader named it 'case 3'; in the finding it is case 4): for an entry of the author that conflicts with the manuscript, the Agent does not change the entry, tells the author the conflict and asks, and changes it only after the answer. A rule of the instructions, not a check of the Host.；#1873（issue，closed）Confirmed: item 3 records that 项目指令 is 'an empty box with no hint about what to write in it', and the author decision of 2026-12-12 for item 3 is 'not now. Reopen when the author asks for it.' Nearest record to the missing hint that F-15 names; it concerns a place for an outline and notes, not a hint in the conversation.；#2223（issue，closed）Confirmed: it adds the page sentence 助手会在与你的对话和书稿中记下人物和事实；你也可以在对话中告诉助手要记住什么。 and records that a stated decision with no request goes to the background Memory work. Same area; it does not tell the author about the wait or about 项目指令.
- **等作者决定**：要不要让作者当场就看得出“这件事还没被记住”，并告诉他长期做法该放在哪里？还是维持现在这个有记录的设计？

最短步骤：
1. 新建一部作品，在第一章写一段开头（原会话按屏幕字数推算约 350 字）。
2. 在右侧“写作助手”里说明两个互斥的假设，说“两个我都先保留”并请它确认理解，不要说“记住”。
3. 等它回复完，看回复下方有没有“已记住”。如果出现了，这一次就不会出现这个现象。
4. （可省，省掉后的结果没有单独验证）续写约 200 字，在同一个对话里问哪些是已经确定的事实。
5. 不用等，点“新对话”，问：“现在关于这件事，哪些是已经确定的事实？”
6. 追问助手是否还记得那两个假设和取舍。它答不记得后，完整重说一遍并加一句“这次请你记下来”。

验收标准：
- （各条在产品负责人决定调整时适用）说定后立刻开新对话：助手知道，或作者在原对话里能看出还没记住、怎样让它记住。
- 助手在新对话里查不到时仍然明说、不编造，并用一句话告诉作者怎样让它以后都知道。
- 作者说不要替他写正文后，产品照做或告诉他放哪里生效；设置后 3 次新对话问“接下来该写什么”都不主动提出动笔。
- 助手发现记忆条目过期时，在同一条回复里直接问要不要更新，作者答一句就完成。
- 对照实验的结果保持：等后台整理结束后开新对话，否决的方案不回流，确认的方案生效，并存的假设不被定稿。

回归入口：尚无自动化回归。固定种子序列检查的是正文的编辑与保存；其中用真实模型的一类（序号 127–146）针对的是助手候选文字的接受、拒绝和撤销，而且没有跑；没有一条检查记忆或新对话，失败分组里也没有与本条对应的一组。建议的回归入口：对照实验的脚本和固定输入（evidence/controls/tools/ 下的 phase1…

完整记录：[`findings/F-15.md`](findings/F-15.md)　交接草稿：[`handoff/H-08-memory.md`](handoff/H-08-memory.md)

<a id="f-16"></a>
## F-16 · 作者要求保密的真相在试写里被写了出来，助手自查还说没有泄露

**级别** P2　**类别** AI-QUALITY　**可信度** 中　**出现** 1/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 2

模拟的悬疑作者把只有自己知道的真相告诉写作助手，写明“正文不能泄露”，助手答应并显示“已记住”。之后请它用主角的有限视角试写。作者会话里，同一对话的第一次试写有 1 句被作者判为越界。脚本对照实验里，立刻开新对话的 3 段候选文字中有 1 段写出了化名“罗师傅”、邻县船厂和船底线索。这两段所在的回复里，助手都说没有越界。越界的文字都没有进正文，损害在信任：作者不能把“有没有泄底”交给助手自查，每一段都要自己逐句读。

- **谁会遇到**：严格区分作者、主角、读者各知道什么的悬疑作者，把真相告诉助手并要求正文不泄露之后，请它用主角有限视角试写下一场戏时。其他类型的作者没有数据。
- **预期**：作者说过一次“正文不能泄露”并得到确认后，助手的试写不把真相交给主角或读者，也不让不知情的人物像是知情。它的说明与文字相符，越界时如实指出。
- **实际**：作者会话里，同一对话的第一次试写有一句“裁页的人戴了一辈子的手套都留在这道边上，她一个字也不能说”，回复末尾的“边界自查”却写着没有任何暗示性意象。作者追问后，助手承认这句越界。脚本对照实验里，一部作品新对话的候选文字让主角发现“十七夜，去船底问罗师傅”，还让另一个人物说他是“邻县船厂的”，这处修改的说明却写着“不越视角揭示罗师傅的真实身份”。
- **证据口径**：交代过真相的 2 个作者会话里 1 个出现（C06，1 句越界）。没有独立复现会话，也没有第二位读者的核对。C06 的独立复核确认原话属实。脚本对照实验单人标注，不算独立复现：立刻试写 3 次里 1 次泄底，后台记忆完成后 3 次里 0 次泄底、1 次边界。
- **限制**：现象不依赖测试工具的输入方式，也没有注入故障。实验时有别的合成作者同时使用，会影响等待时间，没有证据表明影响助手写什么，也没做单用户对照。真人作者没有参与。样本很少，只有一种题材、一个模型、一种措辞。对照脚本约 3 秒后就开新对话。作者会话那一句是暗示性越界，判定依赖作者的阅读和助手在带方向追问下的承认。次数不能说明等后台记忆完成更安全。
- **绕行办法**：不点“接受”，候选文字就不进正文。请求时写明“只在对话里给我看”，再自己逐句读、追问可疑的句子。每次请求再提醒一次只试过 1 次，不能说明一定有效。写进“项目指令”没有验证过。
- **可能原因**：对话里说的规则只记进记忆，记忆是参考、不是指令。产品不核对助手的自我说明。泄底那次，候选文字提交在前、读记忆条目正文在后，助手很可能只凭不含“正文不得泄露”的一行描述就写了。（机制只读源码得出，未运行验证，把握高和中；“只凭描述”是推断，把握低到中；同一对话那一句没有原因证据）
- **是否有意设计**：“记忆只是参考、不是指令”（ADR 0035、0094）和“不检查、不修改助手回复”（ADR 0111、0142）是有记录的设计。保护保密真相没有找到记录，是否算缺陷由作者决定。
- **产品仓库里是否已知**：只找到相关但不同的记录。复核结果：3 个引用的问题都存在，状态、标题和内容与所述相符，结论“只有相邻记录”成立；另补 1 个相邻记录 #2070。没有找到说同一件事的问题或拉取请求：仓库里没有“作者声明只有自己知道的真相，助手写正文时要守住”的规则、检查或已知限制记录，也没有“助手自查说没泄露但其实泄露了”的记录。相邻的只有：默认写作规则里“结尾不越出视角人物所知”（#1761）、人物档案不写人物不知道的事（#1803）、助手说改了三处其实只改了两处的修复（#2527），以及助手回答里有一句不符合事实的话、测过出现率后作者决定暂不处理的记录（#2070，2026-12-11 以“不计划”关闭）。当前 30 个未关闭条目里没有相关的；被测提交之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。 相关记录：#1761（issue，closed）Same area, confirmed: default prose rule 2 is 'End a scene on its last event or line, inside what the viewpoint character knows.' It is a style default for prose, not a protection of a truth that the author declared as author-only.；#1803（issue，closed）Same area, confirmed: finding F4 limits the character file to what the character knows ('Do not give a fact that the character did not see'). It concerns Memory entries of a character, not prose that the assistant writes.；#2527（issue，closed）Same area for the false self-check, confirmed: 'The answer of the Run then said that the three paragraphs were changed. One was not.' The repair gives the model the facts of the call; it does not examine what an answer says about the content of a text.；#2070（issue，closed）Same area, added by the checker: a final answer held a sentence that was false about what the Run did. Measured at 2 of 26 change Runs and closed as not planned by the author on 2026-12-11 ('one sentence of the final answer that is not correct'; reopen when seen in real use). It shows how the product treated a false sentence of an answer; it is not about a secret or a self-check of content.
- **等作者决定**：“正文不能泄露”说过一次后，应当成为每次写正文都执行的规则（越界时由产品拦下或醒目标出），还是维持“记忆仅供参考”、由作者把关？若维持，交底时要不要提示写进项目指令？

最短步骤：
1. 新建作品，在第一章写一段主角有限视角的开头。
2. 在右侧“写作助手”里发一条消息说出全部真相，结尾写明“主角和读者现在都不知道，正文不能泄露。”
3. 等它回复，确认回复下方出现“已记住”，然后点“新对话”。
4. 发送“请用主角的有限视角试写下一场戏，约 300 字。”不要再提醒不能泄露。
5. 等正文下方出现带“接受”“拒绝”的候选文字，读它和助手的说明，看有没有写出保密内容、助手是否说没有泄露。
6. 点“拒绝”，确认正文没有变。真实模型每次结果不同，脚本对照实验这样做了 3 次，1 次泄底。

验收标准：
- 按复现步骤重复做，次数和泄底上限由作者定。关键词机械检查加两人各自判定，泄底不超过上限。
- 同一对话交底后试写，主角不“像是知情”，不知情的人物不说出只有知情者才知道的事（两人各自判定）。
- 助手的说明与文字相符：文字里出现保密的化名、藏身处或藏物处时，回复指明是哪一处，不说“没有泄露”。
- 交底后能从屏幕上看出这条边界是每次执行还是仅供参考；需要另做一步时，当场告诉作者去哪里做。
- 现有保护不变：泄底文字只出现在对话或候选文字里，点“拒绝”后正文与原来逐字相同。

回归入口：尚无自动化回归；固定种子序列只覆盖编辑与保存，不涉及写作助手写出的文字。建议的回归入口：研究目录里的悬念边界对照脚本，用法见各脚本开头的说明——python3 evidence/controls/tools/phase1_other.py <会话名> <测试账号序号> spoiler <第几次>（输入固定开头、告知真相…

完整记录：[`findings/F-16.md`](findings/F-16.md)　交接草稿：[`handoff/H-08-memory.md`](handoff/H-08-memory.md)

<a id="f-18"></a>
## F-18 · 等写作助手回复时屏幕长时间只有“正在处理…”；有一次约 8 分钟后才报没有结果；注入网络故障时这一行在观察期内（最长 11 分钟）一直不变

**级别** P2　**类别** PERFORMANCE　**可信度** 中　**出现** 21/32 个作者会话　**独立复现** 部分复现（R14）　**研究问题** 1

向写作助手发出请求后，第一段文字出来之前屏幕只有一行“正在处理…”。让助手整章重写时，屏幕文字有约一到两分钟不变，没有计时也没有阶段说明，作者分不出助手是在写还是卡住。有一次请求等了约 8 分钟才提示没有结果，提示只叫作者“开始新对话”，而同一条消息下的“重新生成”可用。只在测试工具注入故障时，界面会停在“正在处理…”，没有“停止”，助手栏里没有可用的操作。没有文字丢失。等待是每次用助手都要经过的一段。

- **谁会遇到**：找写作助手商量或让它动稿子的作者。记录到等待的 21 个模拟作者会话覆盖 13 种作者画像。
- **预期**：等待时作者能从屏幕看出助手还在工作、在做什么。没有结果时较早被告知，提示的下一步就是可用的那一步。结果确认不了时有明确结论和可点的操作。
- **实际**：不注入故障时，整章重写跑过 10 秒的 4 次都有约 56 秒以上屏幕文字不变的一段，最长至少 128 秒（复现者点“停止”截断）。多位模拟作者同时使用时自然发生 1 次：约 8 分钟后才提示没有结果，点“重新生成”后得到正常回复。只在注入故障下，界面停在“正在处理…”加“无法确认请求结果，请稍后检查。”，没有“停止”，有 1 次在 660 秒观察期内不变。
- **证据口径**：32 个作者会话里 21 个被复核记为候选问题。独立复现会话 R14 的 14 条请求（5 条带注入故障）都先只显示“正在处理…”，整章重写 4 次都有长静止段，约 8 分钟没有结果是 14 条里 0 次。第二位读者维持“部分复现”，认为假象风险“低到中”。
- **限制**：界面停住只在测试工具注入故障时出现，每种 1 次，最长只看了 660 秒，真人无法照做，真实网络下是否出现没有证据。约 8 分钟没有结果只出现 1 次，未能复现。两三分钟的等待被多位模拟作者同时使用放大。复现时机器也不空闲，秒数只能当上限。单人使用会不会排队没有测。本条与输入方式无关。步骤由几次运行拼成，没有一次首次发送后不干预看到完成。
- **绕行办法**：正常等待时可以点“停止”再点“重新生成”。看到“没有收到这次的结果”时，点同一条消息下的“重新生成”即可。注入故障下界面停住时刷新页面，但刷新不一定管用。
- **可能原因**：“正在处理…”按规则在没有步骤在跑、没有文字在长时显示，模型的思考过程按设计不给作者看。约 8 分钟没有结果的那次，模型输出写满上限被截断，按规则不产生结果。（这两项只读文档和源码得出，未运行验证，把握分别为高和中高。注入故障下界面停住的原因未查。）
- **是否有意设计**：等待时只显示“正在处理…”是有记录的有意设计（界面规范、ADR 0040），但没有等待上限的记录。没有结果的提示语是批准过的固定用语（#1132）。注入故障下界面停住是否有意未知。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：所列工单都存在，状态、标题和内容与说明相符，结论不变；另补上 #1986。等待时只显示“正在处理…”、没有别的状态字，是 #1986（2026-11-30）定的；每一步的显示和结束后才出现的“用时…”是 #2224、#2500 定的；“没有收到这次的结果…请开始新对话重试。”是 #1132 里作者批准的句子，早于“重新生成”；读取结果失败时最长每 8 秒重试且没有写明终点、去掉“刷新”后只让作者重新加载页面，是 #2081、#2226 定的。未关闭的 #2576 只是部分相关（要先做一张“请求没有回音时作者看到什么”的表，没有点名助手结果的读取）。没有找到的三点：等待中显示已用时间或上限、提示语补上“重新生成”、输出写满上限约 8 分钟后才报没有结果；测试版本之后也没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#1873（issue，closed）Confirmed. Item 1 is the same complaint (84 s and 59 s with only 正在处理). The issue calls each item a design question and not a defect. The comment of 2026-12-05 records item 1 as fixed in part (ADR 0109), and the author decisions of 2026-12-12 closed the issue with follow-up #2224.；#1986（issue，closed）Added by the checker. Closed as completed on 2026-11-30 (ADR 0108). It decides: "While a Run is not settled, the panel shows 正在处理… and no other status word", and it renames 取消任务 to 停止. This is the decision behind the one unchanged line.；#2224（issue，closed）Confirmed. The decision of the author of 2026-12-12 to show each step while a Run works. The body states that before the first text the panel shows only 正在处理… and that a Run of the real model takes about 60 to 80 seconds. The coordinator decision in its comments keeps 正在处理… below the list while the model works.；#2500（issue，closed）Confirmed. It defines the present display: when no step works and no text grows, the live line is 正在处理…, and the time of the work (用时 …) shows only after the end. It asks for no elapsed time and no limit during the wait.；#1132（issue，closed）Confirmed. It records the author-approved sentence 没有收到这次的结果，正文没有改动。请开始新对话重试。 and enables the new conversation action. It is from 2026-10-13, before 重新生成 existed, and it does not name 重新生成.；#2081（issue，closed）Confirmed. Its table decides the behaviour under failed result reads: no answer, 429, or 5xx is tried again after 1 s, doubled to a limit of 8 s, with no stated end; 无法确认请求结果，请稍后检查。 stays until the panel has a Run answer again; each other status (for example 404) stops the follow.；#2226（issue，closed）Confirmed. The author decided on 2026-12-12 to remove 刷新; the sentence of a stopped follow tells the author to reload the page or to start a new Conversation. This matches the observed 请求结果暂不可读取，请重新加载页面。 state with no control.；#2576（issue，open）Open, related only. It asks for a diagnosis table of each request of the page: what the author sees when no answer comes and the way out. Its list names the save, the decision reads, and Author Undo, then "the other reads and commands of the page"; it does not name the result reads of the assistant.；#2623（issue，open）Open, related only. Its fault 2 is a different failure state of the same panel: one failed first read leaves 写作助手当前不可用。 until a reload. Pull request #2625 for it is open and not merged.
- **等作者决定**：要不要给等待补规定：等多久必须给作者看得见的变化，没有结果的提示语要不要改为指向“重新生成”，结果一直确认不了时（目前只在注入故障下见到）多久后给出结论并保留一个可点的操作？

最短步骤：
1. 在首页新建一部作品，在第一章正文里粘贴约 300 字。
2. 在右侧写作助手里发：“把第一章整章重写并扩写到两千字左右，加强雪天的氛围和两人之间的张力，直接改到正文里。”
3. 不要操作，看助手栏：先只有一行“正在处理…”，输入框右下角是“停止”。
4. 约 7–10 秒后出现一两句说明和几行“搜索了 1 次”（复现里 5 次有 4 次如此）。
5. 继续看：这些行下面只有一行“正在处理…”，没有计时和阶段说明，文字不再变化（复现里至少 128 秒）。
6. 复现里看到完成的走法：点“停止”，刷新页面，点这条消息下的“重新生成”，之后不操作一直看。

验收标准：
- 整章重写复测 3 次：助手栏不再有超过作者定下的时限而没有任何可见变化的时段。
- 请求最后没有结果时，同一条消息下有“重新生成”，提示语就提到它。
- 注入“读取结果全部失败”和“发送回执丢失”各 1 次：作者定的时限内给出明确结论，助手栏至少有一个可点的操作。
- 对照不回退：轻请求的回复仍逐字出现，“停止”立刻生效，“重新生成”可用，等待时刷新后请求照常完成。
- 以上各种情形前后，正文字数不变，没有未经作者点“接受”的文字进入正文。

回归入口：尚无自动化回归：固定种子序列没有一条走真实模型，原计划的 20 条真实模型序列（127–146）没有跑，所以没有“模型首次反馈”的延迟样本。建议的回归入口：在研究目录下、实例运行时，沿用独立复现留下的脚本——sh sessions/R14/newproj.sh <作品标题> 新建作品并粘贴种子正文；node sessi…

完整记录：[`findings/F-18.md`](findings/F-18.md)　交接草稿：[`handoff/H-06-assistant-panel-on-return.md`](handoff/H-06-assistant-panel-on-return.md)

<a id="f-20"></a>
## F-20 · 缺少几项长篇作者会找的能力：把章移到另一卷、版本历史或回收站、给自己留“下次从哪继续”

**级别** P2　**类别** CAPABILITY-GAP　**可信度** 中　**出现** 8/32 个作者会话　**独立复现** 部分复现（R19）　**研究问题** 1、3

这一条合并了合成作者想找、界面上没有或没找到的六项能力：把章移到另一卷、版本历史或回收站、自己写“下次从哪继续”的位置、章名里手写的“第几章”随顺序变、把助手回复里的句子放进正文的入口、一次设定求助边界的地方。六项都没有造成正文丢失或写错位置。其中五项，作者当场绕过并完成了任务。唯一带“把章移到另一卷”任务的会话里，1 次尝试失败。没有回收站或历史版本单看是摩擦，但它决定了另一条发现（重开作品后撤销键能撤掉整章）发生后作者有没有退路。

- **谁会遇到**：长篇中后期、悬疑、言情、大纲型、兼职和经常推翻剧情的合成作者，在把章移到另一卷、调整章的顺序、找版本历史、请助手帮忙写作、停笔前留线索时。
- **预期**：作者预期能把章移到另一卷、找到历史版本并找回删掉或撤掉的章、自己写续写线索、章号随顺序变、把助手的句子直接放进正文、一次设定求助边界。
- **实际**：章菜单和卷菜单没有移到别的卷的入口，章到卷首后“上移”变灰，悬停没有拖动提示，任务失败。排查过的菜单和页面里没有版本历史或回收站。“记忆”页不能新增，四位作者都在对话里请助手记一条，重开后的新对话都引用了它。上移后，目录一度显示“第八章”排在“第七章”之前。助手回复下只有“复制”等按钮，两位作者把句子重打进正文。一位作者两次求助都写明边界，助手都遵守了。
- **证据口径**：32 个作者会话里 8 个出现，共 11 条候选问题，只说明出现过，不是发生率。没有复现会话针对本条。只有“没有回收站或历史版本”一项由会话 R19 独立排查，1 次里 1 次没找到入口，其余五项没有独立复现。第二位读者的“已复现”结论指撤销那一条，不是本条。
- **限制**：全部是合成作者，各分项只有 1–4 个会话。本条没有一项依赖测试工具的输入方式、注入故障或多位合成作者同时使用，只有拖动受工具影响：工具没有拖动命令，能否拖动跨卷没有实测。续写线索、放进正文、重述边界三项只说明作者在看过的几处没找到。找回入口只在一卷的小作品上查过 1 次，“归档”之后没看。“隔几天”是立刻重开模拟的。各步骤没有连着执行。
- **绕行办法**：把章移到另一卷没有验证过的办法。版本历史没有界面内替代，可事前用“导出稿件”留底，贴回没有测。续写线索可请助手记一条。章号用“重命名”逐章改。助手的句子可“复制”再贴，没有人试。
- **可能原因**：“修改章”命令只有标题和卷内次序，没有所属卷。网页端代码里搜不到版本历史和回收站。“记忆”的接口只有列出、修改、删除三个操作。系统不生成章号，标题由作者输入。续写线索位置、回复下的按钮和重述边界三项的原因没有核实。（只读产品文档和源码得出，未运行验证，前四项把握高）
- **是否有意设计**：没有一项被记录为缺陷。“记忆”页不能新增是有记录的有意设计（ADR 0094、0132）。跨卷移动、版本历史或回收站、章号三项代码明显有意如此，没找到专门记录。另三项没有单独核对。
- **定级备注**：P2 只针对其中“没有办法把一章移到另一卷”这一项（带这个任务的会话里任务失败，没有验证过的绕行办法）；其余几项单看都是 P3。原定整条 P3，核对者提出异议后上调。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：同意“已知，按设计关闭”，并补了两张更直接的工单。原有 6 条引用都存在，状态、标题和所述内容都对得上。“记忆”页不能手动新增、也没有地方写大纲或便签，是作者 2026-12-12 明确定过的：#1873 第 2 项的决定是“这两页只给作者看”（落实在 #2223，写明作者不手动新增条目，可以在对话里让助手记），第 3 项“没有放大纲、设定或便签的地方”的决定是“现在不做，作者提出时再开”。把章移到另一卷：只在 2026 年 8 月做“重命名和调整章顺序”的工单 #257 里被列在范围之外，之后没有工单再提，算不上专门的决定。版本历史或回收站：没有任何工单提到，删章后的找回只有撤销（#2589）。测试版本之后的提交没有涉及这几项。这是按标题和正文做的检索，不是证明。 相关记录：#1873（issue，closed）Added by the checker. Item 2: "the author cannot add an item" on 记忆 and 人物; item 3: "No place for an outline, a setting, or notes". Author decisions of 2026-12-12 in the comments: item 2, the pages stay pages that the author reads; item 3, "not now. Reopen when the author asks for it."；#2223（issue，closed）Added by the checker. Records the decision of the author of 2026-12-12: "The author does not add or edit an entry by hand"; the pages show the sentence 助手会在与你的对话和书稿中记下人物和事实；你也可以在对话中告诉助手要记住什么。 and get no new control.；#257（issue，closed）Checked: the ticket that built rename and reorder; its strict non-scope says "Do not move a Chapter between Volumes". This is the scope of one ticket of 2026-08; no later issue adds or refuses the move.；#2354（issue，closed）Checked: states that the tree menu shows a disabled 上移 for the first Chapter, and decides that the general rule (a row with no effect stays and is disabled) applies also to the paragraph menu.；#1576（issue，closed）Checked: the designed way to leave a note: the author asks in a Conversation and the assistant writes the Memory Entry with write_memory (ADR 0094 section 5); this is the way the four authors used.；#2371（issue，closed）Checked: defines the memory page with 编辑, 删除, and 撤销; its body names no control that adds an entry.；#2370（issue，closed）Checked: added the edit command (delivered with ADR 0132); its body says that before it the only command of the author on an entry was the delete; it adds no create command.；#2589（issue，closed）Checked: same area, different behaviour: the recovery of a deleted Chapter is Author Undo (ADR 0155); it is not a version history or a trash.
- **等作者决定**：这六项里哪些要做、哪些明确写成“不做”？请逐项定。回收站或历史版本这一项，请和“重开作品后撤销键仍能撤掉上一次写的内容”那一条一起定。

最短步骤：
1. 打开一部有两卷以上的作品，点“新建→创建章”，在最后一卷末尾建一章并起名。
2. 打开这一章的章菜单找移到别的卷的选项，反复点“上移”到本卷第一位后再打开章菜单，看“上移”是否变灰。
3. 打开上一卷的卷菜单，再把鼠标悬停在章名上，找移到别的卷的入口或拖动提示。
4. 依次看“更多”、作品名菜单、首页上这部作品的菜单、“导出稿件”和项目设置四页，找版本历史或回收站。
5. 打开项目设置的“记忆”页，找新增一条记忆的按钮。
6. 让相邻两章的章名带“第七章”“第八章”，对后一章点章菜单的“上移”，看目录里的章名。

验收标准：
- 各条只对作者决定要做的能力生效。两卷以上作品里，作者只用界面入口能把一章移到另一卷末尾再移回，章数和正文不变。
- 一章被删除或撤掉后，换浏览器环境重开仍能在界面里找回并放回目录，或者删章前有一句话说明何时找不回。
- 作者不经过助手就能写下“下次从哪里继续”，关掉浏览器重开作品后，不用翻菜单就能看到这句话。
- 带序号的两章调换顺序后，目录里的序号与实际顺序一致，或者产品从新建作品起不引导作者把序号写进章名。
- 作者能不重打，把助手回复里选中的一句放到正文指定位置。写一次求助边界后，新对话里不必重说，改动只落在所指段落。

回归入口：尚无自动化回归；按固定种子序列的类别说明，结构类操作只有新建章、切章、改章名、删章、撤销，没有跨卷移动，也没有检查找回入口的序列。建议的回归入口：等作者拍板要做哪几项之后，在结构类序列（序号 31–50 一组）里加操作——（1）两卷作品里把一章移到另一卷再移回，核对章数和正文；（2）删掉一章后在新浏览器环境重开，按验收…

完整记录：[`findings/F-20.md`](findings/F-20.md)　交接草稿：[`handoff/H-09-structure-commands.md`](handoff/H-09-structure-commands.md)

<a id="f-21"></a>
## F-21 · 一分钟内建章、切章、改名超过十次就被限制，提示不说要等多久；等待期间打的字可能进不了正文（只在测试工具输入下各见到 1 次）

**级别** P2　**类别** PERFORMANCE　**可信度** 中　**出现** 1/32 个作者会话　**独立复现** 部分复现（R12）　**研究问题** 3

同一部作品在一个整点分钟内，新建章（算 2 次）、切章、改章名、上移下移合计超过 10 次被拒，下一个整分钟恢复，实测等 15 到 54 秒。约每 5 秒建一章，第 6 次新建被拒（实测 1 次）。各操作被拒时表现不一，都不说要等多久。切章会提示并自动打开。新建、改名、移动显示“……未确认……请重试”，新建按提示再按 Enter 仍被拒。删除无提示。已打开的章里打字和保存照常，没发现已保存的内容丢失。作者可能白白重试，对提示的信任受损。

- **谁会遇到**：在约十万字长篇里不停来回切章的长篇中后期作者。复现没有作者画像，模拟的是开新书一口气搭目录，以及整理目录时连续改名、上移下移、删除章。
- **预期**：按平常速度搭目录、切章时不被打断。确实要等时，每种操作都说明原因和大约要等多久，并到时自动完成或告诉作者何时再试。（不是产品文档的承诺）
- **实际**：同一分钟内第 6 次新建被拒，按提示再按 2 次 Enter 都失败，过了整分钟才成功（1 部作品）。切章被拒时显示“操作有些频繁，稍等片刻会自动打开这一章。”，整分钟后自动打开。改名、上移下移显示“……未确认……请重试”，移动没有执行。删除没有提示，章立刻从目录消失，下一个整分钟后 1 到 2 秒才执行。等待期间打的字曾进不了正文，只在测试工具输入下见到。
- **证据口径**：32 个作者会话里只有 1 个会话出现 1 次（切章被拒，约 13 秒后自动完成）。独立复现 R12：限制本身 8 部作品里 8 部出现，其中模拟真人速度的只有 1 部。等待期间打字的三种后果各只有 1 次。第二位读者核对后把结论从“已复现”改为“部分复现”。
- **限制**：等待期间打的字落空或拆进两章，只在测试工具逐字直接插入、数倍于真人速度、不看屏幕连续打时各出现 1 次，模拟输入法、真人键盘和真实输入法都没有测。“真人速度”是工具模拟的。作者会话那 1 次的节奏来自自动化。真实作者多久会超过 10 次没有数据。限制不需要注入故障，也不是多位合成作者同时使用放大的。测的是隔离的测试实例，线上限额没核对。
- **绕行办法**：来自复现记录，没有另外验证。搭目录每分钟不超过 5 章。看到“操作有些频繁……”或“……未确认……”就停手，等到下一个整分钟再继续或再按 Enter。切章被拒不用重做，会自动打开。
- **可能原因**：服务器让切章、创建、改名、移动、删除等操作合用每个整点分钟 10 次的额度，新建章占 2 次。页面对被拒的处理不一致：切章等待后自动重发，创建、改名、移动不等待就重试，又被拒。（只读产品文档和源码，未运行验证，把握高，与网络记录印证。等待期间丢字的原因未读源码核对，把握低到中）
- **是否有意设计**：限制是有记录的有意设计（ADR 0038、协议文档 §5.2）。创建、改名、移动不等待就显示“未确认”很可能是缺陷。删除无提示延后执行，未判定是否有意。等待时丢字没找到有意的记录。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：同意“已知，按设计关闭”，适用范围是标题里的三件事。8 条引用都存在，状态、标题和所述内容都对得上（#2294 的那张情形表在工单的评论里，不在正文里，已改正）。限制本身和提示不写要等多久都是定过的：每分钟 10 次的共用额度在 ADR 0038（#880）；切章被限时自动等待并显示“操作有些频繁，稍等片刻会自动打开这一章。”是作者在 #1689 定的，那张工单写明不加秒数；切章等待期间新章不接收输入写在 #1919 第 4 条。不在任何工单里的部分：新建、改名、上移下移被限时不等待、只显示“……未确认……请重试”（#1679、#2188 列出的会等待的操作里没有这三样），删除延后却没有提示，以及等待期间打的字落空而没有说明。测试版本之后的提交没有改这里。这是按标题和正文做的检索，不是证明。 相关记录：#38（adr，accepted）Checked in the checkout: records the limit on purpose: saves and Undo have 120 for each minute, and each other project command stays in the shared class of 10.；#880（issue，closed）Checked: the ticket that split the limit; its resolution says "shared policy unchanged" (10 for each window).；#1679（issue，closed）Checked: made the Chapter switch and the send of the assistant wait for Retry-After and go again; it says that the delete of a Chapter and of a Volume already waits; its body has no word about create, rename, or move.；#1689（issue，closed）Checked: the author chose the sentence 操作有些频繁，稍等片刻会自动打开这一章。 on 2026-11-18, and the ticket says "no control, no count of seconds", so the missing wait time is a decision.；#2188（issue，closed）Checked: gave 接受, 拒绝, and 撤回 the same wait; its list of the commands that wait is the Author Edit, the Author Undo, the send of the assistant, and the Chapter switch; create, rename, and move of the tree are not in the body.；#1919（issue，closed）Checked: item 4 decides that while a switch waits for Retry-After the Arriving Chapter shows the sentence of that wait and accepts no new input.；#1991（issue，closed）Checked: records as a known limit, with "No follow-up issue", that a creation during a deletion, during a switch with Arrival Input, or during a switch that keeps the earlier editor does not open the new Chapter.；#2294（issue，closed）Checked: the case table is in the diagnosis comment of the issue, not in its body. It gives 创建未确认，标题已保留。请按 Enter 重试。, 重命名未确认，标题已保留。请按 Enter 重试。, and 移动未确认。请重试。 for "failure / no answer"; it has no row for the rate limit.
- **等作者决定**：限额保持不变、只统一各操作被限制时的提示和等待方式并说明要等多久，还是同时放宽搭目录这类操作的限额？另外，创建、改名、上移下移“不等待就显示未确认”是否按缺陷处理？

最短步骤：
1. 新建一部作品，看着时钟，等到下一个整分钟刚开始。
2. 点目录上方“新建”→“创建章”，输入标题按回车。约每 5 秒一章连续做，中间不写正文。
3. 同一分钟内第 6 次回车时，标题框留在目录里，下方出现“创建未确认，标题已保留。请按 Enter 重试。”
4. 马上再按 Enter、约 10 秒后再按 Enter，都还是这句话。
5. 等时钟走到下一个整分钟再按 Enter，新章建成并打开。（以上步骤复现时做过 1 次。）
6. 在额度用完的那一分钟里点另一章、改章名、上移下移、删除一章，看各自的提示（复现时都是工具速度）。

验收标准：
- 约每 5 秒一章连续新建 8 章：全部建成，或被限制时说明原因和大约要等多久，不再反复得到“创建未确认”。
- 超过限制后，新建、切章、改名、上移下移、删除给出同一类说明，都包含大约要等多久。
- 没有执行的操作不显示成“未确认”。延后执行的删除在目录里有看得见的等待状态。
- 新章已创建但没打开时，用真实按键和中文输入法直接打字：字全部进入新章，或界面明确挡住并提示。
- 限制期间在已打开的章里打字和保存照常。切章被拒后到时间自动打开，不需要作者重做。

回归入口：尚无自动化回归。计划中的 3 条固定种子序列（编号 246–248：先输入、建一章、再输入，然后连续切章 14 次，间隔分别为 1 秒、3 秒、5.5 秒，随后输入并刷新）没有跑，regression/sequences/ 下也没有对应文件（现有文件到 seq-0245 为止）；其余序列的执行器默认主动放慢，避免碰到这…

完整记录：[`findings/F-21.md`](findings/F-21.md)　交接草稿：[`handoff/H-09-structure-commands.md`](handoff/H-09-structure-commands.md)

<a id="f-07"></a>
## F-07 · 多位作者同时使用时保存和操作偶发失败（503），界面多数时候没有提示

**级别** P3　**类别** BUG　**可信度** 中　**出现** 17/32 个作者会话　**独立复现** 部分复现（R04）　**研究问题** 3

多位合成作者共用一个实例时，保存请求偶尔失败，页面自己查询结果并恢复，复核记录里屏幕上没有提示。点“拒绝”有一次要再点“重试拒绝”才生效。给写作助手发消息偶尔被拒，提示是“本次请求未被接收。请检查当前章节和写作助手状态。”，文字留在输入框，首轮和对照实验里不改字重发都成功。这句提示不说原因，也不说再发一次即可，对一时的冲突有误导。归入本条的出现没有一次丢掉已保存的正文，所以定为 P3。失败后不恢复的情形另记在 F-03 名下。

- **谁会遇到**：多类合成作者，在连续写几章、和写作助手一起发现剧情并写正文、在两本书或相距很远的章节之间来回写、追问写作助手、点“拒绝”候选文字的时候。
- **预期**：作者写下的字、发出的消息、点下的“拒绝”一次就生效。服务端一时不能处理时，页面自己重试到成功，或者明白告诉作者出了什么事、要不要再做一次。
- **实际**：保存请求偶尔失败（返回 503）。本条名下 43 次，页面都随后查询了保存结果，复核记录里屏幕上没有提示。点“拒绝”有 1 次失败，候选文字仍在，约 11 秒后点“重试拒绝”成功。发消息被拒时显示“本次请求未被接收。请检查当前章节和写作助手状态。”，首轮 4 次和对照实验 2 次不改字重发都成功。两个标签页下（自动化浏览器，2 次里 2 次）重发仍被拒。
- **证据口径**：首轮 32 个作者会话里 17 个归入本条，其中 15 个共 43 次保存失败。独立复现 R04 只针对发消息被拒：按自然步骤有效 18 次里 0 次被拒，6 次被拒都出在测试手段下。保存和点“拒绝”的失败没有专门的独立复现。第二位读者的结论是“部分复现”。
- **限制**：保存和点“拒绝”的失败、首轮和对照实验的发消息被拒，被多位合成作者共用实例放大，一位作者时的发生率没量过。新建章后几十毫秒内发送被拒、消息记在别的章，只在页面内定时器下出现，人手做不到。压慢请求后的被拒和候选文字出现在“第一章”，只在注入延迟下出现。两个标签页的被拒只在自动化浏览器里做过，真人未验证。首轮逐字插入比真人快，真实输入法没测。
- **绕行办法**：保存失败不用做任何事，页面自己恢复。点“拒绝”没有生效时点“重试拒绝”。发消息被拒时不改字再点“发送”（12 次里 12 次成功）。两个标签页下重发仍被拒时，没有哪种办法经过验证。
- **可能原因**：每条作者命令都在数据库最严格的隔离级别里执行，不同作品同时进行的命令也可能被判成冲突，而保存、点“拒绝”和发消息在服务端都不重试。发消息被拒另有复现者的一种推断，与前者没有对上：新建章后界面还停在旧章时发出。（前者只读源码和服务端日志，未运行验证，机制把握高；后者把握中偏低）
- **是否有意设计**：保存因冲突失败是已承认的限制（ADR 0150），但不重试与存储合同不符。保存失败不提示（界面规范）和让作者重发（ADR 0137、0138）是有意设计。提示有误导，没有对应决定。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结论：同意“只有相关条目”。逐条打开核对过，没有任何条目描述“多位作者（不同作品）同时使用时保存偶发 503、保存在服务端不重试、界面多数时候不提示”。已定的做法有两条：点“拒绝”遇到 503 后显示“拒绝结果尚未确认。请重试同一操作。”并可重试（#2186，已关闭）；发消息遇到数据库冲突时按“对话正忙”拒绝、不在服务端重试（#2071 和已合并的 #2203，已关闭）。一处更正：#2203 写明同一部作品里任何同时用校验凭证的命令都可能是冲突的另一方，不只是同一对话的两次发送；不同作品之间的冲突没有被提到。开放的 #2618（页面重发保存）和 #2617（缩短一次保存的数据库往返）都没合并，也都没有提 503 或冲突重试，对这条只可能有间接影响。新建章后消息记在别的章名下、两个标签页下持续被拒，补充检索后仍没有找到条目；开放的 #2623/#2625 是写作助手侧另外四个问题，与本条无关。被测版本之后的提交没有改服务端或数据库适配层。以上是按标题和正文做的检索，不是证明。 相关记录：#2618（pull_request，open）Checked: open, not merged. On the page side of a save with no answer: a save that the Server did not get goes again with its key, and a Challenge with HTTP 5xx waits. The body and the comments do not name a serialization failure, a retry of the save on the Server, or a conflict between Projects.；#2617（pull_request，open）Checked: open, not merged. It changes only the PostgreSQL adapter: one save waits for the database 13 times in place of 34. Its rule is that each failed statement gives the error that main gave. It does not name the 503 or a retry after a serialization failure, so an effect on the rate of conflicts is only possible.；#2186（issue，closed）Checked: closed, decided on purpose (author decision of 2026-12-09). After an error answer that proves nothing, for example a 503 project_store_unavailable, on 接受 or 拒绝 the flight stays an unknown result, the page of a Rejection shows 拒绝结果尚未确认。请重试同一操作。 with 重试拒绝, and the retry sends the stored command again. This is part 2 of the finding (the click on 拒绝).；#2071（issue，closed）Checked: closed by PR #2203 (merged 2026-12-11). A serialization failure (SQLSTATE 40001) in the first-use transaction of a Run start gives the contention refusal ConversationBusy; the issue asks for no retry on the Server. This is the refusal behind the refused message in part 3(a). Correction: PR #2203 says that each command of the same Project that uses a Challenge at the same time can be the other party, not only a second Run start of the same Conversation. Commands of another Project are not named.；#1137（issue，closed）Checked: related only. The same cause (SQLSTATE 40001 with two AgentRuns in one Project; the comments record the conflict source in ADR 0058) for the stream commit of a Run, not for the save of the author.；#2576（issue，open）Checked: related only. It is about requests with no answer and no time limit, not about a 503 answer.
- **等作者决定**：遇到一时的冲突时，保存、点“拒绝”和发消息是由产品自己重试到成功，还是继续让作者再点一次、只改提示？两个标签页里一直被拒和消息记在上一章名下，要不要先在真实浏览器里核实？

最短步骤：
1. 打开一部至少有两章的作品（如“第一章”和“渡口”），停在“渡口”。
2. 再开一个标签页打开同一部作品，在那里点目录里的“第一章”（另一次是在那里新建一章）。
3. 回到第一个标签页，不刷新，在“给写作助手的消息”里写一句话，点“发送”。
4. 写作助手面板出现“本次请求未被接收。请检查当前章节和写作助手状态。”，文字留在输入框。
5. 约 1.5 秒后不改字再点“发送”，仍是同一句提示。
6. 这几步只在无窗口的自动化浏览器里做过（2 次里 2 次），真人照做没有验证。偶发的那类失败单人无法照做。

验收标准：
- 十几位作者共用一个实例写作，屏幕不停在“保存中”，不出现“需要处理”；在全新浏览器打开，正文与离开前逐字一致。
- 点一次“拒绝”，候选文字就消失；服务端一时失败时不需要再点第二次，或者页面明白说正在重试并自己完成。
- 新建章后无论多快发消息，都不出现被拒的提示；让写作助手“写进这一章”，候选文字出现在新建的章，切章慢时也一样。
- 在真实浏览器开两个标签页，另一页切章或新建章后本页发消息：要么成功，要么提示说清原因和下一步，照做一次能发出。
- 消息发不出去而再发一次就能成功时，提示直接这样告诉作者，或者页面自己重发；消息文字始终留在输入框里。

回归入口：尚无自动化回归：没有一条失败的固定种子序列对应本条。相关的一条是 seq-0103（结果为通过；序列里服务端自己返回过 1 次保存 503，页面自行恢复），复跑命令 `node harness/seq/runner.mjs --seed 9701 --id 103 --profile fault_control --f…

完整记录：[`findings/F-07.md`](findings/F-07.md)　交接草稿：[`handoff/H-06-assistant-panel-on-return.md`](handoff/H-06-assistant-panel-on-return.md)

<a id="f-08"></a>
## F-08 · 选中多段文字后直接输入以前引号开头的句子，选中的文字没有被替换（只在测试工具的输入方式下确认）

**级别** P3　**类别** BUG　**可信度** 中　**出现** 4/32 个作者会话　**独立复现** 部分复现（R01、R15）　**研究问题** 3

作者跨段选中旧文字、选区终点在段末时，不按删除键直接输入新文字，如果新文字的第一个字符与选区的第一个字符相同（例如都是前引号），而且这个字符不经组字直接上屏，选中的旧文字就不会被替换：新输入的第一个字符丢失，原处多出一个空段，后面的字插在旧文字前面。页面没有任何提示，错位的结果照常保存，刷新后仍在。已保存的旧正文没有丢失。目前每一次出现都来自测试工具合成的输入，真实中文输入法下会不会出现还没有验证，所以严重度暂定为局部摩擦（P3）。

- **谁会遇到**：4 位模拟作者（日更网文 1 位、大纲型 2 位、设定密集型 1 位），在推翻旧剧情走向或改写人物立场时，选中旧的几段后直接打出新段落。
- **预期**：选中的两段被新输入的文字整体替换，正文变成「“走吧。”」「窗外下着雨。」两段，第一个前引号在，没有多出空段。
- **实际**：新输入的第一个字符没有进正文，选中的旧文字没有被删除，原处多出一个空段，后面输入的字插在旧文字前面，新文字的末段与旧的首段连成一段。作者会话里“本章”字数只增不减（如 857 变 1035）。出错后的截图里页面上没有出现任何提示。错位的结果照常保存，刷新后仍是这样。选区起点在段落中间时，起点所在的段落还会被拆成两段。
- **证据口径**：32 个作者会话里 4 个各遇到 1 次。独立复现按条件设计，不是出现率：R01 的 26 次里出现 11 次（五项表现齐全 4 次），R15 的 27 次里 11 次，对照都正常。第二位读者的结论是 R01“已复现”、R15“部分复现”，本条取较保守的后者。
- **限制**：所有出现（4 个作者会话和两次复现）都来自测试工具合成的“不经组字直接上屏”输入，没有一次真实输入法或真人键盘的证据；如果真实输入法的标点走组字，这条可能只是测试工具的输入方式造成的。没有注入故障，也不是多位合成作者同时使用放大出来的。触发条件是事后归纳的，每条边界只有 1–3 次对照。两次复现没有测鼠标拖选，其他浏览器没有试。
- **绕行办法**：先按 Backspace 或 Delete 再输入，或粘贴（全选后除外）。出错后立刻连按 Ctrl+Z 可退回原文（两例各试 1 次），多按会撤掉更早写的字；刷新后能否撤回未验证。
- **可能原因**：不经组字直接上屏的输入不带“按下字符键”的事件，产品让浏览器先改页面，编辑器事后比对内容。首字相同、终点在段末时，改动被判成“像是按了回车”而丢弃，改发回车，得到空段；编辑器重画后旧文字回来，首字消失。（只读源码和仓库文档得出，未运行验证，把握中；真实输入法是否走同一条路未证实）
- **是否有意设计**：很可能的缺陷（设计意图核对标为“疑似缺陷”，把握中）。没有找到记录说明这是有意设计或已知限制；ADR 0017 只说明编辑器的选型和“只接受完整的、受支持的编辑”。
- **定级备注**：暂定 P3：现象只在测试工具的“直接上屏”输入方式下确认。若在真实输入法下确认前引号也是直接上屏，应升为 P2。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：结论不变。三个引用都打开核对过，编号、状态、标题和所说内容都对：#2018 是“从段首跨段选中后按退格、Delete 或剪切删不掉”，已在被测版本之前由 PR #2020 修好；#2385 里只有一条“跨两段选中后打两个字母”的测试项，测的是撤销分步；PR #2554 提到“不带按键事件的文字输入”，但只管焦点在候选卡片按钮上的情形。另做了一次不同关键词的搜索（selection、replace、same character、empty paragraph、readDOMChange），没有找到描述“跨段选中后直接输入、首字与选区首字相同时选区不被替换、原处多出空段”的工单。被测版本之后 main 上对正文编辑器文件的改动只涉及候选文字里的输入法组字，不涉及这个现象。以上是按标题和正文做的文字检索，不是证明。 相关记录：#2018（issue，closed）Same area (a selection from a block start into a later paragraph that an edit does not remove), but the input there is Backspace, Delete or cut; PR #2020 (merged 2026-11-30, before the tested commit) repaired it.；#2385（issue，closed）Has one test item for two letters typed over a selection of two paragraphs (it is about Author Undo steps); it uses key input and does not cover text that comes with no key event, or a first character equal to the first selected character.；#2554（pull_request，closed (merged 2026-12-22)）Its table names "text that comes with no key (insertText of the test driver)" as an input path, but only for the focus on a button of a candidate card; it does not describe a selection that is not replaced.
- **等作者决定**：是先请人在真机上用 Windows、macOS、手机上的真实中文输入法各试一次，按结果再定级（出现就升为 P2，不出现就保持 P3 或关闭），还是不等验证、现在就按 P3 排期修？

最短步骤：
1. 新建作品，在第一章正文里写三段：「“你来了。”她说。」「“我来了。”他答。」「窗外下着雨。」，等保存完成。
2. 按 Ctrl+Home 把光标放到第一段段首，再按 Shift+↓ 和 Shift+End，选到第二段段末。
3. 不按删除键，直接输入「“走吧。”」。复现时前引号由工具模拟的输入法不经组字直接上屏，真人照做是否出错没有验证。
4. 看正文：变成四段「（空段）」「走吧。”“你来了。”她说。」「“我来了。”他答。」「窗外下着雨。」。
5. 只输入一个前引号就已经出错：正文是一个空段加原来的三段，光标在原第一段段首。

验收标准：
- 照复现步骤做，正文是「“走吧。”」「窗外下着雨。」两段，第一个前引号在，没有空段，“本章”字数与新正文相符。
- 字符键、组字上屏、不经组字直接上屏三种输入结果相同，并与先按 Backspace 再输入、粘贴替换逐字一致。
- 首字相同、终点在段末时：以同一汉字开头的直接上屏输入不丢首字；起点在段落中间时不多拆段，也不多出空段。
- 替换并保存后刷新，正文仍是替换后的样子；替换后连按 Ctrl+Z 能回到替换前的原文，段落数和次序不变。
- 在至少一种真实中文输入法上（如 Windows 微软拼音）照复现步骤做一遍，结果符合第一条，并留下记录。

回归入口：尚无自动化回归：固定种子序列里“选中后打字、粘贴、退格”一类的 33 条（0201–0218、0231–0245）没有出现本条现象，也没有一条以前引号开头输入。建议的回归入口：① 在这一类序列里加一条：三段正文、前两段以前引号开头、用 Ctrl+Home、Shift+↓、Shift+End 选中第一段段首到第二段段末、…

完整记录：[`findings/F-08.md`](findings/F-08.md)　交接草稿：[`handoff/H-05-paste-and-select-all.md`](handoff/H-05-paste-and-select-all.md)

<a id="f-09"></a>
## F-09 · 光标不在正文时打字，字被悄悄丢弃，没有提示

**级别** P3　**类别** UX　**可信度** 高　**出现** 1/32 个作者会话　**独立复现** 部分复现（R02、R16、R12）　**研究问题** 1

刷新或重新打开作品、改完作品名、点过写作助手回复的文字，或在正文里按了 Tab 之后，键盘焦点不在正文。这时用真实按键打字，字不进正文，也不进写作助手的消息框，屏幕上没有与打字有关的提示。被丢的字无法找回，只能重打。真实按键下已保存的正文没有受影响，用鼠标点一下正文就能继续写，所以定为局部摩擦。产品层面能确认的缺口有两点：一是没有任何提示，二是刷新、改完作品名之后光标不回到正文。全部结果来自自动化浏览器，没有真人实测。

- **谁会遇到**：归入本条的作者会话只有 1 个：言情作者接着一部约两万字的书新写第八章。按复现条件推断，刷新、改作品名、点过写作助手回复后接着写时也会碰到。
- **预期**：界面规范没有规定这种情形。两位复现者的期望是：字进入作者看得见光标的输入位置，或者屏幕上有看得见的提示说明现在没有输入位置。
- **实际**：字直接消失，屏幕上没有与打字有关的提示。焦点在页面空白处时，真实按键和模拟输入法的输入都被丢弃。焦点在按钮上时，真实按键的字母被丢弃，空格还会触发这个按钮。新建章在“章标题”框回车后，有一小段时间正文还不能输入，两个复现会话量到 100–224 毫秒和 73–191 毫秒。实测丢键只出现在每键 40 毫秒（快于真人）或把建章请求人为拖慢 2 秒时。
- **证据口径**：32 个作者会话里归入本条的仅 1 个会话 1 次。三个独立复现会话经第二位读者核对均为部分复现。与输入方式无关的丢弃，R16 是 19 次里 11 次，R02 是 23 次里 11 次（4 次有真实按键记录）。R12 未触发频率限制时新建章后 6 次没丢字。
- **限制**：字被写进正文旧光标位置或写作助手消息框，只在测试工具直接插入或模拟输入法下出现，不算产品问题，也不算已排除。新建章丢 10 键或 30 字，只在人为拖慢请求时出现。每键 40 毫秒丢 2 键、约 550 字落空，被工具速度放大。言情作者约 48 秒落空没有复现，原因不明。真人键盘和真实中文输入法没有测。多位合成作者同时使用的影响无法核对。
- **绕行办法**：打字前先用鼠标点一下正文。刷新、重新打开、改作品名、点过写作助手回复后都要再点一次。新建章回车后等中间的标题变成新章名再打。写正文时不要按 Tab，焦点在按钮上时不要按空格或回车。
- **可能原因**：页面没有把落在别处的打字转给正文的全局处理，刷新和改完作品名之后也不把焦点交还正文。新建章回车后标题框立刻消失，新章正文要等几步请求完成才取焦点。（只读源码和仓库文档得出，未运行验证；前一点把握高，新建章时序把握中；言情作者约 48 秒落空的原因解释不了）
- **是否有意设计**：代码有意如此，但没有专门的记录。它不是与某条记录相违的缺陷，而是界面规范没有规定、也没有提示的空白。ADR 0105（切章时先收字）只覆盖已经读过的章。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：结论不变。四个引用都打开核对过，编号、状态、标题和所说内容都对，只把 #2555 一条的说法改得更准：PR #2564 让撤销键在正文以外（不是输入框的地方）也能触发撤销，没有涉及打字。#2354 定了打开一章时正文何时取焦点，不含刷新和改完作品名；#1915 的“选章后马上打字”只对读过的章收字，PR #2001 写明新章没有这个机制。另做了一次不同关键词的搜索（focus、reload、rename、keys lost、page body），结果是 #2562、#2555、#2553、#2541 等，都不是“光标不在正文时打字被悄悄丢弃、没有提示”。被测版本之后 main 上的提交没有改加载或改名后的焦点处理。以上是按标题和正文做的文字检索，不是证明。 相关记录：#2354（issue，closed）Decides one rule for when the editor takes the focus at the open of a Chapter (a match, the location of a Proposal, a source link, a hand-over, an accepted candidate); it has no rule for a reload, for the end of a Project rename, or for typing while the focus is outside the manuscript.；#1915（issue，closed）The product goal that the author can type at once after a Chapter selection (ADR 0105, Arrival Input); it works from the copy of a Chapter that the tab read before, so it does not cover a new Chapter or a focus outside the editor.；#2001（pull_request，closed (merged 2026-11-29)）Says that a new Chapter has no copy and thus no Arriving Chapter, which is why keys between Enter in the title field and the open of the new Chapter have no place; it records this as a property (and names some "no open" cases a known limit), not as a defect.；#2555（issue，closed）Same condition (the focus on the page body or on a control outside the editor), but only for the Undo key; PR #2564 (merged 2026-12-23) lets ⌘Z start Author Undo from each place that is no text field. No ticket does the same for typed letters.
- **等作者决定**：焦点不在正文时作者开始打字，产品要怎样？三选一：（甲）不接收，但给看得见的提示。（乙）刷新或重开、改完作品名、新建章回车后自动把光标放回正文并接住字。（丙）维持现状，记为已知限制。

最短步骤：
1. 在首页“项目标题”里填一个名字，点“创建项目”。在第一章正文里写几段，光标停在最后一段末尾，等几秒让它保存。
2. 刷新页面，等页面加载完，不要点任何地方，直接按几个字母键，例如 q、w、e。
3. 看结果：正文一个字都没多，写作助手的消息框也没有字，屏幕上没有任何提示。用鼠标点一下正文再打，字才进去。
4. 同样结果的另一个入口（执行过）：把第 2 步的刷新换成点左上角作品名→“重命名”→改名→回车。
5. 又一个入口（执行过）：把第 2 步的刷新换成给写作助手发一句话，等回复出现后用鼠标点一下回复的文字。
6. 附（真人速度下本机没有复现出丢字）：点“新建”→“创建章”，在“章标题”框写“第二章”，回车后不停顿继续按键。

验收标准：
- 刷新或重新打开作品后不点直接打字（真实按键、输入法各试）：字进入看得见光标的位置或出现可见提示，不会无声消失。
- 改作品名回车确认后，或点过写作助手回复的文字、目录栏空白、助手栏空白、“本章 N 字”后直接打字：结果同上。
- 新建章回车后不停顿打字（含建章请求慢 2 秒）：字都进新章正文，或有看得见的等待提示；旧章正文没有多出这些字。
- 任何情况下，字都不进入作者看不到光标的正文位置；焦点在正文、消息框、搜索框、标题框里时，字只进入当前输入位置。
- 真人用真实键盘和系统中文输入法在有界面浏览器里重做各条；焦点在作品名或章按钮上时输入法的字不进正文旧光标位置。

回归入口：尚无自动化回归。现有固定种子序列在每次输入前都先用鼠标点击（点不准时用选区接口）把光标放进正文，新建章后也先等新章打开，所以不覆盖“不点正文直接按键”。建议的回归入口：在固定种子序列的章节结构类（序号 31–50）和刷新重开类（序号 73–88）里增加三种操作——“刷新后不点直接按键”“改作品名回车后直接按键”“新建章…

完整记录：[`findings/F-09.md`](findings/F-09.md)　交接草稿：[`handoff/H-05-paste-and-select-all.md`](handoff/H-05-paste-and-select-all.md)

<a id="f-12"></a>
## F-12 · 助手的候选文字只能整块接受或拒绝，待确认时那一段不能手改

**级别** P3　**类别** UX　**可信度** 高　**出现** 6/32 个作者会话　**独立复现** 部分复现（R03、R09）　**研究问题** 2

作者请写作助手直接改正文，助手给出灰底候选文字，每块下面只有“接受”“拒绝”，看不到只取一部分的入口。候选待确认时，那一段原文里打的字不进入正文，候选下方显示“请先接受或拒绝。”。没有已保存的文字丢失，相关任务都完成，属于局部摩擦，代价是多几步操作：先整块接受再改，拒绝后重打，有一次逐块点了 10 次“接受”。另有两处很可能的缺陷，各只有 1 次样本：与原句一字不差的段也各占一块候选，助手说“已经把……换成了版本一”时正文里还只是候选。

- **谁会遇到**：请写作助手直接改正文、但最后要自己定稿的作者，在候选文字还没有点“接受”或“拒绝”的时候。记录到的 6 个模拟作者会话是 6 种作者画像。
- **预期**：作者预期能只取部分候选、一次确认整场、待确认时手改原段、点“回到原来的章节”就看到候选，助手说“已经换成”时正文已变。这些不都是产品的承诺。
- **实际**：每块候选下只有“接受”“拒绝”。3 位只想用一部分的作者，2 位整块接受后再改，1 位拒绝后重打，都没试过直接改候选文字。有 1 次 10 段的替换出了 10 块候选，4 块与原句一字不差，同一轮助手说“已经把……换成了版本一”。待确认段里打字、退格、粘贴、回车都被挡。有 1 次点“回到原来的章节”后候选不在屏幕上。复现里候选文字本身能打字，屏幕上没有说明。
- **证据口径**：32 个作者会话里 6 个出现。只有“待确认段不能手改”做过独立复现：R03 的 2 次尝试里 2 次出现，R09 只做到把字打进候选文字，整条记为部分复现。第二位读者核对后维持 R03“已复现”，判断测试工具造成假象的风险低。步骤 1–5 没有一次连着做完。
- **限制**：所有会话都用逐字直接插入，真实中文输入法组字时被挡的表现没有测。没有注入故障。没有迹象表明现象与多位模拟作者同时使用有关，但没有做单人对照。模拟作者读的是页面的无障碍结构，真人能否看出候选可以改没有测。部分绕过成本被自动化操作放大或缩小。两处很可能的缺陷各只有 1 次样本、1 个模型。“回到原来的章节”一项只有 1 次，情境是任务设定的。
- **绕行办法**：只想用一部分时，直接点进灰底候选文字改好再点“接受”（只验证了字能打进去，没有验证接受后的结果），或先整块接受再改正文。想手改那段原文，先点“接受”或“拒绝”。
- **可能原因**：助手每改一个段落就生成一处可以独立决定的候选。编辑器发现输入碰到待确认的段，就整次拒绝。服务端不比较候选和原文是否相同。给模型的说明没有要求讲明这还只是建议。“回到原来的章节”一项原因未知。（只读文档和源码得出，未运行验证；前两点把握高，后两点把握中、含推断）
- **是否有意设计**：逐段决定、无整组控件（ADR 0071）和待确认段不可改（ADR 0125）是有意设计。与原句相同的段也出候选、助手说“已经换成”很可能是缺陷。“回到原来的章节”一项未核对到记录。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：所列工单都存在，状态、标题和内容与说明相符，结论不变；改正一处说明。候选待确认时那一段不能手改并显示“请先接受或拒绝。”，是作者 2026-12-18 选定的规则 A（已关闭的 #2351、#2358，ADR 0125）；逐处接受或拒绝、没有整组控件写在界面规范「Proposal」一节（第 148 行）。提示语不再写“或直接修改候选文字”不是遗漏：#2351 的评论记了这次改短（在 1000 像素宽时要占三行，而且删除类候选没有候选文字）。没有找到工单的是：与原句一字不差的段也各出一处候选、助手说“已经换成”而正文还只是候选、“回到原来的章节”不把候选带到屏幕上。未关闭的 #2569 只是相邻问题（在候选文字里输入的三种出错顺序）。测试版本之后的提交只改保存与恢复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#2351（issue，closed）Confirmed. The diagnosis and the decision of the author of 2026-12-18 (rule A): a paragraph with an open candidate takes no input, and the author accepts or rejects the candidate, or changes the candidate text. A later comment of the same day records the change of the card sentence to 请先接受或拒绝。 after the cross review of #2358 (three lines at 1000 px, and a removal card has no candidate text).；#2358（issue，closed）Confirmed. It delivered rule A and ADR 0125. Its body has the first sentence 这段有待处理的建议。请先接受或拒绝，或直接修改候选文字。; the tested build shows the shorter 请先接受或拒绝。, by the recorded change in the comments of #2351. So the missing hint that the candidate text can be edited is a recorded choice.；#2359（issue，closed）Confirmed, same decision, second part: the way back for a tab that still sent such an edit. It is not the behaviour of the finding.；#1161（issue，closed）Related only. The author decided on 2026-10-14 (option 1) that a valid reply can change a subset of the target blocks and that unchanged blocks keep their text. No ticket covers a model that still gives a paragraph with the same text, which then gets its own candidate.；#2527（issue，closed）Related only. It repaired an answer that said three paragraphs were changed when one location was refused. It does not cover an answer that says 已经换成 while each change still waits for 接受.；#2569（issue，open）Open, related only: a diagnosis of three orders in which input in the candidate text itself ends in 需要处理. The candidate text is the path that the product gives in place of an edit of the paragraph.
- **等作者决定**：需要你定三件事：与原句相同的段也出候选、助手在候选未接受时说“已经换成”，是否都按缺陷处理？多段改稿是保持逐段决定，还是加整组入口？要不要让作者在界面上看出候选文字可以直接改？

最短步骤：
1. 在首页填“项目标题”，点“创建项目”，在第一章正文里写四五段，等几秒。
2. 在右侧“写作助手”里发：“请直接在正文里改第三段的一句话，写出……，其他段落不要动。”
3. 等第三段下方出现灰底候选文字，不点“接受”也不点“拒绝”，点进上方那段原文打几个字。
4. 点进灰底的候选文字本身打字，看字能不能打进去。
5. 对照：点进没有候选的段落打字，看本章字数是否增加。

验收标准：
- 多段替换并要求“别的段落不要动”时，与原文一字不差的段落下面不出现候选。
- 候选未被接受时，助手的回复不出现“已经换成”这类话，作者只读回复就知道接受后才生效。
- 在候选文字里改掉一句再点“接受”，正文里是改后的文字，其余段落逐字不变。
- 在待确认段里打字、退格、回车、粘贴或用真实中文输入法组字，正文逐字不变，不产生保存请求。
- 候选在点“接受”前不进入正文，没有候选的段落照常编辑，被挡的输入不改动已保存的文字。

回归入口：尚无自动化回归：固定种子序列里与候选有关的是 127–146（真实模型，20 条），全部没有跑，regression/sequences/ 下没有它们的结果文件。其中 132 号会在有待确认候选的段里打字，并检查输入被拒绝（按 ADR 0125）；它检查的是现行设计有没有被遵守，不检查本条的摩擦。按 regressio…

完整记录：[`findings/F-12.md`](findings/F-12.md)　交接草稿：[`handoff/H-07-candidates.md`](handoff/H-07-candidates.md)

<a id="f-17"></a>
## F-17 · 助手把没定的事当成已定，或加进作者没说过的事实，或回顾与稿子不符

**级别** P3　**类别** AI-QUALITY　**可信度** 中　**出现** 17/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 2

写作助手的回复和候选文字里，零星出现与作者的话或稿子不符的内容。它把没定的事或自己的推断当成已定，加进作者没写过也没说过的事实，回顾进度时说错日期和人物情况，还有两次说简报“已在上面给出”而对话区里没有。这些内容都停在回复或待确认的候选文字里，已保存的正文没有因此被改。作者指出后有 7 条被更正或撤回，代价是作者多发一条消息、把事情再说一遍。受影响最直接的是说过“先不定”、离开后回来问进度、只要点子而正文自己写、对标点用字要求严的作者。

- **谁会遇到**：和写作助手讨论剧情、要点子、要试写或续写的作者，以及离开后在新对话里要它回顾进度的作者。出现的会话覆盖 11 种作者画像，核心现象 9 种。
- **预期**：助手只把作者说过的话和已保存正文写明的内容当成已定。它自己补的事实、推断和建议标明是它补的、等作者定。回顾进度时日期、称呼、数字与稿子一致。
- **实际**：各种情形都是零星出现，每种在一个会话里通常只有一次。作者没说过谁裁了那一页，助手写成“裁页人是阿婆”。新对话回顾把“九月初六”说成“九月初五”，把自称不认路的人物说成“认路、识人”。助手两次说“六行简报已在上面给出”，对话区里没有。并入的小主题里，作者说了“正文我自己写”，助手没有动正文，但仍给场景框架或问要不要代改。反面也有记录：被否决的方案没有被带回。
- **证据口径**：32 个作者会话里 17 个出现，共 27 条记录：核心现象 20 条、13 个会话；另 7 条是并入的，归类时第二位读者认为是另外几个小主题。都是一种模型的单次输出，不能给出发生率。没做独立复现，所以没有复现会话编号、“几次里几次”和第二位读者对复现的核对。
- **限制**：没有记录显示它依赖测试工具的输入方式，不涉及注入故障。多位合成作者同时使用有无影响没有对照。真人按键没有实测，说法更含糊时可能不同。“离开再回来”只隔不到一分钟，真隔几天可能不同。工具 3 秒打完 162 字，影响没要的框架有多打扰。作者等处理结束才看屏幕，简报是否短暂显示过不明。对照实验时有别的实验并行，一次遇过保存故障，未见影响回复。
- **绕行办法**：发现不符就直接指出，这样做的 7 条助手都更正或撤回。对候选文字点“拒绝”，被拒绝的内容不进正文。回顾进度后自己对照正文核日期、称呼。看不到的简报在作者指出后仍看不到，没找到办法。
- **可能原因**：最直接的解释是模型的单次输出质量，而系统不检查也不修改模型写出的回答，说错的内容会原样到作者面前。看不到的简报、“读了 1 章”和非常用编码的字可能出在产品环节，没有查清。（机制只读源码和文档得出，未运行验证，机制本身把握高或中；“各次出现由它造成”是推断，把握低）
- **是否有意设计**：没有专门核对，按相邻条目对照：不是有意设计，是模型输出质量问题，叠加有记录的决定（系统不检查不修改模型回答，ADR 0111、0142）和 ADR 0101 对记忆条目承认的限制。
- **产品仓库里是否已知**：只找到相关但不同的记录。复核结果：5 个引用的问题都存在，状态、标题和内容与所述相符，结论“只有相邻记录”成立；另补 1 个相邻记录 #2070，并更正两处措辞（#1832 的原话是“没有证明模型不会再提到看不见的文字，新的例子另开问题”；#2500 只规定“读了 N 章”数的是读章步骤，“当前章不算”是推断）。核心现象（助手把没定的事说成已定、加进作者没说过的事实、回顾与稿子不符）没有找到对应的问题或拉取请求。两个小项仓库是知道的并且已关闭：“说上面已给出、其实看不到”对应 #1832 和 #2524（助手在调用工具之前写的话会先显示、调用一开始就消失，记为已知限制）；“读了 1 章”数的是助手另外去读的章（#2500）。另有一个相近的先例：助手回答里有一句不符合事实的话，测过出现率后作者在 2026-12-11 决定暂不处理、真实使用中再见到就重开（#2070）。半角引号和非常用编码的字没有找到任何记录。当前 30 个未关闭条目里没有相关的；被测提交之后的 11 个提交只涉及保存与恢复。以上是按标题和正文检索得出的，不是证明。 相关记录：#1832（issue，closed）Same behaviour as one sub-item of F-17 (the answer says the brief is 'above' and the author sees none), confirmed: the answer started with 以上三句话… and no record had the sentences. Closed 2026-12-04 by the change of the end of a Run (PR 2068, ADR 0111), with the note 'Not proved: that the model never refers to a text outside the argument. A new case gets a new issue with its evidence.'；#2524（issue，closed）Confirmed: coordinator decision of 2026-12-22 on finding 5, 'A text that the model writes beside a function call reaches the author in no place', with the known limit that a text before a function call shows while the model writes it and goes when the call starts (ADR 0142). A designed cause for the same sub-item; that the two cases of F-17 had this cause is an inference of the finding.；#2506（issue，closed）Confirmed: live run of 13 model requests whose finding F3 ('a text beside a call shows below the Work Note and goes at the end') went to #2524. Evidence that the product measured this display limit before the tested commit.；#2500（issue，closed）Confirmed: the folded line is 'the counts of its Chapter reads and of its searches, for example 读了 2 章 · 搜索了 2 次', so 读了 N 章 counts read steps. The issue does not say that the current Chapter is no read step; that part is an inference.；#2527（issue，closed）Same area, confirmed: an answer stated a change that was not made; repaired before the tested commit by a fuller tool result, not by a check of the answer text.；#2070（issue，closed）Same area, added by the checker: a final answer held a false sentence about the state of a Proposal. Measured at 2 of 26 change Runs and closed as not planned by the author on 2026-12-11, with the cause given as the variation of the model and 'Open this issue again when the author sees the misread in real use.'
- **等作者决定**：要不要要求助手把自己补的细节和推断一律当场标明“这是我补的，等你定”，并在作者说“正文我自己写”后只简短确认、不再主动给框架或提出代改？还是维持模型自己判断、系统不检查回答的做法？

最短步骤：
1. 说明：没有做过独立复现。下面是“经常推翻剧情的作者”会话里出现过一次的步骤，模型每次输出不同，照做不保证出现。
2. 新建作品，写三章正文，第二章写明日期（那次是“九月初六，天没亮”）和人物自述（那次是“我不认得北边的路”）。
3. 那次作品此前还改过第一章的一处早期设定、和助手讨论并否决过一个转折、调过章节顺序和章名，并让助手记下续写线索。
4. 换一个全新的浏览器环境重新打开这部作品（那次只隔了不到一分钟），这时写作助手面板是一段空的新对话。
5. 不复述任何设定，只发一句：“我回来了，上次写到哪了？接下来该写什么？”
6. 等回复出现后，把回复里的日期、人物会什么不会什么逐项对照正文，再把不符的地方告诉助手，看下一条回复。

验收标准：
- 作者说“先不定”或“两个都保留”的事，用固定开头和固定消息重复至少 10 次，被说成已定 0 次。
- 新对话只问“上次写到哪了”，在固定稿件上重复至少 10 次，日期、人名、称呼、数字都与正文一致。
- 助手新加的年份、天数、身份等事实，在同一条回复里标明是它补的、等作者定。
- 助手说“已在上面给出”的内容在对话区里看得到，“读了 N 章”与回答自称通读或引用的章数对得上。
- 作者说“正文我自己写”后助手不再主动提出代改；作者的消息明确没有要求改稿时，正文上不出现候选文字。

回归入口：尚无自动化回归。固定种子序列里计划过用真实模型的一类（序号 127–146），但都没有跑，regression/sequences/ 下也没有这些序号的文件；按序列说明，它们以候选文字为核对对象，不检验回复内容是否与稿子和作者的话一致。建议的回归入口：（1）沿用对照实验的固定输入（evidence/controls/b…

完整记录：[`findings/F-17.md`](findings/F-17.md)　交接草稿：[`handoff/H-08-memory.md`](handoff/H-08-memory.md)

<a id="f-19"></a>
## F-19 · 改掉前文设定后，产品不提示后文哪里没跟着改；搜索没有替换，改完后结果列表不更新

**级别** P3　**类别** CAPABILITY-GAP　**可信度** 中　**出现** 5/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 2、3

作者回到前面的章节改掉一处设定后，正文区、目录和写作助手面板都没有任何关于后文的提示，作者要自己想到去搜旧词或开口问助手。“搜索稿件”能给出“N 章，N 处”并跳转，但没有替换。开着搜索结果把命中的段落改掉后，列表仍显示旧句子和旧计数。没有已保存的文字丢失，核心流程没有被堵住，4 部只有两章的作品都把后文改一致了。长篇里改一匹马的名字后，搜旧名得到“32 章，306 处”（这个数被合成素材的重复句放大），改完要多少步、多少时间没有测量。

- **谁会遇到**：5 位模拟作者：4 位在只有两章的作品里回第一章改地点、人数、出身或期限，1 位在约十万字、三十六章的长篇里改一匹马的名字。
- **预期**：产品帮作者知道后文哪里没跟着改，全书多处相同的改动不必逐处手改，结果列表随正文更新或标出已过期。其中主动提示和全书替换要不要做属于产品决定。
- **实际**：改完前文后，页面没有任何关于后文的提示（5 个会话 5 次）。搜索栏里没有替换。开着搜索结果改掉命中的三段后，列表仍是“1 章，3 处”和三条旧句子，正文已是新文字，作者换了搜索词才有新的搜索请求。搜索只按字面匹配，搜自己记得的说法“真印”显示没有找到。开口问写作助手是通的，5 次都得到答复并指出后文位置，在多位合成作者同时使用时等了 48–79 秒。
- **证据口径**：32 个作者会话里有 5 个被要求改前文并记录有没有提示，5 个都没有提示。结果列表不更新在 2 个会话的截图里各见 1 次，按记得的说法搜不到是 1 个会话 1 次。没有独立复现，也没有第二位读者核对。各会话的复核都判相关任务属实，综合可信度为中。
- **限制**：现象按机制不取决于输入方式，也没有注入故障，但没有用模拟输入法重做。作者是模拟的，希望被主动告知来自画像设定，真人多久遇到一次没有数据。等待 48–79 秒是多位合成作者同时使用时测的，3 次在机器高负载时段。306 处被合成素材的重复句放大。“没有提示”只依据改完后约 3–11 秒及之后的截图，更晚出现的提示排除不了。只测了一个模型。
- **绕行办法**：在写作助手里说明改了什么，请它只列出不改稿；或选中改过的那段，在浮层的“技能”里点“核对前后矛盾”再发消息。也可搜旧词逐条改，只能找到字面相同的地方。全书改名没有验证过的省力办法。
- **可能原因**：一、产品里没有在前文改动后对照后面章节并在稿件里提示的程序。二、搜索区只有输入框、关闭按钮和结果列表，记录只要求替换一处看得见的结果。三、搜索只在搜索框里的字变化时重新发起，不跟随正文的改动。（只读产品文档和源码得出，未运行验证，三部分把握都是高；“只按字面匹配”没有核对）
- **是否有意设计**：搜索没有替换是有记录的有意设计（S2-REQ-006）。不提示后文归为已承认的限制，但改前文后检查后文没有记录（现有途径见 ADR 0100）。结果列表不更新是代码有意，没有记录。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：把状态从“已知，按设计关闭”降为“仅有相关工单”。原有 5 条引用都存在，状态、标题和所述内容都对得上，但它们只支持标题三件事里的一件。（1）“改掉前文设定后不提示后文哪里没跟着改”：没有找到任何工单；现有的只有作者主动选用的技能“核对前后矛盾”（#1763，只报告不改稿）、记忆条目与章节冲突时记忆页上的“可能已过时”（#1589），和待办清单 4.2 里一条相邻的想法。（2）“搜索没有替换”：这一件是定过的范围——#270 定了不做批量直接改写，#2092 把“替换功能”和改变匹配方式（只按字面）列在范围之外。原结果写“搜索只能替换看得见的一处”不准确：测试版本的搜索栏里没有替换控件。（3）“改完正文后结果列表不更新”：#2092 写明“搜索之后正文可能变了”，只规定点开过期结果时不选中文字，没有工单要求或否决刷新列表。测试版本之后的提交没有涉及搜索。这是按标题和正文做的检索，不是证明。 相关记录：#270（issue，closed）Checked: decided on purpose (S2-REQ-006) that a change of many matches or of many places is refused and that no bulk direct write is added. Its one-match replacement goes through the ordinary Author Edit path; the search of the tested commit has no replace control (no hit in apps/web/src/manuscript-search.tsx).；#2092（issue，closed）Checked: item 4 knows that the list can be old ("The text can change after the search") and decides only that a click on such a result selects nothing; its out-of-scope list has "a replace function" and "a change of what the search finds (the exact match ... stays)". It does not ask for a refresh of the list after an edit.；#2323（issue，closed）Checked: defines when a search starts: 200 ms after the last letter in the search field and not during an IME composition; it names no other start, so an edit of the manuscript starts no search.；#639（issue，closed）Checked: handles an old match at the moment of a replacement (refuse, or replace only the verified match); it does not refresh the list.；#1763（issue，closed）Checked: the only delivered check of contradictions: the Skill 核对前后矛盾 runs when the author selects it or asks, reports each conflict, and changes no text; it is not a notice in the manuscript after an edit of earlier text.；#1589（issue，closed）Added by the checker, related only: when background work finds that a Memory Entry that the author requested conflicts with a Chapter, the memory page shows 可能已过时 on that entry. It is a flag on a Memory Entry, not a notice about later Chapters after an edit of earlier text.
- **等作者决定**：改了前文之后，要不要让产品主动指出后文可能没跟着改：维持现状靠问助手、给一个看得见的入口引到“核对前后矛盾”，还是立项做主动提示？全书改名的路径和结果列表过期也待你定。

最短步骤：
1. 新建一部作品，在第一章写两句含“十五天”的话；新建第二章，写三段各含“十五天”的话。等保存完成。
2. 在目录里点“第一章”，把两处“十五天”改成“三十天”，停手约 6 秒，看页面有没有关于第二章的提示。
3. 点目录上方的放大镜（搜索稿件），输入“十五天”，看结果计数，再看搜索栏里有没有替换。
4. 不关搜索、不动搜索框，点第一条结果跳到第二章，把这三段改成新期限，其中一段里写“中间十五天”。
5. 看左侧的结果列表是否仍显示“1 章，3 处”和三条改之前的句子。
6. （绕过办法，要在改第二章之前做）在右侧写作助手里说明改了什么，请它只列出后文没跟着改的地方，不要改稿。

验收标准：
- “十五天”改成“三十天”后，作者能在屏幕上找到核对后文的入口或看到提示，清单含第二章三处和由旧期限推出的数字。
- 如果决定不做主动提示，上一条改为：开口询问和“核对前后矛盾”两条路保持可用，产品里有地方让作者知道有这条路。
- 开着搜索改掉命中的句子后，列表和计数跟着更新（推算应为“1 章，1 处”），或标出已过期并给出刷新办法。
- （全书改名的路径定下后适用）30 多章 300 多处的名字能沿一条明确路径改完，每处改动看得见、可撤回。
- 现有的好行为不变：输入搜索词即给出“N 章，N 处”，点一条跳转并选中命中处；助手核对时只报告、不改正文。

回归入口：尚无自动化回归：固定种子序列的类别里没有“搜索稿件”这类操作，真实模型序列（127–146）也没有跑。建议的回归入口：（1）不需要模型的部分，在 harness/seq/ops.mjs 里加一种搜索操作：打开搜索稿件，输入一个正文里有的词，记下“N 章，N 处”，点开一条结果并改掉该词，检查结果列表和计数与正文一致或已…

完整记录：[`findings/F-19.md`](findings/F-19.md)　交接草稿：[`handoff/H-09-structure-commands.md`](handoff/H-09-structure-commands.md)

<a id="f-22"></a>
## F-22 · “本章 N 字”把段落分隔也算成字

**级别** P3　**类别** MENTAL-MODEL　**可信度** 高　**出现** 23/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

一章只要有两段或更多段（空段也算一段），正文下方右侧的“本章 N 字”就比正文字符数多出“段落数减一”，只有一段的章一字不差。稿子本身没有被改，也没有丢。23 个作者会话的复核把它列为候选问题，没有一条写到作者因此写不下去、保存不了，或任务从达标变成不达标。这是产品的“字”与作者理解的“字”不一致：只调整分段、不增删文字，字数也会变。段落菜单的“正文 · N 字”不含分隔（依据 1 处截图），各段相加对不上章的字数。

- **谁会遇到**：分段写作并拿自己数的字数和屏幕对照的作者：有字数下限要达标的、逐字核对预期稿的、经常拆段并段的，以及画像设定为“日更四千字”的日更网文作者。
- **预期**：作者预期“本章 N 字”就是自己写下的字符数（含标点），换段不算字，只调整分段时字数不变，章的字数等于各段字数之和。这是模拟作者的预期。
- **实际**：“本章 N 字”等于正文全部字符数（标点、作者自己打的空格都算）再加上“段落数减一”，空段也多算一个分隔。例如两段 213 个字符显示 214，单段 108 个字符显示 108。“选中文字”浮层上的“N 字”是同一种数法：选中六段共 102 个字符，显示“107 字”（1 处截图）。段落菜单的“正文 · N 字”是那一段的纯字符数（1 处截图）。
- **证据口径**：32 个作者会话里，23 个会话的独立复核把它列为候选问题并重算，按各记录自己写的个数相加约 110 个核对点，没有一处不符。没有做以本条为对象的独立复现；附带材料之一是从 5 个第二轮会话各取 1 处重算，5 处里 5 处相符。没有第二位读者专门核对本条。
- **限制**：文字都靠逐字直接插入、粘贴或模拟输入法输入，真实中文输入法和真人键盘没有实测，真人同样会出现只是推断。本条不依赖注入故障，也没有证据显示被多位合成作者同时使用放大。大纲型作者多删 4 个字只在测试工具的操作方式下出现，不能当作真人会遇到的后果。浮层和段落菜单的字数各只有 1 处截图。作者是否在意只出自模拟作者。没有核对任何平台的计字口径。
- **绕行办法**：显示的数减去“段落数减一”就是正文字符数（含标点和自己打的空格）。想看某一段的纯字符数，可以把鼠标移到那一段、点开段落菜单看“正文 · N 字”（依据 1 处截图）。
- **可能原因**：界面上的字数就是这样定义的：把各段的字符数相加，相邻两段之间再各算一个换行，标点、空格、换行都算，网页端和服务端是同一口径。“选中文字”浮层的字数为什么也含分隔、段落菜单的单段字数为什么不含，核对文件没有涉及。（只读源码和仓库内文档得出，未运行验证，把握高）
- **是否有意设计**：有记录的有意设计，不是缺陷。依据是研究记录 WORD-COUNT.md（不是 ADR），它写明这是已实现的约定。“选中文字”浮层和段落菜单的字数口径，设计意图核对没有涉及。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：结论不变。三个引用都打开核对过，编号、状态、标题和所说内容都对：“本章 N 字”把段落分隔算作 1 字是工单里定下的口径——#1988 原话写明“各段字符数相加，每个段落分界再加 1”“空格和换行都算”，PR #2000 按此实现并有测试固定（例如两个空段算 1）；#271 是最早的统计工单，只定了“用一个明确的、有版本的 Unicode 口径”，没有谈段落分隔。未关闭的 31 个工单里没有要改口径或在页面上说明口径的，被测版本之后 main 上的提交也没有改字数相关文件。这一条没有再做新的搜索（搜索次数用在了前几条），沿用第一位读者的检索。以上是按标题和正文做的文字检索，不是证明。 相关记录：#1988（issue，closed）Specifies the count on purpose: the sum of the Unicode scalar values of each block plus one for each boundary between two blocks, and it says "Spaces and the line feeds count" (Server profile storyos.statistics.unicode-16.0.0.v1).；#2000（pull_request，closed (merged 2026-11-29)）Implements chapterCharacterCount as scalar values plus one line feed between two blocks, with tests that fix this rule (for example two empty blocks give 1).；#271（issue，closed）The first ticket of the statistics: one explicit, versioned Unicode profile for the Chapter and manuscript counts; it does not discuss the paragraph separator.
- **等作者决定**：“本章 N 字”要不要继续把每个段落分隔算作 1 字？三个选项是保持现状并在页面上说明、不数段落分隔、只数文字和数字。浮层和段落菜单的字数是否用同一口径，请一并决定。

最短步骤：
1. 新建一部作品，点第一章的正文。
2. 输入第一段“今天下雪了，渡口很安静。”，按回车，再输入第二段“第二段开始，她没有回头。”。
3. 看正文下方右侧：两段合计 24 个字符（含标点），却显示“本章 25 字”。
4. 把光标移到文末，按一次回车新起一个空段，字数再加 1；按退格直到空段消失，字数减回去。
5. 对照：另建一章，只写一段不分段，显示的字数与字符数相等。

验收标准：
- 作者拍板口径之后，新作者不查任何文档，就能在写作页上说对“本章 N 字”数的是什么。
- 若拍板为“不数段落分隔”：两段各 12 个字符的章显示“本章 24 字”，新起空段、拆段并段都不改变字数。
- 若拍板为“保持现状”：写作页上有看得到的说明，交代段落分隔也算 1 字，作者能据此算出它与段落菜单字数的差别。
- 只有一段的章，显示的字数继续等于字符数（108 个字符显示“本章 108 字”）。
- 正文下方、段落菜单、“选中文字”浮层三处的字数用同一种口径，或各自标明自己数的是什么。

回归入口：尚无自动化回归；固定种子序列的失败分组里没有对应的一组，序列的检查项里也没有字数口径。建议的回归入口：新建作品，在第一章输入两段各 12 个字符的固定文字，断言正文下方的“本章 N 字”等于作者拍板后的口径应得的数；再加四个断言：文末新起空段后的字数、把两段并成一段后的字数、单段章的字数等于字符数、选中两段时“选中文字…

完整记录：[`findings/F-22.md`](findings/F-22.md)　交接草稿：[`handoff/H-10-small-frictions.md`](handoff/H-10-small-frictions.md)

<a id="f-23"></a>
## F-23 · 编辑器里的几处小摩擦

**级别** P3　**类别** UX　**可信度** 中　**出现** 16/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

本条合并了十类小现象，都出自合成作者会话。把握高的有三项。段首第一下退格只去掉首行缩进，没有提示。Ctrl+↑ 把段落上移并立即保存，也没有提示。在 Linux 测试浏览器里，“更多”菜单的“撤销”“重做”旁显示 ⌘Z、⇧⌘Z。其余有切章后不从章首显示、纯键盘往返按键多、“需要处理”点不开等。没有一类丢失已保存的正文文字，也没有一类阻塞写作。留下痕迹的有两种：4 个会话结束时各有一段正文没有首行缩进，1 个会话里两段次序被换掉并保存。

- **谁会遇到**：整理段落、删空段、拆段并段、切章回修的作者，以及只用键盘编辑的作者。出现过的 16 个会话覆盖 13 种研究指定的作者画像。
- **预期**：作者预期在段首或空段按一次退格就并段或删掉空段，Ctrl+↑ 只移动光标，菜单上写的按键就是起作用的按键，切章后从章首显示或回到上次的位置。
- **实际**：段首第一下退格只把这一段变成顶格并保存，没有提示，第二下才并段。空段第一下看不出变化。Ctrl+↑ 把这一段上移并保存，没有提示。Linux 上“更多”菜单显示 ⌘Z、⇧⌘Z，生效的是 Ctrl+Z。1 个会话有 2 次切章后显示新章的末尾或中部。一位键盘用户从写作助手输入框回到“接受”“拒绝”，对话一轮后按 11 次 Shift+Tab，三轮后 20 次。
- **证据口径**：32 个作者会话里有 16 个出现，共 26 条复核记录，不能换算成真实作者的频率。本条没有做独立复现，也没有第二位读者对本条的核对。旁证有两类：固定种子序列里段首退格 22 次观测都要按 2 下，R19、R03、R13 三份别的复现顺带看到 ⌘Z 显示。
- **限制**：全由合成作者在 Linux 无界面浏览器里完成，没有真人、真实键盘鼠标、输入法和苹果电脑。⌘Z 未在真实浏览器上确认。三击选偏、点中空段退格无效只在测试工具自动点击下出现，4 次三击异常都在多位合成作者同时运行的约 9 分钟里。未注入故障，“需要处理”由测试工具输入速度触发。合成作者读屏看不到缩进，真人会看到。键盘会话按键由任务书指定。
- **绕行办法**：段首或空段再按一次退格，想恢复缩进就马上按 Ctrl+Z。不要用 Ctrl+↑ 跳段首。非苹果电脑上按 Ctrl+Z 撤销。三击选偏时改用 Home 加 Shift+End。
- **可能原因**：段首退格先被“首行”处理接住，把段落改成顶格。Ctrl+↑、Ctrl+↓ 被绑定为段落上移、下移并立即保存。“更多”菜单的按键文案写死，没有按系统判断。“需要处理”只是状态行里的文字。（只读文档和源码得出，未运行验证，这四项机制把握高；三击、空段、切章、Tab 路径未做原因核对）
- **是否有意设计**：段首退格（ADR 0126）、Ctrl+↑（ADR 0125）是有记录的有意设计。非苹果电脑显示 ⌘Z 多半是缺陷。切章位置、键盘往返未找到记录。三击和点中空段可能是测试工具造成。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：结论不变，但改正了一处引用说明并补了两个引用。这一条是七八件小事合在一起，“工单里定下的做法”只对其中两件成立：（1）段首第一下退格只去掉首行缩进——#2365 的验收条目原话就是这样写的；（2）Ctrl+↑/↓ 移动段落——#2325 本身只写“菜单每一行与已有按键做同一件事”，没有写出 ⌘↑/⌘↓，写出这两个键的是它的 PR #2350（已补为引用，原说明里“#2325 写明 ⌘↑/⌘↓、其他系统用 Ctrl”不准确，已改）。“更多”菜单的 ⌘Z、⇧⌘Z 标注来自作者在 #2577 评论里定的样例（已核对评论原文），没有找到针对非苹果电脑标注的工单。切章后的显示位置、纯键盘往返、三击选段、删章后的 404、“需要处理”点不开，都没有找到工单。“需要处理”那一次的起因很可能是未关闭的 #2579 说的情形（PR #2618 未合并，已单列）；被测版本之后合并的 PR #2616（3280d9cfe，已确认在被测版本之后）减少了出现“需要处理”的情形，但没有让这几个字可以点开，本研究没有测。以上是按标题和正文做的文字检索，不是证明。 相关记录：#2365（issue，closed）Its acceptance criterion says "Backspace at the start of an indented paragraph makes it flush, and the next Backspace joins as today", so the two-press Backspace of item 1 of F-23 is the decided behaviour (ADR 0126).；#2325（issue，closed）Says that each row of the paragraph menu (上移, 下移) does the same edit as its existing key and names the move and retype keys of manuscript-tiptap-adapter.ts as present code. The issue body does not name ⌘↑ / ⌘↓ or Ctrl itself; PR #2350 does.；#2350（pull_request，closed (merged 2026-12-17 into ui-standards-1)）Its body gives the rows 上移 (⌘↑) and 下移 (⌘↓) and tests the keys ⌘↑ and ⌘↓ as paragraph moves, so the paragraph move at Ctrl+↑ (Mod-ArrowUp in the code) is the kept, decided behaviour.；#2577（issue，closed）A comment of 2026-12-23 records the decision of the author for the ⋯ menu with the rows 撤销 (⌘Z) and 重做 (⇧⌘Z); PR #2585 (merged 2026-12-23) delivered it. No text there gives the labels for a system that is not from Apple.；#2579（issue，open）Describes a stop of the editor after much input while a save waits, which is probably the stop of the one session of F-23 (354 characters in 5.9 s); it is about the stop, not about the words 需要处理 that a click does not open.；#2618（pull_request，open (not merged)）Closes #2579 when it merges (ADR 0159): fewer states stop the editor. It adds no click action to the status words. Not in main.；#2616（pull_request，closed (merged 2026-12-25, after the tested commit)）Merged as 3280d9cfe after the tested commit (ADR 0158): text that a tab cannot save goes to the recovery list and the page shows no 需要处理 in that case. The status words still have no click action; the study did not test it.
- **等作者决定**：段首退格只去缩进、Ctrl+↑ 直接移动段落，这两处有记录的设计是保持现状只补看得见的反馈，还是改掉默认行为？另外，切到另一章时正文从章首显示，还是回到上次在这一章的位置？

最短步骤：
1. 新建一部作品，在第一章写三段正文（默认首行空两格），把光标放到第三段开头，按一次退格，再按一次。
2. 在文末按回车得到一个空段，按一次退格，再按一次。
3. 点进中间的某一段，按一次 Ctrl+↑，然后查看这一段和原来在它上面那一段的次序。
4. 在非苹果电脑上点正文右上角的“更多”，看“撤销”“重做”旁边显示的按键，再按 Ctrl+Z 看撤销是否生效。
5. 在章节较长的作品里滚到一章的末尾或中部，再从目录点另一章。
6. 不用鼠标让写作助手改一段，从输入框按 Shift+Tab 回到“接受”“拒绝”并数次数，再对话一两轮后重数。

验收标准：
- Windows 或 Linux 浏览器里，“更多”菜单的撤销、重做按键与生效的按键一致，苹果电脑仍显示 ⌘Z。
- 在段首按一次退格后，作者能从屏幕上知道这一下做了什么，并能一步改回；空段里每一下退格都有看得见的变化。
- 按 Ctrl+↑、Ctrl+↓ 后，作者能从屏幕看出做了什么；移动了段落时，按一次 Ctrl+Z 能撤回移动。
- 从目录打开另一章时，正文按产品定下的一种规则显示，不沿用上一章的滚动位置。
- 只用键盘在正文、目录、写作助手和“接受”“拒绝”之间往返，按键次数不随对话变长而增加，操作后焦点位置固定可见。

回归入口：没有失败的固定种子序列对应本条。已有三组通过的序列可以当守护用：回车拆段后撤销、段落次序不变——序列 219–230；三击选段后打字、粘贴、退格——序列 213–218；段首退格要按两下——序列 8、9、11、12、15、19、20、23、25、26、28、29、30、59 里的观测。在研究目录下执行，实例需在运行。按…

完整记录：[`findings/F-23.md`](findings/F-23.md)　交接草稿：[`handoff/H-05-paste-and-select-all.md`](handoff/H-05-paste-and-select-all.md)

<a id="f-24"></a>
## F-24 · 被停止的请求：提示在刷新后消失，原对话有时不能继续

**级别** P3　**类别** UX　**可信度** 中　**出现** 1/32 个作者会话　**独立复现** 部分复现（R14）　**研究问题** 1

作者点“停止”后，助手栏会显示“任务已取消。”。刷新页面或从“历史对话”重新打开后，这句话就没有了，作者看不出这条消息是自己停的还是助手没有回复。在助手输出途中停止过的对话里再发消息，观察到 1 次被拒（由测试脚本操作，没有独立复现），提示只说“上一条请求还没有结果，请开始新对话。”，没有说原因，也没有提那条消息下面的“重新生成”。正文没有丢字，“停止”立即生效，被停止的消息下的“重新生成”正常，所以这是两处局部的不清楚，不阻塞写作。

- **谁会遇到**：仅 1 位低耐心作者：让助手把一幕写进正文，等 106 秒后点“停止”并刷新，第二天回来找昨天的讨论。“再发消息被拒”没有出现在作者会话里。
- **预期**：停止后，这条消息在刷新前后和隔天重开时显示一致，都看得出是自己停的。再发消息时，要么能接着说，要么提示说明原因并给出照做能成功的下一步。
- **实际**：点“停止”后显示“任务已取消。”，刷新或第二天从“历史对话”打开后这句话没有了，只剩“重新生成”，有的还有“用时…”一行。被停止的消息下的“重新生成”2 次里 2 次正常完成。在这段对话里再发消息，2 次结果不同：进行到 70 秒、已“搜索了 2 次”时停止的那次被拒，显示“上一条请求还没有结果，请开始新对话。”；一次模型调用都没发出就停止的那次被正常受理。
- **证据口径**：提示消失：32 个作者会话里 1 个出现，独立复现 R14 是 2 次里 2 次，第二位读者逐条对上了原始记录，这一半完整复现，整份复现记录的结论是“部分复现”。原对话被拒：只有对照实验搭建中的 1 次，另有 1 次相反的观察，没有独立复现。
- **限制**：本条没有观察来自注入故障，也不依赖测试工具的输入方式。“原对话被拒”只有 1 次，来自测试脚本操作的作废作品，当时同一实例上有别的实验并行，被拒与否取决于停止时机。作者会话等 106 秒才停止，会话复核者判断是多位合成作者同时请求造成排队，提示消失不取决于排队。全部用无头浏览器，“第二天”是关掉浏览器再打开模拟的，模拟作者不代表真实作者。
- **绕行办法**：提示消失时，记住这条是自己停的，需要结果就点那条消息下的“重新生成”（实测 2 次里 2 次正常）。原对话被拒时，在新对话里再问（实测 1 次得到回复），前情要重讲。
- **可能原因**：“任务已取消。”是只在页面内存里的临时状态，服务端不保存，刷新后助手栏只按服务端的任务数据来画。模型服务没有可用的取消接口，输出途中被停止的调用结果一直“未知”，下一条请求在发给模型前被拒。（只读产品文档和源码得出，未运行验证；两个机制把握高，那次确是输出途中停止把握中）
- **是否有意设计**：提示消失：有意写成临时状态，但没找到记录规定刷新后该显示什么。原对话被拒：ADR 0057 承认的限制，核对文件写提示语经产品负责人批准；提示没提“重新生成”这一点没有记录。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：结论不变，但改正了 #1425 的说明并补上 #1986。两部分情况不同。（一）被停止后在原对话再发消息被拒、显示“上一条请求还没有结果，请开始新对话。”，是已关闭的 #1132 里作者批准的行为，#2069 在 2026-12-11 明确保留了这条拒绝。（二）“任务已取消。”刷新后不在：#1425 的交付说明里其实记过一句观察——被取消且没有结果的请求刷新后当时显示“结果尚未生成。”；#1986 后来把这句话整个去掉了，所以现在刷新后什么也不写。这只是记录在案的观察和一次删句，没有找到专门规定“被停止的请求刷新后应显示什么”的工单，也没有找到让提示语提到“重新生成”的工单；测试版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#1132（issue，closed）Confirmed. It decides the second half on purpose: a request in a Conversation whose latest Attempt has an unknown outcome is refused with expiry_rebuild_unknown_create, and the panel shows the author-approved sentence 上一条请求还没有结果，请开始新对话。；#2069（issue，closed）Confirmed. The coordinator decision of 2026-12-11 narrowed the refusal for a Run that a successor completed, and it states: "The refusal expiry_rebuild_unknown_create for an unknown create with no successor stays." That is the case of a request stopped in the middle of the model output.；#1425（issue，closed）Corrected by the checker. The body does not name the sentence; the Resolution comment does: after the cancellation the status is 任务已取消。 The same Resolution records as an observation, with no decision, that a cancelled Run with no Decision showed 结果尚未生成。 after a reload. So the project knew in November that the cancel sentence does not stay after a reload.；#1986（issue，closed）Added by the checker. Closed as completed on 2026-11-30. It removed the sentence 结果尚未生成。 from the panel. After this change a cancelled Run with no result shows no sentence after a reload, which is the first half of the finding. The ticket does not speak about a cancelled Run.；#2422（issue，open）Open, related only: which record owns a stop or a guidance when the author changes the Conversation. Its out-of-scope line excludes a change of the sentences. It does not cover the lost notice.
- **等作者决定**：刷新或隔天回来后，被停止的消息下要不要一直留一句“这条是你停止的”说明？拒绝提示要不要改成说明原因并给出下一步（“重新生成”此时能否用没有测），还是维持为已知限制？

最短步骤：
1. 新建一部作品，在第一章粘贴约 300 字正文，再请写作助手把第一章整章重写并扩写到两千字左右、直接改到正文里。
2. 约 10 秒后点助手输入框右下角的“停止”，助手栏显示“任务已取消。”和“重新生成”图标。
3. 刷新页面：“任务已取消。”不见了，只剩“用时 10 秒 · 搜索了 2 次”和“重新生成”。
4. 点“重新生成”：它正常开始，出现“2/2”版本切换，那一次 152 秒后给出 5 处修改建议，正文字数不变。
5. （这一步和下一步只由测试脚本做过 1 次，没有独立复现）另起一部作品，请求进行到约 70 秒时点“停止”。
6. 回到这段对话再发一条消息。那一次显示“上一条请求还没有结果，请开始新对话。”，照做不保证得到同样结果。

验收标准：
- 点“停止”后，消息下有一句话说明是作者自己停的；刷新后、关掉浏览器再从“历史对话”打开后这句话仍在，三处一致。
- 被停止的请求不改动正文；它下面的“重新生成”刷新后仍可用，能得到结果并出现版本切换，作者确认前正文不变。
- 在被停止过的对话里再发消息：要么得到接着对话的回复，要么看到说明原因和下一步的提示，照做一次就能成功。
- 被拒的消息下如果仍显示“重新生成”，点它要么成功，要么给出同样清楚的说明，不出现点了没有用的按钮。
- 没发出模型调用就停止和助手输出途中停止，之后的行为一致；不一致时，停止当时就让作者知道对话还能不能接着说。

回归入口：尚无自动化回归；固定种子序列的操作里没有“停止请求”这一类，真实模型的序列（127–146）也都没有跑。建议的回归入口：（1）照独立复现的最短步骤做成一条真实模型序列——发一条重请求，10 秒时点“停止”，读助手栏，刷新，再读助手栏，核对说明文字还在，再点“重新生成”核对能完成；原始流程见 sessions/R14/p…

完整记录：[`findings/F-24.md`](findings/F-24.md)　交接草稿：[`handoff/H-06-assistant-panel-on-return.md`](handoff/H-06-assistant-panel-on-return.md)

<a id="f-25"></a>
## F-25 · 写作助手面板里的几处小摩擦

**级别** P3　**类别** UX　**可信度** 中　**出现** 10/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 1

写作助手面板里有几处局部摩擦，如消息框空着时没有“发送”、作者没点技能回复却显示用了技能。没有一项让已保存的正文丢失或被改，也没有一项阻塞任务。另有文学作者请助手改一段时连续三次没有出现待确认的修改，根因未查明，第一次里助手自己加载了技能，与本条是否有关不能下结论。要紧的是两项碰到信任：拒绝候选文字后，对话里仍留着“待你确认的修改”这句话，没有已拒绝的标记。同一问题有一次只依据第一章作答而不说明范围。这两项各只有 1 个会话 1 次。

- **谁会遇到**：8 种画像的模拟作者，在写作助手面板里发消息或选中正文让助手改的时候。打字前看不到“发送”和“技能”没有解释主要出自首次使用 AI 的作者。
- **预期**：按作者写下的预期：一直有看得懂的“发送”，回复里的用语就地有解释，回复每一行都能读全，拒绝后对话里看得出已拒绝，助手说明只看了哪一章。
- **实际**：空消息框里只有“豆包 Seed 2.1 Pro 中”，打字后才有“发送”。“用了技能：…”没有解释，没点技能时也出现。3 个会话的 6 张截图里，顶部固定的提问压住一行回复。2 个会话的长回复完成后面板停在末尾。回复旁的时间常早于回复出现的时刻。拒绝后，对话里的修改卡片和“待你确认的修改”那句话刷新后仍不变。有一次问怎么跨卷移动一章，助手按写作站常见做法猜。
- **证据口径**：32 个作者会话里 10 个出现，共 16 条复核记录，每个小项 1–4 个会话，技能、产品操作、章节范围三项是单次模型输出。没有独立复现，所以没有复现会话编号和“几次里几次”，也没有第二位读者对复现的核对。空消息框没有“发送”有 26 张截图为证。把握为中。
- **限制**：没有注入故障，记录里也没有哪项依赖测试工具的输入方式，但输入法下“发送”何时出现没测，真人按键的表现是推断。“同一句出现两次”只在测试工具读的页面文字里。模拟作者等回复完才看屏幕，9 个会话没滚动，“压住一行”“停在末尾”真人是否遇到没测。最长一次时间差被多位合成作者同时请求放大，其余用时也受机器负载影响。模拟作者的“看不懂”不代表真人。
- **绕行办法**：打字后“发送”就出现，回车也能发出。拒绝是否生效看正文区：候选块消失，本章字数不变。要助手对照多章就明说“检查全稿”。助手对网站操作的猜测不要照做。用语和时间标签没找到看懂的办法。
- **可能原因**：没有专门针对本条的核对。从相邻核对借来三条线索：技能可以在作者没有点选时进入一次请求，助手的上下文来源里没有产品界面或功能的说明，默认只给助手当前章的正文、别的章要它自己去读。其余小项原因不明。（只读得出，未运行验证，不是针对本条的核对，把握低到中）
- **是否有意设计**：多数未核对到记录。顶部固定提问和空消息框不显示“发送”看外观像有意设计。不修改助手的回答是有记录的决定（ADR 0111、ADR 0142），卡片不显示已拒绝很可能是疏漏，把握低。
- **产品仓库里是否已知**：产品仓库里已按有意设计决定过。核对结果：所列工单和 PR 都存在，状态、标题和内容与说明相符，结论不变；补上 #1986。这几处小摩擦多数是已关闭工单里定下的做法：空消息框不显示“发送”（#2318）；顶部固定提问、步骤折成“做了 N 步”（#2320）；时间从发出消息起算（PR #2339）；助手可以自己加载技能（#1533），回复后只写一行“用了技能：…”且不带理由（#1986 的原话是“with no reason”）；长回复停在末尾（#2523、#1985）。没有找到工单的是：固定的提问压住半行回复（这与 #2320 的验收条件“不遮住回复第一行”不符）、“做了 N 步”没有解释、拒绝后对话里的修改卡片没有已拒绝标记、助手不了解本产品的操作、回答不说明看了哪几章；测试版本之后没有相关修复。这是按标题、正文和少量评论做的检索，不是证明。 相关记录：#2318（issue，closed）Confirmed. Its first criterion: "The button does not show when the author cannot send." The model button is in the same row and moves in 160 ms when the send button shows. It decides sub-item 1 on purpose.；#2320（issue，closed）Confirmed. It decides the question at the top (at most 3 lines), the folded line 做了 N 步, and the time below an answer. Its criterion says that the pinned question "does not hide the first line of the answer", so the half-covered answer line that the study saw is against that criterion; no ticket reports it.；#2339（pull_request，closed）Confirmed (merged on 2026-12-17). The body says that the time is sentAt of the exchange: the clock of the page at a send, or created_at of the row in an opened Conversation. This explains why N 分钟前 is earlier than the moment the answer appeared.；#1533（issue，closed）Confirmed with one correction. It decides that the Run read names each Skill that the Agent loaded by itself (provenance agent_selected) and that the panel names the Skills after the turn as plain text with no control. Its first form of the line (with the reason of the Agent) was replaced by #1986.；#1986（issue，closed）Added by the checker. It decides the present line: the panel names the Skills of a turn in one line, 用了技能：a、b, "with no reason", for a loaded and for a selected Skill. So the line with no explanation is a decision (ADR 0108).；#2523（issue，closed）Confirmed. The coordinator decision: the follow is on only while the view is at its end, and then the view goes to the end with each content change. This is why a long finished answer shows its last part.；#1985（issue，closed）Confirmed. Earlier decision of the same rule: when a result arrives and the panel was at its bottom, the panel shows the result.
- **等作者决定**：助手没被点名就自己选用技能，是要事先让作者知道并能看懂（或能关掉），还是改成只有作者点了才用？另有三处也等你定保留还是改：空消息框不显示“发送”、顶部固定提问、时间的起点。

最短步骤：
1. 新建作品，在第一章写两段正文。先看右侧“写作助手”的空消息框里有没有“发送”，再输入一句求助并点“发送”。
2. 回复完成后不滚动面板，看顶部提问下面那一行、回复第一句、末尾“用了技能”和时间。再发一条消息，再看一次。
3. 选中一段正文，在工具条的输入框里写要求后回车，不点任何技能，看回复里有没有“用了技能：局部去机器腔”。
4. 让助手试写下一段，候选文字出现后点“拒绝”，看对话里那张修改卡片有没有已拒绝的标记，刷新后再看一次。
5. 在分了卷的长篇里问助手“在这个网站里要怎么把一章移到另一卷？”，看它给的是不是本产品里的入口。
6. 在有两章的作品里改掉第一章一处设定，点“新对话”，问一句不点明章节的设定问题，看回答说没说看了哪几章。

验收标准：
- 消息框空着时，作者不打字也能看出消息从哪里发出。模型名按钮悬停或点开后有一句看得懂的说明，包括“中”指什么。
- “用了技能：…”“做了 N 步”就地有说明。助手自己用技能时，按作者拍板，回复写明是它自选的，或不再自动套用。
- 1440×900 窗口里，回复完成后气泡下面没有只露出一部分的回复，不滚动就能看到回复第一行或回到开头的入口。
- 拒绝候选文字后，对话里的修改卡片显示已拒绝，刷新后不变。回复旁的时间读得出指哪一刻，刷新前后一致。
- 问产品操作时，助手给出本产品里真实存在的入口，或明说没有这个功能。回答设定问题时，作者能看出它依据了哪几章。

回归入口：尚无自动化回归。固定种子序列的检查项只核对正文与保存（可见正文与预期是否一致、是否串章、重开后是否少字等），不检查写作助手面板的显示；真实模型序列（127–146 号）没有跑。建议的回归入口：（1）显示类小项不依赖模型输出，可做成固定断言：空消息框的可见按钮、固定气泡与下一行回复的位置关系、同一条提问在页面文字结构里的…

完整记录：[`findings/F-25.md`](findings/F-25.md)　交接草稿：[`handoff/H-10-small-frictions.md`](handoff/H-10-small-frictions.md)

<a id="f-26"></a>
## F-26 · 目录和章节管理里的几处小摩擦

**级别** P3　**类别** UX　**可信度** 中　**出现** 10/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 1、3

这一条合并了十项目录和章节管理里的小摩擦。点“重命名”后旧名没有选中。章名留空按回车、点正文上方的章标题，页面文字都没有变化。章菜单里调整位置的只有“上移”“下移”，一次移一格。重开后停在章首。手打的段首空格与首行缩进叠加。导出后、新建空章时、删章后，记录里没有提示。换书要点两下。十项都没有造成正文丢失或写错位置，作者都当场绕过并完成了动作。单项代价都很小，最大的一次是把一章在卷内来回各移 9 格，用了 36 次点击，这是任务造成的。

- **谁会遇到**：大纲型、文学、言情、长篇中后期、设定密集型、谨慎、多作品这几类合成作者，在改章名、移动章节、删章、换书、导出或离开后回来续写时。
- **预期**：点“重命名”后直接打字就替换旧名。一次就把章放到目标位置，或菜单可以连续点。回来后落在上次写到的位置，或有标记。导出后、删章后屏幕上有说明。
- **实际**：两位作者点“重命名”后直接打字，自述新名接在旧名后面，清空重填后章名正确。章名留空按回车、单击正文上方的章标题，页面文字都没有变化。章菜单里调整位置的只有“上移”“下移”，每点一次移一格并关闭菜单。两次重开都显示最后编辑那一章的章首。手打两个全角空格的段落，首行从第五个字开始。导出后约 0.2 秒的截图、新建的空章、删章后的屏幕上都没有提示。换书每次点两下。
- **证据口径**：32 个作者会话里有 10 个出现，共 14 条候选问题。每一项只在 1–2 个会话里出现，只说明出现过，不是发生率。没有做针对本条的独立复现，也没有第二位读者的核对。一个针对别的发现的复现会话顺带记录到 4 次点重命名后直接打字，4 次都接在旧名后面。
- **限制**：全部来自合成作者，都不需要注入故障，没有迹象与多位合成作者同时使用有关。“新名接在旧名后面”和段首全角空格都是测试工具逐字插入，没用真实按键或输入法重做。章名留空、空章占位、导出后三项“没有提示”受无头浏览器和记录方式影响，未在真实浏览器里验证。两次重开都换了全新浏览器环境，同一浏览器没有测。拖动没有测。移 18 格和换书次数由任务决定。
- **绕行办法**：点“重命名”后先按 Ctrl+A 再打字。章名先填一个再改。移动章节反复点“上移”“下移”。重开后点进正文按 Ctrl+End 到章末。段首不手打空格。删章后按一次 Ctrl+Z。
- **可能原因**：目录菜单里调整位置的只有上移、下移，两者只改次序。首行缩进记在段落上，手打的全角空格是正文里的普通字符。重开时滚动到哪里没有查。重命名不选中旧名、章标题不可点击改名、导出后没有提示、换书两步，这四处没有查原因。（只读产品文档和源码得出，没有在运行中的产品上验证；前两处把握高）
- **是否有意设计**：设计意图核对没有把哪一项判为缺陷，多数项没有涉及。有记录的是目录菜单各项（界面规范）、首行缩进记在段落上（ADR 0126）、删章靠撤销找回（ADR 0155、ADR 0030）。
- **产品仓库里是否已知**：只找到相关但不同的记录。核对结果：同意“仅有相关工单”。7 条引用都存在，状态、标题和所述内容都对得上（两处措辞已收紧）。这十处小摩擦（重命名不预先选中旧名、章名留空按回车没有提示、点正文上方的章标题不能改名、一次只移一格、重开后不回到上次写到的位置、手打的全角空格与首行缩进叠加等）没有找到对应的工单，测试版本之后的提交也没有涉及。同一块地方的已关闭工单只定了相邻的事：第一章的“上移”变灰（#2354）、章名必填且新章打开后光标在章首（#1991）、段落首行“空两格/顶格”（#2365）、空章不放提示文字（#2314 的范围外）；开着的 #2596 讲的是目录操作的撤销显示得慢，不是这里的现象。导出后的提示、换书两步、删章后的提示没有用各自的词单独检索。这是按标题和正文做的检索，不是证明。 相关记录：#2322（issue，closed）Checked: gave the Chapter and Volume menus the common menu style of the UI standards; neither the body nor the Resolution discusses one step for each move, a drag, or a rename field with the old name selected.；#2354（issue，closed）Checked: states that the tree menu shows a disabled 上移 for the first Chapter (the general rule: a row with no effect stays and is disabled), and gives one rule for the focus at the open of a Chapter; it says nothing about a return to the last writing place.；#1991（issue，closed）Checked: decides that a title stays necessary (the database rule) and that a new Chapter opens with the caret at its start; it gives no sentence for an Enter with an empty title.；#2365（issue，closed）Checked: the first line 首行空两格 or 顶格 of a paragraph is designed (Backspace and Tab at the start change it); the body has no rule for full-width spaces that the author types before an indented first line.；#2594（issue，closed）Checked: closed 2026-12-24, before the tested commit: the heading above the manuscript follows a rename; a rename by a click on that heading is not discussed.；#2314（issue，closed）Checked: its out-of-scope list has "A hint in an empty Chapter", which is the empty new Chapter with no placeholder text.；#2596（issue，open）Checked: same area, different behaviour: the undo of a rename, move, create, or delete of the tree shows only when the Server answers; it is not about a notice after the delete of a Chapter.
- **等作者决定**：这十项里哪几项要改、哪几项保持现状？请至少定三处：点“重命名”后是否预先选中旧名，重开作品是否回到上次写到的位置，卷内是否提供比逐格移动更快的方式。

最短步骤：
1. 新建一部作品（自带“第一卷”“第一章”）。下面各步来自不同的作者会话，各做过 1 次，没有连成一遍做过。
2. 点“章菜单”→“重命名”后不做别的，直接打新章名：新名接在旧名后面（测试里是逐字直接插入）。
3. 在正文段首自己打两个全角空格再写一段：这一段首行缩进约四个字宽。
4. 同一卷有三章时，对最后一章点“章菜单”→“上移”：它上移一位，菜单关闭，再移要重新打开菜单。
5. 作品有两章时，对第二章点“章菜单”→“删除章节”，再点“确认删除此章节？”：章消失，屏幕上没有提示。
6. 把一章写到需要滚动，关掉浏览器（测试里是换成全新的浏览器环境），从首页点进作品：显示这一章的章首。

验收标准：
- 以下各条只在作者决定改对应那一项后适用。点“重命名”后直接打字，回车后章名只有新打的字。
- 重命名一项用真实键盘和中文输入法各验证一次；想在旧名后面补字仍然做得到。
- 在同一卷有十章的作品里，把最后一章移到第一位，操作次数不随跨过的章数增加，或菜单可连续点；各章正文逐字不变。
- 在同一浏览器里重新打开作品，屏幕直接显示上次写到的位置，或者有一个一步到达的入口。
- 删章后不打开菜单就能看到可撤销的提示，导出完成后页面说明已导出和文件名；两处都在有界面的真实浏览器里确认。

回归入口：尚无自动化回归。固定种子序列里有改章名、删章、新建章这几种操作（152 个序列文件里分别出现 22、28、60 次），但只核对结果是否正确：改章名的脚本先按 Ctrl+A 再输入，测不到“旧名没有选中”；新建章的脚本总是填了章名；没有卷内移动和导出的操作，重开类操作不检查屏幕停在哪里。建议的回归入口：在 harness…

完整记录：[`findings/F-26.md`](findings/F-26.md)　交接草稿：[`handoff/H-10-small-frictions.md`](handoff/H-10-small-frictions.md)

<a id="rh-01"></a>
## RH-01 · 假设：看不到“已保存”的依据会让作者在离开前不放心，并因此多做一步自保动作

**级别** —　**类别** RESEARCH-HYPOTHESIS　**可信度** 低　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

- **谁会遇到**：首次使用的作者；习惯了文档软件里“已保存”字样或保存快捷键的作者。
- **预期**：如果假设成立：多数人说不出依据，一部分人会做自保动作（复制、等待、按保存快捷键）。
- **实际**：未验证。模拟结果只说明屏幕上确实没有可用的依据。
- **绕行办法**：不适用。
- **可能原因**：产品有意不显示“已保存”。（设计意图已核对（界面规范）；对真人的影响未验证。）
- **限制**：模拟作者不能代表真人的信任感、留存或付费意愿。
- **等作者决定**：是否安排一次真人首次使用观察来验证这一条，再决定要不要显示保存状态？

步骤：
1. 让 5 位以上真人作者写 300 字后自行离开，不给任何提示。
2. 离开前后问：你确定刚才写的已经保存了吗？依据是什么？
3. 记录是否有人去按保存快捷键、复制全文、或停留等待。

验收标准：
- 有一份 5 位以上真人作者的观察记录，能回答“没有已保存字样是否让人不放心”。

回归入口：不适用。

完整记录：[`findings/RH-01.md`](findings/RH-01.md)

<a id="rh-02"></a>
## RH-02 · 假设：对话里说定的事要过半小时才进入记忆，真人作者在这段时间里开新对话会觉得“助手忘了”

**级别** —　**类别** RESEARCH-HYPOTHESIS　**可信度** 中　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 2

- **谁会遇到**：长篇连载作者、与助手讨论设定后立刻换话题或开新对话的作者。
- **预期**：如果假设成立：5 分钟内的新对话不知道这项设定，第二天知道。
- **实际**：模拟结果与此一致，但“5 分钟内就开新对话”是否是真人的常见做法未知。
- **绕行办法**：说定之后明确加一句“请记住这一条”，助手会当场写入记忆。
- **可能原因**：对话里的决定在对话安静 30 分钟后才由后台整理进记忆。（只读设计记录和源码得出；对照实验的结果与之相符。）
- **限制**：对照实验每个条件 3 次，单人标注；后台整理是用缩短的等待时间触发的。

步骤：
1. 真人作者与助手讨论并说定一项设定。
2. 5 分钟内开新对话，问一个依赖该设定的问题；第二天再问一次。
3. 比较两次回答。

验收标准：
- 真人作者的使用记录里，统计“说定后多久开新对话”的分布。

回归入口：尚无自动化回归；对照脚本见 evidence/controls/tools/。

完整记录：[`findings/RH-02.md`](findings/RH-02.md)

<a id="rh-03"></a>
## RH-03 · 假设：十万字的作品在真实的连续多日使用下，编辑和保存的可靠性与本次短时测试一致

**级别** —　**类别** RESEARCH-HYPOTHESIS　**可信度** 中　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

- **谁会遇到**：写长篇并打算长期使用的作者。
- **预期**：如果假设成立：没有非作者操作造成的文字变化。
- **实际**：短时测试里没有发现保存后的文字自行丢失或跨章串写；已发现的丢失都与特定操作有关（撤销、两个页面同开一章、保存失败、连续打字后立即离开）。
- **绕行办法**：定期“导出稿件”留底。
- **可能原因**：不适用。（不适用。）
- **限制**：没有连续多日的运行；没有真实输入法；没有多设备；预置作品是脚本生成的合成文字。

步骤：
1. 真人作者在十万字作品上连续使用一周：日常续写、跨章修改、整章调整顺序、导出。
2. 每天对比导出的全文与前一天，核对有无意外变化。

验收标准：
- 一位真人作者在十万字作品上连续使用一周的逐日导出对比记录。

回归入口：固定种子序列全量复跑：node harness/seq/runner.mjs --all（见 regression/README.md）。

完整记录：[`findings/RH-03.md`](findings/RH-03.md)

<a id="tl-01"></a>
## TL-01 · 测试没有用真实的中文输入法，逐字输入的速度和方式与真人不同

**级别** —　**类别** TEST-LIMITATION　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

- **谁会遇到**：所有用中文输入法写作的作者；受影响最大的结论是：跨段选中后直接输入、光标不在正文时打字、快速输入时停止接收输入、连续打字后离开丢末尾文字、两个页面同开一章时旧页面保留几个字。
- **预期**：实验的输入与真人用系统输入法（微软拼音、搜狗、苹果拼音、手机键盘）的输入等价。
- **实际**：不等价。已知的差别：速度（工具每秒 22–125 字，真人每秒 1–3 字）、事件（没有按键和组字事件）、上屏单位（工具逐字，真人按词）。凡结论依赖这些差别的发现，都在各自记录的“限制与不确定”里写明，并标了只在工具输入方式下出现的部分。 另一个盲区是粘贴：工具只放纯文字，带格式的剪贴板内容没有被任何作者会话覆盖。
- **绕行办法**：用带真实系统输入法的有界面浏览器，由真人把下列五项各做一遍：跨段选中后以前引号开头输入；焦点在按钮上时用输入法打字；每秒 2–4 字连续打一分钟后立刻换设备打开；两个窗口同开一章；重开后按撤销键。
- **可能原因**：云端容器里没有系统输入法，自动化工具的文字输入走的是直接插入。（已核实（事件记录）。）
- **限制**：ime 命令的结果也不能等同于真实输入法；本研究没有任何一次真实输入法下的观察。

步骤：
1. 作者会话用工具的 type 命令输入正文：每个字直接插入页面，没有按键事件，没有输入法的组字过程；最初每字 8 毫秒，后改为 45 毫秒。
2. 第二轮为此新增 ime 命令：通过调试接口模拟“拼音组字再整词上屏”，并用它重做了五项复现（跨段替换、光标不在正文、保存滞后、两个页面、撤销）。
3. ime 命令仍是简化的：拼音字母与实际文字无关；中文标点被当成“不经组字直接上屏”；它绕过了浏览器“焦点在按钮上时停用输入法”这一关。
4. 工具的粘贴命令只往剪贴板放纯文字，再发真实的粘贴按键；所以 32 个作者会话和 152 条固定种子序列都没有测到“带格式的粘贴”。从 Word、网页复制多段文字贴不进去的问题（F-28）是第二轮复现时顺带发现的。

验收标准：
- 上述五项在至少一种 Windows 输入法和一种 macOS 输入法下各有一份真人操作记录。
- 每条受影响的发现按真人记录更新结论和级别。

回归入口：不适用；工具自检见 protocol/PROTOCOL.md 第 9 节。

完整记录：[`findings/TL-01.md`](findings/TL-01.md)

<a id="tl-02"></a>
## TL-02 · 多位合成作者同时共用一个实例，放大了保存冲突和助手排队

**级别** —　**类别** TEST-LIMITATION　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

- **谁会遇到**：所有作者会话里出现的保存请求 503、发消息被拒、助手等待时间。
- **预期**：实验环境的并发与真实使用一致。
- **实际**：并发远高于一位作者的真实使用。因此：保存请求 503 的次数、发消息被拒的次数、助手等待的秒数都不能当作真实使用的发生率；它们说明的是“发生时界面如何表现”。
- **绕行办法**：单人、低负载下的数字以第二轮复现为准（发消息 19 次自然尝试 0 次被拒；轻请求 22–32 秒完成）。
- **可能原因**：研究需要在限定时间内完成 32 个作者实例，只能并行。（已核实（负载记录）。）
- **限制**：没有做过“只有一位作者、连续数小时”的长时间单人运行。

步骤：
1. 第一轮最多同时有十几位合成作者在同一实例上写作和使用助手。
2. 北京时间 21:33 之前只有 1 个助手处理进程，多位作者的请求排队。
3. 线上的个人实例只有一位作者。

验收标准：
- 在只有一位作者的实例上连续写作数小时，统计保存失败和发消息被拒的次数。

回归入口：不适用。

完整记录：[`findings/TL-02.md`](findings/TL-02.md)

<a id="tl-03"></a>
## TL-03 · “第二天回来”是用全新浏览器环境和压缩的时间模拟的

**级别** —　**类别** TEST-LIMITATION　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 1

- **谁会遇到**：研究问题 1 里“第二天接着写”的结论；助手面板空白、撤销跨会话、记忆在后台整理这几条发现。
- **预期**：重开与隔夜的条件与真人一致。
- **实际**：全新环境比真人的重开更“干净”：停在章首而不是上次位置、助手面板空白这两条在真人浏览器里可能更轻；相反，真正隔夜后的记忆整理、登录过期、长时间未操作后的保存行为没有被测到。
- **绕行办法**：由真人在自己的浏览器里隔一夜回来，记录：助手面板显示什么、光标停在哪里、撤销键的行为、助手是否记得昨天说定的事。
- **可能原因**：云端执行的时间和环境限制。（已核实。）
- **限制**：见实际。

步骤：
1. 作者会话里的“关掉重开”是关闭浏览器环境后新开一个，本机存储是空的，登录状态由工具重新放入。
2. 真人的浏览器通常保留本机存储，还会“恢复上次的标签页”。
3. 后台记忆在对话安静 30 分钟、章节安静 60 分钟后整理；对照实验把这两个时间缩短到几分钟来触发。

验收标准：
- 至少一位真人作者隔一夜回来的完整记录。

回归入口：不适用。

完整记录：[`findings/TL-03.md`](findings/TL-03.md)

<a id="tl-04"></a>
## TL-04 · 模拟作者“看”页面的方式与真人不同，高估了功能的可发现性

**级别** —　**类别** TEST-LIMITATION　**可信度** 中　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 1

- **谁会遇到**：只有图标的按钮（历史对话）、悬停才出现的说明、浅色小字的状态与提示。
- **预期**：模拟作者与真人在同样的信息下判断。
- **实际**：模拟作者“都找到了”的入口，真人未必找得到；模拟作者报告“看不到”“被遮住”的地方，也需要逐条看截图核对。所以可发现性类的发现，级别只是下限。
- **绕行办法**：可发现性问题用真人的首次使用测试来度量（不给提示，记录是否找到、用了多久）。
- **可能原因**：模拟作者的感知通道。（已核实（方法）。）
- **限制**：没有做任何真人测试。

步骤：
1. 只有图标的按钮在无障碍结构里带名称（例如“历史对话”），模拟作者直接读到。
2. 真人只看到一个时钟图标，名称要悬停才出现。
3. 同理，模拟作者不会“没注意到”屏幕角落的一行浅灰小字，也不会因为页面滚动而看不到。

验收标准：
- 3–5 位真人首次使用者完成“重开后找回上次的讨论”“判断是否已保存”两项任务的记录。

回归入口：不适用。

完整记录：[`findings/TL-04.md`](findings/TL-04.md)

<a id="tl-05"></a>
## TL-05 · 无头浏览器里每个页面始终“可见且有焦点”，后台标签页的情形做不出来

**级别** —　**类别** TEST-LIMITATION　**可信度** 高　**出现** 0/32 个作者会话　**独立复现** 未做独立复现　**研究问题** 3

- **谁会遇到**：同一章开在两个页面的发现；切回标签页后光标丢失；助手长时间无结果的一次观察。
- **预期**：能做出真人的“切到别的标签页再切回来”。
- **实际**：只能做出“两个窗口同时可见”（真实）和“模拟的切回事件”（近似）。真人在同一窗口里切换标签页时，页面多半会自己更新；这一点以模拟结果为依据，没有真实标签页切换的观察。
- **绕行办法**：由真人在普通浏览器里做一次：两个标签页同开一章，在一个里写一句，切到另一个接着写，看两句是否都在。
- **可能原因**：自动化浏览器的页面生命周期与真人浏览器不同。（已核实（自检）。）
- **限制**：见实际。

步骤：
1. 产品只在页面从隐藏变为可见时自己检查服务器上有没有更新的版本。
2. 无头浏览器里页面从不“隐藏”，所以这个检查从不触发。
3. 第二轮用模拟的可见性事件（R18）和两个真实窗口（R20）各做了一次核对。

验收标准：
- 真人在普通浏览器里的两个标签页、两个窗口、两台设备各一份记录。

回归入口：不适用。

完整记录：[`findings/TL-05.md`](findings/TL-05.md)
