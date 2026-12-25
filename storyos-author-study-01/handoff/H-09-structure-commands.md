# H-09 · Structure commands: the limit of 10 in one minute, and no move of a Chapter to another Volume

Candidate draft from "StoryOS 模拟作者实验 01". The author decides if it is published. Evidence paths are relative to the study folder.

Terms: a "unit" is one new Command Challenge in the `shared` Challenge Rate Class. The "second reader" compares a reproduction record with the raw events.

## Items that wait for the author

5 items.

1. F-21: keep the budget of 10 units and change only the page, or also change the budget. A budget change needs an ADR.
2. F-21: decide if "……未确认……请重试" with no wait is a defect, and decide the sentence for a refused command.
3. F-20: decide if the author can move a Chapter to another Volume.
4. F-20: decide "do" or "do not" for each of the five other items. Decide version history together with draft H-02.
5. F-19: decide on a prompt after a change of earlier text, and on the stale search list.

## Problem

**F-21 (P2, PERFORMANCE).** In one clock minute, a Project accepts 10 units. A new Chapter uses 2. The Server refuses the next command until the next minute starts. No sentence gives the wait time. A Chapter switch shows "操作有些频繁，稍等片刻会自动打开这一章。" and opens later. A create shows "创建未确认，标题已保留。请按 Enter 重试。", and Enter gives the same sentence again. A move shows "移动未确认。请重试。". A delete shows nothing: the Chapter goes out of the manuscript tree immediately, but the delete runs in the next minute.

**F-20 (P2 for one item, CAPABILITY-GAP).** The author cannot move a Chapter to another Volume. No menu has a row for this, and "上移" is disabled at the first position of a Volume. P2 applies only to this item. Five other items are P3, for example no version history.

**F-19 (P3, CAPABILITY-GAP).** The author changes a fact in an early Chapter. The page shows nothing about later text with the old fact. "搜索稿件" has no replace. After the author edits a match, the result list keeps the old sentences and count.

## Evidence

- F-21: 1 of 32 author sessions (D06). The Server refused the 11th Chapter switch in one minute, and the switch completed approximately 13 seconds later.
- F-21, R12: 16 valid attempts, each in a new Project. In 8 of 8 Projects with a limit test, 10 units passed and the 11th was refused. The wait was 15 to 54 seconds. At one new Chapter each 5 seconds, the 6th create was refused and 2 presses of Enter failed (1 Project).
- F-21, second reader: partially reproduced, with a low tool-effect risk for the limit. Input lost during the wait occurred 3 times, only with fast tool input, and is not confirmed.
- F-20: 8 of 32 sessions. The move to another Volume: 1 session (B08), 1 attempt, failed, no reproduction.
- F-19: 5 of 5 sessions with this task saw no prompt. The stale list occurred in 2 sessions, 1 time each. No reproduction, no second reader.
- Paths: `findings/F-21.md`, `findings/F-20.md`, `findings/F-19.md`, `sessions/R12/repro-check.json`, `sessions/R12/shots/0620-p18-human-speed-outline.png`, `sessions/B08/shots/0144-t6-top-of-volume-moveup-disabled.png`, `sessions/E04/shots/0162-e4-done-stale-search.png`.

Limits: no real person did these tests. The tool put each character directly in the page, with no real IME, and it simulated the "person speed". No drag was tested. "The next day" was an immediate reopen. No count of the limit uses an injected fault. Many synthetic authors used one isolated instance. The study gives no frequency for real authors.

## Intended design or defect

The design-intent check read the documents and the source of version `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. No run verified a cause. See `evidence/diagnosis/design-intent/candidates.md`.

- F-21, the limit: recorded design. ADR 0038 and the protocol document §5.2 give the `shared` class 10 units in each UTC-aligned minute, then `429` with `Retry-After` (`crates/storyos-application/src/challenge_rate_class.rs:18-23`). A new Chapter sends two commands.
- F-21, the page: likely defect. Create, rename, and move have no wait step (`apps/web/src/owned-command.ts:87-108`), so the immediate second try gets a refusal. "未确认" is not correct, because the Web Client did not send the command. The check did not judge the delete with no sentence.
- F-20: no recorded defect. Update Chapter has only `title` and `order` (`crates/storyos-contracts/src/release1_update_chapter.rs:42-49`). No record says "do not" or "planned".
- F-19: no replace is recorded design (baseline S2-REQ-006). The stale list is intended in code, with no record (`apps/web/src/manuscript-search.tsx:111-139`).

## Impact

An author who makes or sorts many Chapters in one minute waits a maximum of one minute. An author with two or more Volumes cannot put a Chapter in a different Volume, and no bypass is tested. These records show no loss of saved text.

## Options

- A (S): give create, rename, and move the wait of the Chapter switch. Risk: a command that waits can complete while the author types.
- B (S to M): show the wait time from `Retry-After`, and a waiting state for a delayed delete. Risk: each sentence is a new value in the UI standards.
- C (M): change the budget, for example 1 unit for a new Chapter. Risk: it changes ADR 0038, the protocol, and the policy revision.
- D (M to L): add the move to another Volume. Risk: a contract change, and a new Forward command kind must declare its Author Undo Disposition.

Recommendation: A and B first, because they are small and change no recorded decision. C and D are product decisions.

## Acceptance criteria

- At one new Chapter each 5 seconds, 8 creates complete, or the page gives the reason and the wait time.
- A refused create, switch, rename, move, or delete shows the same type of sentence.
- A command that did not run does not show "未确认", and a delayed delete shows a waiting state.
- With a real IME, input before a new Chapter opens goes into that Chapter, or the page refuses it with a sentence.
- If decided: the author moves a Chapter to another Volume and back, and the Chapter count and text stay the same.
- After an edit of a match, the search list and count agree with the manuscript, or show that they are stale.

## Regression entry

No fixed-seed sequence shows these problems. The study planned sequences 246 to 248 (14 Chapter switches each) and did not run them (`regression/failures.md`). With a running instance, `node harness/seq/runner.mjs --batch 246 248 --workers 1` makes them. The study did not run this command. For the other commands, do the steps in "最短步骤" of `findings/F-21.md` and `findings/F-20.md`.

## Priority

1. F-21, options A and B: a likely defect with a small repair.
2. F-21, decision 1.
3. F-20, after decision 3.
4. F-19.

Dependencies: draft H-02 has the decision on recovery. Do the real-IME test of draft H-05 (F-09) before work on input during the wait.
