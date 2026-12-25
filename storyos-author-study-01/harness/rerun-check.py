#!/usr/bin/env python3
"""Runs a sample of the regression suite again on the running study instance, and writes regression/rerun-check.json.

The sample: two sequences that passed (full replay), three reduced sequences that failed (one for each of F-02, F-03
and F-27), and the three scripts of regression/scripts/. A sample agrees when its result today equals the recorded
result. verify.py reads the record. This program needs the study instance (sh harness/stack.sh up); it calls no model.

Usage: python3 harness/rerun-check.py
"""
import datetime
import json
import os
import subprocess
import sys

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEQUENCES = [("seq-0001", False, None), ("seq-0006", False, None), ("seq-0090", True, "F-02"), ("seq-0099", True, "F-03"), ("seq-0244", True, "F-27")]
SCRIPTS = [("f28-formatted-paste", "F-28"), ("f01-undo-after-reopen", "F-01"), ("f03-failed-save-not-sent-again", "F-03")]
USER = "48"


def last_json(text):
    """The last JSON object of the output: the runner prints one object on many lines, a script prints one line."""
    start = text.rfind("\n{")
    start = 0 if text.startswith("{") and start < 0 else start + 1
    for candidate in (text[start:], text.strip().splitlines()[-1] if text.strip() else ""):
        try:
            return json.loads(candidate)
        except (json.JSONDecodeError, IndexError):
            continue
    return None


def main():
    samples = []
    for name, minimized, finding in SEQUENCES:
        file = f"regression/sequences/{name}.json"
        recorded = json.load(open(os.path.join(STUDY, file), encoding="utf-8"))
        command = ["node", "harness/seq/runner.mjs", "--replay", file] + (["--minimized"] if minimized else [])
        run = subprocess.run(command, cwd=STUDY, capture_output=True, text=True, timeout=600)
        out = last_json(run.stdout) or {}
        expected = recorded.get("result")
        samples.append({"kind": "sequence", "id": name, "finding": finding, "command": " ".join(command), "minimized": minimized,
                        "recorded_result": expected, "result_now": out.get("result"),
                        "recorded_invariant": (recorded.get("failures") or [{}])[0].get("invariant"),
                        "invariant_now": (out.get("failures") or [{}])[0].get("invariant"),
                        "agrees": out.get("result") == expected})
    for name, finding in SCRIPTS:
        command = ["node", f"regression/scripts/{name}.mjs", USER]
        run = subprocess.run(command, cwd=STUDY, capture_output=True, text=True, timeout=600)
        out = last_json(run.stdout) or {}
        failed = [c.get("name") for c in out.get("checks", []) if not c.get("ok")]
        samples.append({"kind": "script", "id": name, "finding": finding, "command": " ".join(command),
                        "recorded_result": "problem_present", "result_now": out.get("result"), "exit_code": run.returncode,
                        "checks": len(out.get("checks", [])), "checks_not_ok": failed,
                        "agrees": out.get("result") == "problem_present" and run.returncode == 1})
    sha = None
    try:
        sha = json.load(open(os.path.join(STUDY, "metrics", "summary.json"), encoding="utf-8")).get("sha")
    except (FileNotFoundError, json.JSONDecodeError):
        pass
    record = {"ran_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "sha": sha,
              "note": "A real rerun on the study instance at the tested commit. 'agrees' means that the result today equals the recorded result.",
              "samples": samples, "all_agree": all(s["agrees"] for s in samples)}
    with open(os.path.join(STUDY, "regression", "rerun-check.json"), "w", encoding="utf-8") as handle:
        json.dump(record, handle, ensure_ascii=False, indent=1)
        handle.write("\n")
    print(json.dumps({"samples": len(samples), "all_agree": record["all_agree"],
                      "not_agree": [s["id"] for s in samples if not s["agrees"]]}, ensure_ascii=False))
    return 0 if record["all_agree"] else 1


if __name__ == "__main__":
    sys.exit(main())
