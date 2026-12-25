# H-09 · Structure commands: the limit of 10 in one minute, and no move of a Chapter to another Volume

Candidate draft from "StoryOS 模拟作者实验 01". The author decides whether to publish it. Evidence paths are relative to the study folder. Source paths are relative to the product repository.

Terms: a "unit" is one new Command Challenge in the `shared` Challenge Rate Class. The "second reader" compares a reproduction record with the raw events. "Tool input" is direct insert of each character, with no key event and no IME.

## Items that wait for the author

7 items.

1. F-21: keep the budget of 10 units and change only the page, or also change the budget. ADR 0038 records the budget.
2. F-21: decide if "……未确认……请重试" with no wait is a defect, and decide the sentence for a refused command.
3. F-20: decide if the author can move a Chapter to another Volume.
4. F-20: decide "do" or "do not" for each of the five other items. Decide version history together with draft H-02.
5. F-19: after a change of earlier text, keep the current behaviour, show an entry to "核对前后矛盾", or add a prompt.
6. F-19: for a change of one name in the full book, keep "replace one match only" or not. Decide if a request to the assistant is the official path.
7. F-19: for the stale search list, keep it, mark it as stale, or update it.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-21, F-20, and F-19. The known-issue check is a text search, not proof. For F-20 and F-19, it did not search the bodies of the pull requests. The study did not test commits after `b0cbd8b7`. The section "Intended design or defect" comes from a different check. That check read only documents and source, thus its "no record" does not include the Issues.

- **F-21: the limit is decided, some of its effects are not.** ADR 0038 and Issue #880 (closed) keep 10 units for each minute. The author selected the sentence of the Chapter switch on 2026-11-18 (Issue #1689, closed). That ticket adds "no control, no count of seconds", thus a wait time on the page (option B) goes past that decision. Issues #1679 and #2188 (closed) give the automatic wait to other commands, and they do not name create, rename, or move. The check found no record for three points: create, rename, and move with no wait, the late delete with no sentence, and the input that is lost during the wait.
- **F-20: one part is decided.** Issue #257 (closed) says "Do not move a Chapter between Volumes", but only as the scope of that ticket. No later Issue adds or refuses the move. By two decisions of 2026-12-12, the author adds no Memory Entry by hand, and a place for an outline or notes is "not now" (Issues #1873 and #2223, closed). No Issue names a version history or a recycle bin.
- **F-19: related records only.** Issue #270 (closed) refuses a change of many matches in one step. Issue #2092 (closed) puts "a replace function" out of its scope. It knows that the result list can be old, but it does not ask for an update of the list. The check found no Issue for the absent notice about later text.

## Problem

**F-21 (P2, PERFORMANCE).** In one clock minute, a Project accepts 10 units. The network records show two requests for a new Chapter, thus a new Chapter uses 2 units. The Server refuses the next command until the next minute starts. No sentence gives the wait time. Each command shows a different result:

- A Chapter switch shows "操作有些频繁，稍等片刻会自动打开这一章。" and opens the Chapter automatically after the minute ends.
- A refused create shows "创建未确认，标题已保留。请按 Enter 重试。". In 1 Project, 2 presses of Enter in the same minute gave the same sentence again.
- When the create passes and the open is refused, the page shows the sentence of the Chapter switch and opens the new Chapter later.
- A rename shows "重命名未确认，标题已保留。请按 Enter 重试。" (1 time). The test did not show if the page tries again.
- A move shows "移动未确认。请重试。".
- A delete shows nothing. The Chapter goes out of the manuscript tree immediately, but the delete runs in the next minute (2 times).

**F-20 (P2 for one item, CAPABILITY-GAP).** The sessions found no way to move a Chapter to another Volume. No menu has a row for this, and "上移" is disabled at the first position of a Volume. `findings.json` gives P2 with a note: P2 applies only to this item. Five other items are P3, for example no version history. The first level of the full record was P3. The coordinator increased it after an objection of the checker.

**F-19 (P3, CAPABILITY-GAP).** The author changes a fact in an early Chapter. The page shows nothing about later text with the old fact. "搜索稿件" has no replace. After the author edits a match, the result list keeps the old sentences and the old count.

## Evidence

