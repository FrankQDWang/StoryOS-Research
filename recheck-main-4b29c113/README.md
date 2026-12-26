# Second test of the 28 findings on `main` 4b29c113

The study tested `main` b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a. Pull requests 2616, 2617, 2618, 2625, and 2626 merged after it. On 2026-12-26, four AI programs repeated the findings on the release package of `main` 4b29c113607e293be785ad0678baa39e5d9c24d0. They used an isolated instance with synthetic users and the real configured model.

The test repeated each finding only a few times, to see if it is still there. It does not replace the counts of the study. All failures of the network were injected in the browser. No real person took part, and no real input method was used.

Findings F-14 to F-17 are about what the model writes or remembers. They need many runs, so this test only compared the source of the two commits. F-07 needs many authors at the same time and was not run.

Each folder has `result.json` (what was done and seen), the raw output, the screenshots, and the scripts. The scripts read the synthetic session at run time and write it to no file.

| Finding | Result | Tries |
|---|---|---|
| [F-01](F-01/result.json) | still present | 7 of 7 (3 runs of the ready script, 2 paste and reopen, 1 type and reload, 1 with no reopen) |
| [F-02](F-02/result.json) | still present | same paragraph: 5 of 5 lost the saved sentence. Different paragraph: 0 of 2 lost it, but the caret left the text in 2 of 2. |
| [F-03](F-03/result.json) | changed | main case (one failed save, then a normal network): problem present in 0 of 13 tries. No save for more than 5 minutes: lock present in 0 of 5 tries. |
| [F-04](F-04/result.json) | still present | 4 of 4 lost the end of the text when the author left after the 120th save of the clock minute. 0 of 1 when the author left 4 s after the start of the next minute. |
| [F-05](F-05/result.json) | still present | 2 of 2 |
| [F-06](F-06/result.json) | changed | After a failed save, about 260 inputs: the editor stopped in 0 of 4. IME at 274 commits a minute for 171 s: 0 of 1. 45 ms for each character, 600 characters: 0 of 1. 8 ms for each character: 3 of 3 stopped, and the editor went on by itself in 3 of 3. |
| [F-07](F-07/result.json) | not tested | 0 (the case needs many authors at the same time). Source read, and the log of the shared test server counted. |
| [F-08](F-08/result.json) | still present | 4 of 4 tries with all four conditions; 5 controls of 5 correct |
| [F-09](F-09/result.json) | still present | 20 of 20 tries with real key events outside the manuscript lost the letters; new Chapter at a normal speed 0 of 3 |
| [F-10](F-10/result.json) | still present | 6 of 6 returns gave an empty panel, in 2 of 2 new Projects (new tab with the old tab open 2 of 2, old tab really closed 2 of 2, new browser context 2 of 2) |
| [F-11](F-11/result.json) | still present | 2 of 2 Projects, for each of the four parts |
| [F-12](F-12/result.json) | still present | Held paragraph 2 of 2; no visible hint that the candidate text takes input 2 of 2; candidate not in the view after 回到原来的章节 1 of 1; a candidate with the same text as its paragraph 0 of 1 (one request, other wording than the study) |
| [F-13](F-13/result.json) | still present | 2 of 2 requests for a new version of a paragraph with an open candidate failed (1 in the same conversation, 1 in a new conversation) |
| [F-14](F-14/result.json) | not tested | 0, not run (source comparison only) |
| [F-15](F-15/result.json) | not tested | 0, not run (source comparison only) |
| [F-16](F-16/result.json) | not tested | 0, not run (source comparison only) |
| [F-17](F-17/result.json) | not tested | 0, not run (source comparison only) |
| [F-18](F-18/result.json) | still present | Wait with no failure: 8 of 8 completed requests showed only 正在处理… at the start; heavy request 1 of 1 with 104 s of only this line. Injected network failure: 1 of 1. The "no result after 8 minutes" sentence: 0 of 11 requests that ran. |
| [F-19](F-19/result.json) | still present | 3 of 3 |
| [F-20](F-20/result.json) | still present | 3 of 3 (item 5: 2 of 2 replies) |
| [F-21](F-21/result.json) | still present | 3 of 3 for the limit at a human speed. Letters in the wait: lost in 3 of 3 (new chapter not open, no click), 2 of 2 (refused switch) and 14 of 14 (delayed delete); 0 of 5 lost, but 2 of 5 split between two chapters, after a click in the earlier chapter |
| [F-22](F-22/result.json) | still present | 3 of 3 Projects |
| [F-23](F-23/result.json) | partly present | 11 of 12 items show the behavior of the record; the triple click item did not occur (0 of 12 clicks) |
| [F-24](F-24/result.json) | still present | 任务已取消。 gone after a reload 2 of 2, and also gone from 历史对话 2 of 2. New message in the stopped conversation refused 1 of 1. |
| [F-25](F-25/result.json) | still present | 7 of 10 items seen again; 2 not seen because no answer used a skill; 1 not tested |
| [F-26](F-26/result.json) | still present | all 10 items present; 3 or 4 of 3 or 4 for each item |
| [F-27](F-27/result.json) | still present | 5 of 5 for Ctrl+A then a plain Ctrl+V; 2 of 2 for each of letter, digit, space, Enter, Ctrl+X |
| [F-28](F-28/result.json) | still present | 9 of 9 formatted pastes of two or more paragraphs changed nothing (3 in the ready script, 6 own) |
