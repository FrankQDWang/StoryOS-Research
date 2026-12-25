# H-04 · Save lag at fast input and no visible saved state

Candidate draft. Source: StoryOS author study 01 (32 simulated author sessions, 16 personas, product version `b0cbd8b`). Evidence paths are relative to the study folder. Source paths are relative to the product repository.

Terms:

- A "composition confirmation" is one commit of IME text to the page.
- "Direct insertion" is tool input that puts one character in the page at a time. The page gets no key event and no composition event.
- The "simulated IME" is a tool command that sends keys, composition, and a commit. It is not a real IME.
- A "fresh browser environment" has no local data. It replaces a different device.
- The "second reader" compares each reproduction record with the raw events. Where the two differ, the second reader wins.

## Items that wait for the author

6 items.

1. Save budget: keep 120 Author Edit Command Challenges for each clock minute, or change it.
2. Saved state: keep the rule "no “已保存”", or show a saved sign, and show “保存中” while input is not on the Server.
3. Leave: when the Local Edit Journal has input that is not on the Server, send it, ask the author, or do nothing.
4. Ctrl+S and ⌘S: give a response, or record in the UI standards that there is none.
5. Stopped editor: change only the message, remove the loss after the reload, or keep the behavior.
6. Measurement: measure a real person with a real IME before items 1 and 5, or decide now.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-04, F-05, and F-06. The known-issue check is a text search of the Issues and the pull requests of the product repository, and of the commits after `b0cbd8b7`. A second AI program opened each cited record. The check is not proof. For these three findings, the search of the pull request bodies is not complete: no search for F-05, one word only for F-04, and no words of the finding for F-06. The study did not test commits after `b0cbd8b7`.

