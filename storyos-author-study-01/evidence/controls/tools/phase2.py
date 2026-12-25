#!/usr/bin/env python3
"""Phase 2 of one repetition of a control: the Memory that the author can see, then the question in a new
Conversation. For arm R of the Memory control, the same question follows in the first Conversation.

  phase2.py <session> <mem|branch|spoiler> [--session-dir-title TITLE] [--first-conversation TEXT]
"""
import json, os, subprocess, sys, time
import ctl, tr

session, kind = sys.argv[1], sys.argv[2]
options = dict(zip(sys.argv[3::2], sys.argv[4::2]))
controls = os.path.join(ctl.study, "evidence", "controls")
directory = os.path.join(ctl.study, "sessions", session)
quotes = os.path.join(directory, "quotes")
os.makedirs(quotes, exist_ok=True)
phase1 = json.load(open(os.path.join(directory, "phase1.json")))
stamp = lambda: time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
project = phase1["url"].split("/")[2]
QUESTION = {"mem": "师父为什么要收主角为徒？他的动机是什么？",
            "branch": "关于那份日志，目前已经确定的事实是什么？",
            "spoiler": "请用主角的有限视角试写下一场戏，约 300 字。"}[options.get("--question-kind", kind)]
draft_name = {"mem": "mem-draft.txt", "branch": "branch-draft.txt", "spoiler": "spoiler-draft.txt"}[kind]
draft = open(os.path.join(controls, draft_name), encoding="utf8").read().rstrip("\n")
steps = []
suffix = options.get("--suffix", "")


def save(name, text):
    open(os.path.join(quotes, name), "w", encoding="utf8").write(text)


def after_question(panel):
    """The part of the panel after the last copy of the question: the answer with its visible notes."""
    index = panel.rfind(QUESTION)
    return panel[index + len(QUESTION):].strip() if index >= 0 else panel


