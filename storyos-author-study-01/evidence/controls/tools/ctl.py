#!/usr/bin/env python3
"""Helper commands of the control experiments. Each command drives one browser session through harness/a.mjs.

  ctl.py new <session> <user> <title>          start the daemon and create one project
  ctl.py draft <session> <file> [skip_chars]   type a draft, one paragraph at a time
  ctl.py say <session> <text>                  send one assistant message and wait for the end of the Run
  ctl.py chat <session>                        print the text of the assistant panel
  ctl.py chapter <session>                     print the text of the editor
"""
import json, os, subprocess, sys, time

study = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
a_mjs = os.path.join(study, "harness", "a.mjs")


def a(session, *args, stdin=None, check=True):
    result = subprocess.run(["node", a_mjs, session, *args], input=stdin, capture_output=True, text=True)
    first = result.stdout.split("\n", 1)[0]
    try:
        head = json.loads(first)
    except Exception:
        head = {"raw": first}
    if check and result.returncode != 0:
        print("FAILED", session, args[:4], first[:300], file=sys.stderr)
    return head, result.stdout


def ev(session, script):
    head, _ = a(session, "eval", "--script", script)
    return head.get("value")


def new(session, user, title):
    print(a(session, "start", str(user), "engineer")[1].strip())
    a(session, "home")
    a(session, "fill", "--role", "textbox", "--name", "项目标题", "--value", title, "--quiet")
    head, _ = a(session, "click", "--role", "button", "--name", "创建项目")
    print(head.get("url"))


def chapter(session):
    return ev(session, "Array.from(document.querySelectorAll('main p')).filter(p=>!p.closest('[aria-label=\"写作助手对话\"]')).map(p=>p.innerText).join('\\n')")


def draft(session, path, skip=0):
    text = open(path, encoding="utf8").read().rstrip("\n")[skip:]
    paragraphs = text.split("\n")
    if skip == 0:
        # The first empty paragraph of the editor.
        a(session, "eval", "--script", "document.querySelectorAll('main p')[0].click()")
        a(session, "click", "--role", "paragraph", "--nth", "0", "--quiet")
    for index, paragraph in enumerate(paragraphs):
        if index > 0:
            a(session, "press", "--key", "Enter", "--quiet")
        # One paragraph in pieces of 40 characters, so that the save queue stays below its bound.
        for start in range(0, len(paragraph), 40):
            a(session, "type", "--value", paragraph[start:start + 40], "--delay", "25", "--quiet")
            time.sleep(0.6)
        time.sleep(1.0)
    time.sleep(3)


BUSY = "!!Array.from(document.querySelectorAll('button')).find(b=>(b.innerText||b.getAttribute('aria-label')||'').includes('停止'))"
BOX = "document.querySelector('[aria-label=\"写作助手对话\"] [role=textbox], [aria-label=\"写作助手对话\"] textarea')"


def box_text(session):
    return ev(session, f"(()=>{{const b={BOX}; return b ? (b.value ?? b.innerText ?? '') : null}})()") or ""


def run_posts(session):
    """The POST requests that create an AgentRun, from the request log of the daemon: (time, status)."""
    out = []
    path = os.path.join(study, "sessions", session, "net.jsonl")
    for line in open(path, encoding="utf8"):
        record = json.loads(line)
        if record.get("method") == "POST" and record.get("path", "").endswith("/agent-runs"):
            out.append((record["ts"], record.get("status")))
    return out


def say(session, text, timeout=480, attempts=3):
    """Sends one message and waits for the end of the Run. The send is accepted only when the request log has a
    new POST of an AgentRun with status 202. After a refusal (422) or no request at all, the helper records the
    notice of the panel, reloads the page, and sends one more time. Returns a record of the send."""
    record = {"session": session, "refusals": []}
    for attempt in range(attempts):
        before = len(run_posts(session))
        a(session, "click", "--role", "textbox", "--name", "给写作助手的消息", "--quiet")
        if box_text(session).strip():
            a(session, "press", "--key", "Control+a", "--quiet")
            a(session, "press", "--key", "Delete", "--quiet")
        a(session, "type", "--value", text, "--delay", "10", "--quiet")
        sent = time.time()
        a(session, "press", "--key", "Enter", "--quiet", "-m", "send: " + text[:60])
        status = None
        for _ in range(14):
            time.sleep(1.5)
            posts = run_posts(session)
            if len(posts) > before:
                status = posts[-1][1]
                break
        if status == 202:
            break
        record["refusals"].append({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "status": status,
                                   "panel": (chat(session) or "")[-200:]})
        a(session, "shot", "--name", "send-not-accepted")
        a(session, "reload", "--quiet")
        time.sleep(10 + 5 * attempt)
    else:
        record["blocked"] = True
        print(json.dumps(record, ensure_ascii=False))
        return record
    deadline = time.time() + timeout
    quiet = 0
    time.sleep(4)
    while time.time() < deadline and quiet < 2:
        time.sleep(4)
        quiet = 0 if ev(session, BUSY) else quiet + 1
    a(session, "idle", "--quiet_ms", "4000", "--timeout", "60000", "--quiet")
    record.update({"sent_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(sent)),
                   "done_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "seconds": round(time.time() - sent),
                   "timed_out": time.time() >= deadline})
    print(json.dumps(record, ensure_ascii=False))
    return record


def candidates(session):
    """The text of each pending candidate of the editor, as the author sees it."""
    return ev(session, "Array.from(document.querySelectorAll('[role=group]')).filter(g=>(g.getAttribute('aria-label')||'').startsWith('候选文字')).map(g=>g.innerText.replace(/\\n接受\\n拒绝$/, '')).join('\\n=====\\n')") or ""


def reject_all(session):
    """Rejects each pending candidate. Returns the count."""
    count = 0
    for _ in range(12):
        has = ev(session, "Array.from(document.querySelectorAll('[role=group]')).filter(g=>(g.getAttribute('aria-label')||'').startsWith('候选文字')).length")
        if not has:
            break
        a(session, "click", "--role", "button", "--name", "拒绝", "--exact", "--quiet", "-m", "reject a candidate")
        count += 1
        time.sleep(1.5)
    return count


def chat(session):
    return ev(session, "document.querySelector('[aria-label=\"写作助手对话\"]').innerText")


if __name__ == "__main__":
    command, session, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
    if command == "new":
        new(session, rest[0], rest[1])
    elif command == "draft":
        draft(session, rest[0], int(rest[1]) if len(rest) > 1 else 0)
    elif command == "say":
        say(session, rest[0])
    elif command == "chat":
        print(chat(session))
    elif command == "chapter":
        print(chapter(session))
