#!/usr/bin/env python3
"""Build StoryOS-Study-Results.zip, the redacted result package of the study.

The package holds each file that Git tracks in the study folder, with two rules:
- A screenshot is in the package only when a finding record, a reproduction record, a review,
  a handoff draft, an evidence note, or the dashboard names it. Each screenshot in the package
  is encoded again with 128 colours to keep the package below the size limit of one file on
  the code host. The full set of original screenshots stays in the research repository.
- The run state (run/), raw logs, caches, environment files, and the package itself are never
  in the package. The secret scan must pass before the package is built.

Usage: python3 harness/build-zip.py
"""
import glob
import io
import json
import os
import re
import subprocess
import sys
import zipfile

from PIL import Image

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(STUDY)
NAME = "StoryOS-Study-Results.zip"
PREFIX = "storyos-author-study-01/"
NEVER = ("run/", "logs/raw/", "node_modules/", "__pycache__/")
# A screenshot name can have Chinese characters. The name ends at white space, a quote, a bracket, or a list mark.
STOP = r"""\s`"'<>()\[\]{},;|，；、（）"""
SHOT = re.compile(r"(?:sessions|evidence)/[^" + STOP + r"]+?\.png")
LOCAL_SHOT = re.compile(r"shots/[^/" + STOP + r"]+?\.png")
MUST_HAVE = ["REPORT.md", "PRODUCT-INSIGHTS.md", "FINDINGS.md", "findings.json", "NEXT.md", "README.md", "BASELINE.md", "BLOCKED.md",
             "progress.md", "queue.jsonl", "verification.json", "dashboard/index.html", "regression/README.md",
             "regression/scripts/f28-formatted-paste.mjs", "regression/scripts/f01-undo-after-reopen.mjs",
             "regression/scripts/f03-failed-save-not-sent-again.mjs", "evidence/notes/known-issues.md", "harness/verify.py"]


def evidence_paths():
    """Each evidence path of a finding record and of a session result, without the part after #."""
    out = set()
    def take(value):
        if isinstance(value, str):
            path = value.split("#")[0].strip()
            if path and os.path.isfile(os.path.join(STUDY, path)):
                out.add(path)
        elif isinstance(value, dict):
            take(value.get("path") or value.get("file"))
        elif isinstance(value, list):
            for item in value:
                take(item)
    try:
        for finding in json.load(open(os.path.join(STUDY, "findings.json"), encoding="utf-8")).get("findings", []):
            take(finding.get("evidence"))
    except (FileNotFoundError, json.JSONDecodeError):
        pass
    return out


def tracked():
    out = subprocess.run(["git", "-C", ROOT, "ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", PREFIX],
                         capture_output=True, check=True).stdout.decode("utf-8")
    files = [p[len(PREFIX):] for p in out.split("\0") if p.startswith(PREFIX)]
    return sorted(f for f in files if os.path.isfile(os.path.join(STUDY, f)))


def cited_screenshots():
    cited = set()
    sources = ["dashboard/index.html", "REPORT.md", "PRODUCT-INSIGHTS.md", "FINDINGS.md", "NEXT.md"]
    for pattern in ("findings-src/*.json", "findings/*.md", "handoff/*.md", "sessions/*/repro*.json", "sessions/*/review.json",
                    "sessions/*/result.json", "evidence/**/*.md", "evidence/**/*.json", "regression/*.md"):
        sources += [os.path.relpath(p, STUDY) for p in glob.glob(os.path.join(STUDY, pattern), recursive=True)]
    for source in sources:
        path = os.path.join(STUDY, source)
        if not os.path.isfile(path):
            continue
        with open(path, encoding="utf-8", errors="replace") as handle:
            text = handle.read()
        cited.update(SHOT.findall(text))
        session = re.match(r"sessions/([^/]+)/", source)
        if session:
            cited.update(f"sessions/{session.group(1)}/{m}" for m in LOCAL_SHOT.findall(text))
    # The evidence of each sequence that did not pass is small and is kept whole.
    cited.update(os.path.relpath(p, STUDY) for p in glob.glob(os.path.join(STUDY, "evidence", "**", "*.png"), recursive=True))
    cited.update(e for e in evidence_paths() if e.endswith(".png"))
    return {c for c in cited if os.path.isfile(os.path.join(STUDY, c))}


def smaller_png(path):
    image = Image.open(path).convert("RGB").quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    buffer = io.BytesIO()
    image.save(buffer, "PNG", optimize=True)
    return buffer.getvalue()


