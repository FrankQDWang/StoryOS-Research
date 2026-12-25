# 设计意图与原因核对：粘贴与全选

核对方式：只读查看 `/home/user/StoryOS`（提交 `b0cbd8b`）的文档、源码和已安装的依赖源码，没有运行构建、测试或 git 写操作。下面的“最可能原因”都是**读代码得出的**，没有在运行中的产品上再验证；“把握”一栏按这个前提标注。能和黑盒证据（`sessions/R22/repro.json`、`sessions/R22/events.jsonl`）互相印证的地方单独写明。

术语一行解释：
- **全选选区（AllSelection）**：编辑器库 ProseMirror 里“整篇文档”这种特殊选区，范围是文档位置 0 到末尾，两端不在任何段落里面。Ctrl+A 得到的就是它。
- **文字选区（TextSelection）**：两端都落在段落文字里的普通选区。Shift+Ctrl+End、鼠标拖选得到的是它。
- **事务过滤器（filterTransaction）**：产品自己加在编辑器里的一道关，任何改动正文的操作如果不能被表示成“一次合法的章节编辑”，就被整个丢弃，不给提示。
- **Trusted Types**：浏览器的一种安全机制，页面声明后，脚本不能再把普通字符串当 HTML 写进页面，除非通过一个被允许名字的“策略”包装。
- **CSP（Content-Security-Policy）**：服务端随页面下发的安全策略响应头，Trusted Types 的开关和允许的策略名就写在里面。
- 分类标签：`by_design_recorded` = 有记录的有意设计；`by_design_unrecorded` = 代码明显有意但没找到记录；`known_limitation_recorded` = 记录里承认的限制；`defect_likely` = 多半是缺陷；`unclear` = 判断不了。

## 总表

