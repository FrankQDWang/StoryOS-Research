# H-11 · Adopt the fixed-seed sequences and the reproduction scripts as product regression tests

Candidate file for the product repository. The author decides. Evidence paths are relative to the study folder. The paths that start with `apps/` and the file `CODING_STANDARDS.md` are in the product repository.

Terms: a "sequence" is a list of editor operations from one seed. The "oracle" is the expected text that the runner keeps outside the application. The "second reader" compares a reproduction record with the raw events. An "unstable" sequence did not give the same failure in its one rerun. A "positive control" is a step that must pass before a script gives a result.

## Items that wait for the author

4 items.

1. Does the product repository adopt these test assets? Select from options A to D.
2. A formatted paste test needs a page with the server policy. The check found such a page only in the production host test of `make check-full` (ADR 0070). Is this tier sufficient?
3. Does a test for F-01, F-02, or F-03 wait for the decision of H-02, H-01, or H-03?
4. Does the production host test of `make check-full` get a paste step in the manuscript?

Known in the product repository: see `evidence/notes/known-issues.md`, entries F-02, F-03, F-01, F-28, and F-27, and the section with this name in H-01, H-03, H-02, and H-05. For F-03, pull request #2616 merged after the tested commit, and pull request #2618 was open at the time of the check. Thus a product test for F-03 must start from the behavior of the new version. That check is a text search, not proof, and the study did not test commits after `b0cbd8b7`.

## Problem

The records name no product test that fails for one of these five findings. Study sequences fail for three of them (F-02, F-03, F-27). For F-27 and F-28, the design-intent check found two test gaps.

**F-02 (P0, DATA).** One Chapter is open in two pages. The page with no reload replaces a saved sentence of the other page, and no notice shows. The record gives P1 if P0 is only for a loss with no recovery. The author decides (H-01).

**F-03 (P1, DATA).** After one failed save, the page stays at "保存中" and does not send the later text.

**F-01 (P1, DATA).** After a reopen, the undo key takes back saved text, and then a full Chapter. The reproducers proposed P0. The author decides (H-02).

**F-28 (P1, BUG).** Ctrl+V of two or more formatted paragraphs has no effect and shows no notice.

**F-27 (P2, BUG).** After Ctrl+A, Ctrl+V of plain text has no effect and shows no notice.

## Evidence

- Run: the plan had 248 sequences. 152 ran at product commit `b0cbd8b`. 127 passed, 24 failed, and 1 was blocked (`regression/RESULTS.md`, `metrics/sequences-summary.json`).
- The 24 failures: 13 for F-02, 4 for F-03, 2 for F-27, 4 near F-04, and 1 with no verdict (`regression/failures.md`).
- Self-check: the runner reported 5 of 5 planted failures, and the control passed (`regression/selfcheck.json`).
- F-02: 13 sequences fail (0075, 0078, 0080, 0081, 0083, 0089 to 0096). 0075, 0078, and 0080 are unstable. Each failure is an edit of the same paragraph in the two pages. Second reader: R11, R20, and R21 reproduced, R18 partly reproduced (`findings/F-02.md`).
- F-03: sequences 0099, 0100, and 0105 fail with a fault that the runner injected in the browser, in one save request. 0082 fails with no injection and is unstable. 0103 got one 503 from the server and recovered. Second reader: R06 and R10 reproduced, records partly supported (`findings/F-03.md`).
- F-27: sequences 0233 and 0244 fail, in 6 of 6 runs (`findings/F-27.md`). Second reader: reproduced, record partly supported (`sessions/R22/repro-check.json`).
- F-28: no sequence fails. 18 Projects pasted formatted text with two or more lines or blocks, and 17 showed no effect (`sessions/R23/repro.json`, `findings/F-28.md`). Second reader: reproduced, record partly supported (`sessions/R23/repro-check.json`).
- F-01: no sequence fails. 9 sequences show the behavior and pass: their oracle follows the recorded design (`findings/F-01.md`). 4 of them undo saved text after a reload. 5 of them undo a new Chapter that has no text.
- Near F-04: 0076, 0077, 0085, and 0087 leave the page 0 to 300 ms after the last key. The group note calls this mainly an extreme timing of the test method. They are not a regression entry for F-04 (`findings/F-04.md`).
- No verdict: 0048, unstable. Blocked: 0108, an error of the runner (`regression/failures.md`).

Limits:

