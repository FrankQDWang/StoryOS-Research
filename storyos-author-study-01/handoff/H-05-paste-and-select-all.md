# H-05 · A paste of formatted paragraphs and an input after select-all have no effect

Candidate file for the product repository. The author decides. Evidence paths are relative to the study folder. Source paths are relative to the product repository.

Terms:

- "Formatted text" is a clipboard that has `text/html` and `text/plain`.
- "Direct insert" is tool input that puts a character in the page with no composition. No real keyboard and no real IME made it.
- A "page error" is an error that the page script throws. The author does not see it.
- The "second reader" compares a reproduction record with the raw events. Where the two differ, the second reader wins.

## Items that wait for the author

6 items.

1. F-28: can the repair change the security policy (permit the policy name `ProseMirrorClipboard`)? A change needs an ADR.
2. F-28: does a paste keep a blank line as an empty paragraph, or does it remove the blank line?
3. F-08: do a test with a real Chinese IME first and then set the level (P2 if the defect occurs), or repair now as P3?
4. F-09: for input with no focus in the manuscript, show a notice, put the cursor back, or keep the behaviour?
5. F-23: keep or change the first Backspace at a paragraph start and Ctrl+↑/Ctrl+↓.
6. F-23: after a change to a different Chapter, does the manuscript show the Chapter start or the last position in that Chapter? No record gives a rule.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-28, F-27, F-08, F-09, and F-23. The known-issue check is a text search of the Issues and the pull requests of the product repository, and of the commits after `b0cbd8b7`. A second AI program opened each cited record. The check is not proof. The study did not test commits after `b0cbd8b7`.