- F-21, author sessions: 1 of 32 (D06). The Server refused the 11th Chapter switch in one clock minute. The switch completed approximately 13 seconds later. Automation set the rate of these switches. The checker counted the network records of all 32 sessions and found only this one refusal.
- F-21, R12: an independent reproducer used 18 new Projects. 2 were void and 16 were valid. 8 Projects tested the limit. In 8 of 8, 10 units passed in one clock minute and the Server refused the 11th. The wait was 15 to 54 seconds.
- F-21, R12, simulated person speed (1 Project): the tool typed each title at 250 ms for each character, with one new Chapter approximately each 5 seconds. The Server refused the 6th create in the same minute. 2 presses of Enter failed.
- F-21, R12, refusal counts: create 3 times (3 Projects) and open after a create 3 times (3 Projects). Switch 3 times (2 Projects), rename 1 time, and move 3 times (2 Projects). A delete ran late 2 times (2 Projects).
- F-21, second reader: partially reproduced, and the record is partly supported. The reproducer wrote 10 of 16 and "reproduced". The risk of a tool effect is low for the limit and medium to high for the effects on input.
- F-21, input during the wait: three effects occurred 1 time each, only with tool input at approximately 390 to 590 characters each minute. The effects are: text not accepted, focus lost when a late delete ran, and one paragraph divided between two Chapters. No test with a simulated IME or a real IME confirmed them. With no limit, 6 of 6 inputs after a create went into the manuscript.
- F-20: 8 of 32 sessions, with 11 candidate problems. The move to another Volume: 1 session (B08) had this task, made 1 attempt, and failed. The move has no independent reproduction. R19 reproduced only "no recycle bin and no version history", 1 time, in a small Project.
- F-19: 5 of 5 sessions with this task saw no prompt. The screenshots are from 3 to 11 seconds after the change. The stale list occurred in 2 sessions, 1 time each. F-19 has no reproduction and no second reader.
- Records: `findings/F-21.md`, `findings/F-20.md`, `findings/F-19.md`, `sessions/R12/repro.json`, `sessions/R12/repro-check.json`, `sessions/R12/net.jsonl`, `sessions/D06/net.jsonl`.
- Screenshots: `sessions/R12/shots/0620-p18-human-speed-outline.png`, `sessions/R12/shots/0275-p2b-after-rename.png`, `sessions/R12/shots/0282-p2b-after-moveup.png`, `sessions/R12/shots/0373-p2c-delete-during-limit.png`, `sessions/B08/shots/0144-t6-top-of-volume-moveup-disabled.png`, `sessions/B08/shots/0148-t6-volume-menu.png`, `sessions/E04/shots/0162-e4-done-stale-search.png`.

Limits:

- No real person, no real keyboard, and no real IME did these tests (`BLOCKED.md`, BL-03). The tool put each character directly in the page.
- The "person speed" was a simulation, in 1 Project only. The other 7 limit Projects used tool speed.
- The author tool has no drag command. Thus no session tested a drag between Volumes.
- "The next day" was an immediate reopen in a new browser environment (BL-06).
- No count of the limit uses an injected fault. The one R12 attempt with an injected delay is not in these counts.
- Many synthetic authors used one isolated test instance. Each Project got exactly 10 units in each minute, thus this load did not cause the limit. The study did not examine the budget of the production instance.
- In the D06 session, the screenshot does not show the area of the limit sentence. The record cannot tell if the sentence showed.
- During the limit, undo worked 1 time and had no effect 1 time. The cause is unknown.
- The study gives no frequency for real authors.

## Intended design or defect