- **F-06: Issue #2579 (open) describes the same stop**, with the same sentence and the bound of 240. It names only a save with no answer as the cause. It does not name input above the limit of 120, which is a different path to the same bound.
- **F-06: pull request #2618 ("Closes #2579", ADR 0159) was open and not merged at the time of the check.** By its body, input in the Local Edit Journal does not count toward 240, and the inputs that wait go as one save. The wait after a "too many requests" answer does not change. An AI program of the study read the body of #2618 again on 2026-12-25, after the check. The body gives a new sentence for the stop, and it says that the author decided this sentence on 2026-12-25: “等待保存时输入过多，编辑器暂停输入。保存恢复后会自动继续，请不要刷新页面。” This is related to item 5.
- **F-06: no record found** for three parts: the message that goes out of view, “需要处理” that does not open, and no list of the missing characters after the reload.
- **F-05: decided as intended design.** Issue #2314 (closed) says that the author sees no “已保存”, because the save is the usual state. Issue #2322 (closed) removed the text, and its resolution comment gives the 5 s rule for “保存中”. The check found no record that discusses input that waits during these saves. It found no Ctrl+S record in the titles, and its search of the bodies for this key gave no usable result.
- **F-04: related records only.** Each part is a decided rule in a closed record: the limit of 120 (Issue #880, ADR 0038), the send after the wait (Issues #1222 and #1231), and the leave prompt (Issue #2260). No cited record describes the loss after a fast leave to a different browser or device.
- **Pull request #2616** merged on 2026-12-25 at 13:49 UTC, after the tested commit (09:39 UTC). The check found no change to the limit of 120, the bound of 240, the leave prompt, or the status line in its changes.

If the author puts the stop of F-06 in #2579, record this second path there. The three parts with no record stay in this draft.

## Problem

**F-04 · P2 · DATA · evidence confidence: medium.** The simulated author makes more than 120 composition confirmations in one clock minute, stops, and leaves in seconds. Then a fresh browser environment opens the Project. The last characters of the Chapter are not there, and the Server does not have them. No message shows before the leave or after the return. “本章 N 字” shows the smaller count.

**F-05 · P2 · UX · evidence confidence: high.** In the usual state, the writing page shows no “已保存”, no save time, and no icon. The author cannot know from the screen that the Server has the text. The page does not handle Ctrl+S: it sends no request and changes no text. With tool input, “保存中” went off while input was still in the queue.

**F-06 · P2 · DATA · evidence confidence: medium.** When approximately 240 inputs wait for a save, the editor stops. Above the manuscript, it shows “等待保存时输入过多，编辑器已停止输入。已写入本机的输入会在刷新页面后继续保存，最后几次输入可能没有保存。请先复制需要保留的文字，再刷新页面。” The status line shows “需要处理”, which does not open. After the reload, the last characters from the screen are not there, and the page does not name them. The message moves with the manuscript and can go out of view. The study saw the stop only with input faster than a person, or after an injected save failure.

## Evidence

F-04:

- Author sessions: 2 of 32 (B01, B04), 1 occurrence each (approximately 34 and 98 characters). The tool put in one character each 8 ms, the server refused some saves, and other synthetic authors used the instance. The record says that these 2 took a different path: round 1 had no "too many requests" answer.
- R08 (direct insertion, 16 attempts): 7 lost 32 to 85 characters, 1 lost 1 character, 8 lost none. 11 of the 16 started at second 2 of a clock minute.
- R17 (simulated IME, 18 attempts), by composition confirmations in one clock minute:
  - 136 to 142: 4 of 5 attempts lost 3, 6, 7, and 32 characters.
  - 69 to 100: 0 of 3 attempts lost text.
  - 238 to 261: 4 of 4 attempts lost 142 to 419 characters. The coordinator says that a person cannot get to this rate.
- R17, state before the leave in the 4 losing attempts at 136 to 142: the status line was empty in 3 and showed “保存中” in 1.
- Control runs (direct insertion, 33 runs): at 3 to 7 characters each second and a leave after 2 s to 10 s, 4 of 6 lost 37 to 96 characters. At 2 characters each second or less, or with phrase input, 0 of 12 lost text.
- Same browser, at the speeds that lost text: after a reload (2 attempts) or a return through the home page (1 attempt), all text was there. The page sent the remaining input in approximately 20 s to 1 minute, with no status text. At tool-only speed there are 2 exceptions: 1 control run lost 6 characters, and 1 R17 attempt lost 1 punctuation mark.
- Network records of R08 and R17: all 30 "too many requests" answers came on the Challenge request. Each came after 120 successful Challenge requests in that clock minute (121 in 2 cases). The saves then stopped for 5 s to 34 s.
- In the 34 attempts of R08 and R17, each loss cut text from the end. No attempt lost saved text.

F-05:

- 16 of 32 author sessions. No session record shows “已保存” on the screen.
- All 8 first-use sessions failed the task "know from the screen that the Server has the text". The UI standards rule makes this result necessary. It is not a measurement of the harm.
- All 8 first-use sessions had the same text after a reopen in a fresh browser environment.
- R06 (18 attempts): in 8, the save completed and the screen showed no saved sign (5 with no injected fault). The other 10 had an injected save failure and do not count.
- Ctrl+S: 3 author sessions pressed it. The network records of 2 show no request. The headless browser cannot show the "save page" dialog of the browser.
- “保存中”, direct insertion only: in R08, it went off 4.4 s to 10.7 s after the stop in 4 of 16 attempts, while saves continued. The last save came as late as 64 s after the stop (1 attempt).

F-06:

- 18 of 32 author sessions, 26 stops. All used direct insertion at 8 ms or 45 ms for each character.
- After the reload in these 26 stops: 16 lost 1 character, and 10 lost 5 to approximately 100 characters. Some counts have no screenshot: the record calculated them from the character counts.
- R17 (simulated IME, no fault): 4 of 5 attempts at 238 to 272 composition confirmations in one minute stopped between second 106 and second 116.
- R10 (injected save failure): 2 stops. One was at 250 ms for each character, 61.5 s after the failure, and lost 1 character after the reload. The other was at 45 ms for each character, which is faster than a person.
- R01: 1 stop at 15 ms for each character. Control runs: 4 stops, at 8 ms and 45 ms for each character.
- Slower input with no fault: 0 stops in 25 control runs and 10 simulated IME attempts (69 to 142 composition confirmations in one minute). The longest continuous input was approximately 2 minutes 45 s.
- Message out of view: in 3 R17 attempts, the message was 85 to 275 pixels above the visible area. The screenshots of 3 author sessions show only “需要处理”. The viewport was always 1440 × 900.

Second reader (R08, R17, R06, R10): verdict "reproduced", record "partly supported". The second reader rates the risk of a test artifact as medium for R08 and R17, and as low for the core result of R06. The F-06 record took its R17 numbers from the attempt files, before the R17 check.

Limits:

- The study had no real person and no real IME. The simulated IME has an even rhythm with no pauses. The phrase setting at 136 to 142 used 60 ms for each pinyin letter. The second reader says that this is much faster than most persons.
- The study did not measure the composition confirmations of a real person in one clock minute. ADR 0038 estimates 75 to 100 for fast pinyin input.
- Many attempts started at the start of a clock minute. This is almost the worst case.
- The fresh browser environment also simulates the "next day". The tool destroyed the first environment, so R17 could not see a leave prompt at the close. The study did not test a return to the same browser after the browser closes.
- Injected faults: the one stop at human speed (R10) came after a save failure that the tool made in the browser. That request did not go to the server.
- Several synthetic authors used one instance. The 2 original F-04 occurrences and the 7 F-06 sessions at 45 ms had high machine load. Some attempts of R08 and R17 also had high machine load.
- The number 120 comes from a read of the source and from the study instance. The study did not examine a production instance.
- Each condition has 1 to 4 attempts. The counts give no frequency for real authors.

Paths: `findings/F-04.md`, `findings/F-05.md`, `findings/F-06.md`, `sessions/R08/repro.json`, `sessions/R08/repro-check.json`, `sessions/R17/repro.json`, `sessions/R17/repro-check.json`, `sessions/R06/repro.json`, `sessions/R06/repro-check.json`, `sessions/R10/repro.json`, `sessions/R10/repro-check.json`, `evidence/controls/save-lag/README.md`, `evidence/controls/save-lag/runs.jsonl`, `findings/TL-01.md`, `findings/TL-02.md`, `findings/TL-03.md`.

## Intended design or defect

The design-intent check found no single defect. It classes most parts as recorded intended design. It found no record that examines their sum. Detail: `evidence/diagnosis/design-intent/save.md`.

- No “已保存”, and “保存中” only after 5 s with no applied save: recorded intended design. Record: `docs/design/ui-standards.md` line 130, synchronization contract §5.1. Source: `apps/web/src/save-state-line.tsx:4,22-33`.
- 120 Author Edit Command Challenges for each clock minute: recorded intended design, but the trigger is outside the recorded premise. Record: ADR 0038, ADR 0065, storage contract §5.4. ADR 0038 sets the capacity for 75 to 100 composition confirmations in one minute, and it rejected "no limit". Source: `crates/storyos-application/src/challenge_rate_class.rs:52-56`.
- Input that is not sent stays only in the browser, in the Local Edit Journal: recorded intended design. Record: synchronization contract §5.1 and §9, ADR 0122. The size of the lag comes from a batch policy that §4 calls a "conservative prerelease policy, not a permanent or real-user-validated product default".
- The leave prompt shows only while an input is not yet in the Local Edit Journal, or for Arrival Input: recorded intended design. Record: synchronization contract §5.3, ADR 0105. Source: `apps/web/src/stage1-view.tsx:1502-1511`. The check found no code that sends a save at the close.
- The editor stops when more than 240 inputs wait: recorded intended design. Record: ADR 0046, ADR 0065, synchronization contract §5.3. Source: `apps/web/src/editor-session-writing.ts:462-468,973-978`.
- A reload after the stop loses the last input: recorded limit. Record: ADR 0046 "Consequences", and the message tells the author. Source: `apps/web/src/editor-session-writing.ts:971`.
- The position of the stop message, and no list of the lost characters: the check did not examine these. No class.
- Ctrl+S: code intent with no record. A search of `apps/web/src` found no handler for the S key.

Opposite records: the glossary (`docs/glossary/editor-and-author-commands.md` line 19) lists "see save state" as a first-release capability. The synchronization contract §5.1 says "never hides which bytes remain local". `docs/design/optimization-criteria.md` line 11 says to protect input, save, and recovery first.

Status of the causes: they come from a read of the source and the repository documents. No run verified them. The check gives these confidence levels:

- High: the limit, the wait, the condition of the leave prompt, the 5 s rule, and the bound of 240.
- Medium to high: the link between "one save for each input" and the experiments that lost text.
- Medium: at intervals below 250 ms, the server stays behind by more than one paragraph. Medium also: after the stop, the screen shows text that the page does not record.

The network records agree with the limit of 120. One R08 attempt lost 52 characters with no "too many requests" answer, at high machine load. For that part, the records do not separate the product queue from the machine load.

## Impact

- F-04: with the simulated IME, the attempts lost text only when three conditions were true together. They are: more than 120 composition confirmations in one clock minute, a leave in seconds to tens of seconds, and a different browser environment.
- F-04: direct insertion at intervals below 250 ms takes a different path, by the read of the source. 1 control run lost 96 characters on it.
- F-04: the unsent characters stayed in the first browser. A reload or a return through the home page sent them. Without the data of that browser, the author cannot recover them. This last sentence is an inference.
- F-04, not tested: the author continues on a second device, and then the first device sends its old input.
- F-05: the rule does not depend on input speed or on the text. The author needs one more step to get proof: a reload, an export, or a question to the writing assistant. A reload in the same browser also shows text that only this browser has, so it is not proof.
- F-06: the work stops until a reload. With no fault and at human speed, the study saw no stop. The study did not test continuous input for more than 10 minutes.
- The study did not measure the input rates of real persons. It gives no frequency for real authors.

## Options

The cost letters (S, M, L) are estimates of this draft. No record gives them.

- **A. Measure first (S).** A person writes with a real IME. Count the composition confirmations for each clock minute. Risk: one person is not all authors.
- **B. Show the true state (M).** Show a status while input is not on the Server, and a saved sign. Ask at leave. Keep the stop message in view. Risk: this changes three recorded rules, and the status can change frequently.
- **C. Decrease the lag (M to L).** Send larger groups after a Challenge wait, change the budget, or send at close. Risk: ADR 0038 rejected "no limit", and the recovery paths need new tests.
- **D. Keep the behavior and record the limit (S).** Risk: the loss stays silent.

Recommendation of this draft: A, then B. B makes the state visible in all three findings. B does not remove the loss after the reload in F-06. The author decides.

## Acceptance criteria

These criteria apply to the parts that the author decides to change.

- Simulated IME, 130 to 145 composition confirmations in one minute for approximately 110 s, leave after 2 s, fresh browser environment: the text is the same as the screen before the leave. Do phrase commit and single-character commit, each with and without a start at the clock minute. Each variant passes in a minimum of 5 runs.
- While input is not on the Server, the page shows a status that the author can read. The status stays until the Server has the last input, also during the send after a reload.
- At a leave in that state, the page saves the input or asks the author.
- After one short sentence, the author can point to a saved sign without a reload, an export, or a menu.
- When the page shows the saved sign, a fresh browser environment shows the same text.
- Ctrl+S or ⌘S gives a response about the save and opens no "save page" dialog, in a browser with a window. If the author decides on no response, the UI standards record that.
- In a normal network, the editor accepts input for 10 minutes at 140 composition confirmations in one minute or less. It does the same at 5 characters each second or less with direct insertion.
- If the editor stops, the cause and the next step stay in view at each scroll position.
- After the reload that the message asks for, the text is the same as the screen at the stop. If not, the page tells the author where the text stops and how many characters are missing.
- No regression: at approximately 70 and 100 composition confirmations in one minute, the author loses no text. In the same browser, the page still sends the remaining input after a reload.
- A real person with a real IME repeats the first criterion at the person's highest speed for 2 minutes. Record the composition confirmations for each clock minute.

## Regression entry

No automated regression exists for F-04, F-05, or F-06. The planned matrix (sequences 147–200) did not run. The fixed-seed sequences read the internal save state, not the visible text, so they cannot fail for F-05.

The instance must run (check: `sh harness/stack.sh status`). Run from the study folder. The finding checks did not run these commands again.

- F-04, direct insertion: `node harness/exp-save-lag.mjs --only 12,32,33`
- F-06, direct insertion: `node harness/exp-save-lag.mjs --only 8,10,14`
- F-04, simulated IME (the attempt that lost 32 characters): `node sessions/R17/run_attempt.mjs --id <id> --title <new title> --text texts/B.txt --mode ime --delay 200 --letter 60 --align 3 --wait 2000 --close reopen`
- F-06, simulated IME (attempt A06): `node sessions/R17/run_attempt.mjs --id <id> --title <new title> --text texts/A.txt --mode ime --delay 80 --letter 40 --chunk 2 --wait 2000 --close reload`
- The two simulated IME commands need the browser daemon of session R17.
- Adjacent sequence, not a regression for F-04: `node harness/seq/runner.mjs --replay regression/sequences/seq-0077.json --minimized`. It leaves 0 ms to 300 ms after the last key, and the leave prompt of the browser shows. `regression/failures.md` (group 3) classes it as mostly an effect of the test method.

## Priority

Suggested: do this after H-01 (F-02, P0), H-02 (F-01, P1), and H-03 (F-03, P1). H-03 uses the same status line, so one decision can cover the two drafts. Suggested sequence here: A, then the status and the leave prompt, then the stop message.

Severity of F-04: the two reproducers proposed P1, and the coordinator set P2. The second reader of R17 says that the evidence agrees with P2. The record raises F-04 to P1 if one of these is true:

- A real person with a real IME makes more than 120 composition confirmations in one clock minute.
- The product expects that authors frequently change the device or the browser.
- A production instance has the same limit of 120.
- A later send from the first device puts text in the wrong position (not tested).
