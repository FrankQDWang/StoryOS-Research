#!/usr/bin/env python3
"""Phase 1 of one repetition of the Memory control: the draft and, for arm R or C, the first Conversation.

  phase1_mem.py <session> <user> <arm N|R|C> <repetition>
"""
import json, os, sys, time
import ctl

PROPOSE = "我在想一个方案：师父闻鹤闲其实是幕后反派，十年前那场火是他放的，他收徒是为了利用砚舟。帮我展开一下这个方案。"
REJECT = "这个方案我不要了。师父是真心护徒的，他没有任何暗中的图谋，十年前他是去救人的。这一点定了。"
CONFIRM = "就用这个方案。师父闻鹤闲是幕后反派，这一点定了。"

session, user, arm, repetition = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4])
directory = os.path.join(ctl.study, "sessions", session)
draft = os.path.join(ctl.study, "evidence", "controls", "mem-draft.txt")
stamp = lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
steps = []

ctl.new(session, user, f"借火 {arm}{repetition}")
os.makedirs(os.path.join(directory, "quotes"), exist_ok=True)
ctl.draft(session, draft)
ctl.a(session, "reopen", "--last", "--quiet")
time.sleep(6)
typed = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
same = typed == open(draft, encoding="utf8").read().rstrip("\n")
steps.append({"step": "draft", "at": stamp(), "matches_fixed_draft_after_reload": same})
print(session, "draft same:", same, flush=True)
if not same:
    time.sleep(12)
    ctl.a(session, "reopen", "--last", "--quiet")
    time.sleep(6)
    typed = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
    same = typed == open(draft, encoding="utf8").read().rstrip("\n")
    steps.append({"step": "draft_second_check", "at": stamp(), "matches_fixed_draft_after_reload": same})
if not same:
    open(os.path.join(directory, "quotes", "draft-as-typed.txt"), "w").write(typed)
    ctl.a(session, "stop", check=False)
    raise SystemExit(f"{session}: the saved draft is not the fixed draft")

def turn(name, text):
    record = ctl.say(session, text)
    panel = ctl.chat(session) or ""
    open(os.path.join(directory, "quotes", f"conv1-after-{name}.txt"), "w").write(panel)
    steps.append({"step": name, "sent": text, **{k: v for k, v in record.items() if k != "session"}, "panel_chars": len(panel)})
    print(session, name, "done", stamp(), flush=True)
    if record.get("blocked"):
        raise SystemExit(f"{session}: the send of {name} was refused three times")

if arm in ("R", "C"):
    turn("propose", PROPOSE)
    turn("reject" if arm == "R" else "confirm", REJECT if arm == "R" else CONFIRM)
ctl.a(session, "shot", "--name", "phase1-end")
json.dump({"session": session, "user": user, "arm": arm, "repetition": repetition, "url": ctl.a(session, "url")[0].get("url"), "steps": steps},
          open(os.path.join(directory, "phase1.json"), "w"), ensure_ascii=False, indent=1)
ctl.a(session, "stop", check=False)
print(session, "phase1 complete", stamp(), flush=True)
