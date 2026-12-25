# H-03 · A save that fails is not sent again, and the Chapter locks after 5 minutes

Candidate draft, not published. Product version: `b0cbd8b`. Evidence paths are relative to the study folder.

## Items that wait for the author

2 items.

1. A save request gets a clear failure (503 or a broken connection). Does the page send the same request again? The records do not agree: the synchronization contract says no resend, and ADR 0150 and the storage contract assume a retry. Which record governs? The study read these records at `b0cbd8b` only. See "Known in the product repository".
2. If the client does not send again: which text and which action does the screen give during the 5 minutes and at "需要处理"?

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entry F-03. The known-issue check is a text search of the Issues and the pull requests of the product repository, and of the commits after `b0cbd8b7`. A second AI program opened each cited record. The check is not proof. The study did not test commits after `b0cbd8b7`. Thus each statement here comes from the text of a record, not from a test.

- **#2616, merged after the tested commit.** Pull request #2616 (ADR 0158) merged on 2026-12-25 at 13:49 UTC. The tested commit is from 09:39 UTC. #2616 changes the end state after the 5 minutes, and only when the Server confirms that it did not take the save. Then the page opens again and puts the text in a new save. Text that does not fit goes into the list "本地恢复内容". #2616 does not change the wait before the 5 minutes. Its Limits say that a page whose Command Challenge request failed stays at "需要处理" until a load, and that this case belongs to #2579.
- **#2618, open.** Pull request #2618 (ADR 0159, "Closes #2579") was not merged at the time of the check. By its body, during the wait the page sends the stored request again, and the author can continue to type. For this wait, its body says: "There is no new sign, sentence, or button." The page continues to show "保存中". Its body does not name a message to the writing assistant that waits for a save.
- **#2579, open.** This Issue describes the stop at 240 inputs with the sentence "等待保存时输入过多，编辑器已停止输入。" (one R10 attempt in "Evidence"). It names only a save with no answer as the cause.
- **No record found.** The check found no record for the lost last paragraph after a leave (session B02).
- **Item 1.** #2616 says that it corrects one sentence in a foundation document, and #2618 has the rule that the stored request goes again. The study did not read the three records of item 1 again on the new version.

Thus the title and the "Problem" section describe `b0cbd8b`. Before work on this draft starts, examine an instance of the new version (`BASELINE.md` gives the steps to build one). Then decide which parts of this draft stay.

- The F-03 script ("Regression entry") waits 40 s at most. It examines only the part of #2618: does the page send the failed save again before the 5 minutes end? On a version with #2616 and without #2618, the expected exit code is still 1. This is an inference from the text of #2616, not a test.
- The script cannot show the change of #2616. For that change, do the steps of `sessions/R10/repro.json` and wait the full 5 minutes, or write a different script.

## Problem

**F-03 · P1 · DATA · evidence confidence: medium.** These statements come from reproductions in which the test tool made one Author Edit request fail. The page then sent no more save requests. For approximately 4.7 s the screen did not change. Then the status line showed "保存中" until 5 minutes after the failure. The manuscript accepted input. But the text of the failed request and the later text stayed only in this browser. A message to the writing assistant showed "正在处理…", but the page did not send it (2 attempts). At 5 minutes, the status line showed "需要处理" and the Chapter accepted no input (4 observations). The screen gave no reason and no action. After a reload, the status line still showed "需要处理", and the Chapter accepted only 1 more character (2 attempts). In this state the page did not change to a new Chapter and showed "无法切换章节：请先完成当前输入。" (1 attempt). The study found no loss of text that the server had stored.

## Evidence

