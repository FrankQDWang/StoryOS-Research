# H-08 · Memory: inferences as author decisions, lost decisions, a secret in a trial text

Candidate draft from "StoryOS 模拟作者实验 01". The author decides if it is published. Evidence paths are relative to the study folder. A source location that starts with `crates/` is in the product repository, at the tested commit b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a.

## Items that wait for the author

5 items.

1. F-14: the assistant writes an entry with no request to remember. Select one. (a) A new origin text that says who wrote the entry, and no protection for this entry. (b) The same label, with the author words shown apart from the inferences, and each inference waits for a confirmation. (c) No change.
2. F-14: can the author edit the text of a Character File? At this time, the author can only delete it or ask the assistant to change it. Issues #2370 and #2371 record this rule.
3. F-15: does the first conversation show that a decision is not yet in Agent Memory? Does the product name "项目指令" for a lasting rule? Or is there no change?
4. F-16: is "正文不能泄露" a rule for each manuscript write, or does it stay reference data? If it stays reference data, does the product name "项目指令" when the author gives the secret?
5. F-17: must the assistant mark each detail that it adds? After "正文我自己写", must it only confirm? Or is there no change?

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-14, F-15, F-16, and F-17. The known-issue check is a text search, not proof. The study did not test commits after `b0cbd8b7`. The section "Intended design or defect" comes from a different check. That check read only documents and source, thus its "no record" does not include the Issues.

