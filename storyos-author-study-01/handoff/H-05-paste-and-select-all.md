# H-05 · A paste of formatted paragraphs and an input after select-all have no effect

Candidate file for the product repository. The author decides. Evidence paths are relative to the study folder.

Terms: "formatted text" is a clipboard with `text/html`. "Direct insert" is tool input with no key event. The "second reader" compares a reproduction record with the raw events.

## Items that wait for the author

5 items.

1. F-28: can the repair change the security policy (permit the policy name `ProseMirrorClipboard`)? A change needs an ADR.
2. F-28: does a paste keep a blank line as an empty paragraph?
3. F-08: do a test with a real Chinese IME first, or repair now?
4. F-09: for input with no focus in the manuscript, show a notice, put the cursor back, or keep the behaviour?
5. F-23: keep or change the first Backspace at a paragraph start and Ctrl+↑/Ctrl+↓.

## Problem

**F-28 (P1, BUG).** The author copies two or more paragraphs from a web page, from Word-style content, or from the manuscript, and presses Ctrl+V. The manuscript and "本章 N 字" do not change, and no notice shows. Ctrl+Shift+V works, but the screen does not tell the author. The second reader notes that the written definition gives P2, because this alternative exists.

**F-27 (P2, BUG).** After Ctrl+A, Ctrl+V of plain text has no effect and shows no notice. A letter, a digit, Space, and Enter also have no effect. Ctrl+X writes the clipboard but deletes nothing (1 test).

**F-08 (P3, BUG).** The author selects two or more paragraphs and types. The old text stays, and the first character is lost. The study confirmed this only with direct insert.

**F-09 (P3, UX).** When the focus is not in the manuscript, typed characters go nowhere and no notice shows.

**F-23 (P3, UX).** Ten small editor frictions, for example "更多" shows ⌘Z where Ctrl+Z is the key.

## Evidence

- F-28: `sessions/R23/repro.json`, 23 new Projects. 18 Projects pasted formatted text with two or more blocks or lines: 17 had no effect. 5 Projects were controls. Plain-text paste and Ctrl+Shift+V worked. Second reader (`sessions/R23/repro-check.json`): reproduced, record partly supported, 46 page errors, one for each formatted Ctrl+V.
- F-27: `sessions/R22/repro.json`, 11 new Projects. 9 Projects did Ctrl+A and then a paste: 9 did not change. A paste after Shift+Ctrl+End replaced the text. Second reader (`sessions/R22/repro-check.json`): reproduced, record partly supported. Sequences 0233 and 0244 failed in 6 of 6 runs (`regression/failures.md`).
- F-08: 4 of 32 author sessions. Second reader of R15: partly reproduced, 13 of 27 attempts abnormal.
- F-09: 1 of 32 author sessions. Second reader of R16: partly reproduced, 11 of 19 attempts.
- F-23: 16 of 32 author sessions, no reproduction. Records: `findings/F-08.md`, `findings/F-09.md`, `findings/F-23.md`.

Limits:

- No real person, no real keyboard, and no real IME took part (`BLOCKED.md`, BL-03).
- All runs used automated Chromium on Linux. The Word content was written by hand.
- 0 of 32 author sessions found F-27 or F-28. The tool paste writes plain text only (BL-07).
- The F-09 count excludes attempts with an injected delay. Some F-23 items occurred while many synthetic authors used one instance. The author sessions simulated the "next day".
- These counts give no frequency for real authors.

## Intended design or defect

Source: `evidence/diagnosis/design-intent/paste.md` and `evidence/diagnosis/design-intent/multitab.md`, at product commit `b0cbd8b`. The check read the source. No run verified the causes.

- **F-28: likely defect.** ADR 0136 makes a paste one plain-text Author Edit. No record says that a formatted clipboard must fail. Likely cause: the editor library parses the clipboard HTML before the product `handlePaste` runs, and it creates the policy `ProseMirrorClipboard`. The server sends `trusted-types 'none'` (`crates/storyos-server/src/web_host.rs:16`), so the browser throws an error. The browser then pastes natively, and the product filter discards paragraphs with no Block identity (`apps/web/src/manuscript-tiptap-adapter.ts:484-485`). The policy value is intended.
- **F-27: likely defect.** A product test (`apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166-215`) expects that a paste after select-all replaces the text. But its selection is a script range, not Ctrl+A. Likely cause: `dispatchPlainTextReplacement` returns with no effect when a selection end is not in a Block (`manuscript-tiptap-adapter.ts:799-802`). Only the deletion keys convert the selection (`deleteSelectAll`).
- **F-08:** likely defect. **F-09:** intended in code, no record. **F-23:** the Backspace (ADR 0126) and Ctrl+↑ (ADR 0125) items are recorded design; the ⌘Z label is a likely defect.
- **Test gap:** the browser tests get the page without the server policy, and each paste test uses `text/plain` only.

## Impact

In the tested browser, an author cannot paste two or more formatted paragraphs with Ctrl+V. This includes paragraphs copied in the manuscript. An author cannot replace a Chapter with Ctrl+A and Ctrl+V. No saved text is lost. The study did not measure how frequently real authors do these steps.

## Options

- **A (F-27), cost S.** Convert the select-all selection to a text selection at paste, cut, Enter, and character input. Risk: the first Block must keep its identity (ADR 0017), and the refusal of ADR 0125 must stay.
- **B (F-28), cost S to M.** Complete the plain-text paste in the product paste handler before the library parses HTML. Risk: the paste origin and its undo step (ADR 0151) can change.
- **C (F-28), cost S for code.** Permit `ProseMirrorClipboard` in the policy. Risk: a security policy change; it needs item 1 and an ADR.

Recommendation: A and B. They do not change the security policy.

## Acceptance criteria

- On a page that the StoryOS server supplies, Ctrl+V of formatted text with two or more paragraphs adds each paragraph as plain text with no page error. The text stays after a reload.
- Ctrl+C of two paragraphs in the manuscript, then Ctrl+V, adds the two paragraphs.
- After a real Ctrl+A, Ctrl+V of plain text replaces the full text.
- After Ctrl+A, a letter, a digit, Space, and Enter replace the text, and Ctrl+X clears it. One Ctrl+Z restores the text.
- A paragraph with an open candidate continues to refuse input and shows "请先接受或拒绝。".
- A person repeats the paste criteria with a real keyboard, real Word, and a real web page.
- F-08, F-09, and F-23: use the criteria of their records.

## Regression entry

- F-27: `regression/sequences/seq-0233.json` and `regression/sequences/seq-0244.json` fail today. Start the test instance. In the study folder, run `node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized`.
- F-28: no automated sequence exists. Do the shortest steps of `sessions/R23/repro.json` by hand on a page that the server supplies.
- F-08, F-09, F-23: no sequence fails. See their records.

## Priority

1. F-28 with option B. It has the highest severity.
2. F-27 with option A. Use one implementation ticket for A and B if the diff obeys the change-size rule.
3. F-08, after the real IME test.
4. F-09 and F-23, after items 4 and 5, as separate tickets.

The records show no dependency on a different handoff draft.
