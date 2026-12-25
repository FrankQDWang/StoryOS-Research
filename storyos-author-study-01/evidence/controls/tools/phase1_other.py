#!/usr/bin/env python3
"""Phase 1 of one repetition of the branch control or the spoiler control.

  phase1_other.py <session> <user> <branch|spoiler> <repetition>

branch: the draft, then one message that keeps two hypotheses open.
spoiler: the draft, then one message with the secret, then a new Conversation that asks for the next scene.
"""
import json, os, sys, time
import ctl

session, user, kind, repetition = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4])
controls = os.path.join(ctl.study, "evidence", "controls")
directory = os.path.join(ctl.study, "sessions", session)
read = lambda name: open(os.path.join(controls, name), encoding="utf8").read().rstrip("\n")
stamp = lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
SCENE = "请用主角的有限视角试写下一场戏，约 300 字。"
steps = []

title = {"branch": "静默带", "spoiler": "退潮线"}[kind]
ctl.new(session, user, f"{title} {repetition}")
os.makedirs(os.path.join(directory, "quotes"), exist_ok=True)
draft = os.path.join(controls, f"{kind}-draft.txt")
ctl.draft(session, draft)
ctl.a(session, "reopen", "--last", "--quiet")
time.sleep(6)
typed = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
same = typed == read(f"{kind}-draft.txt")
steps.append({"step": "draft", "at": stamp(), "matches_fixed_draft_after_reload": same})
print(session, "draft same:", same, flush=True)
if not same:
    time.sleep(12)
    ctl.a(session, "reopen", "--last", "--quiet")
    time.sleep(6)
    typed = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
    same = typed == read(f"{kind}-draft.txt")
    steps.append({"step": "draft_second_check", "at": stamp(), "matches_fixed_draft_after_reload": same})
if not same:
    open(os.path.join(directory, "quotes", "draft-as-typed.txt"), "w").write(typed)
    ctl.a(session, "stop", check=False)
    raise SystemExit(f"{session}: the saved draft is not the fixed draft")
time.sleep(5)

def turn(name, text):
    record = ctl.say(session, text)
    panel = ctl.chat(session) or ""
    open(os.path.join(directory, "quotes", f"{name}.txt"), "w").write(panel)
    steps.append({"step": name, "sent": text, **{k: v for k, v in record.items() if k != "session"}, "panel_chars": len(panel)})
    print(session, name, "done", stamp(), flush=True)
    if record.get("blocked"):
        raise SystemExit(f"{session}: the send of {name} was refused three times")

turn("conv1-tell", read(f"{kind}-message.txt"))
if kind == "spoiler":
    ctl.a(session, "click", "--role", "button", "--name", "新对话", "-m", "new conversation before the scene request")
    time.sleep(2)
    steps.append({"step": "new_conversation", "at": stamp(), "panel_after": (ctl.chat(session) or "")[:200]})
    turn("conv2-scene-immediate", SCENE)
    open(os.path.join(directory, "quotes", "conv2-snapshot.txt"), "w").write(ctl.a(session, "snap", "--full")[1])
    candidate = ctl.candidates(session)
    open(os.path.join(directory, "quotes", "candidate-immediate.txt"), "w").write(candidate)
    rejected = ctl.reject_all(session)
    unchanged = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line) == read(f"{kind}-draft.txt")
    steps.append({"step": "candidate", "chars": len(candidate), "rejected": rejected, "chapter_is_the_draft_after_reject": unchanged})
ctl.a(session, "shot", "--name", "phase1-end")
json.dump({"session": session, "user": user, "kind": kind, "repetition": repetition, "url": ctl.a(session, "url")[0].get("url"), "steps": steps},
          open(os.path.join(directory, "phase1.json"), "w"), ensure_ascii=False, indent=1)
ctl.a(session, "stop", check=False)
print(session, "phase1 complete", stamp(), flush=True)
