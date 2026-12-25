#!/usr/bin/env python3
"""Builds findings.json and FINDINGS.md from the checked finding records.

Input:  findings-src/<id>.json          one record for each finding (the version after the adversarial check)
        findings-src/meta.json          the order, the research questions and the coordinator notes of each finding
        evidence/notes/finding-map.json the sessions of each finding (from the review of each session)
Output: findings.json                   the machine-readable list (the form that verify.py and the dashboard read)
        FINDINGS.md                     the same list for a person

The program writes no number by hand: the session counts come from finding-map.json, and an evidence path that
does not exist is removed and reported.
"""
import collections
import glob
import json
import os
import sys

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEVERITY_ORDER = {"P0": 0, "P1": 1, "P2": 2, "P3": 3, "—": 4}
REPRO_TEXT = {"reproduced": "已复现", "partially_reproduced": "部分复现", "not_reproduced": "未复现",
              "blocked": "受阻", "not_attempted": "未做独立复现"}
RESEARCH_QUESTIONS = {
    "1": "作者能否从一个模糊的想法起步，连续创作，并在第二天接着写",
    "2": "作者表态之后，助手能否带着有用的部分往前走，并区分可能性、已定事实、人物所知和已否决的方案",
    "3": "作者是否敢把十万字的作品托付给这个编辑器",
}

KNOWN_TEXT = {"known_open": "产品仓库里已有未关闭的记录", "known_closed_as_designed": "产品仓库里已按有意设计决定过",
              "repair_after_tested_commit": "被测版本之后有相关改动（本研究没有测）", "related_only": "只找到相关但不同的记录",
              "not_found": "没有找到已有记录"}
_known = None
try:
    with open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "evidence", "notes", "known-issues.json"), encoding="utf-8") as _handle:
        _known = json.load(_handle)
except (OSError, ValueError):
    _known = None
KNOWN = {item["finding"]: item for item in (_known or {}).get("items", [])}



def load(path, default=None):
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def exists(path):
    return os.path.exists(os.path.join(STUDY, path.split("#")[0]))


def ref_name(ref):
    """A decision record shows as ADR NNNN, a GitHub issue or pull request as #N."""
    if str(ref.get("kind", "")).lower().startswith("adr"):
        return f"ADR {int(ref['number']):04d}" if str(ref.get("number", "")).isdigit() else f"ADR {ref.get('number')}"
    return f"#{ref['number']}"


def text(value):
    if isinstance(value, list):
        return "\n".join(str(x) for x in value)
    return "" if value is None else str(value)