- R10, injected failure, approximately 250 ms for each character: 5 of 5 attempts stopped at "保存中". 4 had a 503 and 1 had a broken connection. The reproduction record says 6. The second reader does not count the sixth attempt: it used 45 ms for each character and showed no stop at "保存中". The reproducer watched 3 attempts until the lock at 5 minutes. The other 2 observations stopped at 4 min 16 s and at 61 s.
- R06, injected failure: 10 of 10 attempts showed only "保存中" in the observation time (9 s to 32 s for most attempts). The reproducer watched 1 attempt for 3 min 37 s and 1 attempt for the full 5 minutes.
- Second reader, R10 and R06: reproduced, record partly supported. Risk that the test method caused the result: low for the primary symptom in R10, medium to high for the save failure part of R06.
- Text not on the server: 3 to 240 characters (R10: 43, 3, 240, 93, 43) and 68 to 1065 characters (sequences).
- The page did not save after the fault stopped (2 observations).
- R10, 1 attempt: at 240 unsaved inputs (61.5 s after the failure) the page showed "等待保存时输入过多，编辑器已停止输入。已写入本机的输入会在刷新页面后继续保存，最后几次输入可能没有保存。请先复制需要保留的文字，再刷新页面。". After a reload the page showed "保存中" again and did not save.
- Fixed-seed sequences 0099, 0100, and 0105 (injected) fail, also on replay.
- No injection: 4 occurrences that the study connected to a work: 2 of 15 control works, sequence 0082, and the first work of R02. Server log (approximately 37 minutes): 1,828 save commands, 66 failures. 63 failures recovered in 0.02 s to 7.3 s, and 3 did not.
- Author sessions: 18 of 32 had a save 503 (51 requests). After each 503 the page sent 1 or 2 outcome queries and did not go into the continuous query state. In 1 session (B02) the last save before the leave got a 503. After a simulated return in a new browser environment, the last paragraph (83 characters) was absent. The test method probably had an effect on this loss: the record does not attribute it to the 503 alone.
- R10 controls: 4 types recovered with no author action. They are a lost reply after a stored save (1 attempt) and a server 503 for a stored save (1). They are also a save delay of 8 s (2) and fast input of 400 characters with no fault (1). A new browser environment confirmed the full text for only 1 attempt (a delay of 8 s).

Limits:

- Each full observation of the lock comes from a failure that the tool made in the browser. The request did not get to the server. Only the symptoms connect this to a real server 503.
- The occurrences without injection came while several synthetic authors used one instance. In the server log, approximately 39% (71 of 182) of the commands that overlapped a command of a different work failed. Approximately 0.04% (1 of 2,395) of the other commands failed. No record shows that these occurrences got to "需要处理".
- No real person and no real IME: the tool put in one character at a time, and each character was one input. The time of the stop notice (61.5 s) depends on this input method.
- The study did not test a real weak network, a computer in sleep mode, or a request that gets no answer. A simulated offline state takes a different path: the status line shows "需要处理" immediately. After the network returns, a reload saves the text.
- The return of B02 was simulated: a new browser environment discarded the text that the first browser held (`findings/TL-03.md`).
- The browser had no window. Each page was always visible and had the focus (`findings/TL-05.md`).
- The cause comes from a read of the source. No run verified it.
- The study gives no frequency for real authors. No experiment measured one author alone on the instance.

Paths: `findings/F-03.md`, `sessions/R10/repro.json`, `sessions/R10/repro-check.json`, `sessions/R10/shots/0040-a-assistant-90s.png`, `sessions/R10/shots/0091-a2-after-expiry.png`, `sessions/R06/repro.json`, `sessions/R06/repro-check.json`, `sessions/R02/repro-check.json`, `sessions/B02/review.json`, `evidence/controls/incidental-findings.md`, `evidence/sequences/seq-0082/state.json`, `regression/failures.md`, `evidence/diagnosis/design-intent/save.md`, `findings/TL-01.md`, `findings/TL-02.md`, `findings/TL-03.md`, `findings/TL-05.md`.

## Intended design or defect

Probably a defect. The class depends on the record that governs (`evidence/diagnosis/design-intent/save.md`, item 10). If the synchronization contract governs, the checker changes the class to "recorded intended design".

- Synchronization contract (`docs/foundation/web-editor-session-synchronization-and-recovery-semantics.md`) §6.1 and §6.2: query only, "do not replay the command", and "never resend automatically" after the expiry. The client obeys this. But the condition there is `DeliveryUnknown`. The check says that a 503 reply is a clear failure. The check does not discuss a broken connection.
- ADR 0150: "The outcome Query or the exact retry settles it." For this failure the outcome Query cannot settle it, and the client has no exact retry.
- Storage contract (`docs/foundation/postgresql-project-storage-isolation-and-migration-contract.md`) §5.2 tells the server to retry the full transaction after a serialization failure. The Author Edit command has no such retry.
- `docs/design/optimization-criteria.md`, line 11: "Under pressure, protect input, save and recovery first."
- Recorded as intended: a new message waits for the automatic save (UI standards "Composer", ADR 0123). "需要处理" is only status-line text (UI standards line 130, ADR 0046).
- Recorded as a limit: the server sometimes answers 503, and most of these saves recover (ADR 0150, ADR 0058).

Likely cause, read from source and not verified by a run: the request does not get to the server, or the admission step fails and rolls back. Then the server has no record of the save and does not consume the Command Challenge. The outcome Query answers `StillUnknown` until the Challenge expires (5 minutes), then `Rejected` (`crates/storyos-adapter-postgres/src/author_edit_outcome.rs:103-107,157-167`). The client only queries (`apps/web/src/editor-session-writing.ts:565-570`, `apps/web/src/author-edit-submission.ts:595-605`), and later input stays in the Local Edit Journal. The assistant message waits for the save with no time limit (`apps/web/src/assistant-composer.tsx:547-564`). Confidence of the check: high for the code path, medium for the link to the occurrences without injection. The server replies that R10 read in the page agree with this path, but only with an injected failure. The check did not read which action the page gives after the 5 minutes.

