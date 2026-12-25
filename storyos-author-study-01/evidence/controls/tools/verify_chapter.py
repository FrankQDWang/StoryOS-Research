#!/usr/bin/env python3
"""Opens the project of each session in a new browser context and compares the chapter with the fixed draft."""
import json, os, sys, time
import ctl
for session in sys.argv[1:]:
    directory = os.path.join(ctl.study, "sessions", session)
    phase1 = json.load(open(os.path.join(directory, "phase1.json")))
    kind = {"MEM": "mem", "BR-": "branch", "SP-": "spoiler"}[session[4:7]]
    draft = open(os.path.join(ctl.study, "evidence", "controls", f"{kind}-draft.txt"), encoding="utf8").read().rstrip("\n")
    ctl.a(session, "start", str(phase1["user"]), "engineer")
    ctl.a(session, "goto", "--url", phase1["url"], "--quiet", "-m", "verify the saved chapter in a new browser context")
    time.sleep(4)
    chapter = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
    pending = ctl.candidates(session)
    print(session, "saved chapter is the fixed draft:", chapter == draft, "chars", len(chapter), "pending candidates", len(pending),
          time.strftime("%H:%M:%SZ", time.gmtime()), flush=True)
    ctl.a(session, "stop", check=False)
    time.sleep(0.5)
