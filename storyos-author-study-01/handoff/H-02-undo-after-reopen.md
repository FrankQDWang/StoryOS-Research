# H-02 · Undo after a reopen removes saved text and full Chapters, with no redo and no recovery

Candidate draft from "StoryOS 模拟作者实验 01". Tested version: `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. Evidence paths are relative to the study folder. Source paths are relative to the product repository.

In this draft, "a reopen" means that the author closes the browser and opens the Project again.

## Items that wait for the author

5 items.

1. F-01: decide if Author Undo can take back saved text and an author-made Chapter after a reload. "Options" gives the choices.
2. F-01: decide the severity. The coordinator gave P1. The reproducers of R13 and R19 proposed P0.
3. F-01 and F-11: decide if the screen must say what an Author Undo took back. The check found no record that decides this.
4. F-11: decide if a Rejection stays in the Author Undo Order. Decide also what follows the undo of an Acceptance: a redo, a sentence that tells the author to press "接受" again, or no change.
5. F-11: decide if a new test must examine one more case first. In R03, the author wrote a sentence after an Acceptance, pressed Undo two times, and pressed "接受" again. The sentence did not come back, and "重做" was disabled. This is 1 observation with weak evidence.

Draft H-07 has the decisions of F-12. For F-11, draft H-07 refers to items 3 and 4 of this draft.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-01, F-11, and F-12. The known-issue check is a text search of the Issues and the pull requests of the product repository, and of the commits after `b0cbd8b7`. A second AI program opened each cited record. The check is not proof. The study did not test commits after `b0cbd8b7`. This check is not the design-intent check of "Intended design or defect".

- **F-01: decided as intended design.** Issue #2577 (closed) says that the undo history of the page is in memory and that a reload starts with an empty history. Pull request #2584 says that the key goes to Author Undo when the page has no step, for example after a reload. Its ADR 0151 rejects a durable redo at the Server. Pull request #2588 (ADR 0152) says that the undo of a new Chapter removes that Chapter. The two pull requests merged before the tested commit. The check found no record that gives "the screen has no way to get the removed text and Chapter back" as a problem.
- **F-11: decided as intended design** (Issues #2563 and #2577, closed; ADR 0153 and ADR 0157). The check found no record for the subject of item 3 or for the case of item 5.
- **F-12, the part in this draft: decided as intended design.** The refused input and the sentence "请先接受或拒绝。" are the rule that the author selected on 2026-12-18 (Issues #2351 and #2358, closed; ADR 0125).

## Problem

**F-01 (P1, DATA).** The author saves text, then reloads or reopens the Project. The page shows the Chapter of the latest change. Each press of the Undo key then removes one saved step. When the Chapter shows "本章 0 字", the next press removes the author-made Chapter from the tree. After such an Undo, "重做" is disabled. The only sign is the line "正在撤销…", which shows for a moment. With no reload, the same loss occurs when a press takes back the "创建章" action.

**F-11 (P2, MENTAL-MODEL).** The author presses Undo after "接受". The paragraph shows its earlier text, the candidate comes back, and "重做" is disabled. One more press brings back a candidate that the author rejected before that Acceptance. No text on the screen says what the press took back. The author can press "接受" or "拒绝" again.

**F-12 (P3, UX).** This draft uses one part of F-12. A paragraph with an open candidate takes no input, and the card shows "请先接受或拒绝。". The undo of a decision opens the candidate again. In R03, a paragraph in that condition refused the input (1 attempt).

## Evidence

- F-01, author sessions: 1 of 32 (D04), and one related session (D03). In D04, the page refused the Undo and showed a sentence. No author session lost text or a Chapter in this way. No author session pressed the Undo key as its first action after a reload or a reopen.
- F-01, full loss after a reopen (text, then the Chapter, then no redo): R13 4 of 4 attempts with a reopen. R19 2 of 2 attempts after a reopen, and 1 of 1 after a reload only. One more R19 attempt had one press after a reopen and lost one step.
- F-01, Undo of "创建章" with no reload: R13 2 of 2, R19 3 of 3.
- R19 attempt A2: 63 presses emptied a Project of 119 characters with one author-made Chapter. Only the empty 《第一章》 stayed. The count of 119 includes 4 paragraph breaks. Redo tests, a search for recovery entries, and one more reopen were between the presses.
- Exports of A2: the export before the Undo has two Chapters with six paragraphs. The export after the Undo has only 《第一章》, and its last paragraph does not have "那句话。".
- Size of one step, with tool input only. Simulated IME input: 1 to 4 characters (R19). Text typed with no pause: one paragraph of 14 to 22 characters (R13). After a reload: one paste of 2988 characters (sequence 0060).
- Recovery: R19 opened the menus, the settings pages, "搜索稿件", "历史对话", and "导出稿件", with a screenshot of each. It found no recycle bin and no version history.
- F-11: 2 of 32 author sessions (D01, D05). The task told the two authors to press Ctrl+Z after a decision. D01, D05, and R03 have 12 undos of a decision: 6 of "接受" and 6 of "拒绝". The candidate came back each time.
- F-11, redo: R03 has 1 clean test of the redo keys after one undo of "接受". Screenshots of the disabled "重做" support the other cases. The earlier rejected candidate came back 1 time in D05 and 2 times in R03.
- F-12: 6 of 32 author sessions for the full finding. The refused input occurred in 1 of them (D01), 1 time. R03: the page refused the input in 2 of 2 attempts. The record gives "partly reproduced" for the full finding.
- Second reader: R13, R19, and R03 each have the result "reproduced", and each record is "partly supported". Some counts in the records mix conditions or are too high. The risk of a test artifact is low for the core behavior and medium for the quantities and the speeds.

Paths: `findings/F-01.md`, `findings/F-11.md`, `findings/F-12.md`, `sessions/R13/repro-check.json`, `sessions/R19/repro-check.json`, `sessions/R03/repro-check.json`, `sessions/R19/a2-undo.log`, `sessions/R19/exports/a2-before-undo.txt`, `sessions/R19/exports/a2-after-undo.txt`, `sessions/R19/shots/1317-a7-more-menu-right-after-chapter-gone.png`, `sessions/D04/shots/0178-t5-undo-cross-chapter-alert.png`, `sessions/R03/shots/0044-a1-更多菜单.png`, `sessions/R03/shots/0050-a1-第二次撤销后.png`, `sessions/R03/shots/0063-a1-待确认段打字后.png`, `regression/sequences/seq-0060.json`.

Limits:

- No real person, no real keyboard, and no real IME did these tests. The browser was headless Chromium on Linux with the Ctrl keys. No test used ⌘Z on macOS.
- A tool made the input. The size of one step is a result of the tool input only.
- The tool sent each press as a separate key. No test held a key down. Do not use the "held key" statement of the R13 record.
- "The next day" was a new browser context after approximately 1 second to some minutes. The tests do not show if the undo history ends after a time or has a depth limit.
- A headless page always has the keyboard focus. In a normal browser, the focus is possibly in the address bar after a restore.
- The tests injected no fault.
- Other synthetic authors used the same instance. The records show no effect on these findings: the results were the same at each recorded machine load.
- Each Chapter had 53 to 60 characters, and each Project had 109 to 119 characters. The count of 63 presses is not a result for a manuscript of real length.
- R19 measured "正在撤销…" for 9 to 248 ms (median 85 ms, 95 measurements) on a local Server. The second reader expects a longer time in a real deployment.
- No one examined the Server data. R19 did not examine the list behind "归档" on the home page. Thus "no recovery" is true only for the examined surfaces. No test pasted an export back.
- F-11: the screenshots show the screen 0.7 to 2 seconds after the press. The study did not verify if "正在撤销…" showed before that.
- F-11 and F-12 need the real model. R03 has no model call record, so the evidence for the real model is indirect.
- The R13, R19, and R03 folders have no record of the browser environment. R19 had a read-only script in the page, and no control ran without it.
- The study gives no frequency for real authors.

## Intended design or defect

Recorded design, not an implementation defect, for these behaviors:

- F-01: `docs/design/ui-standards.md` ("Manuscript") says that a change from before the load goes back through the Server, one for each press, with no redo. ADR 0151 says that a reload ends the steps of the page, and it rejects a durable redo at the Server. The check reads ADR 0150 as a requirement for Undo after a reload. ADR 0150 keeps no durable redo. ADR 0152 gives the Undo of a new Chapter. ADR 0156 excludes only the first Chapter of a new Project.
- F-11: ADR 0153 says that an Acceptance has no redo and that the card comes back after its undo. ADR 0157 says that Author Undo takes a Rejection back and that a decision has no redo.
- F-12: ADR 0125 gives the refused input. Other parts of F-12 are likely defects, and draft H-07 has them.

Not recorded:

- The check found no record that discusses the loss of a Chapter together with its text. It found no record that lists this loss as a known limit.
- The code shows no description of what an Undo took back. The check found no record that decides this.
- The check did not examine the F-11 case of item 5.
- The check read only the documents and the source in the repository. It did not read the GitHub Issues that the records cite.

Likely cause: a reload ends the Page Undo Steps, so each press asks for an Author Undo of the Author Undo Frontier. Redo reads only the redo list of the page, and the Server has no redo command. "创建章" is an ordinary author action, so Author Undo removes the Chapter. After the undo of an Acceptance, the Frontier is the earlier Rejection. Product source: `apps/web/src/chapter-edit-history.ts:318-319`, `apps/web/src/manuscript-editor.tsx:500-521`, `crates/storyos-adapter-postgres/src/structural_authority_settlement/compensation.rs:56-113`.

The check read this cause from the documents and the source. It ran no build and no test, and no run verified the cause (`evidence/diagnosis/design-intent/undo.md`, `evidence/diagnosis/design-intent/candidates.md`). The check gives high confidence for the mechanism. It gives medium confidence that the Rejection rule agrees with the sequence of the experiment. The network records agree with the mechanism: each Undo after a reload has one undo request, and the records have no redo request.

## Impact

In the tests, an author who pressed Undo after a reload lost saved text. One more press in an emptied author-made Chapter removed that Chapter. The examined surfaces gave no way to get the text or the Chapter back. The author must type the text again or use a copy from before the Undo. An author who undoes a decision gets no redo and can see an earlier rejected candidate again. That author loses no text and can press "接受" or "拒绝" again. The study does not show how frequently a real author presses Undo after a reopen.

## Options

Each cost is an estimate of this draft. No option is decided. The finding record gives three choices, and they are options A, C, and D. Option B is an addition of this draft.

- **A. Keep the behavior and record the limit in an ADR.** Cost S. Risk: the loss stays possible.
- **B. Keep Author Undo. Add a sentence that stays and names what each Author Undo took back. Name the Chapter before the Undo of a Chapter with text.** Cost S to M. Risk: the UI standards need a new sentence, and the author gets no recovery.
- **C. Add recovery: a redo of Author Undo, or a way to restore a removed Chapter.** Cost L. Risk: ADR 0151 rejected a durable redo at the Server, and a new Forward command kind must declare its Author Undo Disposition (ADR 0076).
- **D. After a load, the key starts no Author Undo for actions from before the load.** Cost M. Risk: it reverses the requirement that the check reads in ADR 0150. It also removes the recovery of draft H-01, which is a reload and then one "撤销".

Recommendation of this draft: B first. It reverses no recorded decision, and it keeps the H-01 recovery. With B, the loss stays possible. The author decides.

## Acceptance criteria

The decision of the author selects the criteria. With option A, only the last criterion applies.

- B, C, or D: a press that removes a Chapter shows a sentence with the Chapter title. The sentence stays on the screen until the author can read it.
- B or C: after an Author Undo of a change from before the load, the screen says what the press took back.
- C: after Undo removes a Chapter with text, the author can restore the Chapter and its text, also after a reload. An export after the restore is the same as the export before the Undo.
- D: after a reopen, Undo presses with no new input change no saved text and no tree item.
- Each option: Undo in the assistant input, in "搜索稿件", and in the Project settings changes no manuscript text. When the latest text change is in another Chapter, Undo changes nothing and shows "无法撤销：最近的修改在《章名》里，请先到那一章撤销。".

## Regression entry

No fixed-seed sequence fails today because of this problem. Nine fixed-seed sequences get to the same behavior and pass, because their expected results follow the recorded design. Sequences 0053, 0060, 0064, and 0079 undo saved text after a reload. Sequences 0033, 0037, 0058, 0069, and 0071 undo a new, empty Chapter. No sequence removes a Chapter that has text.

The instance must be in operation (`sh harness/stack.sh status`). Replay from the study folder:

`node harness/seq/runner.mjs --replay regression/sequences/seq-0064.json`

One self-contained script covers F-01 after a reopen. Run it from the study folder, with the instance in operation:

`node regression/scripts/f01-undo-after-reopen.mjs 48`

The argument is the number of the synthetic user (default 47). The script makes a new Project. It has 6 positive controls, and one more that runs only when the presses of Control+Z change nothing. A positive control is a step that must pass before the script gives a result. The script types two paragraphs in a new Chapter, waits for the save, and opens the Project again in a new browser context. It presses Control+Z until the Chapter is not in the tree, with a maximum of 80 presses. Then it tries the two redo keys and the "重做" row of "更多", and it reopens one more time.

- Exit code 1 means that the problem is present: the undo removed saved text or the Chapter, and no redo key, no "重做" row, and no second reopen brought it back.
- Exit code 0 means that the problem is absent. Exit code 2 means that the run is blocked: the instance is down, a positive control did not pass, or the page or the Server did not do the undo.
- At the tested version, each recorded run with the default settings gave exit code 1. The note `evidence/regression-scripts/f01-undo-after-reopen.md` (Chinese) gives the first runs, and `regression/rerun-check.json` gives the latest run.
- With option A or B, the exit code stays 1, because these options add no way back. If a repair adds a different way back (for example a recycle bin), add it to step 9 of the script. Until then, the script does not use that way back, and the exit code stays 1.
- The script does not examine these acceptance criteria: the sentence with the Chapter title, an Undo of "创建章" with no reload, the export before and after the Undo, and Undo in other input fields. It records only the notices that stay on the page.
- The script uses tool input in headless Chromium on Linux, and it types the text. It does not press Undo as the first action with no click, and it does not paste.

The manual script is steps 1 to 7 in "最短步骤" of `findings/F-01.md`. R13 did these steps one time, with a paste from the tool. A new fixed-seed sequence can start from 0064 and 0071 and use the steps of the script. Set the expected results of the script and of a new sequence after the decision of the author.

F-11 has no automated regression. The study did not run the real-model sequences 127 to 146. Draft H-07 has that entry.

## Priority

Suggested order: second, after H-01. H-01 has F-02, which is the only P0 finding. The author decides the order. Make decision 1 together with H-01, because option D removes the H-01 recovery. Draft H-07 refers to decisions 3 and 4.
