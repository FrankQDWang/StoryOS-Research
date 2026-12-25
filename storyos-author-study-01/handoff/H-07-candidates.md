# H-07 · Candidate text: a second revision request fails, a blocked paragraph, and the undo of an accept

Candidate draft from "StoryOS 模拟作者实验 01". Tested version: `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. The author decides if it is published. Evidence paths are relative to the study folder. Paths that start with `crates/`, `apps/`, or `docs/` are in the product repository.

Labels (`protocol/PROTOCOL.md`, section 6): P2 means that a workaround exists, but the problem clearly decreases efficiency or trust. P3 means local friction. BUG means that a function does not agree with its own design or documents. UX means that the flow works, but its cost is high. MENTAL-MODEL means that a concept of the product does not agree with the idea of the author.

## Items that wait for the author

6 items.

1. F-13: the author asks for a new version of an open candidate. Select one: the new candidate replaces the open one; the page shows one fixed sentence and points to the open candidate; or no change. Issues #2238 and #1457 record the present rule.
2. F-13: session D01 had three failed requests with no open candidate. Decide if a developer first gets the refusal reasons from the Server. Then decide if D01 stays in F-13 or becomes a different finding.
3. F-12: decide if these two are defects: a candidate with the same text as its paragraph, and the answer "已经把……换成了版本一" before an Acceptance. For the second, select a change of the host instructions or a new sentence on the page (ADR 0111).
4. F-12: decide if the page shows that the candidate text is editable, also in the sentence "请先接受或拒绝。". Decide if a Proposal with many paragraphs gets a control for the whole set.
5. F-11: make decisions 3 and 4 of draft H-02. They are: the sentence that says what an Author Undo took back, the Rejection in the Author Undo Order, and a redo for the undo of an Acceptance.
6. F-11: one case shows a typed sentence that did not come back after two undos (see Evidence). Decide if a developer first does this case again, before a decision about a fix or a sentence.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-13, F-12, and F-11. The known-issue check is a text search, not proof. The study did not test commits after `b0cbd8b7`. The section "Intended design or defect" comes from a different check. That check read only documents and source, thus its "no record" does not include the Issues.

- **F-13: the rule is decided, its effect on the author is not.** Issue #2238 (closed) says that a Block that an open candidate of a different Proposal holds "gives `not_opened`". Issue #1457 (closed) gives the only ways in which the assistant changes an open candidate. Pull request #2532 (Issue #2527) is in the tested version. It added the row "没有改的一处" for a call that opens a part of its locations. By its table, a call that StoryOS refuses as a whole gives no row to the author. That is the open-candidate case of F-13. The check found no Issue that gives this case as a problem.
- **F-13, two related records.** Issue #2404 (closed) says that "重新生成" closes the open changes of the replaced answer and frees their paragraphs. The study did not test this way. Issue #1980 (closed) is an earlier record of a case that is similar to D01: three refused calls, and then an answer that the change was not possible.
- **F-12: decided in part.** The author selected the refused input on 2026-12-18 (Issues #2351 and #2358, closed; ADR 0125). A comment of #2351 records the change to the short sentence "请先接受或拒绝。", which does not name the edit of the candidate text. The check found no record for three points: a candidate with the same text as its paragraph, the answer "已经……换成" before an Acceptance, and 回到原来的章节 with the candidate out of the view.
- **F-11: decided as intended design** (Issues #2563 and #2577, closed; ADR 0153 and ADR 0157). The check found no record for the sentence that says what an undo took back, or for the typed sentence of item 6.

## Problem

**F-13 (P2, BUG, confidence medium).** A candidate is open below a paragraph. The author asks the writing assistant to change the same paragraph again. The Run ends, and the manuscript shows no new candidate. The screenshots after the Run show no reason from the product. In R09 and C04, the answer of the model gave a reason and a next action, in different words each time. One R09 answer named a 修改 button that the page does not have. In D01, three requests failed with no open candidate, and the answers gave no next action. This is a different condition.

**F-12 (P3, UX, confidence high for the first two sentences only).** A candidate has only 接受 and 拒绝. Its paragraph takes no input, and the card shows "请先接受或拒绝。". The candidate text takes input, but the page does not say so. In one session, a scene of 10 paragraphs gave 10 candidates, and 4 had the same text as the manuscript. In the same turn, the answer said "已经把换水后这一场换成了版本一的克制写法", and the manuscript had only candidates. In one session, 回到原来的章节 went to the Chapter, but the candidate was not in the view.

**F-11 (P2, MENTAL-MODEL, confidence high for the core behavior).** Ctrl+Z after 接受 shows the earlier text and the candidate again. 重做 is then disabled. A second Ctrl+Z opens a candidate that the author rejected earlier. In the tests, the author made no other change between that Rejection and the Acceptance. No sentence says what the undo took back. The record says that this finding can be P3, if the author accepts a second click on 接受 as the redo.

## Evidence

F-13:

- 2 of 32 author sessions (C04, D01). C04: 1 failed request with an open candidate on the paragraph. D01: 3 failed requests in one conversation, with no open candidate.
- The study did not count the sessions that tried a second change with an open candidate. Thus there is no rate.
- R09 (independent, 4 new Projects): 25 requests for a change of the manuscript, 11 failed and 14 passed.
- R09, open candidate on the target paragraph: 9 of 9 requests failed. The second reader counts 5 independent first attempts in 3 Projects, and all 5 failed. The other 4 were repeated attempts in the same conversation.
- R09 controls: 7 of 7 passed. They are: a different paragraph (2), directly after 拒绝 (3), directly after 接受 (1), and directly after a manual edit (1). These samples are small.
- R09 did not reproduce three points of D01: the failures with no open candidate, the answer with no next action, and the new conversation that makes the request pass. With an open candidate, the one request in a new conversation also failed.
- Second reader on R09: partially reproduced, record partly supported. The risk of a test artifact is low for the open-candidate path and medium to high for the typing path.
- "No reason on the page" comes from screenshots after the end of the answer. The open-candidate path has no screenshot during the Run. The study opened the step list of 1 failed Run only.

F-12:

- 6 of 32 author sessions (B03, B06, C02, D01, D06, E01), with 7 records.
- Only 接受 and 拒绝 for an author who wanted a part of the candidate: 3 sessions, 1 time each. None of the 3 authors tried to edit the candidate text.
- The 10-candidate case and the "已经把……" answer: 1 time each, in the same turn of B06, with no reproduction.
- Refused input in the paragraph: 1 author session (D01). In R03, the page refused the input in 2 of 2 attempts, and the network record shows no save request.
- 回到原来的章节 with the candidate out of the view: 1 session, 1 time, with no reproduction. The task told the author to scroll away and to go to a different Chapter.
- Input in the candidate text: possible in R03 (1 time) and R09 (1 time). No test edited a candidate and then clicked 接受.
- Status of the full record: partially reproduced. Only the refused input has an independent reproduction.

F-11:

- 2 of 32 author sessions (D01, D05). Their task told them to press Ctrl+Z. No author did this without the instruction.
- Three sessions have 12 undos of a decision (D01 1, D05 3, R03 8). The candidate came back each time. 6 were undos of 接受, and 6 were undos of 拒绝.
- A clean redo test after one undo of 接受, with the focus in the manuscript: 1 time (R03). Ctrl+Y and Ctrl+Shift+Z changed nothing. Screenshots of R03 and D05 show 重做 disabled.
- Two candidates open after the second undo: D05 1 time, R03 2 times.
- The typed sentence: 1 time (R03, attempt 3). The author typed 9 characters after 接受. The first Ctrl+Z removed them. The second Ctrl+Z took the Acceptance back. After a new 接受, 重做 was disabled and the sentence did not come back. The second reader says that the evidence is not sufficient. No valid redo test occurred between the second undo and the new 接受.
- Second reader on R03: reproduced, record partly supported. The risk of a test artifact is low for the four initial behaviors and medium for the extended conclusions.

Paths: `findings/F-13.md`, `findings/F-12.md`, `findings/F-11.md`, `sessions/R09/repro.json`, `sessions/R09/repro-check.json`, `sessions/R03/repro.json`, `sessions/R03/repro-check.json`, `sessions/R09/shots/0116-t2-req2.png`, `sessions/R03/shots/0044-a1-更多菜单.png`, `sessions/R03/shots/0050-a1-第二次撤销后.png`, `sessions/R03/shots/0191-a3-待确认段打字.png`, `sessions/R03/shots/0230-a3-重新接受后重做仍灰.png`, `sessions/B06/review.json`, `sessions/B06/shots/0058-t3-candidates-pending.png`, `sessions/C04/review.json`, `sessions/D01/review.json`, `sessions/D01/shots/0148-T4-submit-failed-3.png`, `sessions/D05/review.json`.

Limits:

- No real person did these tests. Simulated authors and reproducers did them.
- The tool put each character directly in the page. There was no real IME, no real keyboard, and no macOS.
- The study used one model (豆包 Seed 2.1 Pro 中). The answers of a different model can be different.
- The author sessions used a headless Chromium on Linux. R03 and R09 have no record of the browser environment and no record of the model calls. For them, the real model is an inference from the requests and the durations.
- Several synthetic authors used one instance at the same time. The wait times are not the times of one author. No test with only one author was done.
- These sessions had no injected fault.
- One R03 case closed the browser and opened the Project again in a new browser environment. No real day passed.
- The simulated authors read the accessibility structure of the page. A real person sees only the grey block and the two buttons. The study did not test if a real person finds that the candidate text is editable.
- A second F-13 path (typing in the paragraph during the Run) failed 2 of 3 times, with tool input only. It is not confirmed.
- The cause of the D01 failures is not known.
- The counts give no frequency for real authors.

## Intended design or defect

Three design-intent files give these results: `evidence/diagnosis/design-intent/candidates.md` (items 1a, 1b, 2, 4), `evidence/diagnosis/design-intent/conversation.md` (item 7), and `evidence/diagnosis/design-intent/undo.md` (items 3, 6, 9, 10). The check only read the documents and the source of the tested version. It ran no product code and no experiment. Thus each cause below is a reading of the source, and no run verified it.

F-13, mixed:

- Recorded design: after 3 refused `propose_edit` calls in one Run, the Host refuses each later call, and the model tells the author (ADR 0091; `crates/storyos-core/src/propose_edit.rs:14-16`). The count is for each Run. The confidence of the check for this mechanism is high.
- Recorded design: a refused call shows no step (UI standards), and internal names do not show in the answer (ADR 0142). Thus the author gets only the words of the model. The check found no record that discusses what the author sees in this case.
- Not examined: the rule that an open candidate refuses a new change of its paragraph. The evidence is the words of the model in R09 and the controls. The study has no refusal record of the Server. Confidence: medium. The known-issue check found this rule later, in Issues #2238 and #1457.
- D01: the check gives "not sure". It cannot say if the D01 failures are design, a known limit, or a defect. Its one explanation is an inference with low confidence.
- Addition of this draft, not in the design-intent files: line 149 of `docs/design/ui-standards.md` gives the row "章 · 没有改的一处" with the sentence "这段有待处理的建议，这次没有改。" for a refused location where an open candidate holds the paragraph. The source has this sentence at `apps/web/src/proposal-location-links.tsx:9`. The screenshot `sessions/R09/shots/0116-t2-req2.png` does not show this row, and a search of the R09 text records finds no such sentence. The study did not examine when the page shows this row. The table of pull request #2532 gives the answer: the row shows when a part of the locations opens, and not when StoryOS refuses the full call.
- Category: BUG comes from the coordinator. The record says that the category depends on the two causes that are not known. The reviewer of C04 put the open-candidate case in UX.

F-12:

- Recorded design, confidence high: one decision for each Proposal Operation and no control for the whole set (UI standards, ADR 0071). A paragraph with an open candidate takes no input (ADR 0125). The candidate text is editable in its place before the decision (UI standards).
- Likely defect, confidence medium: validation does not compare the candidate text with the paragraph (`crates/storyos-core/src/prose_change_locations.rs:59-118`). The source shows this directly. That the model sent paragraphs with no change in B06 is an inference, because the check did not read the tool calls of that Run.
- Likely defect, confidence medium: the host instructions ask the model to say "what you changed" (`crates/storyos-adapter-volcengine-responses/src/wire.rs:50-53`). That this instruction caused the answer is an inference, and no control experiment was done. The Host does not change the text of the model (ADR 0111, ADR 0142).
- Not examined: 回到原来的章节 and the position of the candidate, and a sentence that says that the candidate text is editable.

F-11:

- Recorded design, confidence high: an Acceptance has no redo (ADR 0153), and Author Undo takes a Rejection back (ADR 0157). The agreement with the exact sequence of the tests has medium confidence.
- No record: the code clearly gives no description of the undo, but the check found no record that decides this.
- Not examined: the typed sentence after an Acceptance.

## Impact

- F-13: an author who asks for a new version of an open candidate gets no new candidate from that Run. The author must click 拒绝 or 接受 and send the request again. The text that the assistant prepared stays only in the conversation.
- F-13, times: the 5 first attempts of R09 took 27 to 54 seconds each. C04 took approximately 2 minutes 9 seconds from the request to the new version. Other synthetic authors used the same machine then (9 to 14 browsers during R09), so these are not the times of one author.
- F-12: the author does more steps. The independent review judged the 6 related tasks as completed.
- F-11: after Ctrl+Z of a decision, the author gets no redo and clicks 接受 or 拒绝 again. One more Ctrl+Z can show an old candidate with no explanation.
- Saved text: the F-13 and F-12 records show no lost manuscript text. A failed Run changed no text and no candidate, and a refused input sent no save request. The one exception is the typed sentence of F-11 (9 characters, 1 time, evidence not sufficient).

## Options

These are options, not decisions. The sizes and the risks are estimates of this draft. No study record gives a size.

- A (S): show one fixed sentence of the product when a Run opens no Proposal because of an open candidate, and point to that candidate. Risk: the study does not know if the refusal reason gets to the page. A new sentence needs a decision of the author (UI standards).
- B (M to L): the new candidate replaces the open one. Risk: this changes the rule of Issues #2238 and #1457, the author can lose edits in the old candidate, and the Author Undo Order gets a new case.
- C (S): open no Proposal Operation for a paragraph with the same text, and change the host instruction. Risk: the words of the model stay variable, and the cause of the answer is an inference.
- D (no work): keep the behavior. Risk: the author depends on the answer of the model for the reason and the next action.

Recommendation of this draft: A and C first. Their estimated sizes are small, and they change no ADR that the check read. A needs decision 1, and C needs decision 3.

## Acceptance criteria

Each criterion applies only when the related decision asks for the change.

- F-13: with an open candidate, ask for a change of the same paragraph. Use the two wordings: one that says that the candidate is open, and one that says only "再改一版". The result is a new candidate, or one fixed sentence of the product. The sentence says which paragraph, why, and what to click, and it does not depend on the answer of the model.
- F-13: do this 5 times. The page and the answer name only controls that the page has.
- F-13: when a Run puts no change in the manuscript, the page shows that the Run tried and failed, with the reason and the next action. This also applies to repeated attempts and to a manuscript with no candidate.
- F-13, keep: after 拒绝 or 接受, the same request opens a candidate. With an open candidate, a request for a different paragraph opens a candidate. A failed Run changes no manuscript text, no open candidate, and no characters that the author typed during the wait.
- F-13: first use a real IME to find if input in the same paragraph during the Run stops the candidate.
- F-12: a paragraph with no change of text gets no candidate. The count of candidates is the count of changed paragraphs.
- F-12: before an Acceptance, the answer does not say that the manuscript changed.
- F-12: edit a candidate and click 接受. The manuscript has the edited text, and the other paragraphs do not change. No test did this in the study.
- F-12: input in a paragraph with an open candidate changes no manuscript text and sends no save request. Do it with typing, Backspace, Enter, paste, and a real IME.
- F-12, if the author decides so: after 回到原来的章节, the open candidate is in the view.
- F-11: use the 6 criteria in section "验收标准" of `findings/F-11.md`, after the decisions of draft H-02 and decision 6.

## Regression entry

No fixed-seed sequence shows these problems. The study did not run the real-model sequences 127 to 146, and `regression/sequences/` has no file for them. Sequences 127 to 129 type during a Run. None of the sequences asks for a second change of a paragraph with an open candidate.

Do the manual steps in section "最短步骤" of `findings/F-13.md`, `findings/F-12.md`, and `findings/F-11.md`.

With a running instance and the real model, `node harness/seq/runner.mjs --batch 132 138 --workers 2` runs the related sequences (`regression/README.md`). Sequence 132 types in a paragraph with an open candidate. Sequences 133 to 135 undo a Rejection. Sequences 136 to 138 undo an Acceptance and then press redo. The study did not run this command.

The pass conditions of these sequences follow the recorded design. They find an accidental change of that design, but they do not test the acceptance criteria. Each sequence has only one candidate. A new sequence for F-13 must open a candidate, ask for a change of the same paragraph, examine the result, click 拒绝, and send the request again.

## Priority

This order is a proposal of this draft.

1. F-13: in the tested model, each first attempt with an open candidate failed (R09 5, C04 1), and the page showed no reason. This order needs decision 1.
2. F-12, option C: two likely defects with a small estimated size. This order needs decision 3.
3. F-11: two of its four parts are recorded design, one has no record, and one was not examined. Do it after decisions 3 and 4 of draft H-02 and after decision 6.
