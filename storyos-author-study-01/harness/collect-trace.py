#!/usr/bin/env python3
"""Collects the Agent Trace of each AgentRun of one study session into sessions/<id>/trace.jsonl.

The Run IDs come from the request log of the browser daemon. The Agent Trace reader of the product gives the Run
state, the Model Attempts and their token usage. It gives no private content and no credential. This is the
link evidence that an assistant reply in the UI came from a real model request.
"""
import json
import os
import re
import subprocess
import sys

study = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
repo = os.environ.get("STORYOS_REPO", "/home/user/StoryOS")
origin = os.environ.get("STUDY_ORIGIN", "http://127.0.0.1:38100")


def collect(session):
    directory = os.path.join(study, "sessions", session)
    # The daemon record goes away when the browser stops. The session metadata keeps the same user number.
    daemon = os.path.join(directory, "daemon.json")
    if os.path.exists(daemon):
        user = json.load(open(daemon))["user"]
    else:
        user = json.load(open(os.path.join(directory, "metadata.json"))).get("user_index")
    handles = list(json.load(open(os.path.join(study, "run", "sessions.json"))).keys())
    runs = []
    pattern = re.compile(r"^/api/v1/projects/([0-9a-f-]{36})/agent-runs/([0-9a-f-]{36})")
    for line in open(os.path.join(directory, "net.jsonl")):
        record = json.loads(line)
        match = pattern.match(record.get("path", ""))
        if match and match.groups() not in runs:
            runs.append(match.groups())
    if user is None and runs:
        # A reproduction session has no user number in its metadata: find the synthetic user that can read each Run.
        owner = {}
        for project, run in runs:
            for index in ([owner[p] for p in owner if p == project] or range(len(handles), 0, -1)):
                probe = subprocess.run(["python3", os.path.join(repo, "scripts", "agent-trace.py"), os.path.join(study, "run", "trace"),
                                        origin, "summary", project, run], input=handles[index - 1], capture_output=True, text=True, timeout=60)
                if any(l.startswith("{") for l in probe.stdout.splitlines()):
                    owner[project] = index
                    break
    else:
        owner = {project: user for project, _ in runs}
    out = []
    for project, run in runs:
        if project not in owner:
            out.append({"project_id": project, "run_id": run, "summary": {"error": "no synthetic user can read this Run"},
                        "steps": {}, "model_attempts": 0, "usage": [], "observations": []})
            continue
        handle = handles[owner[project] - 1]
        entry = {"project_id": project, "run_id": run}
        for kind in ("summary", "steps"):
            result = subprocess.run(
                ["python3", os.path.join(repo, "scripts", "agent-trace.py"), os.path.join(study, "run", "trace"), origin, kind, project, run],
                input=handle, capture_output=True, text=True, timeout=60)
            lines = [json.loads(l) for l in result.stdout.splitlines() if l.startswith("{")]
            entry[kind] = lines[0] if lines else {"error": result.stderr.strip()[:200]}
        steps = entry["steps"].get("attempts", [])
        entry["model_attempts"] = len(steps)
        entry["usage"] = [a.get("usage") for a in steps]
        entry["observations"] = [a.get("observation") for a in steps]
        out.append(entry)
    with open(os.path.join(directory, "trace.jsonl"), "w") as file:
        for entry in out:
            file.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return out


if __name__ == "__main__":
    for session in sys.argv[1:]:
        for entry in collect(session):
            summary = entry["summary"]
            print(session, entry["run_id"], summary.get("run_kind"), summary.get("state"), summary.get("task_outcome"),
                  "attempts=%d" % entry["model_attempts"], entry["observations"], json.dumps(entry["usage"])[:200])
