#!/usr/bin/env python3
"""Writes evidence/notes/known-issues.md from evidence/notes/known-issues.json. Run build-findings.py first."""
import json
import os

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LABEL = {"known_open": "已有未关闭的记录", "known_closed_as_designed": "以前按有意设计决定过",
         "repair_after_tested_commit": "被测版本之后有相关改动（本研究没有测）", "related_only": "只找到相关但不同的记录", "not_found": "没有找到"}


def ref_name(ref):
    if str(ref.get("kind", "")).lower().startswith("adr"):
        return f"ADR {int(ref['number']):04d}" if str(ref.get("number", "")).isdigit() else f"ADR {ref.get('number')}"
    return f"#{ref['number']}"


def state(ref):
    text = str(ref["state"])
    if ref.get("merged_at") or "merged" in text:
        return "已合并"
    return "未关闭" if text.startswith("open") else "已关闭" if text.startswith("closed") else "已采纳" if text.startswith("accepted") else text


def main():
    data = json.load(open(os.path.join(STUDY, "evidence", "notes", "known-issues.json"), encoding="utf-8"))
    findings = {x["id"]: x for x in json.load(open(os.path.join(STUDY, "findings.json"), encoding="utf-8"))["findings"]}
    out = ["# 产品仓库里是否已知", "",
           "本文件由 `harness/build-known-issues.py` 从 `evidence/notes/known-issues.json` 生成。做法：每条产品发现由一位只读的检索者在产品仓库（公开）的任务单（Issue）、"
           "合并请求（PR）、决定记录（ADR）和被测版本之后的提交里查找，再由一位核对者逐条打开所引用的编号核对。全程只读，没有发表评论，没有新建或改动任何条目。", "",
           "限度：这是按标题和正文做的文字检索，不是证明；“没有找到”不等于产品团队不知道。被测版本是 `b0cbd8b7`（2026-12-25 09:39 UTC）；"
           "核对时主分支比它新 11 个提交，全部属于一个合并请求（#2616，保存与恢复）。本研究没有测这个更新的版本。"
           "“相关记录”里的英文说明是核对者读原文后写的摘要，编号可以在产品仓库里直接打开。", "",
           "## 总表", "", "| 发现 | 级别 | 检索结论 | 主要的记录（前四条，再加其余还没关闭的） |", "|---|---|---|---|"]
    for item in data["items"]:
        fid = item["finding"]
        first = item["refs"][:4]
        still_open = [r for r in item["refs"][4:] if state(r) == "未关闭"]
        refs = "、".join(f"{ref_name(r)}（{state(r)}）" for r in first + still_open)
        out.append(f"| {fid} {findings[fid]['title']} | {findings[fid]['severity']} | {item.get('label_zh') or LABEL[item['status']]} | {refs} |")
    out += ["", "## 逐条说明", ""]
    for item in data["items"]:
        fid = item["finding"]
        out += [f"### {fid} · {findings[fid]['title']}", "", f"**{item.get('label_zh') or LABEL[item['status']]}**。"
                + (item.get("plain_zh", "") + "\n\n核对记录：" if item.get("plain_zh") else "") + item["note_zh"], ""]
        if item.get("limits_zh"):
            out += [f"检索的限度：{item['limits_zh']}", ""]
        for r in item["refs"]:
            out.append(f"- {ref_name(r)}（{r['kind']}，{state(r)}）{r['title']} —— {r['relation']}")
        if item.get("commits"):
            out.append(f"- 相关提交：{'、'.join(item['commits'])}")
        if item.get("searched"):
            out += ["", "检索过的范围：" + "；".join(str(x) for x in item["searched"])]
        out.append("")
    with open(os.path.join(STUDY, "evidence", "notes", "known-issues.md"), "w", encoding="utf-8") as handle:
        handle.write("\n".join(out))
    print(json.dumps({"items": len(data["items"])}))


if __name__ == "__main__":
    main()
