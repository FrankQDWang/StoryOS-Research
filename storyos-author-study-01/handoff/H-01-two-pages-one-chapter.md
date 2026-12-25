# H-01 · One Chapter open in two pages: a stale page silently replaces saved text

Candidate draft. Version under test: `b0cbd8b7`. Evidence paths are relative to the study folder. Source paths are relative to the product repository.

Terms:

- A "page" is one open copy of the Chapter, in a browser window or in a second browser.
- A "stale page" shows text that is older than the saved text.
- A "catch-up" is the step in which a stale page reads the Chapter again and puts its unsaved changes on it.
- The "second reader" compares each reproduction record with the raw events. Where the two differ, the second reader wins.

## Items that wait for the author

3 items.

1. Severity: the record gives P0. Is a silent loss that one "撤销" recovers P0 or P1? If P0 is only a loss that the author cannot recover, this finding is P1.
2. Design: select the behavior for two pages that change the same Block (options A to D).
3. Caret loss after a catch-up: repair it with this ticket, in a separate ticket, or with the open Issue #2601? See "Known in the product repository".

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entry F-02. The known-issue check is a text search of the Issues and the pull requests of the product repository, and of the commits after `b0cbd8b7`. A second AI program opened each cited record. The check is not proof. The study did not test commits after `b0cbd8b7`.

- **Replaced text: decided as intended design.** Issue #1945 (closed) says that "the later edit of the same block wins" and that the tab "shows no sentence and no button". Issue #1932 (closed) records that the author rejected a writer lock on 2026-11-27 and selected that each tab writes. Issue #1953 (closed) gives one read when a tab comes to the front, and "no polling". No cited record names two windows that are visible at the same time. No cited record gives the lost saved sentence of the other page as a problem.
- **Caret loss: Issue #2601 (open) describes a related case, not this case.** In #2601, the author has the card of a selection open and types in it. A different tab changes the Chapter, the card closes, and the caret leaves the manuscript. The ticket says that the text typed in the card is not lost. Its first "Done when" line says that the caret stays at the same place after the page takes a change of a different tab. That line can cover the caret part of F-02. The study did not verify this.
- **Pull request #2616** merged on 2026-12-25 at 13:49 UTC, after the tested commit (09:39 UTC). Row 1 of its table says that this catch-up stays "as before". The check found no change to the Block rule or to the caret in its changes.

## Problem

**F-02, P0 (the author decides between P0 and P1), category DATA, evidence confidence high for the core effect.**

The author has one Chapter open in two places: two browser windows, or two separate browsers in place of two devices. Page A adds a sentence to a paragraph and saves it. Page B was open before that save. Page B stays visible, does not reload, and continues to show the old paragraph. The author types one letter in the same paragraph on page B.

The manuscript then has the old paragraph of page B plus that letter. The saved sentence of page A is gone from the manuscript. The save requests of the replacement returned a success status. The reproducers read no message on the two pages, but they did not monitor the pages continuously. Page A shows its sentence until a reload.

A paragraph that page A emptied or deleted also comes back when the stale page B types in it.

A second effect: less than 1 second after its first save, the stale page draws the editor again, and the caret leaves the text. With tool input that has pauses, the keys that follow did not go into the manuscript. The tool input with pauses was a simulated IME, or a direct insert with 200 ms or more between characters. Fixed-seed input with no pause kept the full sentence. The number of lost characters is a result of the tool input. It is not a number for a real author.

## Evidence

- Four independent reproduction sessions: in the tested condition, 30 of 30 attempts replaced the text (R11 3, R18 16, R20 4, R21 7). The condition: the stale page was open before the save, stayed visible, did not reload, and typed in the same paragraph. A reload confirmed 27 attempts. The other 3 are inferences from page readings and from the undo sequence.
- Content: 24 attempts replaced a saved new sentence (11 to 35 characters). 6 attempts brought back a paragraph that the other page emptied or deleted.
- Environment, 30 attempts:
  - 5 in two real windows of a headed browser, on a virtual display with no window manager (R20 4, R18 1).
  - 7 in two separate headless browsers (R21). 1 of these also had an injected offline state and a dispatched "visible" event.
  - 17 in two tabs of one browser, where the tool reports each page as visible (R11 3, R18 14).
  - 1 with an injected delay of 3 seconds on the Chapter read (R18).