def main():
    scan = subprocess.run([sys.executable, os.path.join(STUDY, "harness", "scan-secrets.py")], capture_output=True, text=True)
    last = (scan.stdout.strip().splitlines() or [""])[-1]
    if scan.returncode != 0 or ", 0 hits" not in last:
        print("secret scan did not pass; no package built:", last)
        return 1
    # A stopped run can leave the temporary file. Without this step, the package reads the file that it writes.
    if os.path.exists(os.path.join(STUDY, NAME + ".tmp")):
        os.remove(os.path.join(STUDY, NAME + ".tmp"))
    files = [f for f in tracked() if f not in (NAME, NAME + ".tmp", "PACKAGE.md") and not f.startswith(NEVER) and not f.endswith(".env")]
    cited = cited_screenshots()
    kept, left_out, raw_bytes = [], [], 0
    target = os.path.join(STUDY, NAME)
    temp = target + ".tmp"
    with zipfile.ZipFile(temp, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as package:
        for f in files:
            path = os.path.join(STUDY, f)
            if f.endswith(".png"):
                if f not in cited:
                    left_out.append(f)
                    continue
                data = smaller_png(path)
                info = zipfile.ZipInfo(PREFIX + f, date_time=(2026, 12, 26, 0, 0, 0))
                package.writestr(info, data, zipfile.ZIP_STORED)
            else:
                package.write(path, PREFIX + f)
            kept.append(f)
            raw_bytes += os.path.getsize(path)
        by_top = {}
        for f in kept:
            top = f.split("/")[0] if "/" in f else "(顶层文件)"
            by_top[top] = by_top.get(top, 0) + 1
        sessions_out = {}
        for f in left_out:
            sessions_out[f.split("/")[1]] = sessions_out.get(f.split("/")[1], 0) + 1
        lines = ["# 结果包说明", "", "本文件由 `harness/build-zip.py` 生成。", "",
                 f"- 包内文件 {len(kept)} 个，其中截图 {sum(1 for f in kept if f.endswith('.png'))} 张。",
                 f"- 没有放进包里的截图 {len(left_out)} 张：它们没有被任何发现、复现记录、复核、交接草稿或 Dashboard 引用。"
                 "全部原图在研究仓库 `FrankQDWang/StoryOS-Research` 的 `storyos-author-study-01/sessions/<编号>/shots/` 里。",
                 "- 包内的截图重新编码为 128 色以减小体积，文件名不变；原图在研究仓库。",
                 "- 不在包内：运行状态目录 `run/`（含会话凭据）、原始日志、依赖缓存、环境变量文件、数据库。产品源码不在包内。",
                 "- 打包前运行了 `python3 harness/scan-secrets.py`，结果：" + last + "。", "",
                 "## 包内各目录的文件数", "", "| 目录 | 文件数 |", "|---|---|"]
        lines += [f"| `{k}` | {v} |" for k, v in sorted(by_top.items())]
        lines += ["", "## 各会话没有放进包里的截图数", "", "| 会话 | 张数 |", "|---|---|"]
        lines += [f"| `{k}` | {v} |" for k, v in sorted(sessions_out.items())]
        lines += ["", "## 包内全部文件", "", "每行是文件的字节数和路径（截图是重新编码之前的字节数）。本文件自身不在表内。", "", "```"]
        lines += [f"{os.path.getsize(os.path.join(STUDY, f)):>10}  {f}" for f in kept]
        lines += ["```"]
        text = "\n".join(lines) + "\n"
        package.writestr(PREFIX + "PACKAGE.md", text)
    with open(os.path.join(STUDY, "PACKAGE.md"), "w", encoding="utf-8") as handle:
        handle.write(text)
    with zipfile.ZipFile(temp) as package:
        bad = package.testzip()
        names = package.namelist()
    if bad:
        print("the package did not pass its own test:", bad)
        return 1
    inside = {n[len(PREFIX):] for n in names}
    absent = sorted(m for m in MUST_HAVE if m not in inside) + sorted(e for e in evidence_paths() if e not in inside)
    if absent:
        os.remove(temp)
        print("files that the package must have are absent; no package built:", absent[:20], f"({len(absent)} in all)")
        return 1
    forbidden = [n for n in names if "/run/" in n or n.endswith(".env") or "sessions.json" in n]
    if forbidden:
        os.remove(temp)
        print("forbidden files in the package; removed:", forbidden[:5])
        return 1
    os.replace(temp, target)
    print(json.dumps({"written": target, "files": len(kept), "screenshots_left_out": len(left_out),
                      "bytes": os.path.getsize(target), "source_bytes": raw_bytes, "scan": last}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