- **F-28: related records only.** The check found no record of a formatted paste of two or more paragraphs that has no effect. Issues #2382 and #2385 (closed) are about a paste of plain text, and their repairs merged before the tested commit.
- **F-27: related records only.** Pull request #2017 (merged on 2026-11-30) repaired Backspace and Delete after select-all. Its body says that Enter, paste, and cut keep their earlier rule. The check found no record of a paste, a letter, Enter, or a cut that has no effect after Ctrl+A.
- **F-08 and F-09: related records only.** The check found no record of the same behavior.
- **F-23: decided as intended design for two items only.** They are the first Backspace at a paragraph start (Issue #2365, closed) and the paragraph move with Ctrl+↑ and Ctrl+↓ (pull request #2350, merged). The ⌘Z and ⇧⌘Z labels come from a decision in a comment of Issue #2577 (closed). No cited record gives the labels for a system that is not from Apple. The check found no record for the other items.
- In the commits after `b0cbd8b7`, the check found no change to the paste handling of the manuscript, to the security policy of the server page, or to the select-all handling.

## Problem

**F-28 (P1, BUG).** The clipboard has formatted text with two or more paragraphs or blocks. The author presses Ctrl+V in the manuscript. The manuscript and "本章 N 字" do not change. The caret or the selection stays. The page shows no notice.

- The reproduction used three sources:
  - two paragraphs that Ctrl+C copied in the manuscript;
  - three paragraphs that Ctrl+C copied in a second browser tab;
  - Word-style and chat-style HTML that a script put in the clipboard.
- Three alternatives pasted the text: Ctrl+Shift+V, Ctrl+X in place of Ctrl+C in the manuscript, and a paste through a plain-text field. During the reproduction, the page showed no text about them.
- One line or one simple paragraph from a browser source went into the manuscript. The page error occurred also there. For one Word-style paragraph, the evidence gives no decision.
- Chat-style lines with `<br>` became one paragraph with line breaks in an empty paragraph, and a reload kept it (2 Projects). At the end of a paragraph with text, the same content had no effect (1 Project).
- Severity: the coordinator set P1. The reproducer proposed P1 at its lower limit. The second reader notes that the literal definition gives P2, because verified alternatives exist. The second reader also notes that the evidence cannot decide the level.

**F-27 (P2, BUG).** The author presses Ctrl+A in the manuscript and then Ctrl+V. The clipboard has plain text only. The manuscript does not change, the full text stays selected, and no notice shows.

- In the same state, an English letter had no effect (3 Projects, 1 test each). A digit, Space, and Enter had no effect (1 test each, in one Project).
- Ctrl+X put the full text in the clipboard but deleted nothing (1 test). That test did not read the selection before the key.
- Ctrl+Shift+V also had no effect after Ctrl+A (1 Project).
- Backspace and Delete erase the full text (recorded design). The simulated IME replaced the full text (1 test; intended in code, with no record).
- Two alternatives replaced the text. The first is Ctrl+A, Backspace, then Ctrl+V (1 Project, confirmed after a reload). The second is Shift+Ctrl+End or Shift+Ctrl+Home in place of Ctrl+A (2 Projects).

**F-08 (P3, provisional, BUG).** The author selects text across two or more paragraphs and types. The selection ends at a paragraph end, and the new text starts with the first character of the selection. The old text stays. The first new character is lost, and an empty paragraph appears. The page saves this result.

- The study confirmed this only with direct insert: the character-by-character input of the tool, the quotation mark of the simulated IME, and one script insert.
- English key events of the tool (5 tests) and composed text of the simulated IME (4 tests) replaced the selection correctly.
- The record sets P2 if a real IME gives the same result.

**F-09 (P3, UX).** When the focus is not in the manuscript, the page discards typed characters and shows no notice. The reproductions saw this in four states: after a reload with no click, after a rename of the Project, after a click on a reply of the writing assistant, and with the focus on a button.

**F-23 (P3, UX).** One record with ten groups of small editor frictions. Examples:

- The first Backspace at a paragraph start removes only the indent.
- Ctrl+↑ moves the paragraph.
- On Linux, "更多" shows ⌘Z for "撤销" and ⇧⌘Z for "重做", where Ctrl+Z is the key.

## Evidence

- F-28: `sessions/R23/repro.json`, 23 new Projects.
  - 18 Projects did Ctrl+V of formatted text with two or more blocks or lines: 17 had no effect. In the other Project, `<br>` lines became one paragraph. 5 Projects were controls. Read this as 17 of 18, not 17 of 23.
  - Controls: Ctrl+V of plain text with two or more paragraphs pasted each paragraph (2 Projects). Ctrl+Shift+V pasted the text in each of the 12 Projects that the record lists.
  - 4 Projects ran in a browser with a window on a virtual display. One Project ran with no recorder script. The results were the same.
  - Second reader (`sessions/R23/repro-check.json`): reproduced, record partly supported, low risk that the core effect comes from the test tool.
  - The record gives 25 page errors. The second reader counted 46, one for each formatted Ctrl+V. This includes each Ctrl+V that pasted.
  - R22 saw the same effect: formatted text with two paragraphs had no effect at a caret. Its 22 page errors agree with its 22 formatted Ctrl+V (`sessions/R22/repro-check.json`).
  - The record of F-28 is `findings/F-28.md`, and `findings.json` has it.
- F-27: `sessions/R22/repro.json`, 11 new Projects in one browser context.
  - 9 Projects did Ctrl+A and then a paste: 9 did not change. 8 used Ctrl+V of plain text. The ninth counts because of Ctrl+Shift+V (second reader).
  - 2 Projects are not in the count. One did select-all, copy, and paste in the same position. That paste had an effect, but its clipboard was formatted text, which uses a different path. The other Project tested only the other keys.
  - Control: a paste of the same plain text after Shift+Ctrl+End or Shift+Ctrl+Home replaced the text (2 Projects).
  - Second reader (`sessions/R22/repro-check.json`): reproduced, record partly supported, low risk that the core effect comes from the test tool. A paste with an effect sent a save request approximately 60 ms after the key. A failed paste sent no request.
  - Fixed-seed sequences 0233 and 0244 failed in 6 of 6 runs (`findings/F-27.md`, `regression/failures.md`). The 6 runs are 2 initial runs, 2 identical runs, and 2 runs with only the first 2 steps.
  - The 9 sequences that paste after a different selection method passed.
- F-08: 4 of 32 author sessions, 1 occurrence each, all with direct insert. A supplementary visit showed it 1 more time (`sessions/B06-R2/review.json`). In the same visit, 1 selection with the same conditions was replaced correctly. Thus the full set of conditions is not known.
  - R01: 26 attempts, 13 abnormal, 13 correct controls. Second reader: reproduced.
  - R15: 27 attempts, 13 abnormal, 14 correct controls. Second reader: partly reproduced. The record uses this result.
  - In each of R01 and R15, 11 of the 13 abnormal attempts agree with this finding. These are designed tests, not a rate.
- F-09: 1 of 32 author sessions, with direct insert. No reproduction got that same case.
  - Three reproductions (R02, R16, R12). Second reader: partly reproduced for each.
  - R16: 11 of 19 attempts discarded real key events of the tool. This count excludes tool injection, a speed faster than a person, and an injected delay.
  - R02: 11 of 23 tests discarded the input.
- F-23: 16 of 32 author sessions, 26 review entries. No reproduction has this finding as its subject.
- Records: `findings/F-28.md`, `findings/F-27.md`, `findings/F-08.md`, `findings/F-09.md`, `findings/F-23.md`.

Limits:

- No real person, no real keyboard, and no real IME took part (`BLOCKED.md`, BL-03). The tool sent each key event.
- All runs used automated Chromium on Linux. R23 names Chromium 159. The study did not test Windows, macOS, Firefox, Safari, or the paste item of the browser menu.
- F-28: the reproducer wrote the Word-style and chat-style content as HTML text. No run used real Word. The "web page" was a second tab of the product home page. A script put the paragraphs there and selected them. Ctrl+C was a key event of the tool. The largest formatted paste had 12 paragraphs.
- F-27: a page script wrote the clipboard. No run copied text from a different program. No run reloaded the page directly after a failed paste.
- 0 of 32 author sessions found F-27 or F-28. The tool paste writes plain text only (BL-07), and no author session pressed Ctrl+A in the manuscript.
- The R22 and R23 folders have no environment record. The black-box evidence cannot show that the tested policy is the production policy.
- The reproductions of F-27 and F-28 injected no fault.
- F-09: characters after a new Chapter were lost only at a speed faster than a person or with an injected delay.
- F-09: with the focus on a button, tool input put text at the old caret position. Real key events of the tool did not. This part is not a product problem, and it is not excluded. It needs a test with a real IME.
- F-23: the 4 triple-click anomalies occurred while many synthetic authors used one instance.
- F-27: the fixed-seed runs of 0233 and 0244 had a host load of 1.77 to 2.31, and each run failed.
- The author sessions simulated the "next day" with a new browser context (BL-06).
- These counts give no frequency for real authors.

## Intended design or defect

Sources:

- `evidence/diagnosis/design-intent/paste.md` (F-27, F-28)
- `evidence/diagnosis/design-intent/multitab.md` (F-08, F-09, F-23)
- `evidence/diagnosis/design-intent/undo.md` (the ⌘Z label)

The paste and multitab files name product commit `b0cbd8b`. The check read documents and source only. No run verified a cause. Each confidence value is the value that the check file gives.

- **F-28: likely defect.** ADR 0136 makes a paste one plain-text Author Edit. No record says that a formatted clipboard must fail.
  - Likely cause of the error (confidence high): the editor library parses the clipboard HTML before the product `handlePaste` runs. For this, it creates the policy `ProseMirrorClipboard`. The server sends `trusted-types 'none'` (`crates/storyos-server/src/web_host.rs:16`), so the browser throws an error. The product paste handler does not run. The error text in R22 and R23 agrees with this cause.
  - Likely cause of the lost paragraphs (confidence medium): the browser then pastes natively. The product filter discards a change that has a paragraph with no Block identity or with a duplicate identity (`apps/web/src/manuscript-tiptap-adapter.ts:484-485`). The second reader notes that this sequence is an inference from the events.
  - The policy value is intended. Code, tests, the threat model, and the operations document record it. A code comment names ADR 0016, but the text of ADR 0016 does not contain "Trusted Types". The check found no ADR that gives the reason for this value.
  - Ctrl+Shift+V pastes because the library then does not parse HTML (confidence high). No record gives this as design.
- **F-27: likely defect.** A product test (`apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166-215`) expects that a paste after select-all replaces the text. But its selection is a script range, not Ctrl+A.
  - Likely cause for paste, Enter, and cut (confidence high): `dispatchPlainTextReplacement` returns with no effect when a selection end is not in a paragraph or heading (`apps/web/src/manuscript-tiptap-adapter.ts:799-802`). The cut writes the clipboard before this return.
  - Likely cause for a letter, a digit, and Space (confidence medium): the library replaces the full document with a paragraph that has no Block identity. The product filter discards the change.
  - Only the deletion keys convert the selection (`deleteSelectAll`, ticket #2015).
- **F-08: likely defect** (confidence medium). No record gives it as intended or as a known limit.
- **F-09: intended in code, with no record.** The UI standards have no rule for input when the focus is not in the manuscript.
- **F-23:** the first Backspace (ADR 0126) and Ctrl+↑/Ctrl+↓ (ADR 0125) are recorded design. The ⌘Z label on a system that is not Apple is a likely defect. No source check exists for the triple-click, empty-paragraph, Chapter-position, and keyboard-path items.
- **Test gap:** the browser tests get the page without the server policy, and each paste test sets `text/plain` only. The production host test has the policy, but it does not paste in the manuscript.

## Impact

In the tested Chromium, Ctrl+V does not paste two or more formatted paragraphs. This includes two paragraphs that the author copies in the manuscript. Ctrl+A and then Ctrl+V does not replace a Chapter. In the two cases, the page gives no notice. Thus the author cannot see the cause or an alternative.

The records show no loss of saved text for F-27 and F-28. After a failed paste, the full text stays selected, and a subsequent Backspace or Delete erases it. One Ctrl+Z brought the text back (1 test each). In 1 observation, Ctrl+Z after the failed Ctrl+X removed 19 earlier characters, and the page sent a save request. No test did a redo. For F-08, the old text stays, but the page saves the wrong result.

No synthetic author did these steps in the 32 author sessions. The study did not measure how frequently real authors do them.

## Options

The options come from the repair entries of `evidence/diagnosis/design-intent/paste.md`. That file found them in the source and did not verify them. Each cost is an estimate of this draft. No record measured it. The author decides.

- **A (F-27), cost S.** Convert the select-all selection to a text selection at paste, cut, Enter, and character input, as `deleteSelectAll` does. Conditions: the first Block keeps its identity (ADR 0017), and the refusal of ADR 0125 stays.
- **B (F-28), cost S to M.** Complete the plain-text paste in the product paste handler (`handleDOMEvents.paste`) before the library parses HTML.
  - A drop of formatted text probably has the same error (not tested, confidence low to medium).
  - Today, a formatted one-line paste possibly has no paste origin (confidence low). With B it becomes a paste step (ADR 0151).
- **C (F-28), cost S for code.** Permit `ProseMirrorClipboard` in the policy. Risk: this changes a security policy. It needs the answer to item 1 and an ADR.

Recommendation of this draft: A and B, because they do not change the security policy. Item 1 stays open until the author answers.

## Acceptance criteria

- On a page that the StoryOS server supplies, Ctrl+V of formatted text with two or more paragraphs adds each paragraph as plain text. No page error occurs. The text stays after a reload. Item 2 decides the result for a blank line.
- Ctrl+C of two paragraphs in the manuscript, then Ctrl+V, adds the two paragraphs. The two source paragraphs do not change.
- With a selection in the manuscript, Ctrl+V of formatted paragraphs replaces the selection, as a plain-text paste does.
- A formatted paste of one line or one paragraph continues to paste, with no page error.
- After a real Ctrl+A, Ctrl+V of plain text replaces the full text. Test a manuscript with three paragraphs, with one short paragraph, and with no text.
- After Ctrl+A, a letter, a digit, or Space replaces the full text with that character. Enter gives the same result as Enter after Shift+Ctrl+End. Ctrl+X clears the manuscript and puts the full text in the clipboard.
- After each of these operations, one Ctrl+Z restores the full text.
- These behaviours stay: Ctrl+A and then Backspace or Delete erases the full text, and IME input after Ctrl+A replaces it.
- A paragraph with an open candidate continues to refuse input, shows "请先接受或拒绝。", and writes no clipboard.
- A paste that does not change the manuscript shows a notice that the author can read.
- A person repeats the paste criteria with a real keyboard, real Word, and a real web page, in a browser with a window.
- F-08, F-09, and F-23: use the criteria of their records.

## Regression entry

- F-27: `regression/sequences/seq-0233.json` and `regression/sequences/seq-0244.json` fail today. Start the test instance. In the study folder, run `node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized`. Do the same for `seq-0244.json`. The two sequences cover only Ctrl+V of plain text after Ctrl+A, with 3 paragraphs.
- F-27, other keys: no automated sequence exists for a letter, Enter, or Ctrl+X after Ctrl+A. Sequences 0231, 0232, and 0245 use direct insert and pass.
- F-28: no fixed-seed sequence exists, because the sequence runner writes plain text only. One self-contained script covers three cases. Start the test instance. In the study folder, run `node regression/scripts/f28-formatted-paste.mjs 48`. The argument is the number of the synthetic user (default 47).
  - The script makes a new Project. Its positive control is a Ctrl+V of plain text with two paragraphs. A positive control is a step that must pass before the script gives a result. When Ctrl+V changes nothing in a case, the script presses Ctrl+Shift+V in the same place as a second control.
  - Case A: Ctrl+C of two paragraphs in the manuscript, then Ctrl+V in an empty Chapter. Case B: three formatted paragraphs that a page script put in the clipboard, then Ctrl+V in an empty Chapter. Case C: the same clipboard, then Ctrl+V at the end of the second paragraph of a Chapter with three paragraphs.
  - Exit code 1 means that the problem is present: Case A, B, or C did not put the paragraphs in the manuscript, or the Server did not keep them. Exit code 0 means that the problem is absent. Exit code 2 means that the run is blocked: the instance is down, a step of the page failed, or a positive control did not pass.
  - At `b0cbd8b`, each recorded run with the default settings gave exit code 1. The note `evidence/regression-scripts/f28-formatted-paste.md` (Chinese) gives the first runs, and `regression/rerun-check.json` gives the latest run.
  - The check `no_page_error` records each page error that names `TrustedTypePolicy`. It does not change the exit code.
  - The script does not cover Word-style content, a paste of 12 paragraphs, a paste on a selection, a reload of the page, real Word, or a real web page. For these items, do the steps of `sessions/R23/repro.json` by hand on a page that the server supplies.
  - For a new sequence, `sessions/R23/clips/a-web.json` and `sessions/R23/clips/b-word-12.json` have the clipboard content.
- F-08, F-09, F-23: no sequence fails. See their records.

## Priority

This order is a proposal. The author decides.

1. F-28, with the option that the author selects in item 1. It has the highest severity of this draft.
2. F-27 with option A. The coordinator decides if A and the F-28 repair are one ticket, by the change-size rule of `CODING_STANDARDS.md`.
3. F-08, after the answer to item 3.
4. F-09 and F-23, after the answers to items 4, 5, and 6, as separate tickets.

No record makes a repair of this draft wait for a different handoff draft. Related drafts:

- H-11 has the two test gaps of F-27 and F-28.
- H-09 names the real-IME test of F-09.
- H-03 has the screen text at "需要处理". One F-23 item also touches it.