| # | 观察 | 是否有意 | 记录 | 最可能原因（代码位置） | 把握 |
|---|---|---|---|---|---|
| 1 | Ctrl+A 后 Ctrl+V 粘贴纯文字：正文不变，没有提示 | defect_likely | 相反的意图有记录：`apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166-215`（全选后粘贴应替换全文）；ADR 0136 第 3 行；`docs/foundation/ai-independent-editor-first-release-baseline-and-handoff-criteria.md` S2-REQ-004。没有任何记录说“全选后不能粘贴” | 产品的粘贴处理拿到全选选区后，起点落在文档根而不是段落里，被一句“不在段落里就直接返回”吞掉：`apps/web/src/manuscript-tiptap-adapter.ts:635-645`（handlePaste）→ `:780-802`（`dispatchPlainTextReplacement`，第 799-802 行静默 return） | 高 |
| 2 | 全选后按英文字母、数字、空格没有反应 | defect_likely | 同上；ADR 0151 第 7 行把“替换选区”算作正常打字 | 产品的 `beforeinput` 分支不处理（`manuscript-tiptap-adapter.ts:696`），落到 ProseMirror 默认按键处理（`prosemirror-view/dist/index.js:3228-3245`），它用全选选区生成“整篇换成一个没有段落编号的新段落”的事务，被事务过滤器丢弃（`manuscript-tiptap-adapter.ts:484-485`，`manuscript-doc.ts:169-173`） | 中（走哪条路径：高；过滤器具体在哪一行拒绝：中） |
| 3 | 全选后按回车没有反应 | defect_likely | 同上 | 产品自己的 Enter 快捷键：`manuscript-tiptap-adapter.ts:445-455`，全选时 `replaceWithLinesTransaction`（`:200-208`）因起点不在段落里返回 undefined，随后仍 `return true`（已处理、什么都没做） | 高 |
| 4 | 全选后 Ctrl+X：文字进了剪贴板，正文不删 | defect_likely | 相反的意图：`ui-standards.md` 第 142 行和 ADR 0125 对“被拒绝的输入”要求“不写剪贴板”；`manuscript-tiptap-adapter.integration.test.ts:272-292` 期望剪切会删除 | `manuscript-tiptap-adapter.ts:725-737`：先 `setData` 写剪贴板（第 734 行），再调同一个 `dispatchPlainTextReplacement`（第 735 行），后者在全选时静默返回 | 高 |
| 5 | 全选后退格、Delete 会清空全文 | by_design_recorded | 代码注释和测试点名工单 #2015：`manuscript-tiptap-adapter.ts:617-619, 630, 742-753`；`apps/web/test/browser-exact-dist/editor-first-click-keys.integration.test.ts:159`；`apps/web/test/browser-source/manuscript-tiptap-adapter.integration.test.ts:218-271`；ADR 0017（第一段保留编号） | 删除键有专门的全选分支 `deleteSelectAll`，先把全选选区换成文字选区再删。**只给删除键做了这个转换，粘贴、剪切、打字、回车没有**——这正是第 1-4 条的根源 | 高 |
| 6 | 全选后中文输入法上屏（以及工具的“无按键直接插入”）会替换全文 | by_design_unrecorded | 没找到专门写“全选 + 输入法”的记录；一般意图见 S2-REQ-004（选区替换、输入法） | 这两种输入不经过第 1-4 条的代码，而是浏览器直接改页面，编辑器事后读页面变化；第一段的页面节点和编号还在，所以能被识别为一次合法替换并通过过滤器 | 低到中（只读代码推断） |
| 7 | 用 Shift+Ctrl+End 选中同样范围后，粘贴、打字、剪切都正常 | by_design_recorded | `s2-input.integration.test.ts:188-215`；ADR 0136 第 3 行；ADR 0017 | 这时是文字选区，两端在段落里，`dispatchPlainTextReplacement` 第 811-829 行按“第一段保留编号、其余新建”替换 | 高 |
| 8 | Ctrl+A 后浏览器选区的锚点落在编辑器根节点上 | by_design_unrecorded（第三方库默认行为，产品没有改） | 仓库文档没有记录；产品代码知道这种选区存在（`manuscript-tiptap-adapter.ts:287, 630`） | TipTap 默认把 Mod-a 绑到 `selectAll`（`@tiptap/core/dist/index.js:5172, 1171-1177`），生成全选选区；ProseMirror 把它画到页面时两端就是编辑器根节点（`prosemirror-state/dist/index.js:408-414`）。这是第 1-4 条的触发条件 | 高 |
| 9 | 剪贴板带 text/html 时 Ctrl+V：页面抛错，TrustedTypePolicy "ProseMirrorClipboard" 被拒绝 | defect_likely | 安全策略本身是有意的（见第 12 条）；但没有任何记录说粘贴应该因此出错。相反的意图：`ui-standards.md` 第 136 行、ADR 0136 第 3 行（粘贴按纯文字处理）、S2-REQ-004 | ProseMirror 在调用产品的 `handlePaste` **之前**就先解析剪贴板里的 HTML（`prosemirror-view/dist/index.js:3754-3756`、`:2870-2875`），解析时要创建名为 `ProseMirrorClipboard` 的策略（`:3014-3030`）；服务端 CSP 是 `trusted-types 'none'`（`crates/storyos-server/src/web_host.rs:16, 55`），创建被拒，抛 TypeError，产品的纯文字粘贴处理根本没有运行 | 高 |
| 10 | 多段带格式内容完全贴不进去、没有提示；单行带格式片段可以贴进去 | defect_likely | 同第 9 条 | 抛错后粘贴事件没有被取消，浏览器按原生方式把 HTML 直接写进页面；编辑器事后读页面变化：单行只是往现有段落里加字，能通过事务过滤器；多段会产生没有编号（或编号重复）的新段落，`readManuscriptParagraphs` 返回 undefined（`manuscript-doc.ts:159-173`），过滤器丢弃（`manuscript-tiptap-adapter.ts:484-485`），页面被还原，没有任何提示 | 中（与事件记录吻合，但没有运行验证） |
| 11 | Ctrl+Shift+V 可以贴进去（普通光标处） | by_design_unrecorded（库行为带来的副作用） | 没有记录 | 按住 Shift 时 ProseMirror 走纯文字分支，不解析 HTML、不创建策略（`prosemirror-view/dist/index.js:3783, 2847`），于是产品的 `handlePaste` 正常运行 | 高 |
| 12 | 服务端 CSP 的 trusted-types 一段允许哪些策略名 | by_design_recorded | 值是 `require-trusted-types-for 'script'; trusted-types 'none'`，即**不允许任何策略名**，也没有默认策略。记录：`apps/web/vite.config.ts:13-14` 和 `apps/web/test/node-contract/production-build.test.ts:58-59` 的注释（“ADR 0016 enforces Trusted Types with no default policy”）；`apps/web/test/support/production-host-command.ts:145-148` 的断言；`apps/web/test/node-postgresql/protocol-http-host.integration.test.ts:15`；威胁模型 `docs/foundation/storyos-service-client-external-trust-boundaries-threat-model.md:1202-1204`；`docs/operations/production-web.md:14, 61` | `crates/storyos-server/src/web_host.rs:16`（常量），`:55`（每个页面响应都带） | 高 |
| 13 | 产品有没有自己的粘贴处理；粘贴是不是只接受纯文字 | by_design_recorded | 有 `handlePaste`，只读 `text/plain`；没有 `transformPastedHTML`、`clipboardTextParser`、`clipboardParser`。“正文是纯文字”的记录：`docs/design/ui-standards.md` 第 136 行（Manuscript 小节）；ADR 0136 第 3 行；ADR 0017 第 3 行。**没有**任何 ADR 或界面规范写“剪贴板带格式时拒绝粘贴” | `apps/web/src/manuscript-tiptap-adapter.ts:635-645`（粘贴）、`:646-668`（拖入）、`:725-737`（剪切）；全仓库搜索这几个钩子名只有这一处 | 高 |
| 14 | 有没有测试或记录覆盖“从外部粘贴带格式文字” | unclear（没找到；是覆盖缺口，不是行为） | 没有。所有粘贴测试的剪贴板都只有 `text/plain`；而且浏览器测试的页面由 Vite 提供，不带服务端的 CSP；唯一带真实 CSP 的生产环境走查不在正文里粘贴 | `apps/web/test/` 下全部 `setData(` 调用；`apps/web/test/support/exact-dist-plugin.ts:42`；`apps/web/test/support/production-host-command.ts` | 高（就“仓库里没有”而言） |