def main():
    meta = load(os.path.join(STUDY, "findings-src", "meta.json"), {})
    order = meta.get("order", [])
    notes = meta.get("findings", {})
    mapping = load(os.path.join(STUDY, "evidence", "notes", "finding-map.json"), {}) or {}
    by_finding = mapping.get("by_finding", {})
    sessions_meta = {}
    for path in glob.glob(os.path.join(STUDY, "sessions", "*", "metadata.json")):
        data = load(path, {}) or {}
        if data.get("session") and data.get("group") in ("A", "B", "C", "D", "E") and data.get("persona"):
            sessions_meta[data["session"]] = data
    author_sessions = len(sessions_meta)

    records, dropped, absent = [], [], []
    ids = order or sorted(os.path.basename(p)[:-5] for p in glob.glob(os.path.join(STUDY, "findings-src", "*.json"))
                          if not p.endswith(("draft.json", "meta.json")))
    for fid in ids:
        source = load(os.path.join(STUDY, "findings-src", fid + ".json"))
        if not isinstance(source, dict):
            absent.append(fid)
            continue
        source = source.get("record", source)
        note = notes.get(fid, {})
        known = (KNOWN.get(fid) or {})
        brief = load(os.path.join(STUDY, "findings-src", fid + ".brief.ok.json")) or load(os.path.join(STUDY, "findings-src", fid + ".brief.json")) or {}
        brief = brief.get("brief", brief) if isinstance(brief, dict) else {}
        brief_checked = os.path.exists(os.path.join(STUDY, "findings-src", fid + ".brief.ok.json"))
        evidence = []
        for path in source.get("evidence", []):
            if isinstance(path, str) and exists(path):
                evidence.append(path.split("#")[0]) if path.split("#")[0] not in evidence else None
            else:
                dropped.append((fid, path))
        seen = sorted(s for s in (by_finding.get(fid, {}).get("occurrence") or []) if s in sessions_meta)
        related = sorted(s for s in (by_finding.get(fid, {}).get("related") or []) if s in sessions_meta and s not in seen)
        extra = [s for s in note.get("sessions", []) if s in sessions_meta and s not in seen]
        sessions = seen + extra
        reproduction = dict(source.get("reproduction") or {})
        by = [b for b in reproduction.get("by", []) if isinstance(b, str)]
        attempts = []
        for name in by:
            repro = load(os.path.join(STUDY, "sessions", name, "repro.json"), {}) or {}
            check = load(os.path.join(STUDY, "sessions", name, "repro-check.json"), {}) or {}
            if not repro:
                continue
            attempts.append({
                "by": "独立复现者（新作品、新浏览器环境）", "session": name,
                "result": check.get("verdict_after_check") or repro.get("verdict"),
                "note": f"复现者记录：{repro.get('reproduced_count')}/{repro.get('attempts')} 次出现"
                        + (f"；第二位读者核对后：{REPRO_TEXT.get(check.get('verdict_after_check'), check.get('verdict_after_check'))}，"
                           f"记录{ {'yes': '成立', 'partly': '部分成立', 'no': '不成立'}.get(check.get('record_supported'), check.get('record_supported')) }"
                           if check else "；第二位读者的核对缺失"),
                "evidence": [p for p in (f"sessions/{name}/repro.json", f"sessions/{name}/repro-check.json") if exists(p)],
            })
        reproduction["attempts"] = attempts
        record = {
            "id": fid,
            "title": source.get("title"),
            "category": note.get("category") or source.get("category"),
            "severity": note.get("severity") or source.get("severity"),
            "severity_rationale": source.get("severity_rationale"),
            "severity_note": note.get("severity_note", ""),
            "frequency": source.get("frequency"),
            "confidence": source.get("confidence"),
            "confidence_reason": source.get("confidence_reason"),
            "affected": {
                "text": source.get("affected"),
                "groups": sorted({sessions_meta[s]["group"] for s in sessions}),
                "personas": sorted({sessions_meta[s]["persona"] for s in sessions}),
                "goal": source.get("affected"),
            },
            "research_question": note.get("rq", []),
            "preconditions": source.get("preconditions"),
            "steps": source.get("steps") or [],
            "expected": source.get("expected"),
            "actual": source.get("actual"),
            "evidence": evidence,
            "occurrences": {"seen": len(sessions), "attempts": author_sessions,
                            "unit": "出现过这一现象的作者会话数 / 全部作者会话数（来自每个会话的独立复核）",
                            "related_sessions": related, "notes": source.get("occurrence_notes", "")},
            "sessions": sessions,
            "reproduction": reproduction,
            "workaround": source.get("workaround"),
            "possible_cause": {"text": source.get("possible_cause"), "verified": source.get("possible_cause_status")},
            "design_intent": source.get("design_intent"),
            "limits": source.get("limits"),
            "acceptance": source.get("acceptance") or [],
            "regression": ((f"可重跑的脚本：`{note['regression_script']}`（在被测版本上运行的结果是“问题存在”，退出码 1；"
                            f"说明见 `evidence/regression-scripts/{os.path.basename(note['regression_script'])[:-4]}.md`）。序列记录和脚本说明：")
                           if note.get("regression_script") else "") + text(source.get("regression")),
            "regression_script": note.get("regression_script", ""),
            "author_decision": source.get("author_decision", ""),
            "handoff": note.get("handoff", ""),
            "brief": brief, "brief_checked": brief_checked,
            "known": {"status": known.get("status", ""),
                      "label": known.get("label_zh") or KNOWN_TEXT.get(known.get("status"), ""), "note": known.get("note_zh", ""),
                      "plain": known.get("plain_zh", ""), "limits": known.get("limits_zh", ""),
                      "refs": known.get("refs", []), "commits": known.get("commits", [])} if known else None,
            "full_record": f"findings/{fid}.md",
        }
        records.append(record)
    records.sort(key=lambda r: (SEVERITY_ORDER.get(r["severity"], 9), ids.index(r["id"])))

    out = {
        "generated_by": "harness/build-findings.py",
        "sha": "b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a",
        "severity_definition": {
            "P0": "已确认保存的劳动成果丢失或严重串写", "P1": "核心流程阻塞或控制权严重受损",
            "P2": "可绕过但明显损害效率或信任", "P3": "局部摩擦",
        },
        "research_questions": RESEARCH_QUESTIONS,
        "findings": records,
    }
    with open(os.path.join(STUDY, "findings.json"), "w", encoding="utf-8") as handle:
        json.dump(out, handle, ensure_ascii=False, indent=1)

    # FINDINGS.md (short cards) and findings/<id>.md (the full checked record of each finding)
    os.makedirs(os.path.join(STUDY, "findings"), exist_ok=True)
    counts = collections.Counter(r["severity"] for r in records)
    lines = ["# 发现清单", "",
             "本文件由 `harness/build-findings.py` 生成，不要手改。每条发现先由一位写作者对照原始证据起草，再由一位立场相反的核对者逐句核对并改正；"
             "这里列的是每条的短卡片，完整记录（含逐项口径、限制和全部证据路径）在 `findings/<编号>.md`。", "",
             f"**等您决定的事项：{sum(1 for r in records if r.get('author_decision') or (r.get('brief') or {}).get('decision'))} 项。** "
             "每项是对应卡片里“等作者决定”的那一行；按主题合并后的清单在 `REPORT.md` 和 `PRODUCT-INSIGHTS.md` 的开头。", "",
             "**怎么读**", "",
             "- 级别：P0 已确认保存的劳动成果丢失或严重串写；P1 核心流程阻塞或控制权严重受损；P2 可绕过但明显损害效率或信任；P3 局部摩擦；“—” 不是产品问题（测试限制或待验证的假设），不定级。",
             "- 类别：BUG 程序缺陷；DATA 文字丢失或写错；UX 使用体验；DISCOVERABILITY 功能难以发现；MENTAL-MODEL 作者的预期与产品的规则不一致；"
             "PERFORMANCE 速度与等待；AI-QUALITY 助手回答质量；MEMORY 记忆；CAPABILITY-GAP 缺少的能力；RESEARCH-HYPOTHESIS 待验证的研究假设；TEST-LIMITATION 测试本身的限制。",
             "- 出现：" + str(author_sessions) + " 个模拟作者会话里，有几个会话的独立复核记录了这一现象。这是合成作者的次数，不代表真实作者的发生率。",
             "- 复现：第二轮由没有参与原会话的复现者在新作品、新浏览器环境里重做的结果，再由第二位读者核对复现记录。",
             "- 产品仓库里是否已知：实验结束后对产品仓库公开的任务单、合并请求和决定记录做的只读文字检索，再由核对者逐条打开核对；不是证明。全表在 `evidence/notes/known-issues.md`。",
             "- 回归入口里的“脚本”是可以重跑的自动检查；“退出码 1”表示脚本在被测版本上看到了这个问题。",
             "- 可信度说的是证据，级别说的是后果，出现次数说的是频率，三者分开看。模拟作者不能代表真实作者的留存或付费意愿。", "",
             "## 总表", "", "| 编号 | 级别 | 类别 | 发现 | 出现 | 独立复现 | 可信度 |", "|---|---|---|---|---|---|---|"]
    for r in records:
        rep = r["reproduction"]
        lines.append(f"| [{r['id']}](#{r['id'].lower()}) | {r['severity']} | {r['category']} | {r['title']} | "
                     f"{r['occurrences']['seen']}/{author_sessions} | {REPRO_TEXT.get(rep.get('status'), rep.get('status'))}"
                     f"{'（' + '、'.join(rep.get('by', [])) + '）' if rep.get('by') else ''} | {r['confidence']} |")
    lines += ["", "合计 " + str(len(records)) + " 条：" + "，".join(f"{k} {counts[k]} 条" for k in sorted(counts, key=lambda k: SEVERITY_ORDER.get(k, 9))) + "。", ""]
    for r in records:
        rep, b = r["reproduction"], r["brief"]
        head = [f"<a id=\"{r['id'].lower()}\"></a>", f"## {r['id']} · {r['title']}", "",
                f"**级别** {r['severity']}　**类别** {r['category']}　**可信度** {r['confidence']}　"
                f"**出现** {r['occurrences']['seen']}/{author_sessions} 个作者会话　"
                f"**独立复现** {REPRO_TEXT.get(rep.get('status'), rep.get('status'))}"
                f"{'（' + '、'.join(rep.get('by', [])) + '）' if rep.get('by') else ''}　"
                f"**研究问题** {'、'.join(str(q) for q in r['research_question']) or '—'}", ""]
        if b:
            card = head + [text(b.get("summary")), "",
                           f"- **谁会遇到**：{text(b.get('who'))}",
                           f"- **预期**：{text(b.get('expected'))}",
                           f"- **实际**：{text(b.get('actual'))}",
                           f"- **证据口径**：{text(b.get('evidence_strength'))}",
                           f"- **限制**：{text(b.get('caveats'))}",
                           f"- **绕行办法**：{text(b.get('workaround'))}",
                           f"- **可能原因**：{text(b.get('cause'))}",
                           f"- **是否有意设计**：{text(b.get('design'))}"]
            if r["severity_note"]:
                card.append(f"- **定级备注**：{r['severity_note']}")
            if r["known"]:
                k = r["known"]
                numbers = "、".join(ref_name(x) for x in k["refs"][:4])
                card.append(f"- **产品仓库里是否已知**：{k['label'].replace('产品仓库里', '')}。{k['plain'] or k['note']}"
                            + (f"（最相关的记录：{numbers}；逐条依据见完整记录）" if numbers else "")
                            + " 这是文字检索，不是证明。")
            if b.get("decision"):
                card.append(f"- **等作者决定**：{text(b.get('decision'))}")
            card += ["", "最短步骤："] + [f"{i}. {x}" for i, x in enumerate(b.get("steps") or [], start=1)]
            card += ["", "验收标准："] + [f"- {x}" for x in b.get("acceptance") or []]
        else:
            card = head + [f"- **谁会遇到**：{text(r['affected']['text'])}", f"- **预期**：{text(r['expected'])}",
                           f"- **实际**：{text(r['actual'])}", f"- **绕行办法**：{text(r['workaround'])}",
                           f"- **可能原因**：{text(r['possible_cause']['text'])}（{text(r['possible_cause']['verified'])}）",
                           f"- **限制**：{text(r['limits'])}"]
            if r["author_decision"]:
                card.append(f"- **等作者决定**：{text(r['author_decision'])}")
            card += ["", "步骤："] + [f"{i}. {x}" for i, x in enumerate(r["steps"], start=1)]
            card += ["", "验收标准："] + [f"- {x}" for x in r["acceptance"]]
        card += ["", f"回归入口：{text(r['regression'])[:160]}{'…' if len(text(r['regression'])) > 160 else ''}", "",
                 f"完整记录：[`findings/{r['id']}.md`](findings/{r['id']}.md)"
                 + (f"　交接草稿：[`{r['handoff']}`]({r['handoff']})" if r["handoff"] else ""), ""]
        lines += card

        full = [f"# {r['id']} · {r['title']}", "", "由 `harness/build-findings.py` 从 `findings-src/" + r["id"] + ".json` 生成，不要手改。", "",
                f"- **级别**：{r['severity']}　**类别**：{r['category']}　**证据可信度**：{r['confidence']}",
                f"- **对应研究问题**：{'、'.join('问题 ' + str(q) for q in r['research_question']) or '—'}",
                f"- **受影响的作者与目标**：{text(r['affected']['text'])}",
                f"- **出现**：{r['occurrences']['seen']}/{author_sessions} 个作者会话"
                + (f"（{'、'.join(r['sessions'])}）" if r["sessions"] else "")
                + (f"；另有相关会话 {'、'.join(r['occurrences']['related_sessions'])}" if r["occurrences"]["related_sessions"] else ""),
                f"- **出现情况说明**：{text(r['occurrences']['notes'])}",
                f"- **频率说明**：{text(r['frequency'])}",
                f"- **级别理由**：{text(r['severity_rationale'])}"]
        if r["severity_note"]:
            full.append(f"- **定级备注（协调者）**：{r['severity_note']}")
        if r["known"]:
            k = r["known"]
            refs = "；".join(f"{ref_name(x)}（{x['state']}）{x['relation']}" for x in k["refs"])
            full.append(f"- **产品仓库里是否已知**：{k['label']}。{k['note']}" + (f" 检索的限度：{k['limits']}。" if k["limits"] else "")
                        + (f" 相关记录（英文说明是核对者读原文后写的）：{refs}" if refs else "")
                        + (f" 相关提交：{'、'.join(k['commits'])}" if k["commits"] else ""))
        full += [f"- **可信度理由**：{text(r['confidence_reason'])}", "",
                 "## 前置条件", "", text(r["preconditions"]), "", "## 最短步骤", ""]
        full += [f"{i}. {x}" for i, x in enumerate(r["steps"], start=1)]
        full += ["", "## 预期", "", text(r["expected"]), "", "## 实际", "", text(r["actual"]), "", "## 独立复现", "",
                 f"{REPRO_TEXT.get(rep.get('status'), rep.get('status'))}{'（独立）' if rep.get('independent') else ''}。{text(rep.get('summary'))}", ""]
        if rep.get("second_reader"):
            full += [f"第二位读者的保留意见：{text(rep['second_reader'])}", ""]
        full += [f"- `{a['session']}`：{a['note']}（{'、'.join('`' + e + '`' for e in a['evidence'])}）" for a in rep.get("attempts", [])]
        full += ["", "## 绕行办法", "", text(r["workaround"]), "", "## 可能原因", "", text(r["possible_cause"]["text"]), "",
                 f"验证状态：{text(r['possible_cause']['verified'])}", "", "## 是否有意设计", "", text(r["design_intent"]), "",
                 "## 限制与不确定", "", text(r["limits"]), "", "## 验收标准", ""]
        full += [f"- {x}" for x in r["acceptance"]]
        full += ["", "## 回归入口", "", text(r["regression"]), ""]
        if r["author_decision"]:
            full += ["## 等作者决定", "", text(r["author_decision"]), ""]
        full += ["## 证据", ""] + [f"- [`{e}`](../{e})" for e in r["evidence"]] + [""]
        with open(os.path.join(STUDY, "findings", r["id"] + ".md"), "w", encoding="utf-8") as handle:
            handle.write("\n".join(full))
    with open(os.path.join(STUDY, "FINDINGS.md"), "w", encoding="utf-8") as handle:
        handle.write("\n".join(lines))

    print(f"findings: {len(records)} {dict(counts)}; absent sources: {absent}; evidence paths removed: {len(dropped)}")
    for item in dropped[:20]:
        print("  removed", item)
    unbriefed = [r["id"] for r in records if not r["brief"]]
    unchecked = [r["id"] for r in records if r["brief"] and not r["brief_checked"]]
    if unbriefed or unchecked:
        print("  no short card:", unbriefed, "; short card not checked:", unchecked)
    thin = [r["id"] for r in records if len(r["evidence"]) < 3]
    if thin:
        print("  fewer than 3 evidence paths:", thin)
    return 0


if __name__ == "__main__":
    sys.exit(main())