- No real person and no real IME took part. The composition input is a synthetic browser event (`findings/TL-01.md`).
- In headless Chromium, each page was always visible (`findings/TL-05.md`). The F-02 sequences use two tabs of one such browser. They do not show a real tab switch, and they do not examine the cursor.
- A reopen in a new browser environment simulated the "next day" (`findings/TL-03.md`).
- The runner makes the F-03 fault in the browser, and the request does not get to the server. The F-03 sequences do not wait five minutes for "需要处理".
- The tool paste writes plain text only. The F-27 sequences paste plain text after Ctrl+A in three paragraphs. No sequence presses a letter, Enter, or Ctrl+X after Ctrl+A.
- Typed text after a selection is direct insert, with no key event (`findings/F-27.md`).
- No sequence called the model, and 96 planned sequences did not run (`regression/failures.md`; `BLOCKED.md`, BL-09).
- Several synthetic authors used one instance (`findings/TL-02.md`).
- These counts give no frequency for real authors.

## Intended design or defect

Sources: `evidence/diagnosis/design-intent/paste.md` (item 14), `evidence/diagnosis/design-intent/multitab.md`, `evidence/diagnosis/design-intent/save.md`, and `evidence/diagnosis/design-intent/undo.md`. The check read documents and source. No run verified a cause.

- **Test gap 1 (F-28).** Vite supplies the page of the browser tests, without the Content-Security-Policy of the server (`apps/web/test/support/exact-dist-plugin.ts:42`). Each paste test sets `text/plain` only. The production host test has the real policy, but it does not paste in the manuscript (`apps/web/test/support/production-host-command.ts`). The study instance supplies its pages from the product server, and the second reader saw the policy in the response header (`sessions/R23/repro-check.json`).
- **Test gap 2 (F-27).** `apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166-215` expects that a paste after select-all replaces the text. Its selection is a script range, not Ctrl+A. The check found a real select-all key only in three groups of tests: the deletion keys, a paragraph with an open candidate, and a card button with focus.
- **F-28 and F-27:** likely defects (items 1 to 4, 9, and 10 of the paste file).
- **F-02:** recorded design. ADR 0107 intends that the later edit of a Block wins. The behavior obeys this rule, but the goal of the same ADR, "no typed text is lost with no sign", is not met.
- **F-03:** likely defect. The synchronization contract and ADR 0150 do not agree. If the synchronization contract has priority, the class changes to recorded design (item 10 of the save file).
- **F-01:** recorded design (ADR 0150, 0151, 0152). The check found no record of one result: a Chapter with its text is gone and the surface gives no way back.

## Impact

If no product test covers a repaired behavior, a later change can bring the defect back with no failed check. The author of a book can then lose text or see input ignored (H-01, H-02, H-03, H-05). The study did not measure a frequency for real authors.

## Options

- **A, cost S.** Keep the assets in the study repository, and run them before a release. Risk: the runner reads the page with CSS selectors of `b0cbd8b` (`harness/seq/engine.mjs`). It needs Playwright, a started study instance, and the synthetic users of the study.
- **B, cost M.** Write each failing case again as a browser-source test, the Behavior Owner of the Web Client (`CODING_STANDARDS.md`, "Tests"). For F-27, the product test support has key operations for select-all and paste (`apps/web/test/support/browser-commands.ts`, read from source, not run). Risk: Test gap 1 stays, because the page of these tests has no server policy. For F-02 and F-03, a fake Server gives the answers.
- **C, cost S to M.** Add to B one formatted paste in the manuscript, on a page that the StoryOS server supplies. Risk: only `make check-full` runs the production host test, and this check can become slower.
- **D, cost L.** Move the seeded runner into the product repository. Risk: it has approximately 2500 lines, and the change-size limit is 1500 added lines. It uses timed waits. 5 of the 24 failed sequences are unstable, and such a sequence can fail when no defect exists.

Recommendation: B and C, one test in each repair ticket. B obeys the Behavior Owner rule and closes Test gap 2. C closes Test gap 1. This is a proposal, and item 1 waits for the author.

## Acceptance criteria

- A product test presses a real Ctrl+A, then Ctrl+V, and expects the replaced text.
- A product test pastes `text/html` with two or more paragraphs on a page with the server Content-Security-Policy. It expects each paragraph as plain text and no page error.
- Each of these two tests fails on a build with no repair. The study saw the two behaviors at `b0cbd8b`.
- F-02, F-03, and F-01 each get one product test. The test does the shortest steps of the record. It expects the result that H-01, H-03, or H-02 decides.
- Sequences 0233 and 0244 pass on the repaired build. Sequences 0090 and 0099 pass, or their oracle gets the decided result.

