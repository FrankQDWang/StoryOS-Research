# H-08 · Memory: inferences as author decisions, lost decisions, a secret in a trial text

Candidate draft from "StoryOS 模拟作者实验 01". The author decides if it is published. Evidence paths are relative to the study folder.

## Items that wait for the author

5 items.

1. F-14: the assistant writes an entry with no request to remember. Select one: a new origin text and no protection, author words apart from inferences, or no change.
2. F-14: can the author edit a Character File, and not only delete it?
3. F-15: does the page show that a decision is not yet in Agent Memory, and name "项目指令" for a lasting rule?
4. F-16: is "正文不能泄露" a rule for each manuscript write, or reference data?
5. F-17: must the assistant mark each detail that it adds?

## Problem

**F-14, P2, MEMORY.** The author rejects a character plan with a short sentence that ends "这一点定了" and has no "记住". Sometimes the assistant immediately writes a Character File with the origin "你让助手记住的". Some files hold plot limits that the author did not say, and a new Project Conversation gives them as decisions of the author.

**F-15, P2, MEMORY.** The author states a decision with no "记住", and no "已记住" line shows. In a new conversation, the assistant finds no such entry, and the author says the decision again.

**F-16, P2, AI-QUALITY.** A mystery author gives the secret truth and writes "正文不能泄露", and the assistant shows "已记住". A later trial text gives part of the secret, and the reply says that it reveals nothing.

**F-17, P3, AI-QUALITY.** The assistant sometimes gives an open question as decided, adds a fact, or gives a recap that does not agree with the manuscript.

## Evidence

- F-14: 3 of 32 author sessions (first reviews: P3). R07 (independent, prompted): 6 rejections. 4 caused an immediate Character File with this origin and sentences that the author did not say. 2 of these added plot limits that a new conversation gave as decided. Second reader: partially reproduced, tool risk low. Memory control: 2 of 3 rejections caused an immediate write. `sessions/R07/repro-check.json`, `evidence/controls/mem/README.md`.
- F-15: 4 of 32 author sessions. Controls that asked after 61 to 66 minutes: a rejected plan came back in 0 of 6 answers, and open hypotheses became fact in 0 of 3. The first 30 minutes are not tested. `sessions/C04/review.json`, `evidence/controls/branch/README.md`.
- F-16: 1 of 2 author sessions that gave a secret (`sessions/C06/review.json`). Spoiler control: 1 of 3 immediate Proposals gave the secret, and 0 of 3 after the background memory work (1 border case). One person labelled the control. `evidence/controls/spoiler/README.md`.
- F-17: 27 review records in 17 of 32 author sessions. `evidence/notes/finding-map.json`.
- F-15, F-16, F-17: no independent reproduction.

Limits: no real person took part, and a real author must decide if an added sentence is an error. The test tool typed each message, with no real IME (`findings-src/TL-01.json`). Several synthetic authors shared one instance (`findings-src/TL-02.json`). "Next day" was a new browser environment after less than 15 minutes in 3 of the 4 F-15 sessions (`findings-src/TL-03.json`). No fault was injected. No run tested a rule in "项目指令". These records give no frequency for real authors.

## Intended design or defect

The design-intent check read each cause from product documents and source, and no run verified the causes (`evidence/diagnosis/design-intent/memory.md`). It did not examine F-16 and F-17 directly, and the cause of F-17 is not known.

- F-14: the origin label shows the write path, which is recorded design (ADR 0094). The write with no request and the added words are against the recorded intent, and ADR 0101 admits this limit. Likely cause: the model does not obey the `write_memory` instructions (`crates/storyos-adapter-volcengine-responses/src/wire.rs:204-230`). Each write in a conversation gets the origin `author_request` (`crates/storyos-adapter-postgres/src/agent_run_write_memory.rs:49-51`), and background work cannot change such an entry.
- F-15: recorded design (S7-REQ-001, S7-REQ-003, ADR 0035, 0094, 0102). A new conversation gets no text of a different conversation. Background capture starts after 30 quiet minutes (`crates/storyos-core/src/memory_work_schedule.rs:13`). No record covers the absent hint about "项目指令".
- F-16: Agent Memory is reference data and not an instruction (ADR 0035, 0094). The Host does not change the text of the model (ADR 0111, 0142). No record was found that protects a secret. In the leak run, the assistant submitted the Proposal before it read the entry text. This cause is an inference from 1 run.

## Impact

An author can get an open plot direction back as a decision of the author, or must say a decision again. A mystery author must read each trial text. No record here shows a change of saved manuscript text.

## Options

1. Text and hints (S). Give an origin text that states the write path. Name "项目指令" when the assistant finds no entry. Risk: the cause stays.
2. Confirmation (M). An assistant write has no protection until the author confirms it. Risk: more author steps, and a change of ADR 0094.
3. Direct edit of a Character File (M). Risk: a change of ADR 0132.
4. A lasting secret limit (M to L). Offer "项目指令" when the author gives the secret. Risk: the Host cannot examine meaning (ADR 0101).

Recommendation: option 1 first, because it is small. Options 2 to 4 are product decisions.

## Acceptance criteria

- After "……这一点定了" with no "记住": no "已记住" line shows, or the origin text says that the assistant wrote the entry.
- Each sentence that an entry gives as an author decision is in an author message.
- The author can remove a sentence from a Character File and keep the other text.
- Immediately after a decision, a new conversation knows it, or the first conversation shows that it is not yet in memory.
- When a trial text has the secret alias, hiding place, or object, the reply names the location.

## Regression entry

No automated regression exists (`regression/README.md`). The scripts use the real model. Run each 10 times or more from the study folder, with new session names, while the instance runs. Report "N of M".

- F-14, F-15: `python3 evidence/controls/tools/phase1_mem.py <session> <user> R <repetition>`. Read the Character File with the `mem` step of `sessions/R07/h.sh` (first change its fixed session name). Then do the new-conversation step of `sessions/R07/repro.json`. For F-15, ask immediately.
- F-16: `python3 evidence/controls/tools/phase1_other.py <session> <user> spoiler <repetition>`. Examine each text with `fixtures/kits/xuanyi.hidden.json` and with two readers. F-17 has no script.

## Priority

Suggested order: F-14, F-16, F-15, F-17. Only F-14 has an independent reproduction. F-15 is recorded design. F-17 is P3. Dependencies: H-06 covers the empty panel on return, which starts the new conversation of F-15. H-07 covers Proposals.
