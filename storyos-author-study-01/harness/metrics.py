#!/usr/bin/env python3
"""Computes the counts of author study 01 from the raw session records, and writes metrics/summary.json.

Nothing here is typed by hand: each number comes from sessions/<id>/metadata.json, events.jsonl, result.json,
trace.jsonl and net.jsonl, from regression/sequences/*.json, and from findings.json.
"""
import collections
import glob
import json
import os
import statistics
import sys

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ATTEMPTED = {"success", "failed", "abandoned", "rescued", "partial"}
# A browser action of an author. Looking at the page and task markers are not actions.
PASSIVE = {"snap", "shot", "mark", "read", "url", "wait", "idle", "waitfor", "stop"}


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as file:
            return json.load(file)
    except (FileNotFoundError, NotADirectoryError, json.JSONDecodeError):
        return default


def load_lines(path):
    out = []
    try:
        with open(path, encoding="utf-8") as file:
            for line in file:
                line = line.strip()
                if line:
                    try:
                        out.append(json.loads(line))
                    except json.JSONDecodeError:
                        pass
    except FileNotFoundError:
        pass
    return out


def task_windows(events):
    """The actions between the start mark and the end mark of each task, from the daemon record."""
    windows = {}
    current = None
    for event in events:
        if event.get("cmd") == "mark":
            task = str(event.get("task"))
            if event.get("state") == "start":
                current = task
                windows.setdefault(task, {"actions": 0, "errors": 0, "start": event.get("ts"), "end": None, "state": None})
            else:
                windows.setdefault(task, {"actions": 0, "errors": 0, "start": None, "end": None, "state": None})
                windows[task]["end"] = event.get("ts")
                windows[task]["state"] = event.get("state")
                if current == task:
                    current = None
        elif current is not None and event.get("cmd") not in PASSIVE:
            windows[current]["actions"] += 1
            if not event.get("result", {}).get("ok", True):
                windows[current]["errors"] += 1
    return windows


def session_record(directory):
    if not os.path.isdir(directory):
        return None
    meta = load_json(os.path.join(directory, "metadata.json"))
    if not meta or meta.get("group") not in list("ABCDE"):
        return None
    result = load_json(os.path.join(directory, "result.json"), {}) or {}
    events = load_lines(os.path.join(directory, "events.jsonl"))
    trace = load_lines(os.path.join(directory, "trace.jsonl"))
    net = load_lines(os.path.join(directory, "net.jsonl"))
    windows = task_windows(events)
    # The independent review of the session. A task whose reported success the raw record contradicts counts as failed.
    review = load_json(os.path.join(directory, "review.json"), {}) or {}
    verdicts = {str(t.get("id")): t.get("verdict") for t in review.get("tasks", [])}
    tasks = []
    for task in result.get("tasks", []):
        tid = str(task.get("id"))
        window = windows.get(tid, {})
        outcome = task.get("outcome")
        reported = outcome
        if verdicts.get(tid) == "contradicted" and outcome in ("success", "rescued", "partial"):
            outcome = "failed"
        actions = window.get("actions", 0)
        # A valid task has an author intent (from the metadata), a completion condition, real actions and a result.
        defined = any(str(t.get("id")) == tid for t in meta.get("tasks", []))
        valid = bool(defined and outcome in ATTEMPTED and actions >= 2)
        tasks.append({"id": tid, "outcome": outcome, "actions": actions, "valid": valid,
                      "reported_outcome": reported, "review_verdict": verdicts.get(tid),
                      "rescued": bool(task.get("rescued")), "misoperations": task.get("misoperations") or 0,
                      "reported_actions": task.get("actions")})
    real_runs = [t for t in trace if any((u or {}).get("kind") == "reported" for u in t.get("usage", []))]
    contexts = sorted({e.get("ctx") for e in events if e.get("ctx")})
    action_count = sum(1 for e in events if e.get("cmd") not in PASSIVE)
    return {
        "session": meta["session"], "group": meta["group"], "persona": meta["persona"], "mode": meta.get("mode"),
        "has_result": bool(result), "tasks": tasks, "actions": action_count, "events": len(events),
        "contexts": len(contexts), "real_model_runs": len(real_runs), "agent_runs": len(trace),
        "requests": len([n for n in net if n.get("method")]),
        "first_prose_actions": result.get("first_prose_actions"),
        "first_help_request_actions": result.get("first_help_request_actions"),
        "mismatches": len(result.get("mismatches") or []), "frictions": len(result.get("frictions") or []),
        "author_restated": len(result.get("author_restated") or []),
        "edit_decisions": len(result.get("edit_decisions") or []),
        "ai_exchanges": len(result.get("ai_exchanges") or []),
        "scenarios": sorted({t["id"].rstrip("abcde") for t in tasks if t["id"].startswith("S") and t["valid"]}),
    }


