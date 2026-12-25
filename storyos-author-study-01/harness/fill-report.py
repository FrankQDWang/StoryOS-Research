#!/usr/bin/env python3
"""Writes the computed numbers into the marked places of the reports.

A marked place is `<!--n:key-->N<!--/n-->`. The program replaces N with the computed value of the key. It changes no
other text. A key that the program does not know stays as it is, and the program reports it.
Run metrics.py and build-findings.py first.
"""
import collections
import glob
import json
import os
import re
import sys

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["REPORT.md", "PRODUCT-INSIGHTS.md", "NEXT.md", "README.md", "progress.md"]


def load(path, default):
    try:
        with open(os.path.join(STUDY, path), encoding="utf-8") as handle:
            return json.load(handle)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def values():
    s = load("metrics/summary.json", {})
    f = load("findings.json", {"findings": []}).get("findings", [])
    sev = collections.Counter(x.get("severity") for x in f)
    cat = collections.Counter(x.get("category") for x in f)
    product = [x for x in f if x.get("category") not in ("TEST-LIMITATION", "RESEARCH-HYPOTHESIS")]
    repro_dirs = [d for d in glob.glob(os.path.join(STUDY, "sessions", "R*")) if os.path.exists(os.path.join(d, "repro.json"))]
    checks = [d for d in repro_dirs if os.path.exists(os.path.join(d, "repro-check.json"))]
    with_repro = [x for x in product if (x.get("reproduction") or {}).get("independent")]
    decisions = [x for x in f if x.get("author_decision")]
    out = {
        "instances": s["instances"]["total"], "personas": s["instances"]["personas"],
        "valid_tasks": s["tasks"]["valid"], "tasks_success": s["tasks"]["by_outcome"].get("success", 0),
        "tasks_failed": s["tasks"]["by_outcome"].get("failed", 0), "tasks_rescued": s["tasks"]["rescued"],
        "real_multi_turn": s["real_model"]["count"], "agent_runs": s["real_model"]["agent_runs_with_reported_usage"],
        "scenarios": len(s["real_model"]["scenarios_covered"]),
        "sequences": s["sequences"]["distinct_signatures"], "seq_pass": s["sequences"]["by_result"].get("pass", 0),
        "seq_fail": s["sequences"]["by_result"].get("fail", 0), "seq_blocked": s["sequences"]["by_result"].get("blocked", 0),
        "findings": s["findings"]["total"], "p0_p1": s["findings"]["p0_p1"],
        "p0_p1_reproduced": s["findings"]["p0_p1_with_independent_reproduction_attempt"],
        "p0": sev.get("P0", 0), "p1": sev.get("P1", 0), "p2": sev.get("P2", 0), "p3": sev.get("P3", 0),
        "product_findings": len(product), "test_limits": cat.get("TEST-LIMITATION", 0),
        "hypotheses": cat.get("RESEARCH-HYPOTHESIS", 0),
        "repro_sessions": len(repro_dirs), "repro_checked": len(checks), "findings_with_repro": len(with_repro),
        "author_decisions": len(decisions),
    }
    for group, count in s["instances"]["by_group"].items():
        out["group_" + group.lower()] = count
    return out


def main():
    known = values()
    unknown = set()
    for name in FILES:
        path = os.path.join(STUDY, name)
        if not os.path.exists(path):
            continue
        text = open(path, encoding="utf-8").read()

        def swap(match):
            key = match.group(1)
            if key not in known:
                unknown.add(key)
                return match.group(0)
            return f"<!--n:{key}-->{known[key]}<!--/n-->"
        new = re.sub(r"<!--n:([a-z0-9_]+)-->[^<]*<!--/n-->", swap, text)
        if new != text:
            open(path, "w", encoding="utf-8").write(new)
        print(f"{name}: {len(re.findall(r'<!--n:', new))} marked numbers")
    if unknown:
        print("unknown keys:", sorted(unknown))
    return 1 if unknown else 0


if __name__ == "__main__":
    sys.exit(main())
