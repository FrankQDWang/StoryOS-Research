#!/usr/bin/env python3
"""Verifies author study 01 from its raw records and writes verification.json.

  python3 harness/verify.py             checks the study; exit 0 only when each full target and deliverable passes
  python3 harness/verify.py --selftest  proves that the checker reports failures on a known-bad sample

The thresholds are the full targets of the task book. They are not lowered to pass.
"""
import glob
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import metrics  # noqa: E402

STUDY = metrics.STUDY
FULL = {"instances": 32, "personas": 16, "valid_tasks": 200, "real_multi_turn": 6, "sequences": 100,
        "by_group": {"A": 8, "B": 8, "C": 6, "D": 6, "E": 4}, "scenarios": 10}
MINIMUM = {"instances": 12, "valid_tasks": 60, "real_multi_turn": 3}
DELIVERABLES = ["README.md", "BASELINE.md", "progress.md", "queue.jsonl", "BLOCKED.md", "REPORT.md",
                "PRODUCT-INSIGHTS.md", "FINDINGS.md", "findings.json", "NEXT.md", "dashboard/index.html",
                "protocol", "personas", "scenarios", "fixtures", "sessions", "evidence", "metrics", "harness",
                "regression", "handoff", "StoryOS-Study-Results.zip"]


def check(checks, name, ok, detail):
    checks.append({"check": name, "pass": bool(ok), "detail": detail})


def evidence_paths(study):
    """Each evidence path that a finding or a session result names, relative to the study folder."""
    paths = []
    findings = metrics.load_json(os.path.join(study, "findings.json"), {"findings": []}) or {"findings": []}
    for finding in findings.get("findings", []):
        for path in finding.get("evidence", []):
            paths.append((finding.get("id"), path))
    for result_path in glob.glob(os.path.join(study, "sessions", "*", "result.json")):
        session = os.path.basename(os.path.dirname(result_path))
        result = metrics.load_json(result_path, {}) or {}
        items = list(result.get("tasks") or []) + list(result.get("mismatches") or []) + list(result.get("frictions") or [])
        for item in items:
            if not isinstance(item, dict):
                continue
            listed = item.get("evidence") or []
            for path in [listed] if isinstance(listed, str) else listed:
                if isinstance(path, str) and path:
                    full = path if path.startswith("sessions/") else os.path.join("sessions", session, path)
                    paths.append((session, full))
    return paths