The design-intent check read the documents and the source of version `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. The check ran no build, no test, and no new experiment. Each cause below is a result of reading, not of a test. For F-21, the R12 network records agree with the reading. See `evidence/diagnosis/design-intent/candidates.md` (items 5, 6a, 6b, 8a, 8b) and `evidence/diagnosis/design-intent/memory.md` (item 7).

- F-21, the limit: recorded design. ADR 0038 and the protocol document §5.2 give the `shared` class 10 units in each UTC-aligned minute, then `429` with `Retry-After` (`crates/storyos-application/src/challenge_rate_class.rs:18-23`). By the source, a decision on a candidate, a message to the assistant, and an export also use this budget. No session measured a refusal of these commands.
- F-21, the Chapter switch: the sentence and the automatic wait are intended in code. The UI standards have no sentence for the limit. Issue #1689 records this sentence.
- F-21, create, rename, and move: likely defect. They have no wait step (`apps/web/src/owned-command.ts:87-108`), so the immediate second try gets a refusal. "未确认" is not accurate, because the Web Client did not send the command.
- F-21, the delete: the check did not judge the delete with no sentence.
- F-21, the input during the wait: the check did not examine it. The finding record has only time agreement from 1 attempt each.
- F-20, the move: intended in code, with no specific record. `UpdateChapterInput` has `title`, `order`, and `expected_tree_revision`, and no Volume field (`crates/storyos-contracts/src/release1_update_chapter.rs:42-49`). The check found no record that says "do not" or "planned". The known-issue check found the scope line of Issue #257.
- F-19, no prompt: the check found no code that compares later Chapters with changed earlier text. It found no record and no plan for this case.
- F-19, no replace: recorded design. Baseline S2-REQ-006 requires a direct replace of one visible match only.
- F-19, the stale list: intended in code, with no record. The search runs again only when the text in the search field changes or an IME composition ends there (`apps/web/src/manuscript-search.tsx:111-139`).

## Impact

- F-21: an author who makes or sorts many Chapters in one minute waits until the next minute starts. The maximum is approximately one minute. Typing and save in an open Chapter continued during the limit.
- F-21: an author who obeys "请按 Enter 重试" in the same minute gets the same sentence again (1 Project).
- F-20: an author with two or more Volumes finds no menu row to put a Chapter in a different Volume. The records have no tested bypass.
- F-19: an author must search for the old word or ask the assistant. In 5 of 5 sessions, one message to the assistant gave the places in later text, after 48 to 79 seconds. These sessions used one model, with many synthetic authors at the same time.
- These records show no loss of saved text. In 2 attempts with tool input, a part of the text typed during the wait did not go into the manuscript.

## Options

No option is decided. The sizes (S, M, L) and the risks are estimates of this draft. No study record gives them.

- A (S): give create, rename, and move the wait of the Chapter switch. Risk: a command that waits can complete while the author types. In R12, a late delete ran and the manuscript lost focus (1 time, tool input).
- B (S to M): show the wait time from `Retry-After`, and a waiting state for a late delete. Risk: Issue #1689 adds "no count of seconds", and the product rules require a decision of the author for each new UI value.
- C (M): change the budget, for example 1 unit for a new Chapter. Risk: this changes a decision that ADR 0038 and the protocol document record.
- D (M to L): add the move to another Volume. Risk: a contract change. If this is a new Forward command kind, the product rules require its Author Undo Disposition.

Recommendation of this draft: A and B first. Their estimated sizes are small, and they keep the budget of ADR 0038. A needs decision 2. B needs decision 2 for its sentences. C needs decision 1, and D needs decision 3.

## Acceptance criteria

- In a new Project, at one new Chapter each 5 seconds, 8 creates complete, or the page gives the reason and the wait time.
- An author who presses Enter as the page tells does not get the same "创建未确认" sentence again and again.
- A refused create, switch, rename, move, or delete shows the same type of sentence, with the wait time.
- A command that did not run does not show "未确认", and a late delete shows a waiting state in the manuscript tree.
- With real keys and with a real IME, input before a new Chapter opens goes into that Chapter, or the page refuses it with a sentence.
- When a late delete completes, the manuscript keeps the focus and the typed text goes into the current Chapter.
- Typing and save in an open Chapter continue during the limit, and a refused Chapter switch opens automatically.
- If the author decides to add the move: the author moves a Chapter to another Volume and back. The Chapter count and the text stay the same.
- After an edit of a match, the search list and the count agree with the manuscript, or show that they are stale.

## Regression entry

The study has no automated regression for these problems. The study planned sequences 246 to 248 (14 Chapter switches each) and did not run them (`regression/failures.md`). The sequence files do not exist: the files in `regression/sequences/` stop at `seq-0245.json`. The runner of the other sequences makes its steps slow to prevent the limit.

With a running instance, `node harness/seq/runner.mjs --batch 246 248 --workers 1` makes these sequences. This command follows `regression/README.md`. The study did not run it. These sequences test only the Chapter switch.

No sequence has a move to another Volume or a "搜索稿件" operation. For these and for create, rename, move, and delete, do the steps in "最短步骤" of `findings/F-21.md`, `findings/F-20.md`, and `findings/F-19.md`.

## Priority

This order is a proposal of this draft.

1. F-21, options A and B: a likely defect with a small estimated size. This order needs decision 2.
2. F-21, decision 1.
3. F-20, after decision 3.
4. F-19, after decisions 5 to 7.

Dependencies: draft H-02 has the decision on recovery of deleted or undone Chapters. Draft H-05 has F-09, which is input with no focus in the manuscript. The F-21 record puts input before a new Chapter opens in the same class as that finding. Do a test with real keys and a real IME before work on that input.