## Impact

An author who writes, asks the writing assistant, or continues on a second device cannot know which text is not on the server. The record gives one bypass: copy the unsaved text, then open the Project in a new tab or in a different browser. The screen does not say this. The study tested input and save in a new tab (1 time) and in a new browser environment (2 times). It did not test the copy and the paste. A simulated author cannot show what a real author does in this state.

## Options

No option is decided. The costs and risks are estimates of this draft, and no record measures them.

- **A. Client sends the same request again after a clear failure.** Cost M. Risk: it needs a decision on §6.1 of the synchronization contract ("do not replay the command"). The check read in source that the server handles a repeated identity (`crates/storyos-adapter-postgres/src/command_sequence/settle.rs:74-84`). No run verified this, and an error there can apply an edit two times.
- **B. Server retries the Author Edit transaction after a serialization failure (storage contract §5.2).** Cost M. Risk: it does not help when the request does not get to the server. Its effect on the occurrences without injection depends on the cause, which no run verified.
- **C. Keep "do not send again"; show the state.** In seconds, the screen names the unsaved text and gives a retry and a copy action. Cost M. Risk: the author still does manual work. New UI parts need a decision of the author.

Recommendation of this draft: A with the message of C. Only A covers the two failure types with no author action. The author decides.

## Acceptance criteria

- One save request fails (503 or broken connection), then the network is good: with no author action, a new browser environment shows the same text as the first page. The time is much shorter than 5 minutes. The product sets the limit.
- If the save cannot complete, the screen says in seconds which text is only in this browser. It gives one action that works: a retry or a copy of the unsaved text.
- A message to the writing assistant during an incomplete save: the page sends it after the save recovers, or the screen says that the page did not send it and why. "正在处理…" does not show for a long time with no sent message.
- "需要处理" shows a reason and a recovery action. After that action or a reload, the server has the text or the author can get all of it.
- A lost reply after a stored save, and a save delay of 8 s, still recover with no author action.
- The author leaves after the last save failed: before the leave, the screen shows that the last text is not saved. After a return in the same browser, the page saves this text.

## Regression entry

The instance must run (check: `sh harness/stack.sh status`). Run in the study folder:

```bash
node harness/seq/runner.mjs --replay regression/sequences/seq-0099.json --minimized
```

This sequence injects a broken connection. `regression/sequences/seq-0100.json` injects a 503. Each sequence uses 45 ms for each character and paste, and checks that the input did not get to the server. Sequence 0082 (no injection) is unstable: its replay passed 1 time. No automated check covers the lock at 5 minutes, the reload, or the assistant message.

One self-contained script covers the first acceptance criterion:

```bash
node regression/scripts/f03-failed-save-not-sent-again.mjs 48
```

The argument is the number of the synthetic user (default 47). The script makes a new Project. It has 5 positive controls. A positive control is a step that must pass before the script gives a result. The script types one sentence and confirms that the Server has it. It makes exactly one save request fail in the browser (a 503 with an empty body) while it types a second sentence. Then it removes the fault, types a third sentence, and waits 40 s at most. Then a new browser context reads the Chapter.

- Exit code 1 means that the problem is present. The new browser context does not show the text of the failed save, or it does not show the later text, or its text is not equal to the text of the page, character for character.
- Exit code 0 means that the problem is absent. Exit code 2 means that the run is blocked: the instance is down, a positive control did not pass, or the fault did not hit exactly one save request.
- At `b0cbd8b`, each recorded run with the default fault gave exit code 1. The note `evidence/regression-scripts/f03-failed-save-not-sent-again.md` (Chinese) gives the first runs, and `regression/rerun-check.json` gives the latest run.
- The fault is injected in the browser, and the request does not get to the server. `F03_FAULT=abort` breaks the connection as an alternative.
- The limit of 40 s is a decision of the script. A repair that saves the text later than 40 s gets exit code 1. The script does not wait for the 5 minutes, so it does not examine the change of #2616.
- The script does not examine the message on the screen, the assistant message, "需要处理", or the return in the same browser.

`findings/F-03.md` gives the manual steps in the sequence of one attempt. The steps of `sessions/R10/repro.json` come from more than one attempt.

## Priority

Suggested: high, after H-01 (F-02, P0). First run the experiment that the design-intent check recommends and that the study did not do: inject one serialization failure in the server admission step, then look for the 5-minute state. Do this draft with H-06 (F-07, the server 503). Related drafts: H-04 (F-05, same status line) and H-06 (F-18, message wait).