## Regression entry

Start the study instance (`sh harness/stack.sh status` shows its state). Run from the study folder:

```bash
node harness/seq/runner.mjs --replay regression/sequences/seq-0090.json --minimized
node harness/seq/runner.mjs --replay regression/sequences/seq-0099.json --minimized
node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized
node harness/seq/runner.mjs --replay regression/sequences/seq-0244.json --minimized
node harness/seq/runner.mjs --selfcheck
```

The four replays (F-02, F-03, F-27, F-27) failed at `b0cbd8b`. Each replay makes a new Project and does not change the result file. F-28 has no sequence, and F-01 has no failing sequence (`regression/sequences/seq-0064.json` passes). After the first version of this draft, the study added one self-contained script for each of F-28, F-01, and F-03:

```bash
node regression/scripts/f28-formatted-paste.mjs 48
node regression/scripts/f01-undo-after-reopen.mjs 48
node regression/scripts/f03-failed-save-not-sent-again.mjs 48
```

The argument is the number of the synthetic user. The default is 47, and `harness/stack.sh` makes 48 synthetic users by default. Each script makes a new Project with a title that starts with "回归-", makes no model request, and prints one line of JSON. Exit code 0 means that the problem is absent. Exit code 2 means that the run is blocked, for example because the instance is down or a positive control did not pass. Exit code 1 means that the problem is present. For each script, this means:

- **F-28.** Case A, B, or C did not put the pasted paragraphs in the manuscript, or the Server did not keep them. Case A is a Ctrl+C of two paragraphs in the manuscript and a Ctrl+V in an empty Chapter. Case B is a Ctrl+V of three formatted paragraphs in an empty Chapter. Case C is the same paste at the end of a paragraph with text. A page error does not change the exit code.
- **F-01.** After a reopen, the undo removed saved text or the Chapter, and no redo key, no "重做" row of "更多", and no second reopen brought it back. This behavior is a recorded design, and the author decides (H-02). With option A or B of H-02, the exit code stays 1. If a repair adds a different way back, add it to step 9 of the script. Until then, the exit code stays 1.
- **F-03.** The script makes exactly one save request fail, with a fault that it injects in the browser. Then a new browser context does not show the text of the failed save, or it does not show the later text, or its text is not equal to the text of the page. The script waits 40 s at most, and it does not wait for the 5 minutes.

Recorded runs at `b0cbd8b`: each recorded run with the default settings gave exit code 1. The notes in `evidence/regression-scripts/` (Chinese) give the runs until 17:55 UTC on 2026-12-25, and `regression/rerun-check.json` gives the latest run.

- The AI program that wrote each script recorded 3 runs with the default settings, with synthetic user 47. The F-28 note names 2 more such runs: one gave the result "problem_present", and the output of the other was not kept.
- A second AI program examined each script, changed it, and ran it with synthetic user 48. Its runs after the changes: F-28 2, F-01 3, and F-03 3. All earlier runs used the scripts from before these changes.
- The coordinator ran each script one more time at approximately 17:55 UTC on 2026-12-25, with synthetic user 48 and the scripts as they are now:
  - F-28: 17 checks. The controls passed. Cases A, B, and C failed.
  - F-01: 10 checks. The 6 controls passed. `saved_text_survives_undo_after_reopen`, `chapter_survives_undo_after_reopen`, `redo_restores`, and `recovery_after_second_reopen` failed.
  - F-03: 9 checks. The 5 controls passed. `failed_save_is_sent_again`, `later_text_reaches_server`, `new_context_text_is_equal_to_page_text`, and `status_text` failed. `status_text` is a record only and does not change the exit code.
- The program `harness/rerun-check.py` ran the three scripts again at 18:12 UTC on 2026-12-25, with synthetic user 48. Each script gave exit code 1, with the same number of checks (17, 10, and 9). The program also replayed the reduced sequences 0090, 0099, and 0244, and each failed as in its first record. The next run of this program replaces the record in `regression/rerun-check.json`.

H-05, H-02, and H-03 give the limits of each script. `regression/README.md` gives all commands, in Chinese.

## Priority

1. Test gaps 1 and 2, together with H-05 (F-28, F-27). The record of F-27 has no open decision. For F-28, items 1 and 2 of H-05 wait for the author, and item 2 can change the expected text.
2. The tests for F-02, F-03, and F-01, in this order. Each test depends on the decision of its draft: H-01, H-03, and H-02.
