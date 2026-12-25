# H-06 · Assistant panel on return, waiting feedback, and stop

Candidate draft from "StoryOS 模拟作者实验 01". The author decides if it is published. Evidence paths are relative to the study folder.

## Items that wait for the author

5 items.

1. Return view (F-10): on return, does the panel show the last Project Conversation, or visible text that points to "历史对话"? Does "历史对话" get a text label?
2. Wait limit (F-18): after how many seconds must the panel show a visible change or a clear result?
3. Sentences (F-18, F-24): do the two approved sentences that say "开始新对话" also name "重新生成"?
4. Stopped request (F-24): does a stopped message keep a sentence after a reload?
5. Temporary conflict (F-07): does the product try again itself, or does the author send again?

## Problem

**F-10, P2, DISCOVERABILITY.** The author talks with the writing assistant, then opens the same Project in a new tab or a new browser environment. The panel is empty, and no text tells where the earlier discussion is. The entry is a clock symbol, and "历史对话" shows only at hover. A message in the empty panel starts a new Project Conversation, and the assistant cannot read the earlier one.

**F-18, P2, PERFORMANCE.** During a wait, the panel shows only "正在处理…" and "停止". For a full-chapter rewrite, the text did not change for approximately 1 to 2 minutes. One request ended after approximately 8 minutes with "没有收到这次的结果，正文没有改动。请开始新对话重试。". With injected faults, the panel stayed on "正在处理…" with no "停止".

**F-24, P3, UX.** After "停止", the panel shows "任务已取消。". After a reload, this sentence is gone. One time, a later message in the stopped conversation got "上一条请求还没有结果，请开始新对话。".

**F-07, P3, BUG.** When many authors used one instance, a message to the assistant sometimes got "本次请求未被接收。请检查当前章节和写作助手状态。". Some save requests got a 503 answer with no text on screen.

## Evidence

- F-10: 22 of 32 author sessions recorded the empty panel. R05 (independent): 6 of 6 observation points showed an empty panel, and 5 of 5 retrievals were complete. Second reader: reproduced, tool risk low. `sessions/R05/repro-check.json`, `sessions/R05/shots/0027-t1b-newtab-same-work.png`.
- F-18: 21 of 32 author sessions recorded the wait. R14 (independent): 14 of 14 requests showed only "正在处理…" before the first text, and 4 of 4 rewrite runs had a still period of 56 seconds or more. The 8-minute case occurred in 1 author session and 0 times in R14. With injected faults, the panel did not change in 660 seconds and in 150 seconds (1 run each). Second reader: partially reproduced. `sessions/R14/repro-check.json`, `sessions/E02/shots/0015-e1-r2-no-result-error.png`.
- F-24: the sentence was gone after a reload in 3 of 3 checks. The second reader confirmed the 2 checks of R14. "重新生成" completed in 2 of 2 tries. A later message was refused 1 time (a void control Project) and accepted 1 time. `sessions/R14/shots/0493-s2-cancelled-after-reload.png`.
- F-07: 51 of 2,432 save requests got 503. 4 of 166 assistant messages were refused, and all 4 went through on a later send. R04 (independent): 0 refusals in 18 natural attempts, and 6 refusals with page timers or delayed requests only. Second reader: partially reproduced. `sessions/R04/repro-check.json`.

Limits: no real person did these steps. The simulated authors read the accessible name "历史对话" directly, so the records do not measure discovery by a person (`findings-src/TL-04.json`). "Next day" was a new browser environment after seconds or minutes (`findings-src/TL-03.json`). The test tool put the text in, with no real IME. Several synthetic authors shared one instance, so the wait times are upper limits and the 503 counts are not a rate for one author. These records give no frequency for real authors.

## Intended design or defect

The design-intent check read each cause from product documents and source (`evidence/diagnosis/design-intent/conversation.md`). No run verified the causes.

- F-10: intended in code. `docs/design/ui-standards.md` records the symbol button, but no record says what the panel shows on return. Cause: the page keeps the shown conversation only in the `sessionStorage` of the tab (`apps/web/src/assistant-request-record.ts:262-264`).
- F-18: the "正在处理…" line is recorded design (ADR 0040, 0109, 0143). No record gives a maximum wait. The no-result sentence is approved (#1132). The Model Attempt reached the bound of 32,768 output tokens (ADR 0052), and a cut response gives no result (ADR 0111, `crates/storyos-core/src/finish_rule.rs:307-316`). The check did not examine the stuck panel.
- F-24: the sentence is only in page memory (`apps/web/src/assistant-composer.tsx:255-257`), and no record covers it. The refusal is a recorded limit (ADR 0057): the cancelled Model Attempt keeps an unknown outcome, and the Server refuses the next AgentRun.
- F-07: recorded design (ADR 0137, 0138). The Server answers a database conflict as `conversation_busy` and does not try again (`crates/storyos-adapter-postgres/src/create_agent_run.rs:179-181`). No record covers the sentence.

## Impact

An author who comes back in a new tab or browser can lose the link to the earlier discussion. An author who waits cannot tell work from a stall. No record in these four findings shows a loss of saved manuscript text.

## Options

1. Text only (S). Add a visible sentence in the empty panel. Keep a sentence on a stopped message. Name "重新生成" in the two approved sentences. Risk: "重新生成" after a stop during model output is not tested.
2. Open the last Project Conversation on return (M). Risk: an author who wants a new conversation gets an old one. This needs an ADR.
3. Wait feedback (M). After a limit, show elapsed time or stage, and end the unconfirmed state with a result and a control. Risk: ADR 0040 hides Run internals.
4. Server retry on a database conflict (M to L). Risk: a retry must not make two AgentRuns. The benefit for one author is not measured.

Recommendation: option 1, then option 3. Options 2 and 4 are product decisions.

## Acceptance criteria

- After one completed turn, a new tab shows the conversation, or shows without hover a sentence that points to it. A person verifies this from a static screenshot.
- In 3 chapter-rewrite runs, no period without a visible panel change is longer than the limit of the author.
- When a request ends without a result, the sentence names a control that is on screen.
- With each of the two injected faults of R14, the panel shows a clear result and one usable control.
- After "停止", a sentence says that the author stopped the request, and it stays after a reload.
- A message in a stopped conversation gets a reply, or a sentence with a next step that works.

## Regression entry

No automated regression exists. The fixed-seed sequences do not check the Assistant panel (`regression/README.md`). Run these scripts from the study folder while the instance runs.

- F-10: do the steps of `sessions/R05/repro.json` with `node harness/a.mjs <session> newtab` and `node harness/a.mjs <session> reopen`.
- F-18, F-24: `sh sessions/R14/newproj.sh <title>`, then `node sessions/R14/poll.mjs <name> --msg "<message>" --timeout 480`, then `python3 sessions/R14/summ.py <name>`. First change the fixed browser instance name.
- F-07: `node sessions/R04/tools/createRace.mjs <label> <gapMs>`.

## Priority

Suggested order: F-10, F-18, F-24, F-07. F-10 has the lowest tool risk. Test F-10 with a person before the final severity. Dependencies: decide the retry policy of F-07 with H-03 and H-04 (save failures).
