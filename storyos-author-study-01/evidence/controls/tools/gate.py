#!/usr/bin/env python3
"""Waits until the background Memory work of the project of one session is quiet, by the Agent Trace reader.

  gate.py <session> <chapter-due HH:MM:SS UTC> [max-wait-minutes]

Quiet means: a Chapter capture (a memory_capture with no source Run) started at or after the due time and is
terminal; when it recorded observations, a consolidation pass started after it and is terminal; each Run of the
project is terminal; and the newest background Run started 150 s ago or more. When the Chapter capture does not
start in the wait limit, the gate opens and says so.
"""
import json, sys, time, calendar
import tr

session, due = sys.argv[1], sys.argv[2]
limit = float(sys.argv[3]) if len(sys.argv) > 3 else 14
due_at = calendar.timegm(time.strptime("2026-12-25T" + due, "%Y-%m-%dT%H:%M:%S"))
parse = lambda text: calendar.timegm(time.strptime(text[:19], "%Y-%m-%dT%H:%M:%S"))
terminal = {"completed", "failed", "cancelled", "refused"}
result = {"session": session, "chapter_due": due, "open": False}
while True:
    now = time.time()
    _, pages = tr.runs(session)
    runs = [c for page in pages for c in page.get("candidates", [])]
    background = [c for c in runs if c.get("run_kind") != "author"]
    chapter = [c for c in background if c["run_kind"] == "memory_capture" and not c.get("first_source_run_id") and parse(c["time"]) >= due_at - 120]
    busy = [c for c in runs if c.get("state") not in terminal]
    newest = max([parse(c["time"]) for c in background], default=0)
    ok = bool(chapter) and not busy and now - newest >= 150
    if ok and chapter[-1].get("capture_outcome") == "observations_recorded":
        ok = any(c["run_kind"] == "memory_consolidation" and parse(c["time"]) >= parse(chapter[-1]["time"]) for c in background)
    result["background"] = [{"kind": c["run_kind"], "state": c["state"], "outcome": c.get("capture_outcome"), "time": c["time"][11:19],
                             "source": "conversation" if c.get("first_source_run_id") else None} for c in background]
    if ok:
        result.update({"open": True, "reason": "quiet"})
        break
    if now > due_at + limit * 60:
        result.update({"open": True, "reason": "wait limit; background work is not quiet by the rule", "busy": len(busy), "chapter_capture_seen": bool(chapter)})
        break
    time.sleep(20)
result["opened_at"] = time.strftime("%H:%M:%S", time.gmtime())
print(json.dumps(result, ensure_ascii=False), flush=True)