## 逐条依据

### 第 1-4 条：全选后粘贴、打字、回车、剪切失灵

**意图记录（说明这不是有意设计）**

- 已有的验收测试期望“全选后粘贴替换全文”，`apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166`：
  > `it("settles IME, clipboard, drop, and contiguous Block replacement without reusing identity", …`

  第 194-203 行：写入 `"Alpha\nBeta"`，`selectAll(editor, childWindow)`，粘贴，期望正文变成 `["Alpha", "Beta"]` 且第一段编号不变。
  但这个测试的“全选”是用脚本在页面上画一个范围（第 46-54 行 `range.selectNodeContents(editor)`），不是按 Ctrl+A。这样得到的是文字选区，不是全选选区，所以测试通过而真人按 Ctrl+A 不行。
- `docs/adr/0136-…md` 第 3 行：
  > A paste of plain text is one unit of one Author Edit: one `replace_block_selection` and one `split_block` for each new paragraph.
- `docs/foundation/ai-independent-editor-first-release-baseline-and-handoff-criteria.md` 第 325 行（S2-REQ-004）：
  > Directly write and revise supported manuscript blocks with typing, paste, cut, selection replacement, split, join, move, retype, keyboard navigation, clipboard, undo, and Chinese and English IME behavior.
- 记录里唯一提到 ⌘A 的地方是“有待处理建议时拒绝输入”，`docs/adr/0125-…md` 第 12 行：
  > An input whose selection touches such a paragraph, its edges included, is refused as a whole, also after ⌘A.

  这只管“段落上有未决定的候选”时的拒绝，并且那种拒绝要显示“请先接受或拒绝。”。R22 的作品里没有候选，不属于这条。
