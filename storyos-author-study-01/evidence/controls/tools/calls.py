#!/usr/bin/env python3
"""Writes sessions/<id>/calls.json: each Run of the project of the session (author and background) with its state
and the names of its ToolCalls, from the Agent Trace reader. It holds no private text.

  calls.py <session> [<session> ...]
"""
import json, os, sys
import tr


def collect(session):
    project, pages = tr.runs(session)
    out = []
    for page in pages:
        for c in page.get("candidates", []):
            calls, background = tr.calls(session, project, c["run_id"])
            summary = tr.read(session, "summary", project, c["run_id"])
            out.append({"run_id": c["run_id"], "run_kind": c.get("run_kind"), "state": c.get("state"), "time": c.get("time"),
                        "conversation_id": c.get("conversation_id"), "capture_outcome": c.get("capture_outcome"),
                        "task_outcome": summary.get("task_outcome"), "result_kinds": summary.get("result_kinds"),
                        "operations": [call["operation"] for call in calls],
                        "calls": calls, "background": background})
    json.dump({"session": session, "project_id": project, "runs": out},
              open(os.path.join(tr.study, "sessions", session, "calls.json"), "w"), ensure_ascii=False, indent=1)
    return out


if __name__ == "__main__":
    for session in sys.argv[1:]:
        for run in collect(session):
            print(session, run["time"][11:19] if run.get("time") else "-", run["run_kind"], run["state"], run.get("capture_outcome") or run.get("task_outcome"), run["operations"])