def run(study=STUDY, quiet=False):
    metrics.STUDY = study
    data = metrics.summary()
    checks = []
    inst = data["instances"]
    check(checks, "instances_total", inst["total"] >= FULL["instances"], f"{inst['total']} / {FULL['instances']}")
    check(checks, "personas", inst["personas"] >= FULL["personas"], f"{inst['personas']} / {FULL['personas']}")
    for group, target in FULL["by_group"].items():
        got = inst["by_group"].get(group, 0)
        check(checks, f"group_{group}_instances", got >= target, f"{got} / {target}")
    check(checks, "valid_tasks", data["tasks"]["valid"] >= FULL["valid_tasks"], f"{data['tasks']['valid']} / {FULL['valid_tasks']}")
    check(checks, "real_multi_turn_experiments", data["real_model"]["count"] >= FULL["real_multi_turn"],
          f"{data['real_model']['count']} / {FULL['real_multi_turn']}")
    covered = [s for s in data["real_model"]["scenarios_covered"] if re.fullmatch(r"S(10|[1-9])", s)]
    check(checks, "collaboration_scenarios_covered", len(covered) >= FULL["scenarios"], f"{len(covered)} / 10: {covered}")
    check(checks, "distinct_sequences", data["sequences"]["distinct_signatures"] >= FULL["sequences"],
          f"{data['sequences']['distinct_signatures']} / {FULL['sequences']}")
    f = data["findings"]
    check(checks, "p0_p1_independent_reproduction", f["p0_p1"] == f["p0_p1_with_independent_reproduction_attempt"],
          f"{f['p0_p1_with_independent_reproduction_attempt']} / {f['p0_p1']}")
    # No duplicate IDs.
    findings = metrics.load_json(os.path.join(study, "findings.json"), {"findings": []}) or {"findings": []}
    ids = [x.get("id") for x in findings.get("findings", [])]
    seq_ids = [s["id"] for s in metrics.sequences()]
    session_ids = [r["session"] for r in data["sessions"]]
    dup = sorted({i for i in ids + seq_ids + session_ids if (ids + seq_ids + session_ids).count(i) > 1})
    check(checks, "no_duplicate_ids", not dup, f"duplicates: {dup}" if dup else "none")
    # Each evidence path exists and is readable.
    missing = [(owner, path) for owner, path in evidence_paths(study) if not os.path.exists(os.path.join(study, path))]
    check(checks, "evidence_readable", not missing, f"{len(missing)} missing: {missing[:8]}" if missing else "all present")
    # Each finding has the required fields.
    required = ["id", "title", "affected", "category", "severity", "confidence", "preconditions", "steps", "expected",
                "actual", "evidence", "occurrences", "reproduction", "workaround", "possible_cause", "acceptance", "regression"]
    lacking = [(x.get("id"), [k for k in required if k not in x]) for x in findings.get("findings", [])]
    lacking = [item for item in lacking if item[1]]
    check(checks, "finding_fields", not lacking, f"{lacking[:5]}" if lacking else "all fields present")
    # The numbers in the report equal the computed numbers.
    report = ""
    try:
        report = open(os.path.join(study, "REPORT.md"), encoding="utf-8").read()
    except FileNotFoundError:
        pass
    quoted = dict(re.findall(r"<!--n:([a-z0-9_]+)-->\s*(\d+)\s*<!--/n-->", report))
    actual = {"instances": inst["total"], "personas": inst["personas"], "valid_tasks": data["tasks"]["valid"],
              "real_multi_turn": data["real_model"]["count"], "sequences": data["sequences"]["distinct_signatures"],
              "findings": f["total"], "p0_p1": f["p0_p1"]}
    wrong = {k: (v, actual.get(k)) for k, v in quoted.items() if k in actual and int(v) != actual[k]}
    compared = sum(1 for k in quoted if k in actual)
    # Each other marked number, in each report file, must equal the value that fill-report.py computes.
    others, other_count = {}, 0
    try:
        import importlib.util
        spec = importlib.util.spec_from_file_location("fill_report", os.path.join(os.path.dirname(os.path.abspath(__file__)), "fill-report.py"))
        filler = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(filler)
        filler.STUDY = study
        computed = filler.values()
        for name in filler.FILES:
            path = os.path.join(study, name)
            if not os.path.exists(path):
                continue
            for key, value in re.findall(r"<!--n:([a-z0-9_]+)-->\s*(\d+)\s*<!--/n-->", open(path, encoding="utf-8").read()):
                if key in computed:
                    other_count += 1
                    if int(value) != computed[key]:
                        others[f"{name}:{key}"] = (value, computed[key])
    except Exception as error:  # the self-test folder has no metrics file
        others = {} if not os.path.exists(os.path.join(study, "metrics", "summary.json")) else {"fill-report": str(error)}
    wrong.update(others)
    check(checks, "report_numbers_consistent", bool(quoted) and not wrong,
          "no marked numbers in REPORT.md" if not quoted else (f"mismatch: {wrong}" if wrong else
          f"{compared} main numbers of REPORT.md equal the fresh count; {other_count} marked numbers in the report files equal the computed values"))
    # The regression self-check ran and reported its deliberate failures.
    selfcheck = metrics.load_json(os.path.join(study, "regression", "selfcheck.json"))
    check(checks, "regression_selfcheck", bool(selfcheck) and selfcheck.get("detected_all_planted_failures") is True,
          "regression/selfcheck.json reports that each planted failure was detected" if selfcheck else "missing")
    # The dashboard opens offline with its data.
    dashboard = os.path.join(study, "dashboard", "index.html")
    ok = False
    detail = "missing"
    if os.path.exists(dashboard):
        html = open(dashboard, encoding="utf-8").read()
        external = re.findall(r"(?:src|href)=[\"'](https?:)?//", html)
        ok = "STUDY_DATA" in html and not external
        detail = "embedded data, no external resource" if ok else f"external resources: {len(external)} or no embedded data"
        probe = os.path.join(study, "harness", "open-dashboard.mjs")
        if ok and os.path.exists(probe) and shutil.which("node"):
            done = subprocess.run(["node", probe], capture_output=True, text=True, timeout=120)
            ok = done.returncode == 0
            detail += "; browser open: " + (done.stdout.strip() or done.stderr.strip())[:200]
    check(checks, "dashboard_opens", ok, detail)
    # A sample of the regression suite ran again on the study instance, and each result equals the recorded result.
    rerun = metrics.load_json(os.path.join(study, "regression", "rerun-check.json")) or {}
    samples = rerun.get("samples") or []
    kinds = {(s.get("kind"), s.get("recorded_result")) for s in samples}
    need = {("sequence", "pass"), ("sequence", "fail"), ("script", "problem_present")}
    ok = bool(samples) and all(s.get("agrees") for s in samples) and need <= kinds and rerun.get("sha") == data.get("sha")
    check(checks, "regression_rerun_agrees", ok,
          (f"{len(samples)} samples ran again at {rerun.get('ran_at')}; each result equals the recorded result" if ok else
           "regression/rerun-check.json is absent (run python3 harness/rerun-check.py)" if not samples else
           f"not agree: {[s.get('id') for s in samples if not s.get('agrees')]}; kinds {sorted(map(str, kinds))}; sha {rerun.get('sha')}"))
    absent = [d for d in DELIVERABLES if not os.path.exists(os.path.join(study, d))]
    check(checks, "deliverables_present", not absent, f"missing: {absent}" if absent else "all present")
    # The result package is the package of the reports as they are now, it has the evidence of each finding, and it
    # has no run state. verification.json and the dashboard are written after this check, so they are not compared.
    package = os.path.join(study, "StoryOS-Study-Results.zip")
    problems = []
    try:
        import zipfile
        with zipfile.ZipFile(package) as archive:
            names = set(archive.namelist())
            prefix = "storyos-author-study-01/"
            for name in ("REPORT.md", "PRODUCT-INSIGHTS.md", "FINDINGS.md", "findings.json", "NEXT.md", "README.md", "BLOCKED.md"):
                if prefix + name not in names:
                    problems.append(f"{name} is not in the package")
                elif archive.read(prefix + name) != open(os.path.join(study, name), "rb").read():
                    problems.append(f"{name} in the package is older than the file")
            for name in ("verification.json", "dashboard/index.html", "PACKAGE.md", "regression/rerun-check.json"):
                if prefix + name not in names:
                    problems.append(f"{name} is not in the package")
            evidence = set()
            for finding in findings.get("findings", []):
                for item in finding.get("evidence") or []:
                    path = ((item.get("path") or item.get("file") or "") if isinstance(item, dict) else str(item)).split("#")[0].strip()
                    if path and os.path.isfile(os.path.join(study, path)):
                        evidence.add(path)
            gone = sorted(e for e in evidence if prefix + e not in names)
            if gone:
                problems.append(f"{len(gone)} evidence files of findings are not in the package, for example {gone[:3]}")
            forbidden = [n for n in names if "/run/" in n or n.endswith(".env") or n.endswith("sessions.json") or "node_modules/" in n]
            if forbidden:
                problems.append(f"forbidden files: {forbidden[:3]}")
            evidence_count = len(evidence)
    except (FileNotFoundError, zipfile.BadZipFile) as error:
        problems.append(f"cannot open the package: {error}")
        evidence_count = 0
    check(checks, "package_current", not problems, "; ".join(problems) if problems else
          f"the package has the reports as they are now and the {evidence_count} evidence files of the findings; no run state")

    passed = all(c["pass"] for c in checks)
    minimum = (inst["total"] >= MINIMUM["instances"] and len(inst["by_group"]) == 5
               and data["tasks"]["valid"] >= MINIMUM["valid_tasks"] and data["real_model"]["count"] >= MINIMUM["real_multi_turn"])
    status = "COMPLETE" if passed else "PARTIAL"
    out = {"status": status, "minimum_valid_study_reached": minimum, "checks": checks,
           "shortfall": [c for c in checks if not c["pass"]],
           "measured": {k: v for k, v in data.items() if k != "sessions"}}
    if study == STUDY_REAL:
        with open(os.path.join(study, "verification.json"), "w", encoding="utf-8") as file:
            json.dump(out, file, ensure_ascii=False, indent=1)
    if not quiet:
        print(f"STATUS: {status}   (minimum valid study reached: {minimum})")
        for c in checks:
            print(f"  [{'PASS' if c['pass'] else 'FAIL'}] {c['check']}: {c['detail']}")
        m = out["measured"]
        print(f"measured: instances={m['instances']['total']} {m['instances']['by_group']} personas={m['instances']['personas']} "
              f"valid_tasks={m['tasks']['valid']} outcomes={m['tasks']['by_outcome']} real_multi_turn={m['real_model']['count']} "
              f"sequences={m['sequences']['distinct_signatures']} {m['sequences']['by_result']} findings={m['findings']['by_severity']}")
    return out