- 对被拒绝的输入，`docs/design/ui-standards.md` 第 142 行要求：
  > … changes nothing, moves no selection, writes no clipboard, and sends nothing.

  第 4 条观察（写了剪贴板却没删字）与这个“要么全做、要么全不做”的口径相反。
- 现有测试只覆盖了 Ctrl+A 后接“删除键”，以及“有候选时拒绝”和“按钮有焦点时不动正文”：
  - `apps/web/test/browser-source/manuscript-tiptap-adapter.integration.test.ts:218-271`（全选 + Backspace / Ctrl-h）
  - `apps/web/test/browser-source/candidate-input-refusal.integration.test.ts:197-200`（“a paste after ⌘A”等四行，都是有候选时期望被拒绝）
  - `apps/web/test/browser-source/card-button-keys.integration.test.ts:105-107`
  没有“没有候选时 Ctrl+A 后粘贴/打字/回车/剪切”的测试。

**代码位置与机制**

1. Ctrl+A 生成全选选区（见第 8 条）。它的 `from` = 0、`to` = 文档末尾，`$from.parent` 是文档根，不是段落。
2. 粘贴，`apps/web/src/manuscript-tiptap-adapter.ts:635-645`：
   - `refusesInput(...)`：没有候选，返回 false。
   - `adoptPageSelection(view)`（第 236-241 行）只在编辑器选区是文字选区时才接管页面选区，全选时不做任何事。
   - `dispatchPlainTextReplacement(view, "paste", text)`（第 780 行起）：
     ```ts
     if ($from.parent.type.name !== "paragraph" && $from.parent.type.name !== "heading"
       || $to.parent.type.name !== "paragraph" && $to.parent.type.name !== "heading") {
       return;
     }
     ```
     （第 799-802 行）全选时 `$from.parent` 是 `doc`，直接返回。没有事务、没有提示。`handlePaste` 之前已经 `event.preventDefault()`（第 636 行），所以浏览器原生粘贴也不会发生。这和 R22 事件记录“paste 事件到达且被接管，之后没有任何输入事件，也没有报错”一致。
3. 剪切，第 725-737 行：第 734 行 `event.clipboardData?.setData("text/plain", view.state.doc.textBetween(from, to, "\n"))` 先把全文写进剪贴板，第 735 行 `dispatchPlainTextReplacement(view, "cut", "")` 同样静默返回。
4. 回车，第 445-455 行：
   ```ts
   const transaction = replaceWithLinesTransaction(this.editor.state, from, to, ["", ""]);
   if (transaction !== undefined) this.editor.view.dispatch(transaction);
   return true;
   ```
   `replaceWithLinesTransaction`（第 207-208 行）在起点或终点不在段落里时返回 undefined。
5. 字母、数字、空格：产品的 `beforeinput` 处理在第 696 行 `if (deletion || event.data === null || !narrowToFirstOwner(view)) return false;` 处放行（没有候选，`narrowToFirstOwner` 返回 false）。ProseMirror 的按键处理（`node_modules/.pnpm/prosemirror-view@1.42.3/node_modules/prosemirror-view/dist/index.js:3237-3244`）在“选区不是文字选区”时自己发一个 `tr.insertText(text)` 并取消浏览器默认输入。全选选区的替换范围是 0 到末尾，会连第一段一起换成一个新建段落，新段落没有段落编号。事务过滤器（`manuscript-tiptap-adapter.ts:484-485`）：
   ```ts
   const next = readManuscriptParagraphs(transaction.doc);
   if (next === undefined) return false;
   ```
   `readManuscriptParagraphs`（`manuscript-doc.ts:169-173`）遇到编号不是合法 UUID 的段落就返回 undefined，事务被丢弃。过滤器拒绝时不调用任何提示回调。新段落到底是“没有编号”还是别的形状，我没有运行确认，所以这一步的把握是中。
6. 对照：文字选区（Shift+Ctrl+End）时 `$from.parent` 是第一段，粘贴走第 811-829 行，打字走 ProseMirror 的同一处但替换范围是“第一段开头到最后一段结尾”，第一段和它的编号保留，能被识别为一次“连续替换”。

