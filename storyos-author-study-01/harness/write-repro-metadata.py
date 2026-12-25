#!/usr/bin/env python3
"""Writes metadata.json for each session folder that has none: reproduction sessions, the pilot, tool self-tests,
and the folders of the sequence runs. Author sessions and control sessions already have one, and this program does
not change them. Each value comes from the records of the session; nothing here is typed for one session by hand.

Usage: python3 harness/write-repro-metadata.py
"""
import glob
import json
import os
import re

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHA = "b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a"
HEADED_COMMANDS = {"newwindow", "realfocus"}
# R23 used no headed command; its repro.json names the works that it did in a headed browser (names with the suffix H).
HEADED_WORK = re.compile(r"\b\d\d[a-z]{1,2}H\b")
RUN_PATH = re.compile(r"/agent-runs/([0-9a-f-]{36})\b")


def lines(path):
    out = []
    try:
        with open(path, encoding="utf-8", errors="replace") as handle:
            for line in handle:
                try:
                    out.append(json.loads(line))
                except json.JSONDecodeError:
                    pass
    except FileNotFoundError:
        pass
    return out


def kind_of(name):
    if re.fullmatch(r"R\d\d(-B)?", name):
        return "reproduction", "guided"
    if name.startswith("pilot"):
        return "pilot", "pilot"
    if name.startswith(("selftest", "seedcheck")):
        return "tool_selftest", "tool_selftest"
    if name.startswith("D-seq"):
        return "sequence_run_logs", "fixed_seed_sequences"
    return "other", "other"


def main():
    try:
        findings = json.load(open(os.path.join(STUDY, "findings.json"), encoding="utf-8")).get("findings", [])
    except (FileNotFoundError, json.JSONDecodeError):
        findings = []
    written = []
    for directory in sorted(glob.glob(os.path.join(STUDY, "sessions", "*"))):
        name = os.path.basename(directory)
        target = os.path.join(directory, "metadata.json")
        if not os.path.isdir(directory):
            continue
        if os.path.exists(target) and not json.load(open(target, encoding="utf-8")).get("written_by"):
            continue
        kind, mode = kind_of(name)
        events = lines(os.path.join(directory, "events.jsonl"))
        traces = lines(os.path.join(directory, "trace.jsonl"))
        stamps = [e["ts"] for e in events if e.get("ts")]
        commands = {e.get("cmd") for e in events}
        related = sorted(f["id"] for f in findings if re.search(rf"sessions/{re.escape(name)}/", json.dumps(f, ensure_ascii=False)))
        repro = {}
        if os.path.exists(os.path.join(directory, "repro.json")):
            repro = json.load(open(os.path.join(directory, "repro.json"), encoding="utf-8"))
        requests = {m.group(1) for r in lines(os.path.join(directory, "net.jsonl")) for m in [RUN_PATH.search(r.get("path") or "")] if m}
        used_model = bool(traces or requests)
        headed = bool(commands & HEADED_COMMANDS) or bool(HEADED_WORK.search(json.dumps(repro, ensure_ascii=False)))
        meta = {
            "session": name, "kind": kind, "mode": mode, "sha": SHA,
            "created_at": min(stamps) if stamps else None, "last_event_at": max(stamps) if stamps else None,
            "events": len(events), "browser_contexts": len({e.get("ctx") for e in events if e.get("ctx") is not None}) or None,
            "browser": ("Chromium via Playwright, private context, zh-CN; " +
                        ("headed windows on a virtual display in a part of the session" if headed
                         else "headless")) if events else None,
            "link_type": "real_model" if used_model else "no_assistant_request",
            "assistant_requests_in_trace": len(traces), "assistant_requests_in_net": len(requests),
            "usage_recorded": bool(traces),
            "model": "app default (see BASELINE.md)" if used_model else None,
            "findings_that_name_this_session": related,
            "context_independence": ("an AI reproducer that did not take part in the first session; it had the description of the "
                                     "finding and the manual of the browser tool, and it used a new Project for each attempt")
            if kind == "reproduction" else None,
            "verdict": repro.get("verdict"), "second_reader_record": "repro-check.json" if os.path.exists(os.path.join(directory, "repro-check.json")) else None,
            "counts_as_author_instance": False,
            "written_by": "harness/write-repro-metadata.py",
        }
        with open(target, "w", encoding="utf-8") as handle:
            json.dump(meta, handle, ensure_ascii=False, indent=1)
            handle.write("\n")
        written.append(name)
    print(json.dumps({"written": len(written), "sessions": written}, ensure_ascii=False))


if __name__ == "__main__":
    main()
