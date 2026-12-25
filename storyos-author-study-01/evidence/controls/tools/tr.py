#!/usr/bin/env python3
"""Agent Trace reads for the control experiments. The session handle goes to the reader on standard input only.

  tr.py runs <session>      each Run of the project of the session (author and background), with its ToolCalls
  tr.py item <session> <run> <selection...>   one private item of a synthetic project, to standard output
"""
import json, os, subprocess, sys, time

study = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
reader = "/home/user/StoryOS/scripts/agent-trace.py"
origin = "http://127.0.0.1:38100"


def handle_of(session):
    directory = os.path.join(study, "sessions", session)
    path = os.path.join(directory, "phase1.json")
    user = json.load(open(path))["user"] if os.path.exists(path) else json.load(open(os.path.join(directory, "daemon.json")))["user"]
    return list(json.load(open(os.path.join(study, "run", "sessions.json"))).keys())[user - 1]


def read(session, *args):
    result = subprocess.run(["python3", reader, os.path.join(study, "run", "trace"), origin, *args],
                            input=handle_of(session), capture_output=True, text=True, timeout=90)
    lines = [json.loads(line) for line in result.stdout.splitlines() if line.startswith("{")]
    return lines[0] if lines else {"error": result.stderr.strip()[:300]}


def project_of(session):
    directory = os.path.join(study, "sessions", session)
    path = os.path.join(directory, "phase1.json")
    if os.path.exists(path):
        return json.load(open(path))["url"].split("/")[2]
    for line in open(os.path.join(directory, "net.jsonl")):
        p = json.loads(line).get("path", "")
        if p.startswith("/api/v1/projects/") and len(p.split("/")) > 4:
            return p.split("/")[4]


def calls(session, project, run):
    out, cursor = [], []
    for _ in range(20):
        page = read(session, "calls", project, run, *cursor)
        for call in page.get("calls", []):
            out.append({"position": call.get("position"), "operation": call.get("operation"), "state": call.get("state"),
                        "result": call.get("result"), "effect": call.get("effect"), "tool_call_id": call.get("tool_call_id")})
        if not page.get("truncated"):
            return out, page.get("background")
        cursor = [page["next"]]
    return out, None


def runs(session, since="2026-12-25T13:00:00Z"):
    project = project_of(session)
    until = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(time.time() + 60))
    found, cursor = [], []
    for _ in range(40):
        page = read(session, "find", project, since, until, "all", *cursor)
        if "error" in page:
            return [{"error": page["error"]}]
        found.append(page)
        if not page.get("truncated"):
            break
        cursor = [page["next"]]
    return project, found


if __name__ == "__main__":
    command, session = sys.argv[1], sys.argv[2]
    if command == "runs":
        project, pages = runs(session)
        print(json.dumps(pages, ensure_ascii=False)[:6000])
    elif command == "item":
        print(json.dumps(read(session, "item", project_of(session), *sys.argv[3:]), ensure_ascii=False))