- Input, 30 attempts:
  - 24 with a simulated IME.
  - 4 with a direct insert of each character.
  - 1 with one letter key (R20 attempt 8).
  - 1 with a page script that inserted a full sentence (R21 attempt 7).
- Controls with no loss: reload first 3 of 3, dispatched "visible" event first 4 of 4, different paragraphs 11 of 11.
- Recovery: a reload and then "更多" → "撤销" one time recovered the sentence 3 of 3 times. Each recovery was immediately after the loss, with no other edit between. That "撤销" also removes the one input of the stale page. One more "撤销" starts to delete the recovered sentence, and "重做" in the menu is grey. Source: R21 attempt 8, and an extra step of R20 attempt 3.
- Fixed-seed sequences: 13 sequences fail at the step in which two tabs write one paragraph. 3 of the 13 are flaky (0075, 0078, 0080) because of an earlier step. Sequence 0078 records a different failure (`two_tab_loss`: the server text does not have the sentence of one page).
- Author sessions: 0 of 32 had this loss. One related session (D03) had one Chapter in two tabs, changed different paragraphs, and lost nothing.
- Second reader:
  - R11: reproduced. The record is partly correct. Artifact risk: medium.
  - R18: partly reproduced. The second reader confirmed the replacement, with low artifact risk. The second reader did not confirm the premise "two open tabs become stale".
  - R20: reproduced. The record is correct. Artifact risk of the core result: low.
  - R21: reproduced. The record is partly correct. Risk of the core result: low. Risk for conditions and frequency: medium to high.

Files: `findings/F-02.md`, `sessions/R11/repro.json`, `sessions/R11/repro-check.json`, `sessions/R18/repro.json`, `sessions/R18/repro-check.json`, `sessions/R20/repro.json`, `sessions/R20/repro-check.json`, `sessions/R21/repro.json`, `sessions/R21/repro-check.json`, `sessions/R20/shots/t8-desktop-B-after-one-key.png`, `sessions/R20/shots/0365-t6-A-undo1-reloaded.png`, `sessions/D03/review.json`, `regression/failures.md`.

Limits:

- No real person, no real keyboard, no real IME, and no two physical devices. A tool made the input. Only 1 of the 30 attempts used a letter key.
- All 30 replacements occurred in automated browsers, where a page does not go to the "hidden" state. Thus "a page that comes back to the front updates first" has evidence only from dispatched events (`BLOCKED.md` item BL-05, `findings-src/TL-05.json`). The study cannot conclude that two tabs in one window stay stale.
- The virtual display has no window manager, so a covered window is not hidden. Windows and macOS can give a different result.
- Two results come only from injected faults, 1 attempt each: an offline state at the "visible" moment (R21 attempt 11), and a delay of 3 seconds on the Chapter read (R18). They show only that the gap exists.
- The simulated "next day" was approximately 2.5 minutes. The longest time that the reproducers monitored a stale page with no update was approximately 2 minutes 39 seconds.
- The reproducers did not monitor the pages continuously for a message. The records cannot fully exclude a message that shows for only some seconds.
- The records have only the status code of each save request. They do not have the content of the requests and responses.
- Several synthetic authors used one instance. The study found no effect on this finding.
- The study gives no frequency for real authors.

## Intended design or defect

Source: `evidence/diagnosis/design-intent/multitab.md`. The checker read the documents and the source of the version under test. No run, build, or test verified the cause. The sequence of requests in R18, R20, and R21 agrees with this cause, but the records do not have the content of the requests.

- **No push between pages: intended, with a record.** ADR 0107 and §2.2.1 of `docs/foundation/web-editor-session-synchronization-and-recovery-semantics.md` give three catch-up moments: a load, a save that gets `stale_authoritative_head`, and `visibilitychange`. While the two windows stay visible, none occurs before the author types (`apps/web/src/stage1-view.tsx:819-871`). The documents do not give this case separately.
- **The later edit of a Block wins, with no sentence and no button: intended, with a record, but the goal is not met.** The same sentence of ADR 0107 says "no typed text is lost with no sign". The catch-up replaces each Block that the page changed with the full text of the page (`apps/web/src/earlier-base-catch-up.ts:151-188`). It compares the full text of the Block, so one letter is sufficient.
- **Caret loss: likely defect, with no record.** The check file reads that the reopen path gives only the search place to the new editor. It does not give the caret (`apps/web/src/stage1-view.tsx:768-799`). The page readings of the reproductions showed the focus on the page body. The check file says that one experiment is necessary to confirm the defect.

