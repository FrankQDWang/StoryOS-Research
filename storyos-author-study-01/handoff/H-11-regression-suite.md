# H-11 · Adopt the fixed-seed sequences and the reproduction scripts as product regression tests

Candidate file for the product repository. The author decides. Evidence paths are relative to the study folder.

Terms: a "sequence" is a list of editor operations from one seed. The "oracle" is the expected text that the runner keeps outside the application. The "second reader" compares a reproduction record with the raw events.

## Items that wait for the author

4 items.

1. Does the product repository adopt these test assets? Select from options A to D.
2. Which check tier runs an adopted browser test: `make check` or `make check-full` (ADR 0070)?
3. Does a test for F-01, F-02, or F-03 wait for the decision of H-02, H-01, or H-03?
4. Does the production host test of `make check-full` get a paste step in the manuscript?

## Problem

No product test shows these five findings today. Study sequences fail for three of them.

**F-02 (P0, DATA).** One Chapter is open in two pages. The page with no reload replaces a saved sentence of the other page, and no notice shows.

**F-03 (P1, DATA).** After one failed save, the page stays at "保存中" and does not send the later text.

**F-01 (P1, DATA).** After a reopen, the undo key takes back saved text, and then a full Chapter.

**F-28 (P1, BUG).** Ctrl+V of two or more formatted paragraphs has no effect and shows no notice.

**F-27 (P2, BUG).** After Ctrl+A, Ctrl+V of plain text has no effect and shows no notice.

## Evidence

- Run: 152 sequences at product commit `b0cbd8b`. 127 passed, 24 failed, and 1 was blocked (`regression/RESULTS.md`, `metrics/sequences-summary.json`).
- Self-check: the runner reported 5 of 5 planted failures, and the control passed (`regression/selfcheck.json`).
- F-02: 13 sequences fail (0075, 0078, 0080, 0081, 0083, 0089 to 0096). 0075, 0078, and 0080 are unstable. Second reader: R11, R20, and R21 reproduced, R18 partly reproduced (`findings/F-02.md`).
- F-03: sequences 0099, 0100, and 0105 fail with a fault that the runner injected in the browser, in one save request. 0082 fails with no injection and is unstable. Second reader: R06 and R10 reproduced (`findings/F-03.md`).
- F-27: sequences 0233 and 0244 fail, in 6 of 6 runs. Second reader: reproduced, record partly supported (`sessions/R22/repro-check.json`).
- F-28: no sequence fails. 17 of 18 Projects with a formatted paste showed no effect (`sessions/R23/repro.json`). Second reader: reproduced, record partly supported (`sessions/R23/repro-check.json`).
- F-01: no sequence fails. 9 sequences show the behavior and pass: their oracle follows the recorded design (`findings/F-01.md`).
- Other failures: 0076, 0077, 0085, 0087 (F-04) and 0048 (no verdict), in `regression/failures.md`.

Limits:

- No real person and no real IME took part. The composition input is a synthetic browser event (`findings/TL-01.md`).
- In headless Chromium, each page was always visible (`findings/TL-05.md`). A reopen in a new browser environment simulated the "next day" (`findings/TL-03.md`).
- The tool paste writes plain text only. Typed text after a selection is direct insert, with no key event.
- No sequence called the model, and 96 planned sequences did not run (`regression/failures.md`; `BLOCKED.md`, BL-09).
- Several synthetic authors used one instance (`findings/TL-02.md`).
- These counts give no frequency for real authors.

## Intended design or defect

Sources: `evidence/diagnosis/design-intent/paste.md` (item 14), `evidence/diagnosis/design-intent/multitab.md`, `evidence/diagnosis/design-intent/save.md`, and `evidence/diagnosis/design-intent/undo.md`. The check read documents and source. No run verified a cause.

- **Test gap 1 (F-28).** Vite supplies the page of the browser tests, without the Content-Security-Policy of the server (`apps/web/test/support/exact-dist-plugin.ts:42`). Each paste test sets `text/plain` only. The production host test has the real policy, but it does not paste in the manuscript (`apps/web/test/support/production-host-command.ts`). The study instance supplies its pages from the product server, so the study runs had the policy.
- **Test gap 2 (F-27).** `apps/web/test/browser-exact-dist/s2-input.integration.test.ts:166-215` expects that a paste after select-all replaces the text. Its selection is a script range, not Ctrl+A.
- **F-02:** ADR 0107 intends that the later edit of a Block wins, but its goal "no typed text is lost with no sign" is not met.
- **F-03:** likely defect. The synchronization contract and ADR 0150 do not agree.
- **F-01:** recorded design (ADR 0150, 0151, 0152).

## Impact

A later change can bring a repaired defect back, and no product check shows it. The author of a book then loses text or sees input ignored (H-01, H-02, H-03, H-05). The study did not measure a frequency for real authors.

## Options

- **A, cost S.** Keep the assets in the study repository, and run them before a release. Risk: the runner uses the page selectors of `b0cbd8b`.
- **B, cost M.** Write each failing case again as a browser-source test, the Behavior Owner of the Web Client (`CODING_STANDARDS.md`, "Tests"). Risk: Test gap 1 stays, because a fake Server does not send the policy.
- **C, cost S to M.** Add to B one formatted paste and one real Ctrl+A paste on a page that the StoryOS server supplies. Risk: `make check-full` becomes slower.
- **D, cost L.** Move the seeded runner into the product repository. Risk: it has approximately 2500 lines, and the change-size limit is 1500 added lines. An unstable sequence can fail when no defect exists.

Recommendation: B and C, one test in each repair ticket. They obey the Behavior Owner rule and close the two test gaps.

## Acceptance criteria

- A product test presses a real Ctrl+A, then Ctrl+V, and expects the replaced text.
- A product test pastes `text/html` with two or more paragraphs on a page with the server Content-Security-Policy. It expects each paragraph as plain text and no page error.
- These two tests fail at `b0cbd8b`.
- One product test for each of F-02, F-03, and F-01 does the shortest steps of its record and expects the result that H-01, H-03, or H-02 decides.
- Sequences 0233 and 0244 pass on the repaired build. Sequences 0090 and 0099 pass, or their oracle gets the decided result.

## Regression entry

Start the study instance (`sh harness/stack.sh status` shows its state). Run from the study folder:

```bash
node harness/seq/runner.mjs --replay regression/sequences/seq-0090.json --minimized
node harness/seq/runner.mjs --replay regression/sequences/seq-0099.json --minimized
node harness/seq/runner.mjs --replay regression/sequences/seq-0233.json --minimized
node harness/seq/runner.mjs --selfcheck
```

The three replays (F-02, F-03, F-27) fail today. F-28 has no sequence: do the steps of `sessions/R23/repro.json` by hand with `sessions/R23/clips/a-web.json`. F-01 has no failing sequence: `regression/sequences/seq-0064.json` passes. `regression/README.md` gives all commands.

## Priority

1. Test gaps 1 and 2, together with H-05 (F-28, F-27). Their expected results need no product decision.
2. The tests for F-02, F-03, and F-01, in this order. Each test depends on the decision of its draft: H-01, H-03, and H-02.