**为什么说是没做完而不是有意**：删除键有专门分支（第 5 条），注释写的是修工单 #2015；同一个转换没有用到粘贴、剪切、回车、打字上。

### 第 5 条：全选后退格 / Delete 清空全文

- `apps/web/src/manuscript-tiptap-adapter.ts:617-619` 注释：
  > After the check, each deletion key deletes a select-all here.
- 第 630 行：`if (view.state.selection instanceof AllSelection) return deleteSelectAll(view);`
- 第 742-753 行 `deleteSelectAll`，注释：
  > Deletes a select-all and keeps the first block with its identity and kind (#2015).

  它先执行 `TextSelection.create(doc, start, end)` 把全选选区换成文字选区，再删除。
- 测试：`editor-first-click-keys.integration.test.ts:159`
  > removes the selected text of the Chapter with Backspace after a select-all, as one Author Edit (#2015)
- “第一段保留编号”的理由：`docs/adr/0017-…md` 第 3 行
  > The adapter allocates a candidate identity for each new Block and does not let UniqueID mint or repair an identity at hydration, because Core validates and owns the Manuscript Block identity

### 第 6 条：全选后输入法上屏替换全文

没有找到专门的记录。读代码的推断：输入法组字和 `Input.insertText` 这类输入由浏览器直接修改页面，ProseMirror 事后读页面差异生成事务，不经过 `dispatchPlainTextReplacement`，也不经过按键处理里那句 `tr.insertText`。浏览器替换跨段选区时通常保留第一个段落的页面节点（带原编号），所以结果能通过过滤器。产品对组字另有处理（`apps/web/src/manuscript-editor.tsx:847-910`、过滤器第 483 行 `if (holdsComposition?.() === true) return true;`），我没有逐行跟到全选的情况，把握低到中。

### 第 8 条：Ctrl+A 后锚点在编辑器根节点

- `node_modules/.pnpm/@tiptap+core@3.27.3…/dist/index.js:5172`：`"Mod-a": () => this.editor.commands.selectAll()`；第 1171-1177 行 `new AllSelection(tr.doc)`。
- `node_modules/.pnpm/prosemirror-state@1.4.4/…/dist/index.js:408-414`：`super(doc.resolve(0), doc.resolve(doc.content.size))`。
- 产品没有覆盖 Mod-a（`manuscript-tiptap-adapter.ts:597, 674` 的 `selectAllKey` 只在候选卡片的按钮有焦点时拦截）。
- `docs/design/ui-standards.md` 第 132 行解释了为什么这时浮层没有“正文/小标题/首行空两格/顶格”：
  > 正文, 小标题, 首行空两格, and 顶格 show only for a selection in one paragraph or small heading … a selection … over several Blocks … has the count only.

### 第 9-11 条：带 text/html 的粘贴报错、多段贴不进

**依赖库的顺序问题**（`prosemirror-view` 1.42.3，随 `@tiptap/pm` 3.27.3 安装；打包产物 `apps/web/dist/assets/index-k1Wnmneo.js` 里能搜到 `ProseMirrorClipboard` 字样）：

- `dist/index.js:3754-3756`：
  ```js
  function doPaste(view, text, html, preferPlain, event) {
      let slice = parseFromClipboard(view, text, html, preferPlain, view.state.selection.$from);
      if (view.someProp("handlePaste", f => f(view, event, slice || Slice.empty)))
  ```
  先解析，后调用产品的 `handlePaste`。
- `dist/index.js:2847`：`let asText = !!text && (plainText || inCode || !html);`——只要剪贴板有 HTML 且没按 Shift，就走 HTML 分支（第 2870-2875 行 `dom = readHTML(html)`）。`transformPastedHTML` 钩子在这个判断之后才调用，所以靠它清空 HTML 也绕不开。
- `dist/index.js:3014-3030`：
  ```js
  function maybeWrapTrusted(html) {
      let trustedTypes = window.trustedTypes;
      if (!trustedTypes) return html;
      …
      if (!_policy) {
          if (_policy = trustedTypes.defaultPolicy) try { return _policy.createHTML(html); } catch (_a) { }
          _policy = trustedTypes.createPolicy("ProseMirrorClipboard", { createHTML: (s) => s });
      }
      return _policy.createHTML(html);
  }
  ```
  **创建条件**：浏览器支持 Trusted Types，页面没有默认策略（或默认策略失败），并且这是第一次需要解析剪贴板/拖入的 HTML。
- 服务端 `crates/storyos-server/src/web_host.rs:16`：
  > `… require-trusted-types-for 'script'; trusted-types 'none'`

  `'none'` 表示不允许创建任何策略，所以 `createPolicy("ProseMirrorClipboard", …)` 抛 `TypeError`。这和 R22 记录的报错原文一致：`Failed to execute 'createPolicy' on 'TrustedTypePolicyFactory': Policy "ProseMirrorClipboard" disallowed.`

**抛错之后**：`dist/index.js:3774-3788` 的粘贴处理在 `doPaste` 里中断，`event.preventDefault()` 没执行。R22 的事件记录（`events.jsonl` seq 157、162、167、324）显示报错后紧跟浏览器原生的 `beforeinput`/`input`（`insertFromPaste`），`prevented:false`，说明浏览器确实自己把内容写进了页面。之后：

- 编辑器读页面变化生成事务，交给同一个事务过滤器。
- 单行片段 = 在已有段落里插字 → 识别为 `replace_block_selection` → 通过。副作用：这次改动没有带“paste”来源标记（`manuscript-tiptap-adapter.ts:795, 807, 828` 的 `STORYOS_ORIGIN` 只在产品自己的路径上设置），会被当成普通打字（`:97-99`），撤销分步可能和正常粘贴不同（ADR 0151 第 7 行把粘贴算独立一步）。这一点没有运行验证，把握低。
- 多段 = 页面里多出没有 `data-id`（或编号重复）的段落 → `readManuscriptParagraphs` 返回 undefined → 过滤器 `return false` → 页面被还原 → 没有提示。R22 里“全选-复制整篇再粘贴能成功、从段首复制的片段不行、段中片段可以”这些看似随机的差别，都符合“结果取决于浏览器原生粘贴出来的页面结构能不能通过过滤器”。把握中。

**Ctrl+Shift+V**：`dist/index.js:3783` `let plain = view.input.shiftKey && view.input.lastKeyCode != 45;`，`asText` 为真，不进 `readHTML`，产品的 `handlePaste` 正常执行并读 `text/plain`。全选状态下 Ctrl+Shift+V 仍然无效（R22 10b），因为那时卡在第 1 条。

**顺带发现（没有黑盒证据，只是读代码）**

- 正文里自己复制也会带上 text/html：产品没有接管正文的 `copy` 事件（只有 `apps/web/src/selection-reference-control.tsx:41` 额外加一个引用格式），所以 ProseMirror 默认写入 HTML。也就是说**稿内复制再粘贴同样每次抛错**，靠原生粘贴兜底（R22 seq 324 已看到）。
- 从外部拖入带格式文字走同一个解析函数（`dist/index.js:3861`，在产品的 `handleDrop` 之前），很可能同样抛错。没有测过，把握低到中。

### 第 12 条：CSP 的 trusted-types

- 值：`require-trusted-types-for 'script'; trusted-types 'none'`（`web_host.rs:16`）。不允许任何策略名，包括 `ProseMirrorClipboard`、`default`。
- 有意的记录：
  - `apps/web/vite.config.ts:13-14`：
    > ADR 0016 enforces Trusted Types with no default policy. The browser build of this package writes `innerHTML`, so the build uses its default build, which has no DOM write.

    （说明团队已经为另一个依赖 `decode-named-character-reference` 处理过同类冲突，但没有处理 ProseMirror 的剪贴板解析。）
  - `apps/web/test/support/production-host-command.ts:145-148`：断言 `innerHTML` 赋值抛 TypeError，说明文字 “Chrome must enforce Trusted Types without a default policy”。
  - `docs/foundation/storyos-service-client-external-trust-boundaries-threat-model.md:1202-1204`：
    > A strict CSP disallows unapproved script execution and dangerous fallback sources; context-safe rendering and Trusted Types enforcement protect supported DOM injection sinks.
  - `docs/operations/production-web.md:61`：
    > CSP, Trusted Types, `frame-ancestors`, and exact-dist proof stay Server-owned.
- 注意：代码注释说“ADR 0016 enforces Trusted Types”，但 `docs/adr/0016-…md` 正文只有一段，只提到 `frame-ancestors 'none'`，没有出现 Trusted Types 字样。“不设默认策略、不放行任何策略名”这个具体取值，我只在代码常量、测试和注释里找到，没有找到写明理由的 ADR。研究报告 `docs/research/protected-web-client-security-boundary-primary-sources.md:105-107` 提到“narrowly reviewed policy factories … policy names remain a versioned security-policy fact”，按仓库规则它是证据记录，不是决定。

### 第 13 条：粘贴只按纯文字处理

- `docs/design/ui-standards.md` 第 136 行（Manuscript 小节）：
  > The manuscript is plain text, so it has no bold, italic, colour, or link.
- `docs/adr/0017-…md` 第 3 行：
  > StarterKit was rejected, because the supported write shape is paragraph and heading Blocks, not lists, marks, or editor History.
- `docs/adr/0136-…md` 第 3 行（见上）。
- 代码：`manuscript-tiptap-adapter.ts:639-643` `dispatchPlainTextReplacement(view, "paste", event.clipboardData?.getData("text/plain") ?? "")`。

结论：有意的设计是“粘贴时丢掉格式、只取纯文字”，不是“剪贴板带格式就贴不进去”。第 9-10 条的现象和这个意图不符。

### 第 14 条：测试和记录覆盖

- 全部粘贴/拖入测试的剪贴板只设了 `text/plain`（另有一处加产品自己的引用格式）：`s2-input.integration.test.ts:194, 205, 283`、`candidate-input-refusal.integration.test.ts:153`、`long-paste.integration.test.ts:47`、`manuscript-tiptap-adapter.integration.test.ts:295`、`first-line-editor.integration.test.ts:387`、`chapter-edit-history.integration.test.ts:157`、`candidate-cards-while-saving.integration.test.ts:418`、`manuscript-page-look.integration.test.ts:209`、`selection-reference-paste.integration.test.ts:31-32`。在 `apps/web/test` 里搜索 `text/html` 没有任何剪贴板用例。
- 浏览器测试的页面由 Vite 提供（`apps/web/test/support/exact-dist-plugin.ts:42` 注释 “Vite serves exact-dist HTML”），该文件里没有设置 CSP 响应头，所以这些测试里 Trusted Types 不生效。
- 唯一用真实服务端和真实 CSP 的走查（`make check-full`，`apps/web/test/support/production-host-command.ts`）检查了 Trusted Types 生效，但没有在正文里粘贴；`production-selection-reference-command.ts:132-139` 的粘贴目标是助手输入框，不是正文编辑器。
- `docs/adr/`（130 篇）里提到 paste 的只有 0125、0135、0136、0151，都没有涉及带格式剪贴板。`docs/design/ui-standards.md` 没有“粘贴”专门条目。

## 可能的修复方向（只是读代码时看到的入口，没有验证）

- 全选：在粘贴、剪切、回车、打字的入口像 `deleteSelectAll` 那样先把全选选区换成“第一段开头到最后一段结尾”的文字选区；或者统一在 `madeSelection` / `dispatchPlainTextReplacement` 里处理。
- 带格式粘贴：产品已经有 `handleDOMEvents.paste`（`manuscript-tiptap-adapter.ts:678`），它在 ProseMirror 自己的粘贴处理之前运行（`dist/index.js:3167-3172`），在那里完成纯文字粘贴就不会触发 HTML 解析；拖入同理。另一条路是在 CSP 里放行 `ProseMirrorClipboard` 策略名，但那会改动安全策略，按仓库规则需要作者决定并记 ADR。
