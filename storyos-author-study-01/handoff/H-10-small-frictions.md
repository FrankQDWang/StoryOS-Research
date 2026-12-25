# H-10 · Small frictions: the Chapter character count, the assistant panel, and Chapter management

Candidate draft from "StoryOS 模拟作者实验 01". Tested version of the author sessions: `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. The author decides if it is published. Evidence paths are relative to the study folder. Paths that start with `crates/`, `apps/`, or `docs/` are in the product repository.

Labels (`protocol/PROTOCOL.md`, section 6): P3 means local friction. UX means that the flow works, but its cost is high or an error is easy. MENTAL-MODEL means that a concept of the product does not agree with the idea of the author.

## Items that wait for the author

6 items.

1. F-22: select the count rule of "本章 N 字": keep it and explain it on the page, omit the paragraph separators, or use the research profile that counts only letters and numbers. The study examined no count rule of a publication platform.
2. F-22: decide if the selection popover and the paragraph menu use the same rule.
3. F-25: decide if the writing assistant can use a Skill that the author did not select, and what the page then tells the author. Issues #1533 and #1986 record the present rule.
4. F-25: answer "change" or "keep" for these three: the empty message box shows no "发送"; the panel keeps the current question at its top; "N 分钟前" refers to the time of the message or to the time of the answer. Issues #2318 and #2320 and pull request #2339 record the present rules.
5. F-26: decide these three: "重命名" selects the old title; a reopen goes to the last writing position; a move in a Volume has a faster method than "上移" and "下移".
6. F-25 and F-26: answer "change" or "keep" for each other item of the two finding records.

## Known in the product repository

Source: `evidence/notes/known-issues.md`, entries F-22, F-25, and F-26. The known-issue check is a text search, not proof. For F-26, it did not search the bodies of the pull requests. For F-22, the second AI program made no new search. The study did not test commits after `b0cbd8b7`. The section "Intended design or defect" comes from a different check. That check read only documents and source, thus its "no record" does not include the Issues.

- **F-22: decided as intended design.** Issue #1988 (closed) adds one for each boundary between two Blocks, and it says "Spaces and the line feeds count". Pull request #2000 (merged on 2026-11-29) has the tests of this rule. The check found no open Issue that changes the count or explains it on the page.
- **F-25: decided in part.** An empty message box shows no "发送" (Issue #2318). The question stays at the top (Issue #2320). "N 分钟前" starts at the time of the message (pull request #2339). The assistant can load a Skill, and the panel gives its name with no reason (Issues #1533 and #1986). All are closed. The check found no record for these points: a change card with no rejected state after "拒绝", "做了 N 步" with no explanation, an assistant that does not know the controls of the product, and an answer that does not say which Chapters it used. Also, the question at the top hides a part of a line of the answer. That does not agree with a criterion of Issue #2320, and the check found no Issue for it.
- **F-26: related records only.** The check found no Issue for these ten small items. It did not search for three of them by their own words: the export message, the change of Project, and the message after the delete of a Chapter.

## Problem

**F-22 (P3, MENTAL-MODEL, confidence high).** The label "本章 N 字" counts each paragraph separator as 1 character. Two paragraphs of 12 characters each show "本章 25 字". An empty paragraph adds 1. A Chapter with one paragraph shows the correct number. In 1 screenshot, the selection popover counts the same way. In 1 screenshot, the paragraph menu ("正文 · N 字") does not count separators.

**F-25 (P3, UX, confidence medium).** The assistant panel has nine small items. The empty message box shows no "发送". The page does not explain "用了技能：…" and "用时… · 做了 1 步". In 2 sessions, an answer showed "用了技能：局部去机器腔", and the author wrote a request and pressed Enter without a Skill selection. The action record does not name each clicked element, thus one of the 2 sessions cannot fully exclude a click on a Skill. In 1 session, after "拒绝", the change card in the conversation showed no rejected state. `findings/F-25.md` gives the other items.

**F-26 (P3, UX, confidence medium).** Chapter management and the manuscript tree have ten small items. After "重命名", the old title is not selected, and new text goes after it. "上移" and "下移" move one place and close the menu. A reopen in a new browser environment showed the start of the last edited Chapter. `findings/F-26.md` gives the other items.

## Evidence

- F-22: 23 of 32 author sessions. The reviewers recalculated about 110 check points, and none disagreed with "characters + (paragraphs − 1)". One checker recalculated 884 readings (184 different states) from 6 second-round sessions with a script, with no mismatch. No second person examined the script. The popover and the paragraph menu each have 1 screenshot.
- F-25: 10 of 32 author sessions, 16 review records. Each item occurred in 1 to 4 sessions. 26 screenshots show the empty message box without "发送". 2 authors recorded this as a problem.
- F-26: 10 of 32 author sessions, 14 candidate problems. Each item occurred in 1 or 2 sessions. Two authors reported that the new title went after the old title, and no screenshot shows it. Incidental data from R12, a reproduction of a different finding: 1 reading shows the old title with no selection, and 4 of 4 direct inputs went after the old title. The tool put these inputs directly in the page.
- No reproduction had one of these findings as its object, and no second reader gave a verdict.
- Paths: `findings/F-22.md`, `findings/F-25.md`, `findings/F-26.md`, `sessions/R01/shots/0032-t1-selected.png`, `sessions/D06/shots/0099-t5-para-menu.png`, `sessions/A02/shots/0009-t1_prose.png`, `sessions/C02/shots/0117-s8d-rejected-manuscript-intact.png`, `sessions/R12/events.jsonl`.

Limits: no real person did these tests. In the author sessions, the tool put each character directly in the page, with no real IME and no real keys. Some second-round sessions used a simulated IME. The browser was headless, and the records cannot show a browser message or a caret. The simulated authors read the page text, and 9 of the 10 F-25 sessions have no scroll command. The "next day" was a new browser environment with compressed time. No reopen of a long Chapter in the same browser was tested. The tool had no drag command. No item needs an injected fault, and the 10 sessions of F-25 had none. Several synthetic authors used one instance together. The queue increased the wait behind one F-25 time label. The second-round session folders do not record the product version. Three F-25 items are single model outputs. The counts give no frequency for real authors.

## Intended design or defect

The design-intent check read the documents and the source of version `b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a`. No run verified a cause.

- F-22: recorded design, in a research record and in Issue #1988, and not in an ADR. `docs/research/chinese-long-form-baseline/WORD-COUNT.md` (Conclusions 2 and 4) says that the label reports Unicode scalar values with line feeds, and that the author owns the selection of a different profile. Source: `apps/web/src/chapter-character-count.ts:3-13`, `crates/storyos-core/src/statistics_profile.rs:57-60`. See item 13 of `evidence/diagnosis/design-intent/save.md`. The check gives this cause high confidence, from the source reading only. The check did not examine the popover and the paragraph menu.
- F-25: the check did not examine these items. The finding record has only clues from adjacent checks, with low to medium confidence. Related record: ADR 0111 and ADR 0142 say that the system does not change an assistant answer. The finding record calls the card without a rejected state a likely omission, with low confidence.
- F-26: the check classified no item as a defect. Recorded design: the menu rows of the manuscript tree (UI standards, "Manuscript tree"; `apps/web/src/tree-item-actions.tsx:151-160`), the first-line indent of a paragraph (ADR 0126), and the recovery of a deleted Chapter by undo (ADR 0155, ADR 0030). The check did not examine the rename selection, the empty title, the click on the Chapter title, the export message, the empty Chapter, or the change of Project. See `evidence/diagnosis/design-intent/candidates.md` and `evidence/diagnosis/design-intent/multitab.md`.

## Impact

F-22 has an effect on an author who compares "本章 N 字" with a different count or with a length limit. F-25 and F-26 cost more reading and more clicks. The records show no lost or changed manuscript text from these items, and no stopped task. Three limits apply.

- F-22: one synthetic author used the popover number to count key presses and deleted 4 characters too many, then typed them again. The reviewer assigned this to the tool method.
- F-25: for one author, three requests in sequence opened no change to confirm. The cause is not known, and the record does not exclude the Skill item.
- F-25: two items have an effect on trust, each in 1 session: the conversation after "拒绝", and one answer that used only the first Chapter and did not say so.

## Options

No option is decided. The study records give no size. Each size and each risk is an estimate of this draft.

- A (S), F-22: keep the rule and add one visible sentence that says what the label counts. Risk: the paragraph menu continues to use a different rule.
- B (S to M), F-22: omit the separators. Risk: the source reading shows the same rule in the Web Client and in the Server, thus the two change together. The number of each Chapter with two or more paragraphs changes.
- C (S), F-26: select the old title at "重命名". Risk: an author who adds text to the old title must first move the caret.
- D (S to M), F-25: show a rejected or accepted state on the change card. Risk: the state must not change the assistant answer (ADR 0111, ADR 0142).

A, B, and the research profile of item 1 are a product decision. Recommendation of this draft: do C and D first. C has a direct reading of the title box. D has 1 session, with a screenshot. C needs item 5. A new sentence or part on a surface needs a decision of the author (UI standards), thus A and D need it.

## Acceptance criteria

Each line applies after the related decision.

- If the rule omits separators: two paragraphs of 12 characters show "本章 24 字", and a new empty paragraph does not change the number.
- If the rule stays: a visible sentence on the page says that a paragraph separator counts as 1.
- A Chapter with one paragraph of 108 characters continues to show "本章 108 字".
- The label, the popover, and the paragraph menu use one rule, or each says what it counts.
- After "重命名", direct input and Enter give a title with only the new text. The author can still add text after the old title. Do this test with real keys and with a real IME.
- After "拒绝", the change card in the conversation shows a rejected state, also after a refresh.

## Regression entry

No automated regression shows these problems. The checks of the fixed-seed sequences do not include the count rule or the assistant panel. The operation `rename_chapter` in `harness/seq/ops.mjs` presses Ctrl+A first, thus it cannot show the rename item. Do the steps in "最短步骤" of each finding record. For F-25 and F-26, these steps come from different sessions, and no session did them as one sequence. `regression/README.md` gives the command for the existing sequences: `node harness/seq/runner.mjs --seed <number> --force`, from the study folder, with a running instance.

## Priority

This order is a recommendation of this draft. Do these P3 findings after the drafts for the P1 and P2 findings.

1. F-22: one decision, and the rule applies to each Chapter with two or more paragraphs.
2. Options C and D.

Related drafts: H-07 is about candidate text, as option D is. H-06 is about the assistant panel, as the F-25 items are.
