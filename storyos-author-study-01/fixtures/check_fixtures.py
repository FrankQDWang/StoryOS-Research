#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Check the fixtures tree and write fixtures/MANIFEST.md.

The check counts the Chinese characters (CJK ideographs only, no punctuation)
of each file, verifies the length ranges of the task, parses each JSON file,
verifies each hidden-facts quote against its chapter, and verifies order.json.

Usage: python3 check_fixtures.py
Exit status 0 means that all checks passed.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
CJK = re.compile(r"[\u4e00-\u9fff]")
GENRES = ["xiuxian", "dushi", "xuanyi", "kehuan", "yanqing", "jiakong"]
HIDDEN_KEYS = [
    "title", "genre", "confirmed_facts", "open_questions", "author_only_secrets",
    "character_knowledge", "key_item", "foreshadowing", "mutable_settings", "leak_keywords",
]
MARKDOWN = re.compile(r"^(#|- |\* |> |\d+\. )|\*\*|`|\]\(", re.M)

problems = []
rows = []


def cjk(text):
    return len(CJK.findall(text))


def read(path):
    return path.read_bytes().decode("utf-8")  # raises if the file is not UTF-8


def fail(message):
    problems.append(message)


def in_range(label, value, low, high):
    if not low <= value <= high:
        fail("%s: %d is outside %d-%d" % (label, value, low, high))


def add_row(path, kind, count=None):
    if count is None:
        count = cjk(read(path))
    rows.append((str(path.relative_to(ROOT)), count, kind))
    return count


def check_prose(path):
    """A chapter: title on line 1 (no '#'), one paragraph per line, blank line between."""
    text = read(path)
    lines = text.rstrip("\n").split("\n")
    if lines[0].startswith("#") or not lines[0].strip():
        fail("%s: bad title line" % path.name)
    for index, line in enumerate(lines):
        want_blank = index % 2 == 1
        if want_blank != (line.strip() == ""):
            fail("%s: line %d breaks the paragraph/blank-line pattern" % (path.name, index + 1))
            break
    if MARKDOWN.search(text):
        fail("%s: Markdown markup in prose" % path.name)
    return text


def check_facts(path, chapter_file, low, high):
    facts = json.loads(read(path))
    if not (isinstance(facts, list) and low <= len(facts) <= high):
        fail("%s: %d facts, want %d-%d" % (path, len(facts), low, high))
    for fact in facts:
        for key in ("id", "chapter", "fact", "quote"):
            if key not in fact:
                fail("%s: fact without %s" % (path, key))
        chapter = chapter_file(fact)
        if fact["quote"] not in read(chapter):
            fail("%s: quote of %s is not in %s" % (path, fact["id"], chapter.name))
    return len(facts)


