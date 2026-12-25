# H-04 · Save lag at fast input and no visible saved state

Source: StoryOS author study 01 (32 simulated authors, version `b0cbd8b`). Evidence paths are relative to the study folder.

## Items that wait for the author

5 items.

1. Save budget: keep 120 Author Edit saves for each clock minute, or change it.
2. Saved state: keep the rule "no “已保存”", or show a saved sign and a true “保存中”.
3. Leave: send or ask when the Local Edit Journal has unsent input, or not.
4. Ctrl+S and ⌘S: give a response, or record that there is none.
5. Stopped editor: change only the message, remove the loss after the reload, or keep it.

## Problem

**F-04 (P2, DATA).** The author writes fast, stops, and opens the Project in a different browser or device. The last characters of the Chapter are not there. No message shows.

**F-05 (P2, UX).** The writing page shows nothing that tells the author that the text is saved. “保存中” can go off while input is still in the queue. Ctrl+S gives no response.

**F-06 (P2, DATA).** At very fast input the editor stops and shows “等待保存时输入过多，编辑器已停止输入。…” and “需要处理”. After the reload, the last characters from the screen are not there. The message can scroll out of view.

## Evidence

A composition confirmation is one commit of IME text. A fresh browser environment has no local data and replaces a different device.

- F-04: 2 of 32 author sessions, at tool speed. R08 (direct insertion, no IME): 7 of 16 attempts lost 32 to 85 characters.
- F-04, R17 (simulated IME): at 136 to 142 composition confirmations in one clock minute, 4 of 5 attempts lost 3 to 32 characters. At 69 to 100, 0 of 3 attempts lost text.
- F-04, control runs: at 3 to 7 characters each second, 4 of 6 lost 37 to 96 characters. At slower or phrase input, 0 of 12 lost text.
- F-04: in the same browser, the page sent the remaining input (3 of 3 attempts). All 30 "too many requests" answers came after 120 successful challenge requests in that clock minute.
- F-05: 16 of 32 author sessions. All 8 first-use sessions failed the task "tell from the screen that the text is saved". R06: 8 valid attempts of 18.
- F-06: 18 of 32 author sessions, 26 stops, all at tool speed. R17: 4 of 5 attempts stopped at 238 to 272 composition confirmations in one minute. R10: 1 stop at 250 ms for each character, after one injected save failure. At slower input with no fault: 0 of 35 runs and attempts.
- Second reader (R08, R17, R06, R10): "reproduced", record "partly supported".

Limits: the test had no real person and no real IME. Many attempts started at the start of a clock minute, the worst case. The fresh browser environment also simulates the "next day". Some runs had load from other synthetic authors. The counts give no frequency for real authors.

Paths: `findings/F-04.md`, `findings/F-05.md`, `findings/F-06.md`, `sessions/R08/repro-check.json`, `sessions/R17/repro-check.json`, `sessions/R06/repro-check.json`, `sessions/R10/repro-check.json`, `evidence/controls/save-lag/README.md`.

## Intended design or defect

There is no single defect. Each part is a recorded intended design. No record examines their sum.

- No “已保存”, and “保存中” only after 5 s with no applied save: `docs/design/ui-standards.md`. Source: `apps/web/src/save-state-line.tsx:4,22-33`.
- 120 Author Edit Command Challenges for each clock minute: ADR 0038, ADR 0065. ADR 0038 assumes 75 to 100 composition confirmations in one minute. Source: `crates/storyos-application/src/challenge_rate_class.rs:52-56`.
- Input that is not sent stays only in the Local Edit Journal: synchronization contract §5.1 and §9, ADR 0122.
- The leave prompt does not show for input that is in the Local Edit Journal: synchronization contract §5.3. Source: `apps/web/src/stage1-view.tsx:1502-1511`.
- The editor stops at 240 inputs that wait, and a reload can lose the last input: ADR 0046. Source: `apps/web/src/editor-session-writing.ts:462-468,971-978`.
- Ctrl+S: no handler, no record.

Opposite records: the glossary lists "see save state" as a first-release capability. The synchronization contract §5.1 says "never hides which bytes remain local".

The causes come from a read of the source. No run verified them. Detail: `evidence/diagnosis/design-intent/save.md`.

## Impact

F-04 needs three conditions: more than 120 composition confirmations in one clock minute, a quick leave, and a different browser environment. The lost characters stay in the first browser. No attempt lost saved text. F-05 applies to all authors. F-06 stops the work until a reload. The study did not measure the input rates of real persons.

## Options

- **A. Measure first (S).** A person writes with a real IME. Count the composition confirmations for each clock minute. Risk: one person is not all authors.
- **B. Show the true state (M).** Show a status while input is not on the Server, and a saved sign. Ask at leave. Keep the stop message in view. Risk: this changes three recorded rules, and the status can flicker.
- **C. Decrease the lag (M to L).** Send larger groups after a Challenge wait, change the budget, or send at close. Risk: ADR 0038 rejected "no limit", and recovery needs new tests.
- **D. Keep the behavior and record the limit (S).** Risk: the loss stays silent.

Recommendation: A, then B. B removes the silent part of all three findings. The author decides.

## Acceptance criteria

- Simulated IME, 130 to 145 composition confirmations in one minute for 110 s, leave after 2 s, fresh browser environment: the text is the same in 5 of 5 runs.
- While input is not on the Server, the page shows a status.
- At a leave in that state, the page saves the input or asks the author.
- After one short sentence, the author can point to a saved sign without a reload or a menu.
- At 140 composition confirmations in one minute or less, the editor accepts input for 10 minutes.
- If the editor stops, the cause and the next step stay in view.
- A real person with a real IME repeats the first criterion.

## Regression entry

No automated regression exists for F-04 or F-05. The planned matrix (sequences 147–200) did not run. Start the instance. Run from the study folder:

- F-04, direct insertion: `node harness/exp-save-lag.mjs --only 12,32,33`
- F-06, direct insertion: `node harness/exp-save-lag.mjs --only 8,10,14`
- Simulated IME: `sessions/R17/run_attempt.mjs` (needs the daemon of that session).
- Adjacent sequence, different trigger: `node harness/seq/runner.mjs --replay regression/sequences/seq-0077.json --minimized`

## Priority

Do this after H-01 (P0), H-02, and H-03 (P1). The two reproducers proposed P1 for F-04. The coordinator set P2. H-03 uses the same status line: decide it one time. Sequence here: A, status and leave prompt, stop message.