def selftest():
    """Builds a small known-bad study and confirms that the checker fails the checks that it must fail."""
    root = tempfile.mkdtemp(prefix="verify-selftest-")
    try:
        session = os.path.join(root, "sessions", "A01")
        os.makedirs(session)
        json.dump({"session": "A01", "group": "A", "persona": "P07",
                   "tasks": [{"id": "T1", "intent": "x", "completion": "y"}, {"id": "T2", "intent": "x", "completion": "y"}]},
                  open(os.path.join(session, "metadata.json"), "w"))
        # T1 has real actions. T2 is a single click, which must not count. T9 is not a defined task.
        events = [{"cmd": "mark", "task": "T1", "state": "start"}, {"cmd": "click"}, {"cmd": "type"},
                  {"cmd": "mark", "task": "T1", "state": "success"}, {"cmd": "mark", "task": "T2", "state": "start"},
                  {"cmd": "click"}, {"cmd": "mark", "task": "T2", "state": "success"}]
        with open(os.path.join(session, "events.jsonl"), "w") as file:
            file.write("\n".join(json.dumps(e) for e in events))
        json.dump({"tasks": [{"id": "T1", "outcome": "success", "evidence": ["shots/missing.png"]},
                             {"id": "T2", "outcome": "success"}, {"id": "T9", "outcome": "success"}]},
                  open(os.path.join(session, "result.json"), "w"))
        os.makedirs(os.path.join(root, "regression", "sequences"))
        for name in ("seq-0001", "seq-0002"):
            json.dump({"id": "seq-0001", "signature": "same", "result": "pass"},
                      open(os.path.join(root, "regression", "sequences", name + ".json"), "w"))
        json.dump({"findings": [{"id": "F-1", "severity": "P1", "evidence": ["evidence/none.txt"]},
                                {"id": "F-1", "severity": "P0", "reproduction": {"status": "reproduced", "independent": False}}]},
                  open(os.path.join(root, "findings.json"), "w"))
        open(os.path.join(root, "REPORT.md"), "w").write("<!--n:valid_tasks-->999<!--/n-->")
        out = run(root, quiet=True)
        by = {c["check"]: c["pass"] for c in out["checks"]}
        measured = out["measured"]
        expect = {
            "only the task with real actions counts": measured["tasks"]["valid"] == 1,
            "duplicate signatures count once": measured["sequences"]["distinct_signatures"] == 1,
            "duplicate IDs fail": by["no_duplicate_ids"] is False,
            "missing evidence fails": by["evidence_readable"] is False,
            "a non-independent reproduction does not cover a P0": by["p0_p1_independent_reproduction"] is False,
            "a wrong report number fails": by["report_numbers_consistent"] is False,
            "missing finding fields fail": by["finding_fields"] is False,
            "the status is PARTIAL": out["status"] == "PARTIAL",
        }
        for name, ok in expect.items():
            print(f"  [{'OK' if ok else 'BROKEN'}] {name}")
        return all(expect.values())
    finally:
        shutil.rmtree(root, ignore_errors=True)


STUDY_REAL = STUDY
if __name__ == "__main__":
    if "--selftest" in sys.argv:
        good = selftest()
        print("verify.py selftest:", "the checker reports each planted failure" if good else "THE CHECKER IS BROKEN")
        sys.exit(0 if good else 2)
    result = run()
    if result["status"] != "COMPLETE":
        print("PARTIAL: " + "; ".join(f"{c['check']} ({c['detail']})" for c in result["shortfall"]))
    sys.exit(0 if result["status"] == "COMPLETE" else 1)