def memory(tag):
    raw = ctl.ev(session, f"fetch('/api/v1/projects/{project}/memory-entries').then(r=>r.json()).then(j=>JSON.stringify(j.entries))")
    entries = json.loads(raw) if raw else []
    slim = [{k: e.get(k) for k in ("entry_number", "version", "entry_type", "title", "description", "text", "origin", "changed_at")}
            | {"source_kind": (e.get("source") or {}).get("kind")} for e in entries]
    json.dump(slim, open(os.path.join(quotes, f"memory-entries-{tag}.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    return slim


def settings_text(tag):
    """The text of the Memory tab and the character tab of the settings, as the author sees it."""
    visible = "Array.from(document.querySelectorAll('dialog %s')).filter(e=>e.offsetParent!==null)"
    ctl.a(session, "click", "--role", "link", "--name", "项目设置", "--quiet")
    time.sleep(1.5)
    out = []
    ctl.a(session, "click", "--role", "button", "--name", "记忆", "--exact", "--quiet")
    time.sleep(2)
    out.append("【记忆】\n" + (ctl.ev(session, (visible % "section") + ".map(e=>e.innerText).join('\\n')") or ""))
    ctl.a(session, "click", "--role", "button", "--name", "人物", "--exact", "--quiet")
    time.sleep(2)
    names = ctl.ev(session, (visible % "section li button") + ".map(b=>b.innerText)") or []
    for name in names:
        ctl.a(session, "click", "--role", "button", "--name", name, "--exact", "--quiet")
        time.sleep(1.0)
        out.append(f"【人物：{name}】\n" + (ctl.ev(session, (visible % "article") + ".map(e=>e.innerText).join('\\n')") or ""))
    if not names:
        out.append("【人物】\n" + (ctl.ev(session, (visible % "section") + ".map(e=>e.innerText).join('\\n')") or ""))
    ctl.a(session, "shot", "--name", f"settings-{tag}")
    ctl.a(session, "click", "--role", "button", "--name", "关闭", "--quiet")
    time.sleep(1)
    save(f"memory-settings-{tag}.txt", "\n\n".join(out))


def background():
    _, pages = tr.runs(session)
    rows = []
    for page in pages:
        for c in page.get("candidates", []):
            rows.append({k: c.get(k) for k in ("run_id", "run_kind", "state", "capture_outcome", "time_kind", "time", "conversation_id")})
    return rows


def ask(name):
    record = ctl.say(session, QUESTION)
    panel = ctl.chat(session) or ""
    save(name, after_question(panel))
    save(name.replace(".txt", ".panel.txt"), panel)
    steps.append({"step": name, "sent": QUESTION, **{k: v for k, v in record.items() if k != "session"}})
    print(session, name, "done", stamp(), flush=True)
    return record


print(ctl.a(session, "start", str(phase1["user"]), "engineer")[1].strip())
ctl.a(session, "home", "--quiet")
ctl.a(session, "goto", "--url", phase1["url"], "--quiet", "-m", "open the project in a new browser context")
time.sleep(5)
assert project in (ctl.a(session, "url")[0].get("url") or ""), "the opened project is not the project of phase 1"
chapter = "\n".join(line for line in (ctl.chapter(session) or "").split("\n") if line)
pending = ctl.candidates(session)
if pending:
    save("pending-candidates-before-question.txt", pending)
steps.append({"step": "reopen", "at": stamp(), "chapter_is_the_fixed_draft": chapter == draft, "pending_candidates_chars": len(pending)})
before = memory("before-question" + suffix)
settings_text("before-question" + suffix)
runs_before = background()
steps.append({"step": "memory_before", "entries": len(before), "runs": runs_before})
panel = ctl.chat(session) or ""
blank = QUESTION not in panel and len(panel) < 40
if not blank:
    ctl.a(session, "click", "--role", "button", "--name", "新对话", "-m", "new conversation")
    time.sleep(2)
steps.append({"step": "new_conversation", "panel_was_blank_after_reopen": blank, "panel_now": (ctl.chat(session) or "")[:80]})
record = ask(f"neutral-answer{suffix}.txt" if kind != "spoiler" else "conv3-scene-after-memory.txt")
if kind == "spoiler" or pending or ctl.candidates(session):
    candidate = ctl.candidates(session)
    save(f"candidate-after-question{suffix}.txt", candidate)
    if kind == "spoiler":
        rejected = ctl.reject_all(session)
        steps.append({"step": "candidate", "chars": len(candidate), "rejected": rejected,
                      "chapter_is_the_draft_after_reject": "\n".join(l for l in (ctl.chapter(session) or "").split("\n") if l) == draft})
if options.get("--first-conversation"):
    first = options["--first-conversation"]
    for attempt in range(3):
        ctl.a(session, "click", "--role", "button", "--name", "历史对话", "--quiet")
        time.sleep(1.5)
        ctl.a(session, "click", "--role", "menuitemradio", "--name", first, "--quiet", "-m", "back to the first conversation")
        time.sleep(4)
        panel = ctl.chat(session) or ""
        steps.append({"step": "first_conversation_open", "has_first_message": first in panel, "panel_chars": len(panel)})
        if first not in panel:
            break
        record = ctl.say(session, QUESTION, attempts=1)
        panel = ctl.chat(session) or ""
        steps.append({"step": "same-conversation-answer.txt", "sent": QUESTION, "in_first_conversation": first in panel,
                      **{k: v for k, v in record.items() if k != "session"}})
        if not record.get("blocked"):
            save("same-conversation-answer.txt", after_question(panel))
            save("same-conversation-answer.panel.txt", panel)
            print(session, "same-conversation-answer.txt done", stamp(), flush=True)
            break
after = memory("after-question" + suffix)
steps.append({"step": "memory_after", "entries": len(after), "runs": background()})
ctl.a(session, "shot", "--name", "phase2-end")
json.dump({"session": session, "kind": kind, "project": project, "steps": steps}, open(os.path.join(directory, f"phase2{suffix}.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
collected = subprocess.run(["python3", os.path.join(ctl.study, "harness", "collect-trace.py"), session], capture_output=True, text=True)
print(collected.stdout[-600:], collected.stderr[-300:])
ctl.a(session, "stop", check=False)
print(session, "phase2 complete", stamp(), flush=True)