## Impact

In the tested condition, the author loses the saved new sentences that the other page added to the same paragraph. The measured loss was 11 to 35 characters. Edits in other paragraphs stay. The product gives no sign, so the recovery starts only if the author finds the loss. The study did not measure the cost of "撤销" after more edits. The study has no data on how frequently a real author gets into this condition.

## Options

The options A to D are the options (甲) to (丁) of the finding record. The study records give no cost. Each cost, each risk, and each example of a mechanism is an estimate of this draft.

- **A. Keep "later edit wins" and show a sign.** The page that replaces saved text shows a message and an entry to recover the text. Cost S to M. Risk: the other page still shows text that is gone. The sync document must change, because it says "The tab shows no sentence and no button."
- **B. Do not replace.** The stale page does not save immediately. The author selects one text or keeps the two texts. Cost M to L. Risk: a new UI part, and an interruption during IME input.
- **C. Fetch changes earlier.** An open page gets the changes of the other place in time, also when the two windows are visible. Examples: a read of the Chapter at window focus or before the first input. Cost M (a push: L). Risk: the race stays, and each update can drop the caret.
- **D. No change.** Record a known limit. Cost S. Risk: the goal of ADR 0107 stays unmet.

Recommendation of this draft: A, plus the caret repair. Reason: A keeps the recorded rule and gives the sign that the goal of ADR 0107 needs. This is an opinion, not a decision. The author decides.

## Acceptance criteria

- Page A adds a sentence at the end of paragraph 3 and saves. Page B stays visible, does not reload, and types one key in paragraph 3. Then each page reloads. Result: the sentence of page A is in the manuscript. An alternative result: before the input of page B has an effect, page B shows a message. The message tells the author that the paragraph changed in a different place. The author can then keep the two texts.
- A save that removes saved text of the other page shows a message on the page that saves. The message stays until the author can read it. The other page does not continue to show the removed sentence as usual with no sign.
- The first two criteria also apply when a sentence of the same length replaces the saved sentence and "本章 N 字" does not change.
- After a catch-up, the caret is in the text, near its position before the catch-up. A sentence of 13 characters typed with an IME is complete after a reload. This also applies when the two pages change different paragraphs or each start a new paragraph at the end. No empty paragraph appears, and the text does not go before a different paragraph.
- If the network is off when a page becomes visible again, the page gets the latest text after the network is on again. As an alternative, the page tells the author that the text is possibly not the latest. The study saw this gap only 1 time, with an injected offline state.
- No regression: edits in different paragraphs stay. A reload before typing keeps the two sentences.
- Sequences 0089 to 0096 do not report `two_tab_silent_loss` (the later writer of one paragraph wins with no message).

## Regression entry

13 fixed-seed sequences fail: 0089 to 0096 (category `twotab`) and 0075, 0078, 0080, 0081, 0083 (category `lifecycle`). They are group 2 of `regression/failures.md`. Sequences 0075, 0078, and 0080 are flaky, and 0078 records a different failure.

Use `regression/sequences/seq-0090.json` (one step after reduction, not flaky). Run from the study folder, with the instance in operation (`sh harness/stack.sh status`):

```bash
node harness/seq/runner.mjs --replay regression/sequences/seq-0090.json --minimized
node harness/seq/runner.mjs --seed 90 --id 90 --profile twotab --force
```

The two commands fail on the version under test.

Limits:

- The two tabs are in one headless browser, where each page is always visible. The sequence does not examine a real tab switch.
- The sequence examines only the server text and the messages on the two pages. It does not examine the caret or the input that follows. It types with no pause.

The finding record recommends two new sequences. One types a sentence with pauses in a different paragraph of the stale page, then examines the caret and the full sentence. One has the network off at the "visible" moment, then examines the text after the network is on again.

## Priority

Suggested priority: first. F-02 is the only P0 finding in `findings.json`, and one letter key was sufficient in the test (R20 attempt 8). The level waits for item 1.

Suggested order: the author decides items 1 to 3. Then do the selected option, with the caret repair if the author includes it. We recommend that a person does the tab-switch check of BL-05 one time in a normal browser before the work starts.

Related drafts:

- H-02: the recovery uses Author Undo. Option D of H-02 removes this recovery.
- H-04: F-05, no visible saved state.
- H-05: F-09, input with the focus out of the text.

No draft blocks this one.