def sequences():
    out = []
    for path in sorted(glob.glob(os.path.join(STUDY, "regression", "sequences", "seq-*.json"))):
        data = load_json(path)
        if data:
            out.append({"id": data.get("id"), "signature": data.get("signature"), "result": data.get("result"),
                        "link": data.get("link"), "fault": data.get("injected_fault"), "seed": data.get("seed")})
    return out


def percentile(values, p):
    if not values:
        return None
    values = sorted(values)
    return values[min(len(values) - 1, int(round(p * (len(values) - 1))))]


def latency():
    rows = load_lines(os.path.join(STUDY, "metrics", "latency.jsonl"))
    by_kind = collections.defaultdict(list)
    for row in rows:
        if isinstance(row.get("ms"), (int, float)):
            by_kind[row.get("kind")].append(row["ms"])
    return {kind: {"n": len(v), "median_ms": round(statistics.median(v), 1), "p90_ms": round(percentile(v, 0.9), 1)}
            for kind, v in sorted(by_kind.items())}


def summary():
    records = []
    for directory in sorted(glob.glob(os.path.join(STUDY, "sessions", "*"))):
        record = session_record(directory)
        if record:
            records.append(record)
    done = [r for r in records if r["has_result"]]
    groups = collections.Counter(r["group"] for r in done)
    tasks = [dict(t, session=r["session"], group=r["group"], persona=r["persona"]) for r in done for t in r["tasks"]]
    valid = [t for t in tasks if t["valid"]]
    outcomes = collections.Counter(t["outcome"] for t in valid)
    seqs = sequences()
    with_result = [s for s in seqs if s["result"] in ("pass", "fail", "blocked", "timeout")]
    signatures = {s["signature"] for s in with_result if s["signature"]}
    # A real multi-turn experiment: a Group C session, or a control experiment under sessions/CTL-*, with at least
    # three AgentRuns whose token usage the server reported.
    experiments = [r["session"] for r in done if r["group"] == "C" and r["real_model_runs"] >= 3]
    controls = []
    for directory in sorted(glob.glob(os.path.join(STUDY, "sessions", "CTL-*"))):
        if not os.path.isdir(directory):
            continue
        trace = load_lines(os.path.join(directory, "trace.jsonl"))
        real = [t for t in trace if any((u or {}).get("kind") == "reported" for u in t.get("usage", []))]
        if len(real) >= 3 and os.path.exists(os.path.join(directory, "result.json")):
            controls.append(os.path.basename(directory))
    scenarios = sorted({s for r in done if r["group"] == "C" for s in r["scenarios"]})
    findings = load_json(os.path.join(STUDY, "findings.json"), {"findings": []}) or {"findings": []}
    items = findings.get("findings", [])
    high = [f for f in items if f.get("severity") in ("P0", "P1")]
    reviewed = [f for f in high if (f.get("reproduction") or {}).get("status") in
                ("reproduced", "not_reproduced", "partially_reproduced", "blocked")
                and (f.get("reproduction") or {}).get("independent")]
    out = {
        "sha": "b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a",
        "instances": {"total": len(done), "by_group": dict(sorted(groups.items())),
                      "personas": len({r["persona"] for r in done}), "started_without_result": [r["session"] for r in records if not r["has_result"]]},
        "tasks": {"reported": len(tasks), "valid": len(valid), "by_outcome": dict(outcomes),
                  "by_group": dict(collections.Counter(t["group"] for t in valid)),
                  "autonomous_success_rate": round(outcomes.get("success", 0) / len(valid), 3) if valid else None,
                  "rescued": sum(1 for t in valid if t["rescued"]),
                  "misoperations": sum(t["misoperations"] for t in valid)},
        "real_model": {"multi_turn_experiments": experiments + controls, "count": len(experiments) + len(controls),
                       "scenarios_covered": scenarios,
                       "agent_runs_with_reported_usage": sum(r["real_model_runs"] for r in done)},
        "sequences": {"files": len(seqs), "with_result": len(with_result), "distinct_signatures": len(signatures),
                      "by_result": dict(collections.Counter(s["result"] for s in with_result)),
                      "real_model": sum(1 for s in with_result if s["link"] == "real_model")},
        "findings": {"total": len(items), "by_severity": dict(collections.Counter(f.get("severity") for f in items)),
                     "p0_p1": len(high), "p0_p1_with_independent_reproduction_attempt": len(reviewed)},
        "latency": latency(),
        "sessions": records,
    }
    return out


if __name__ == "__main__":
    data = summary()
    os.makedirs(os.path.join(STUDY, "metrics"), exist_ok=True)
    with open(os.path.join(STUDY, "metrics", "summary.json"), "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=1)
    brief = {k: v for k, v in data.items() if k != "sessions"}
    json.dump(brief, sys.stdout, ensure_ascii=False, indent=1)
    print()