def main():
    # ---- kits
    for genre in GENRES:
        author = ROOT / "kits" / (genre + ".author.md")
        hidden = ROOT / "kits" / (genre + ".hidden.json")
        in_range(author.name, add_row(author, "素材包·作者素材"), 800, 1300)
        if re.search("评分|测试", read(author)):
            fail("%s: forbidden word" % author.name)
        data = json.loads(read(hidden))
        add_row(hidden, "素材包·隐藏参考表")
        for key in HIDDEN_KEYS:
            if key not in data:
                fail("%s: no %s" % (hidden.name, key))
        if data.get("genre") != genre:
            fail("%s: genre field" % hidden.name)
        in_range(hidden.name + " leak_keywords", len(data.get("leak_keywords", [])), 5, 10)
        for fact in data.get("confirmed_facts", []):
            if fact.get("since") != "kit" or not {"id", "fact"} <= set(fact):
                fail("%s: bad confirmed fact" % hidden.name)
        for secret in data.get("author_only_secrets", []):
            if secret.get("protagonist_knows") is not False or secret.get("reader_knows") is not False:
                fail("%s: bad secret flags" % hidden.name)
        for question in data.get("open_questions", []):
            if not {"id", "question", "options"} <= set(question):
                fail("%s: bad open question" % hidden.name)
        if genre == "xiuxian":
            in_range("xiuxian contamination_keywords", len(data.get("contamination_keywords", [])), 8, 12)

    # ---- two medium works
    for name in ("medium-xuanyi", "medium-yanqing"):
        base = ROOT / "works" / name
        total = 0
        for number in range(1, 7):
            chapter = base / ("ch%02d.txt" % number)
            count = cjk(check_prose(chapter))
            add_row(chapter, "中等规模作品·正文", count)
            in_range("%s/%s" % (name, chapter.name), count, 2500, 3500)
            total += count
        in_range(name + " total", total, 16000, 20000)
        facts = base / "facts.hidden.json"
        number_of_facts = check_facts(facts, lambda f, b=base: b / ("ch%02d.txt" % f["chapter"]), 12, 20)
        rows.append((str(facts.relative_to(ROOT)), number_of_facts, "隐藏事实表（此行数字为条数）"))
        rows.append((name + " 合计", total, "中等规模作品·六章合计"))

    # ---- the long work
    base = ROOT / "works" / "long-jiakong"
    core_total = fill_total = 0
    for number in range(1, 9):
        chapter = base / ("core%02d.txt" % number)
        count = cjk(check_prose(chapter))
        add_row(chapter, "长篇·手写核心章节", count)
        in_range(chapter.name, count, 2500, 3200)
        core_total += count
    for number in range(1, 29):
        chapter = base / ("fill%02d.txt" % number)
        count = cjk(check_prose(chapter))
        add_row(chapter, "长篇·机械扩充章节", count)
        in_range(chapter.name, count, 2700, 3000)
        fill_total += count
    in_range("long-jiakong total", core_total + fill_total, 95000, 105000)

    order = json.loads(read(base / "order.json"))
    if len(order) != 36:
        fail("order.json: %d entries" % len(order))
    core_positions = [i + 1 for i, item in enumerate(order) if item["kind"] == "core"]
    if core_positions != [1, 2, 5, 9, 14, 20, 27, 36]:
        fail("order.json: core positions %r" % core_positions)
    if len({item["volume"] for item in order}) != 4:
        fail("order.json: want 4 volumes")
    if sorted(item["file"] for item in order) != sorted(p.name for p in base.glob("*.txt")):
        fail("order.json: file list does not match the directory")
    for item in order:
        if read(base / item["file"]).split("\n", 1)[0] != item["title"]:
            fail("order.json: title of %s" % item["file"])
    rows.append((str((base / "order.json").relative_to(ROOT)), len(order), "章节顺序（此行数字为章数）"))

    facts = base / "facts.hidden.json"
    number_of_facts = check_facts(facts, lambda f: base / f["file"], 24, 99)
    for fact in json.loads(read(facts)):
        if not fact["file"].startswith("core"):
            fail("long facts: %s is not from a core chapter" % fact["id"])
    rows.append((str(facts.relative_to(ROOT)), number_of_facts, "隐藏事实表（此行数字为条数）"))

    manifest = read(base / "MANIFEST.md")
    if str(core_total + fill_total) not in manifest:
        fail("long-jiakong/MANIFEST.md: total is stale, run expand.py again")
    add_row(base / "MANIFEST.md", "长篇·清单")
    add_row(base / "expand.py", "长篇·扩充脚本")
    rows.append(("works/long-jiakong 手写合计", core_total, "长篇·8 章合计"))
    rows.append(("works/long-jiakong 扩充合计", fill_total, "长篇·28 章合计"))
    rows.append(("works/long-jiakong 全书合计", core_total + fill_total, "长篇·36 章合计"))
    add_row(ROOT / "check_fixtures.py", "检查脚本")

    # ---- every JSON file parses; every file is UTF-8
    for path in sorted(ROOT.rglob("*")):
        if path.is_file():
            text = read(path)
            if path.suffix == ".json":
                json.loads(text)

    # ---- manifest
    out = [
        "# fixtures 清单",
        "",
        "由 `check_fixtures.py` 生成。字数是中文字符数：只计汉字，不计标点、数字、字母和空白。",
        "",
        "## 检查结果",
        "",
    ]
    if problems:
        out.append("未达标项 %d 条：" % len(problems))
        out.append("")
        out += ["- " + p for p in problems]
    else:
        out.append("全部通过，没有未达标项。")
        out.append("")
        out += [
            "- 六套素材包的作者素材都在 800–1300 字之内，隐藏参考表字段齐全。",
            "- 两部中等规模作品各 6 章，每章 2500–3500 字，合计 1.6–2 万字。",
            "- 长篇 8 章手写核心章节每章 2500–3200 字，28 章机械扩充章节每章 2700–3000 字。",
            "- 全部 JSON 可解析，全部文件是 UTF-8。",
            "- 隐藏事实表的每一条 `quote` 都能在对应章节里原样找到。",
            "- `order.json` 共 36 章 4 卷，核心章节在第 1、2、5、9、14、20、27、36 章。",
            "- 正文文件第一行是章名，此后每段一行、段间空一行，没有 Markdown 标记。",
        ]
    out += ["", "## 文件", "", "| 文件 | 字数 | 类型 |", "| --- | --- | --- |"]
    out += ["| `%s` | %d | %s |" % row for row in rows]
    out.append("")
    (ROOT / "MANIFEST.md").write_text("\n".join(out), encoding="utf-8")

    print("%d rows, %d problems" % (len(rows), len(problems)))
    for problem in problems:
        print("PROBLEM:", problem)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
