# H-06 · Assistant panel on return, waiting feedback, and stop

Candidate draft from "StoryOS 模拟作者实验 01", not published. The author decides if it is published. Product version of the author sessions and of the design-intent check: `b0cbd8b`. The folder of R14 has no version record. Evidence paths are relative to the study folder.

## Items that wait for the author

8 items.

1. Return view (F-10): on return to a Project, does the panel show the last Project Conversation? Or does it stay empty and show visible text that points to "历史对话"? Does the "历史对话" entry get a text label? The author approved the empty panel on 2026-11-16 (Issue #1591). The UI standards show the name of a symbol button only at hover.
2. Wait limit (F-18): after how many seconds must the panel show a visible change (elapsed time, stage, or a note that the request did not start)? No record gives a maximum wait.
3. Unconfirmed result (F-18): when the page cannot confirm a result, after how long must the panel show a clear result and keep one usable control? The records show this state only with injected faults.
4. No-result sentence (F-18): does the approved sentence "没有收到这次的结果，正文没有改动。请开始新对话重试。" also name "重新生成"?
5. Stopped request (F-24): does a stopped message keep a sentence after a reload and on a later return? The UI standards require the approval of the author for new status text.
6. Refusal after a stop (F-24): does the approved sentence "上一条请求还没有结果，请开始新对话。" give the reason and a next step? Or does this stay a known limit? The study did not test "重新生成" after this refusal.
7. Temporary conflict (F-07): does the product send the request again automatically? Or does the author send again, with a sentence that gives the reason and the next step?
8. Unconfirmed symptoms (F-07): two symptoms occurred only with test methods. With two tabs on one Project, each resend got the refusal. After a new Chapter, the product stored a fast message under a different Chapter. Does a test in a real browser come first, and then a separate finding?

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-10, F-18, F-24, and F-07. The known-issue check is a text search, not proof. The study did not test commits after `b0cbd8b7`. The section "Intended design or defect" comes from a different check. That check read only documents and source, thus its "no record" does not include the Issues.

- **F-10: decided as intended design.** Issue #1591 (closed) says: "A new browser session shows an empty writing assistant panel. The panel does not open the last Conversation by itself. The author approved this on 2026-11-16." Issue #2319 (closed) made "历史对话" a symbol with its name at hover. Issue #1985 (closed) removed the line of text from the empty new conversation. The check found no open Issue that asks for a sentence in the empty panel or for the last conversation.
- **F-18: decided as intended design in part.** Issue #1986 (closed) permits only "正在处理…" while a Run is not settled. Issue #2500 (closed) shows the time of the work only after the end. Issue #1132 (closed) has the approved no-result sentence, from before "重新生成" existed. Issue #2081 (closed) says what the panel does when the result reads fail: it tries again with a maximum of 8 s between the tries, and it gives no end. The check found no record for three points: elapsed time or a limit during the wait, "重新生成" in the sentence, and a no-result message after approximately 8 minutes.
- **F-24: the refusal is decided, the lost sentence is not.** Issue #2069 (closed) keeps the refusal, and Issue #1132 has its approved sentence. Issue #1425 (closed) records one observation: after a reload, a cancelled Run showed "结果尚未生成。". Issue #1986 then removed that sentence. The check found no record that says what a stopped request shows after a reload.
- **F-07: related records only.** Issue #2071 (closed) gives this refusal for a database conflict at the start of a Run. It adds no retry on the Server. This is related to item 7 and to option 4. The check found no record for the two symptoms of item 8.

## Problem

**F-10 · P2 · DISCOVERABILITY · evidence confidence: high, for the symptom only.** An author talks with the writing assistant. Then the author opens the same Project in a new tab or in a new browser environment. The panel shows an empty new conversation, and no text tells where the earlier discussion is. The entry is a clock symbol, and its name "历史对话" shows only at hover. Two clicks bring the full conversation back. A reload in the same tab keeps the conversation. A message in the empty panel starts a new Project Conversation. In 1 test, the assistant then could not read the earlier one. The record has a dissent on the severity: the measured results support only P3. P2 depends on two points that have no evidence. The first point is that a person does not find the symbol entry. The second point is that the assistant gives wrong answers in the new conversation.

**F-18 · P2 · PERFORMANCE · evidence confidence: medium.** Before the first text of a reply, the panel shows only "正在处理…" and "停止". For a full-chapter rewrite, the panel text then did not change for approximately 1 to 2 minutes. The panel showed no timer and no stage text in that period. One request ended after approximately 8 minutes with "没有收到这次的结果，正文没有改动。请开始新对话重试。". This sentence tells the author to start a new conversation. But "重新生成" below the same message gave a reply (1 attempt). Only with injected faults, the panel stayed on "正在处理…" and "无法确认请求结果，请稍后检查。", with no "停止".

**F-24 · P3 · UX · evidence confidence: medium.** After "停止", the panel shows "任务已取消。". After a reload, this sentence does not show, and no text says that the author stopped the request. One time, the Server refused a later message in a stopped conversation, and the panel showed "上一条请求还没有结果，请开始新对话。". A test script made this case in a void control Project. One other time, the Server accepted the later message.

**F-07 · P3 · BUG · evidence confidence: medium.** While several synthetic authors used one instance, the Server sometimes refused a message to the assistant. The panel showed "本次请求未被接收。请检查当前章节和写作助手状态。", and the text stayed in the composer. The sentence gives no reason, and it does not say that a second send is sufficient. Some save requests got a 503 answer, and the session reviews found no text about it on screen. This draft covers the assistant message. H-03 covers the save that the page does not send again.

## Evidence

- F-10, author sessions: the reviews of 22 of 32 sessions recorded the empty panel after a reopen. Each of these reopens was a new browser environment. 1 session recorded it also in a new tab of the same browser. 8 sessions had the task to find the discussion, and all 8 found it with two clicks.
- F-10, R05 (independent): 6 of 6 observation points showed an empty panel (4 in a new tab, 2 in a new browser environment). 5 of 5 retrievals were complete. A reload in the same tab kept the conversation (2 observations). In 1 test, a question in the empty panel got 1 wrong answer, and the assistant said that it could not see the earlier message. Second reader: reproduced, record partly supported, tool risk low.
- F-18, author sessions: 31 of 32 sessions used the assistant. The reviews of 21 sessions recorded the wait as a candidate problem. The completed waits were 10 s to 3 min 7 s. These times include queue time and machine load.
- F-18, R14 (independent, 9 new Projects, 14 requests, 5 of them with one injected fault each): 14 of 14 requests showed "正在处理…" before the first text. 11 had "停止". The other 3, each with an injected fault, had no "停止" and one more sentence. 4 of 4 rewrite runs longer than 10 s had a period of approximately 56 s or more with no text change. The periods were 57.5 s, approximately 109 s, a minimum of 128 s, and 56 s after a reload. The reproducer stopped the 128 s run. Light requests completed in 22 s to 42 s. Second reader: partially reproduced, record partly supported, tool risk low to medium.
- F-18, the 8-minute case: 1 of the 11 requests of 1 author session (E02), 479 s in the network record. It occurred 0 times in the 14 requests of R14. "重新生成" then gave a reply in approximately 173 s (1 attempt).
- F-18, injected faults (1 run each): when all result reads failed, the panel did not change in 660 s (331 reads). The page tried again each 8 s, and the reply showed 1.2 s after the fault stopped. When the send receipt did not arrive, the panel did not change in 150 s. In R04, a send that got an injected 503 gave the same view for a minimum of 3 min 43 s. One break of the result connection recovered in approximately 1 s.
- F-24: the study has 4 stops in 3 sessions. The sentence did not show after a reload in 3 of 3 checks (1 in author session A03, 2 in R14). The second reader confirmed the 2 checks of R14. "重新生成" on the stopped message completed in 2 of 2 attempts (108.0 s and 152.4 s). For a later message in the stopped conversation, the study has 2 observations. The Server refused 1 (void control Project, stop at 70 s, while the second Model Attempt had no result). The Server accepted 1 (A03, stop before a Model Attempt started). R14 did not try this step.
- F-07, author sessions: 51 of 2,432 save requests got a 503, in 18 sessions. The records class 43 of them (15 sessions) under F-07, and the page queried the save outcome after each of the 43. The Server refused 4 of 166 assistant messages, in 3 sessions. The Server accepted each of the 4 when the author sent the same text again after 11 s to 59 s.
- F-07, control experiments: the Server refused 2 messages and accepted each on a resend after approximately 13 s.
- F-07, R04 (independent, message refusal only): 0 refusals in 18 valid natural attempts. The reproduction record says 19, and the second reader removed 1. The 6 refusals came only from test methods: a page timer that clicked "发送" 40 ms to 55 ms after the Enter key (3 of 4 sent), and delayed requests (3 of 3). The Server accepted 6 of 6 on a resend after approximately 1.5 s. With two tabs on one Project, 2 of 2 messages got the refusal, also on a resend. Second reader: partially reproduced, record partly supported.

Limits:

- No real person did these steps. A simulated author cannot show what a real author does.
- The simulated authors read the accessible name "历史对话" directly. Thus the records do not measure discovery by a person, and the severity of F-10 is only a lower limit (`findings-src/TL-04.json`).
- "Next day" was a new browser environment with all local data removed, after seconds or minutes. R05 came back after 0.5 s to 7 s. The study did not test a real closed tab, a browser that restores its tabs, or a return after hours (`findings-src/TL-03.json`).
- The test tool put the text in, with no real IME (`findings-src/TL-01.json`). F-10, F-18, and F-24 do not depend on the input method. For F-07, the fast input changes the number of save requests.
- Several synthetic authors shared one instance (`findings-src/TL-02.json`). Thus the wait times are upper limits, and the 503 and refusal counts are not a rate for one author. The study did not measure one author alone on the instance.
- The tool injected each fault in the browser, and each fault made only assistant requests fail. No record shows these panel states on a real network. The observation stopped at 660 s, 150 s, and 3 min 43 s.
- The browser was headless, and each page was always visible and had the focus (`findings-src/TL-05.json`). Thus the two-tab refusal of F-07 is not confirmed for a real browser. The second reader rates its method risk as medium to high.
- The refusal after a stop (F-24) has 1 observation, from a void control Project that a test script operated. It has no independent reproduction.
- The folder of R14 has no server record of the Model Attempts and no version record.
- These records give no frequency for real authors.

Paths: `findings/F-10.md`, `findings/F-18.md`, `findings/F-24.md`, `findings/F-07.md`, `sessions/R05/repro.json`, `sessions/R05/repro-check.json`, `sessions/R05/shots/0027-t1b-newtab-same-work.png`, `sessions/R05/shots/0031-t1b-hover-history-icon.png`, `sessions/R05/shots/0118-t4-followup-in-blank-panel.png`, `sessions/R14/repro.json`, `sessions/R14/repro-check.json`, `sessions/R14/shots/0974-f3-result-channel-abort-always-t600.png`, `sessions/R14/shots/1262-i1-uncertain-150s.png`, `sessions/R14/shots/0490-s2-cancelled-before-reload.png`, `sessions/R14/shots/0493-s2-cancelled-after-reload.png`, `sessions/E02/review.json`, `sessions/E02/shots/0015-e1-r2-no-result-error.png`, `sessions/A03/shots/0050-t4-after-reload.png`, `sessions/CTL-MEM-R1-void/shots/0109-phase2-end.png`, `sessions/R04/repro.json`, `sessions/R04/repro-check.json`, `sessions/R04/probes.jsonl`, `sessions/C03/shots/0084-07-request-not-accepted.png`, `evidence/controls/incidental-findings.md`.

## Intended design or defect

The design-intent check read product documents and source (`evidence/diagnosis/design-intent/conversation.md`). It ran no product code and made no new experiment. Each cause below comes from that read, and no run verified it.

- F-10: the class is "intended in code, no record found". `docs/design/ui-standards.md` records the symbol button, its name at hover, and that a reload keeps the panel view. ADR 0137 and ADR 0102 record that a new Project Conversation does not continue a different one. No ADR or standard says what the panel shows on return. Issue #1591 says it (see "Known in the product repository"). Likely cause (confidence of the check: high): the page keeps the shown conversation only in the `sessionStorage` of the tab (`apps/web/src/assistant-request-record.ts:262-264`). The page does not open the last conversation automatically. R05 gives side evidence from 1 intervention in each direction. The second reader classes "depends only on this record" as an inference.
- F-18: the "正在处理…" line is recorded intended design (UI standards "Writing assistant", ADR 0040, 0109, 0143). No record gives a maximum wait. The no-result sentence is approved (#1132), and its path is recorded (ADR 0052, 0111). No record says why the sentence does not name "重新生成". For the 8-minute case, the Server reported 1 Model Attempt with 32,768 output tokens and a partial output (`sessions/E02/review.json`). This number is the bound of ADR 0052. The check read in source that a cut response gives no result (`crates/storyos-core/src/finish_rule.rs:307-316`, confidence medium to high). R14 did not cause this case, and the check gives no reason why the model got to the bound. The check did not examine the panel that stays unchanged with injected faults. Thus this check does not say if that behavior is intended. Issue #2081 has the rule for failed result reads.
- F-24, the sentence: the class is "intended in code, no record found". The sentence is a temporary status in page memory (`apps/web/src/assistant-composer.tsx:255-257`, confidence high). No record says what a stopped request shows after a reload.
- F-24, the refusal: a recorded limit (ADR 0057). The model service has no usable cancel operation, and the cancelled Model Attempt keeps an unknown outcome. The Server then refuses the next AgentRun of the conversation. The refusal sentence is approved (#1132). Confidence: high for the mechanism, medium that this stop came during model output. The check makes two inferences that no test confirmed. A stop between two Model Attempts lets the conversation continue. "重新生成" on the stopped turn works.
- F-07: the refusal is recorded intended design (ADR 0137, 0138). The check read that the Server answers a database conflict as `conversation_busy` and does not try again (`crates/storyos-adapter-postgres/src/create_agent_run.rs:179-181`). The page shows one general sentence and does not send again. No record covers the sentence, which can mislead for a temporary conflict. Confidence: high for the mechanism, medium for the case of each refusal. R04 gives a second path, which is an inference: the page still shows the old Chapter while the author sends. The network records of the 4 refusals in the author sessions do not agree with that second path. The records do not settle which path applies in real use. The check did not cover the two-tab refusal.

## Impact

On return in a new tab or a new browser environment, the author sees no text that points to the earlier discussion. The records do not show if a person finds the symbol entry. An author who continues in the empty panel talks to an assistant that cannot read the earlier discussion. During a long wait, the author cannot know from the screen if the assistant works or if the request stopped. After a stop and a reload, the screen does not show if the author stopped the request or if the assistant gave no reply. The records of these four findings show no loss of saved manuscript text. Two author sessions lost input that the page had not saved, and the records class that loss under F-04.

## Options

No option is decided. The sizes and risks are estimates of this draft, and no record measures them.

1. Text only (S). Add a visible sentence in the empty panel. Keep a sentence on a stopped message. Name "重新生成" in the two approved sentences. Risk: the study did not test "重新生成" after a stop during model output or after the refusal. New status text and a change of an approved sentence need the approval of the author.
2. Open the last Project Conversation on return (M). Risk: an author who wants a new conversation gets an old one. This changes the decision of Issue #1591. No ADR or standard covers the return view, and this draft suggests an ADR for the decision.
3. Wait feedback (M). After a limit, show elapsed time or stage, and end the unconfirmed state with a result and a control. Risk: ADR 0040 shows no Run internals, and the UI standards define the "正在处理…" line.
4. Server retry on a database conflict (M to L). Risk: a retry must not make two AgentRuns. The study did not measure the benefit for one author.

Recommendation of this draft: option 1, then option 3. The author decides each option.

## Acceptance criteria

- After one completed turn, a new tab of the same browser shows the conversation, or shows without hover a sentence that points to it. A new browser environment gives the same result.
- A person can point to the entry from a static screenshot, with no hover text and no accessible name. A simulated author that reads the page structure does not do this check.
- A reload in the same tab still shows the conversation, and a conversation from "历史对话" is still complete.
- In 3 full-chapter rewrite runs, no period without a visible panel change is longer than the limit that the author sets.
- When a request ends without a result, the sentence names a control that is on screen and that works.
- Inject two faults, one at a time: all result reads fail, and the send receipt does not arrive. For each fault, the panel shows a clear result and one usable control in the limit that the author sets.
- After "停止", a sentence says that the author stopped the request. It stays after a reload and after a return through "历史对话".
- A message in a stopped conversation gets a reply, or a sentence with the reason and a next step. That next step works at the first attempt.
- A message that the Server refuses because of a temporary conflict stays in the composer. The page sends it again, or the sentence says that the author can send it again.
- In each case above, the character count of the Chapter does not change without an acceptance by the author.

## Regression entry

No automated regression exists. No fixed-seed sequence with a real model ran (sequences 127 to 146). The sequences that ran check the manuscript and its saves. They have no stop step and no check of the panel on return (`regression/README.md`, `findings/F-10.md`, `findings/F-24.md`). Run these scripts from the study folder while the instance runs.

- F-10: do the steps of `sessions/R05/repro.json` with `node harness/a.mjs <session> newtab` and `node harness/a.mjs <session> reopen`. Read the panel text as `sessions/R05/chk.sh` does. This script has the fixed session name R05.
- F-18: `sh sessions/R14/newproj.sh <title>`, then `node sessions/R14/poll.mjs <name> --msg "<message>" --timeout 480`, then `python3 sessions/R14/summ.py <name>`. These scripts have the fixed browser instance name R14: change it first. For the two faults, use the `fault` and `clearfaults` commands of `node harness/a.mjs` with the parameters of records 661 and 1176 in `sessions/R14/events.jsonl`.
- F-24: use the same scripts. Stop at 10 s, read the panel, reload, read the panel again, then select "重新生成". The flow of R14 is in `sessions/R14/polls/s2-heavy-stop10.jsonl` and `sessions/R14/polls/s2c-regenerate-after-stop10.jsonl`.
- F-07: `node sessions/R04/tools/createRace.mjs <label> <gapMs>`. A page timer clicks "发送", and a person cannot do this timing. `sessions/R04/tools/twoTab.mjs` covers the two-tab case: first confirm that symptom in a real browser window.

## Priority

Suggested order of this draft: F-10, F-18, F-24, F-07. R05 has the lowest tool risk of the three reproductions. Test F-10 with a person or with static screenshots before the final severity, because the record has a dissent for P3. F-18 has no dissent. For the message refusal of F-07, the reproducer and two session reviewers estimated P2, and one session reviewer estimated P3. Dependencies: decide the retry policy of F-07 together with H-03. H-08 and H-10 refer to this draft for the empty panel and for the panel surface.