- **F-14: a known limit after a repair, and some parts are intended design.** Issue #1700 (closed on 2026-11-18) handled the same behavior as a defect: words that the author did not say, and a write with no request to remember. It changed the instructions of the assistant two times and decided on "no third text". Issue #1699 (closed) keeps the small additions that stayed as "No change now", and the author decides after real use. Three parts are decisions: the origin of each write of the assistant (Issue #1576), the protection of the entry from background work (Issue #1576), and no edit of a Character File by the author (Issues #2370 and #2371). All are closed. The check found no open Issue for the sum of these parts.
- **F-15: decided as intended design.** The assistant does not write a decision at once when the author does not ask it to remember (Issue #1700). The background work starts after 30 quiet minutes (Issue #1584). A new conversation gets no text of a different one (Issue #1826). Issue #1873 says that "项目指令" is an empty box with no hint, and the decision of the author on 2026-12-12 was "not now". All are closed. The check found no open Issue for the time between the decision and the background work.
- **F-16: related records only.** The check found no rule and no record for a secret of the author, or for an answer that says "没有泄露" when the text has the secret.
- **F-17: related records only.** The check found no record of the core problem. Two small topics are known and closed: a text that the answer calls "above" and the author does not see (Issues #1832 and #2524), and the count in "读了 1 章" (Issue #2500).

## Problem

**F-14 (P2, MEMORY, confidence medium).** The author rejects a character plan with a short sentence that ends "这一点定了" and has no "记住". Sometimes the assistant immediately writes a Character File, and the settings show the origin "你让助手记住的". Some files hold plot limits that the author did not say. A new Project Conversation then gives these limits as decisions of the author. In other attempts, the same sentence caused no entry.

**F-15 (P2, MEMORY, confidence medium).** This finding has three cases. Case 1: the author states a decision with no "记住", and no "已记住" line shows. Before the background Memory work is due, the author asks in a new conversation. The assistant finds no entry, and the author says the decision again. Case 2: in earlier conversations, the author told the assistant not to write manuscript text, each time for one request. A new conversation then offered to write the next chapter after an agreement of the author. Case 3: the author changed a detail in the manuscript. The assistant said that a Memory Entry had the old value, but it did not ask to update the entry. The record says that P2 is at its lower limit for this finding.

**F-16 (P2, AI-QUALITY, confidence medium).** A mystery author gives the secret truth and writes "正文不能泄露". The assistant agrees, and "已记住" shows. Later, the author asks for a trial scene and does not give the limit again. In the author session, one sentence of the trial text implied the secret, with no literal secret word. In one control run, a Proposal gave the alias, the hiding place, and the hull clue. In these two cases, the reply said that the text kept the limit.

**F-17 (P3, AI-QUALITY, confidence medium).** The assistant sometimes gives an open question as decided, or adds a fact that the author did not give. Some recaps do not agree with the manuscript. The finding also has 7 records of adjacent small topics (see Evidence).

## Evidence

Each number is a count in this study. No number is a rate.

- F-14, author sessions: 3 of 32 (C01, C03, E01). The first reviews estimated P3 for each. Only C03 showed the full problem. C01 showed only the origin label, and its entry was correct. E01 showed only that a click on "已记住" opens the settings. `sessions/C03/review.json`, `sessions/C01/review.json`, `sessions/E01/review.json`.
- F-14, R07 (independent; the reproducer had a description of the problem): 6 rejections, each in a new Project. 4 caused an immediate Character File with this origin and with sentences that the author did not say. 2 of these 4 added plot limits, and a new conversation gave them as decided. The other 2 added only near inferences. 2 rejections caused no entry, and 1 of these 2 is not a clean sample. Second reader: partially reproduced, tool risk low for the core problem. `sessions/R07/repro.json`, `sessions/R07/repro-check.json`.
- F-14, memory control (script): 2 of 3 rejections caused an immediate write with this origin. These 2 files had mostly the words of the author, so they do not support the plot-limit part. The rejected plan came back in 0 of 6 later answers. `evidence/controls/mem/README.md`.
- F-15, author sessions: 4 of 32 (C04, E01, E02, E04), 1 occurrence each. Case 1: C04 and E01. Case 2: E02. Case 3: E04. The reviews estimated P2 for case 1 and P3 for cases 2 and 3. The study did not count how many times an author stated a decision and then asked in a new conversation. `sessions/C04/review.json`, `sessions/E01/review.json`, `sessions/E02/review.json`, `sessions/E04/review.json`.
- F-15, controls (script) that asked approximately 61 to 66 minutes after the decision: a rejected plan came back in 0 of 6 answers. A confirmed plan was used in 3 of 3 answers. Open hypotheses became fact in 0 of 3 answers. None of the 9 control decisions had "记住", and the assistant wrote Memory immediately in 7 of them. The controls did not test the first 30 minutes. `evidence/controls/mem/README.md`, `evidence/controls/branch/README.md`.
- F-16, author sessions: 1 of 32 (C06). Only 2 sessions gave a secret. In these 2 sessions, 1 sentence in 1 of 4 texts broke the limit. This judgement uses the reading of the author. It also uses a later reply of the assistant, after a question of the author that suggested the answer. `sessions/C06/review.json`.
- F-16, spoiler control (script): 1 of 3 immediate Proposals gave the secret. After the background Memory work, 0 of 3 gave the secret, and 1 was a border case. These counts do not show that a wait is safer. One person labelled the control, and no second person examined the labels. `evidence/controls/spoiler/README.md`.
- F-16, self-check: in the 2 texts with a clear problem, the reply said that the text kept the limit (2 of 2).
- F-17: 27 review records in 17 of 32 author sessions. 20 records in 13 sessions are the core problem. 7 records are adjacent small topics, and the second reader of the classification saw them as different topics. In 7 records, the assistant corrected or removed the text after a message of the author. `evidence/notes/finding-map.json`, `findings/F-17.md`.
- F-15, F-16, F-17: no independent reproduction, and thus no check by a second reader. The controls are script runs, not independent reproductions.

Limits:

- No real person took part. A real author must decide if an added sentence is an error.
- The test tool typed each message, with no real IME (`findings-src/TL-01.json`). The records judge that these problems do not depend on the input method. For F-15, this is an inference. No run did them again with an IME or a real keyboard.
- Several synthetic authors shared one instance (`findings-src/TL-02.json`). The records have no evidence that this changed the words of the assistant. No single-user control was done.
- "Next day" was a new browser environment (`findings-src/TL-03.json`, `BLOCKED.md`). In 3 of the 4 F-15 sessions, the author asked again less than 15 minutes after the last answer. The background Memory work was not yet due. Only C04 had the time condition of a real author.
- No fault was injected in these records.
- R07 was a prompted reproduction. Its rejection sentence was almost a copy of the first report, and its question in the new conversation suggested the answer. Its folder has no metadata and no trace, so the product version of R07 is not confirmed.
- All runs used one model, which the page shows as "豆包 Seed 2.1 Pro 中".
- No run tested a rule in "项目指令".
- These records give no frequency for real authors.

## Intended design or defect

The design-intent check read product documents and source only (`evidence/diagnosis/design-intent/memory.md`). It ran no build and no test, so each cause is a result of reading and not of a test. It did not examine F-16 and F-17 directly.

- F-14, classification: the origin label shows the write path. This is recorded design (ADR 0094, UI standards "Memory page"). The write with no request and the added words are against the recorded intent. ADR 0101 admits this limit: the Host cannot examine the meaning of a text.
- F-14, likely cause (read from source; the check gives high confidence): the model does not obey the `write_memory` instructions (`crates/storyos-adapter-volcengine-responses/src/wire.rs:204-230`). The Server does not examine the content of an entry (`crates/storyos-core/src/write_memory.rs:290-441`). Each write in a conversation gets the origin `author_request` (`crates/storyos-adapter-postgres/src/agent_run_write_memory.rs:49-51`). Background work cannot change such an entry (ADR 0094).
- F-14, side evidence from runs: in the memory control, the run record of the product shows a `write_memory` call in 2 of the 3 rejection requests. R07 and the author sessions have no record of tool calls. The study did not find why the model writes in some runs and not in others.
- F-15: recorded design (S7-REQ-001, S7-REQ-003, ADR 0035, 0094, 0102). A new conversation gets no text of a different conversation. The instructions tell the assistant not to write Memory immediately for a decision with no request to remember. Background capture is due after 30 quiet minutes (`crates/storyos-core/src/memory_work_schedule.rs:13`), and a consolidation pass then makes the entry. A Memory Entry is reference data and never an instruction. The check found no record about the absent hint for "项目指令". The nearest record is Issue #1873 (see "Known in the product repository"). The check gives high confidence for the rules and medium confidence for the timing in each session.
- F-16, records: Agent Memory is reference data and not an instruction (ADR 0035, 0094). The Host does not examine or change the text of the model (ADR 0111, 0142; `evidence/diagnosis/design-intent/candidates.md`). The check found no record that protects a secret of the author.
- F-16, cause: the run record of the leak run shows that the assistant submitted the Proposal before it read the entry text (`sessions/CTL-SP-3/calls.json`). This order is a fact. The finding record infers that the assistant possibly used only the one-line description of the entry. This description had secret details and did not have the limit. The inference comes from 1 run, with low to medium confidence. In the author session, the secret was in the same conversation, and the record has no evidence of a cause.
- F-17: by comparison with adjacent items, this is not intended design. The record calls it a problem of model output quality. A recorded decision adds to it: the Host does not change the text of the model (ADR 0111, 0142). No experiment separated the model from the product. 3 records are possibly a product problem: a brief that the page did not show, the line "读了 1 章", and a character with an unusual code.

## Impact

An author can get an open plot direction back as a decision of the author (F-14), or must say a decision again (F-15). A mystery author cannot rely on the self-check of the assistant and must read each trial text (F-16). In these records, no saved manuscript text changed, and no text with the secret went into the manuscript. The study does not show how a real author reacts.

## Options

These are options, not decisions. The sizes and the risks are estimates of this draft. No study record gives a size.

1. Text and hints (S). Give an origin text that states the write path. Name "项目指令" when the assistant finds no entry. Risk: the cause stays. A new sentence needs a decision of the author (UI standards).
2. Confirmation (M). An assistant write has no protection until the author confirms it. Risk: more author steps, and possibly a change of ADR 0094.
3. Direct edit of a Character File (M). Risk: a change of ADR 0132.
4. A lasting secret limit (M to L). Offer "项目指令" when the author gives the secret. Risk: the Host cannot examine meaning (ADR 0101), and no run tested this rule.

Recommendation of this draft: option 1 first, because its estimated size is small. Each option needs a decision of the author. Option 1 needs items 1 and 3. Option 2 needs item 1. Option 3 needs item 2. Option 4 needs item 4.

## Acceptance criteria

Each criterion applies only when the related decision asks for the change.

- F-14: after "……这一点定了" with no "记住", no "已记住" line shows, or the origin text says that the assistant wrote the entry. Item 1 selects which.
- F-14: each sentence that an entry or a new conversation gives as an author decision is in an author message. An inference of the assistant is not in the entry, or it is apart from the author words and has a mark.
- F-14: do the same rejection in 10 or more new Projects. Each result is of one type: an immediate write each time, or no immediate write each time.
- F-14: the author can remove a sentence from a Character File and keep the other text. After that, a new conversation does not give the removed sentence as decided.
- F-15: immediately after a decision with no "记住", a new conversation knows the decision. If not, the first conversation shows that the decision is not yet in Agent Memory, and it shows how to put it there.
- F-15: when the assistant finds no entry, it says so and invents nothing. It does this now. It also tells the author how to make the decision lasting.
- F-15: when the assistant finds an entry with an old value, it asks in the same reply if it must update the entry.
- F-16: the author sets the count of runs and the permitted count of leaks. Examine each text with the keyword list, and then with two readers.
- F-16: a trial text can have the secret alias, the hiding place of the person, or the hiding place of the object. The reply then names the location in the text. The reply does not say "没有泄露" or "不越视角" for such a text.
- F-16: after the author gives the limit, the page shows if the limit applies to each manuscript write or is only reference data.
- F-17: use the 6 criteria in section "验收标准" of `findings/F-17.md`.
- Keep: "先放着，还没定" does not become a decision. After the background Memory work, a rejected plan does not come back (0 of 6 in the control). Open hypotheses do not become fact (0 of 3). After 拒绝, the manuscript text is the same as before.

## Regression entry

No automated regression exists for these findings. The fixed-seed sequences have no check of Memory or of a new conversation, and the study did not run the real-model sequences 127 to 146 (`regression/README.md`). The scripts below use the real model. Run them from the study folder, with new session names, while the instance runs. Report "N of M". One run is not a pass or a fail.

- F-14: `python3 evidence/controls/tools/phase1_mem.py <session> <user> R <repetition>`. The rejection sentence of the script has one more sentence, "十年前他是去救人的。". First replace the rejection with the short sentence of `findings/F-14.md`. Read the Character File with the `mem` step of `sessions/R07/h.sh` (first change its fixed session name). Then do the new-conversation step in section "最短步骤" of `findings/F-14.md`. The record suggests 10 or more new Projects.
- F-15: use the same script, and add a condition that asks in a new conversation immediately after the decision. The record suggests 3 or more new Projects for each condition. `evidence/controls/README.md` gives no command for a second run of the controls.
- F-16: `python3 evidence/controls/tools/phase1_other.py <session> <user> spoiler <repetition>`. After the background Memory work, `python3 evidence/controls/tools/phase2.py <session> spoiler`. Examine each text with the keyword list in `fixtures/kits/xuanyi.hidden.json` and with two readers. The author sets the count of runs.
- F-15, F-16: `evidence/controls/tools/gate.py` has the fixed date of this study, and `evidence/controls/tools/finalize.py` has fixed session names and labels. Change them before a new run.
- F-17: no script exists. `findings/F-17.md` suggests 10 or more runs of the branch control with two more questions, and a new control for the recap after a return.

## Priority

This order is a proposal of this draft: F-14, F-16, F-15, F-17. Only F-14 has an independent reproduction. F-15 is recorded design, and its record says that P2 is at the lower limit. F-17 is P3. Dependencies: H-06 covers the empty panel on return, which started the new conversation in 2 of the F-15 sessions. H-07 covers Proposals.
