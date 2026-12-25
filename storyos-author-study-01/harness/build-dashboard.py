#!/usr/bin/env python3
"""Builds dashboard/index.html of author study 01 from the raw records.

  python3 harness/build-dashboard.py                 writes dashboard/index.html
  python3 harness/build-dashboard.py --study <dir>   reads a different study folder (for a test)
  python3 harness/build-dashboard.py --out <file>    writes to a different file

Each number on the page comes from the object STUDY_DATA that this script computes. The counting rules are the rules
of harness/metrics.py: this script imports that module and does not count a second way. Where metrics.py gives no
number (task time windows per step, waiting time of each assistant request), this script adds the calculation and
the page says so. A missing file or a missing field gives an empty state on the page, not an error.

The page is one file. It opens from file:// and loads no external resource. An evidence link is a relative path.
"""
import collections
import datetime
import glob
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import metrics  # noqa: E402

try:  # The full targets of the task book are in verify.py. They are read, not typed again.
    import verify  # noqa: E402
    FULL = dict(verify.FULL)
except Exception:  # pragma: no cover - verify.py is not there or does not load
    FULL = {}

BEIJING = datetime.timezone(datetime.timedelta(hours=8))
# Before this time the stack had one background process for the assistant, and requests of different authors waited
# in a queue (PROTOCOL.md section 9). The protocol file can replace this value.
QUEUE_CUTOFF_DEFAULT = "2026-12-25T21:33:00+08:00"
IMAGE_EXT = (".png", ".jpg", ".jpeg", ".webp", ".gif")
TOP_DIRS = ("sessions", "evidence", "regression", "metrics", "fixtures", "personas", "protocol", "scenarios",
            "handoff", "harness", "dashboard", "logs", "findings")

GROUPS = {
    "A": "首次使用", "B": "连续写作", "C": "与助手共创", "D": "可靠性", "E": "多日接续",
}
OUTCOMES = {
    "success": {"name": "成功", "icon": "check", "desc": "作者没有得到任何提示，自己达到了任务写明的完成标准。"},
    "rescued": {"name": "救援后成功", "icon": "ring", "desc": "先失败，协调者给了一句提示之后才做成；不算自主成功。"},
    "partial": {"name": "部分", "icon": "half", "desc": "完成标准只达到一部分。"},
    "abandoned": {"name": "放弃", "icon": "slash", "desc": "达到这位作者画像里的放弃条件，主动停下。"},
    "failed": {"name": "失败", "icon": "x", "desc": "连续尝试仍没有达到完成标准。"},
    "running": {"name": "进行中", "icon": "dot", "desc": "作者还在做，结果尚未交回，不计入任何统计。"},
    "none": {"name": "没有结果", "icon": "dash", "desc": "没有做这一步，或还没有开始。"},
}
OUTCOME_ORDER = ["success", "rescued", "partial", "abandoned", "failed"]
VERDICTS = {
    "confirmed": {"name": "复核属实", "tone": "success", "icon": "check",
                  "desc": "独立复核者对照浏览器记录和截图，认为作者自述的结果成立。"},
    "unsupported": {"name": "证据不足", "tone": "partial", "icon": "warn",
                    "desc": "原始记录不足以支持作者自述的结果。"},
    "contradicted": {"name": "与记录矛盾", "tone": "failed", "icon": "x",
                     "desc": "原始记录与作者自述的结果相反。"},
    "not_attempted": {"name": "未执行", "tone": "none", "icon": "dash", "desc": "记录显示这一步没有真正做。"},
    "none": {"name": "尚未复核", "tone": "none", "icon": "dash", "desc": "独立复核还没有覆盖这一步。"},
}
CATEGORIES = collections.OrderedDict([
    ("BUG", ("功能缺陷", "现有功能与其自身设计或文档不符")),
    ("DATA", ("稿件数据", "正文或结构数据丢失、被错误覆盖、串写")),
    ("UX", ("操作成本", "流程能走通但操作成本高或容易出错")),
    ("DISCOVERABILITY", ("找不到入口", "功能存在但作者找不到入口")),
    ("MENTAL-MODEL", ("理解偏差", "产品的概念与作者的理解不一致")),
    ("PERFORMANCE", ("等待时间", "等待时间影响创作")),
    ("AI-QUALITY", ("助手回复质量", "模型回复本身的质量问题")),
    ("MEMORY", ("记忆", "跨对话、跨会话记住或记错了什么")),
    ("CAPABILITY-GAP", ("尚无此功能", "需求合理但产品尚未实现")),
    ("RESEARCH-HYPOTHESIS", ("待真人验证", "需要真人验证的假设")),
    ("TEST-LIMITATION", ("测试限制", "测试方法或环境造成的限制，不是产品问题")),
])
SEVERITIES = collections.OrderedDict([
    ("P0", "已确认保存的劳动成果丢失或严重串写"),
    ("P1", "核心流程阻塞或控制权严重受损"),
    ("P2", "可绕过但明显损害效率或信任"),
    ("P3", "局部摩擦"),
])
REPRO = collections.OrderedDict([
    ("reproduced", "已复现"), ("partial", "部分复现"), ("partially_reproduced", "部分复现"),
    ("not_reproduced", "未能复现"), ("blocked", "复现受阻"), ("not_attempted", "尚未尝试复现"),
])
MODES = {"strict_blind": "严格盲测（没有任何提示）", "guided": "受提示探索", "scripted_control": "脚本回放"}
CHECK_NAMES = {
    "instances_total": "作者实例总数", "personas": "画像覆盖", "valid_tasks": "有效任务数",
    "real_multi_turn_experiments": "真实模型多轮实验", "collaboration_scenarios_covered": "共创情境覆盖",
    "distinct_sequences": "去重操作序列", "p0_p1_independent_reproduction": "P0/P1 的独立复现",
    "no_duplicate_ids": "编号没有重复", "evidence_readable": "证据文件都能打开", "finding_fields": "发现的字段齐全",
    "report_numbers_consistent": "报告里的数字与重算一致", "regression_selfcheck": "回归自检",
    "dashboard_opens": "本页面可离线打开", "deliverables_present": "交付物齐全",
}
CMD_NAMES = {"click": "点击", "type": "输入", "press": "按键", "fill": "填写", "hover": "悬停", "reload": "刷新页面",
             "reopen": "关闭后重开", "home": "回到首页", "shot": "截图", "snap": "查看页面", "read": "读取文字",
             "mark": "任务标记", "idle": "等待", "wait": "等待", "paste": "粘贴", "eval": "脚本操作", "stop": "停止",
             "url": "查看地址", "newtab": "新标签页", "waitfor": "等待"}
LATENCY_KINDS = {"input_echo": "打字后文字出现", "save_confirm": "保存得到确认", "page_open": "打开页面",
                 "project_create_and_open": "新建作品并打开", "paste_echo": "粘贴后文字出现", "undo": "撤销后正文更新",
                 "switch_chapter": "切换章节", "ai_first_feedback": "助手：出现第一个反馈", "ai_first_work": "助手：开始处理",
                 "ai_first_candidate": "助手：出现第一段候选文字", "ai_done": "助手：回复完成"}
SEQ_INVARIANTS = {"silent_overwrite": "屏幕上的正文与预期不一致", "cross_chapter_write": "文字写进了别的章节",
                  "false_saved_indication": "显示已保存，实际没有保存", "save_stuck": "保存一直没有完成",
                  "two_tab_loss": "两个标签页编辑后丢字", "two_tab_silent_loss": "两个标签页编辑后丢字且没有提示",
                  "undo_semantics": "撤销的结果不对", "wrong_chapter_shown": "显示了别的章节",
                  "chapter_switch": "切换章节出错", "chapter_title": "章名不对", "chapter_missing_in_tree": "目录里少了一章",
                  "deleted_chapter_in_tree": "删掉的章还在目录里", "chapter_unreadable": "章节读不出来",
                  "editor_missing": "正文编辑区没有出现", "new_chapter": "新建章节出错", "delete_chapter": "删除章节出错",
                  "rename": "改名出错", "candidate_in_wrong_chapter": "候选文字出现在别的章节",
                  "candidate_input_rule": "有候选文字时的输入规则不对", "reject_no_effect": "拒绝候选没有生效",
                  "reject_undo_no_card": "拒绝后撤销，候选没有回来"}
SEQ_PROFILES = {"basic": "基本编辑", "input": "输入法与标点", "structure": "章节结构", "undo": "撤销与重做",
                "lifecycle": "刷新与重开", "ai": "助手协作", "fault": "网络故障"}
SEQ_RESULTS = collections.OrderedDict([
    ("pass", {"name": "通过", "tone": "success", "icon": "check"}),
    ("fail", {"name": "不通过", "tone": "failed", "icon": "x"}),
    ("blocked", {"name": "受阻", "tone": "abandoned", "icon": "slash"}),
    ("timeout", {"name": "超时", "tone": "partial", "icon": "half"}),
])
SEQ_FAULTS = {"none": "无", "delay": "保存变慢", "abort": "连接中断", "status503": "服务暂不可用", "drop": "回复丢失"}
SEQ_LINKS = {"none": "不调用助手", "real_model": "真实模型"}
CONTROL_KINDS = {"mem": "记忆", "memory": "记忆", "br": "分支", "branch": "分支", "sp": "悬念", "spoiler": "悬念"}


# ---------- small helpers ----------

def study():
    return metrics.STUDY


def path_of(*parts):
    return os.path.join(study(), *parts)


def as_list(value):
    if value is None:
        return []
    return value if isinstance(value, list) else [value]


def parse_ts(text):
    """An ISO time as milliseconds since the epoch, or None."""
    if not isinstance(text, str) or not text:
        return None
    try:
        moment = datetime.datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None
    if moment.tzinfo is None:
        moment = moment.replace(tzinfo=datetime.timezone.utc)
    return int(moment.timestamp() * 1000)


def iso(ms):
    if ms is None:
        return None
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).isoformat().replace("+00:00", "Z")


def uuid7_ms(text):
    """The creation time that a version 7 UUID carries, or None."""
    if not isinstance(text, str):
        return None
    digits = text.replace("-", "")
    if len(digits) != 32 or digits[12] != "7":
        return None
    try:
        return int(digits[:12], 16)
    except ValueError:
        return None


def natural_key(text):
    return [int(part) if part.isdigit() else part for part in re.split(r"(\d+)", str(text))]


def short_title(intent):
    """A short name of a step, taken from the words of its author intent."""
    intent = (intent or "").strip()
    match = re.match(r"^【([^】]+)】", intent)
    if match:
        return match.group(1)
    head = re.split(r"[：:。，,（(；;]", intent, maxsplit=1)[0].strip()
    return head if len(head) <= 16 else head[:15] + "…"


_EVENTS = {}


def events_of(session):
    if session not in _EVENTS:
        _EVENTS[session] = metrics.load_lines(path_of("sessions", session, "events.jsonl"))
    return _EVENTS[session]


def evidence_item(raw, session=None):
    """One evidence reference as a relative link with a readable label."""
    if not isinstance(raw, str) or not raw.strip():
        return None
    raw = raw.strip()
    path, _, fragment = raw.partition("#")
    path = path.lstrip("./")
    top = path.split("/", 1)[0]
    full = path if (top in TOP_DIRS or not session) else "/".join(["sessions", session, path])
    parts = full.split("/")
    owner = parts[1] if parts[0] == "sessions" and len(parts) > 2 else None
    base = parts[-1]
    stem = os.path.splitext(base)[0]
    is_image = base.lower().endswith(IMAGE_EXT)
    label = base
    if "shots" in parts[:-1] or is_image:
        label = "截图 " + stem
    elif base == "events.jsonl":
        label = "操作记录"
        match = re.search(r"seq=(\d+)", fragment)
        if match and owner:
            number = int(match.group(1))
            label += f" 第 {number} 步"
            for event in events_of(owner):
                if event.get("seq") == number:
                    note = event.get("note") or CMD_NAMES.get(event.get("cmd"), "")
                    if note:
                        label += "：" + (note if len(note) <= 40 else note[:39] + "…")
                    break
    elif base == "net.jsonl":
        label = "请求记录"
        match = re.search(r"ts=([0-9T:.\-Z+]+)", fragment)
        moment = parse_ts(match.group(1)) if match else None
        if moment:
            label += " " + datetime.datetime.fromtimestamp(moment / 1000, BEIJING).strftime("%H:%M:%S")
        elif fragment:
            label += "（" + fragment.replace("path=", "") + "）"
    elif base == "trace.jsonl":
        label = "助手请求的服务端记录"
    elif "drafts" in parts[:-1]:
        label = "作者自留草稿 " + base
    elif "quotes" in parts[:-1]:
        label = "助手回复原文 " + base
    elif base == "last-snapshot.txt":
        label = "页面文字快照"
    elif base == "result.json":
        label = "作者自述记录"
    elif base == "review.json":
        label = "复核记录"
    href = "../" + urllib.parse.quote(full, safe="/-_.~")
    if fragment:
        href += "#" + urllib.parse.quote(fragment, safe="=&:.,-_~+")
    return {"p": full + ("#" + fragment if fragment else ""), "h": href, "l": label, "s": owner,
            "x": os.path.exists(path_of(*full.split("/"))), "i": is_image}


def evidence_list(raw, session=None):
    seen = set()
    out = []
    for value in as_list(raw):
        item = evidence_item(value, session)
        if item and item["p"] not in seen:
            seen.add(item["p"])
            out.append(item)
    return out


# ---------- sessions ----------

RUN_PATH = re.compile(r"^/api/v1/projects/[0-9a-f-]{36}/agent-runs(?:/([0-9a-f-]{36})(/watch|/cancel)?)?/?$")


def assistant_requests(session, net, trace, cutoff_ms):
    """Each assistant request of one session: when the author sent it, how long the page waited, what the server says.

    The waiting time is the time that the page held its watch request open (net.jsonl). The share of the queue is the
    difference between the creation time in the request ID and the creation time in the ID of its first model call.
    """
    runs = collections.OrderedDict()
    rejected = []
    for record in net:
        if not record.get("method"):
            continue
        match = RUN_PATH.match(record.get("path") or "")
        if not match:
            continue
        end = parse_ts(record.get("ts"))
        spent = record.get("ms") if isinstance(record.get("ms"), (int, float)) else 0
        run_id, suffix = match.group(1), match.group(2)
        if run_id is None:
            if record.get("method") == "POST" and isinstance(record.get("status"), int) and record["status"] >= 400:
                rejected.append({"at": iso(end), "status": record["status"]})
            continue
        entry = runs.setdefault(run_id, {"watches": [], "cancelled": False})
        if suffix == "/watch" and end is not None:
            entry["watches"].append((end - spent, end))
        elif suffix == "/cancel":
            entry["cancelled"] = True
    traced = {}
    for entry in trace:
        if entry.get("run_id"):
            traced[entry["run_id"]] = entry
            runs.setdefault(entry["run_id"], {"watches": [], "cancelled": False})
    out = []
    for run_id, entry in runs.items():
        info = traced.get(run_id)
        if not entry["watches"] and not info:
            continue  # The page only read an old request again. It is not a new request.
        created = uuid7_ms(run_id)
        sent = done = None
        if entry["watches"]:
            watches = sorted(entry["watches"])
            sent, done = watches[0]
            for start, end in watches[1:]:
                if start - done <= 10000:  # the page opened its watch again while the request still ran
                    done = max(done, end)
            if created is not None and abs(created - sent) < 5000:
                sent = min(sent, created)
        elif created is not None:
            sent = created
        row = {"session": session, "run": run_id[:13], "sent_at": iso(sent),
               "wait_ms": (done - sent) if (sent is not None and done is not None) else None,
               "cancelled": entry["cancelled"], "before_cutoff": bool(sent is not None and sent < cutoff_ms),
               "state": None, "outcome": None, "attempts": None, "in_tokens": None, "out_tokens": None,
               "reported": None, "queue_ms": None, "model_ms": None, "traced": bool(info)}
        if info:
            summary = info.get("summary") or {}
            steps = info.get("steps") or {}
            attempts = steps.get("attempts") or []
            usage = [u for u in (info.get("usage") or []) if isinstance(u, dict)]
            row["state"] = summary.get("state")
            row["outcome"] = summary.get("task_outcome")
            row["attempts"] = info.get("model_attempts", len(attempts))
            row["reported"] = any(u.get("kind") == "reported" for u in usage)
            if usage:
                row["in_tokens"] = sum(u.get("input_tokens") or 0 for u in usage)
                row["out_tokens"] = sum(u.get("output_tokens") or 0 for u in usage)
            first = uuid7_ms(attempts[0].get("attempt_id")) if attempts else None
            if first is not None and created is not None and 0 <= first - created <= 3600 * 1000:
                row["queue_ms"] = first - created
                if done is not None and done >= first:
                    row["model_ms"] = done - first
        out.append(row)
    return out, rejected


def instance_record(iid, planned, persona_names, measured, cutoff_ms):
    """All that the page shows of one author instance."""
    directory = path_of("sessions", iid)
    meta = metrics.load_json(os.path.join(directory, "metadata.json"), {}) or {}
    plan = planned or {}
    result = metrics.load_json(os.path.join(directory, "result.json"), {}) or {}
    if not isinstance(result, dict):
        result = {}
    review = metrics.load_json(os.path.join(directory, "review.json"), {}) or {}
    if not isinstance(review, dict):
        review = {}
    events = events_of(iid) if os.path.isdir(directory) else []
    net = metrics.load_lines(os.path.join(directory, "net.jsonl"))
    trace = metrics.load_lines(os.path.join(directory, "trace.jsonl"))
    windows = metrics.task_windows(events)
    group = meta.get("group") or plan.get("group") or iid[:1]
    persona = meta.get("persona") or plan.get("persona")
    defined = [t for t in (meta.get("tasks") or plan.get("tasks") or []) if isinstance(t, dict)]
    told = {str(t.get("id")): t for t in as_list(result.get("tasks")) if isinstance(t, dict)}
    judged = {str(t.get("id")): t for t in as_list(review.get("tasks")) if isinstance(t, dict)}
    counted = {str(t.get("id")): t for t in (measured or {}).get("tasks", [])}

    # The screenshots that the author took inside each task window, in the order of the record.
    shots_by_task = collections.defaultdict(list)
    current = None
    for event in events:
        if event.get("cmd") == "mark":
            current = str(event.get("task")) if event.get("state") == "start" else None
        elif event.get("cmd") == "shot":
            shot = (event.get("result") or {}).get("screenshot")
            if shot:
                shots_by_task[current].append(shot)

    requests, rejected = assistant_requests(iid, net, trace, cutoff_ms)
    tasks = []
    order = [str(t.get("id")) for t in defined] + [tid for tid in told if tid not in {str(t.get("id")) for t in defined}]
    intents = {str(t.get("id")): t for t in defined}
    for tid in order:
        spec = intents.get(tid, {})
        said = told.get(tid, {})
        window = windows.get(tid, {})
        count = counted.get(tid, {})
        raw = said.get("outcome")
        shown = None
        if raw in metrics.ATTEMPTED:
            shown = "rescued" if (raw == "rescued" or (raw == "success" and said.get("rescued"))) else raw
        start, end = parse_ts(window.get("start")), parse_ts(window.get("end"))
        mine = [i for i, r in enumerate(requests)
                if start is not None and parse_ts(r["sent_at"]) is not None
                and start <= parse_ts(r["sent_at"]) <= (end if end is not None else float("inf"))]
        for index in mine:
            requests[index]["task"] = tid
        verdict = judged.get(tid, {})
        evidence = evidence_list(said.get("evidence"), iid)
        listed = {e["p"] for e in evidence}
        extra = [e for e in evidence_list(shots_by_task.get(tid), None) if e["p"] not in listed]
        tasks.append({
            "id": tid, "intent": spec.get("intent"), "completion": spec.get("completion"),
            "short": short_title(spec.get("intent")) if spec.get("intent") else tid,
            "defined": tid in intents, "outcome": shown, "raw_outcome": raw,
            "valid": bool(count.get("valid")), "actions": window.get("actions", 0), "errors": window.get("errors", 0),
            "reported_actions": said.get("actions"), "misoperations": said.get("misoperations") or 0,
            "start": window.get("start"), "end": window.get("end"),
            "duration_ms": (end - start) if (start is not None and end is not None) else None,
            "mark": window.get("state"), "what": said.get("what_i_did"), "feedback": said.get("visible_feedback"),
            "stop": said.get("stop_reason"), "notes": said.get("notes"),
            "evidence": evidence, "shots": extra,
            "verdict": verdict.get("verdict"), "verdict_note": verdict.get("note"),
            "requests": len(mine),
            "wait_ms": sum(requests[i]["wait_ms"] or 0 for i in mine) if mine else 0,
        })

    def notes(key):
        out = []
        for item in as_list(result.get(key)):
            if isinstance(item, dict):
                text = item.get("what") or item.get("expected") or item.get("text") or item.get("note")
                row = {"what": text, "where": item.get("where"), "evidence": evidence_list(item.get("evidence"), iid)}
                for name in ("expected", "actual", "got"):
                    if item.get(name) and item.get(name) != text:
                        row[name] = item.get(name)
                out.append(row)
            elif isinstance(item, str):
                out.append({"what": item, "where": None, "evidence": []})
        return out

    times = [parse_ts(e.get("ts")) for e in events if parse_ts(e.get("ts")) is not None]
    has_result = bool(result)
    status = "done" if has_result else ("running" if events else "planned")
    shots = sorted(glob.glob(os.path.join(directory, "shots", "*")))
    return {
        "id": iid, "group": group, "persona": persona,
        "persona_name": meta.get("persona_name") or persona_names.get(persona),
        "status": status, "mode": meta.get("mode"), "goal": meta.get("goal") or plan.get("goal"),
        "seed": plan.get("seed"), "material": meta.get("material") or plan.get("material"),
        "preload": meta.get("preload") or plan.get("preload"),
        "abandon": meta.get("abandon_condition"), "sha": meta.get("sha"), "planned": bool(planned),
        "started_at": iso(min(times)) if times else None, "ended_at": iso(max(times)) if times else None,
        "actions": (measured or {}).get("actions", 0), "events": len(events),
        "page_requests": (measured or {}).get("requests", 0),
        "real_model_runs": (measured or {}).get("real_model_runs", 0),
        "first_prose_actions": result.get("first_prose_actions"),
        "first_help_request_actions": result.get("first_help_request_actions"),
        "tasks": tasks, "requests": requests, "rejected_sends": rejected,
        "frictions": notes("frictions"), "mismatches": notes("mismatches"),
        "worked_well": [w for w in as_list(result.get("worked_well")) if isinstance(w, str)],
        "edit_decisions": [w for w in as_list(result.get("edit_decisions")) if isinstance(w, str)],
        "reviewed": bool(review), "review_worked_well": [w for w in as_list(review.get("worked_well")) if isinstance(w, str)],
        "shot_count": len(shots),
        "candidates": [candidate_record(c, iid, group, persona) for c in as_list(review.get("candidate_findings"))
                       if isinstance(c, dict)],
    }


def candidate_record(item, session, group, persona):
    return {"session": session, "group": group, "persona": persona, "title": item.get("title"),
            "category": item.get("category"), "severity": item.get("severity_guess") or item.get("severity"),
            "what": item.get("what_happened"), "expected": item.get("expected"),
            "risk": item.get("test_artifact_risk"), "evidence": evidence_list(item.get("evidence"), session)}


def journeys_of(instances):
    """The instances of one group that share steps form one journey.

    Two instances share a step when the step has the same ID and the same author intent. A journey is a connected
    set of such instances, so an extra step of one author (T3b) stays in the journey of its group.
    """
    out = []
    by_group = collections.defaultdict(list)
    for inst in instances:
        by_group[inst["group"]].append(inst)
    for group in sorted(by_group):
        members = by_group[group]
        parent = {inst["id"]: inst["id"] for inst in members}

        def find(x):
            while parent[x] != x:
                parent[x] = parent[parent[x]]
                x = parent[x]
            return x

        owner = {}
        for inst in members:
            for task in inst["tasks"]:
                key = (task["id"], task.get("intent"))
                if key in owner:
                    parent[find(inst["id"])] = find(owner[key])
                else:
                    owner[key] = inst["id"]
        sets = collections.OrderedDict()
        for inst in members:
            sets.setdefault(find(inst["id"]), []).append(inst)
        shared = [m for m in sets.values() if len(m) > 1]
        alone = [m[0] for m in sets.values() if len(m) == 1]
        number = 0
        for group_members in shared:
            number += 1
            steps = collections.OrderedDict()
            for inst in group_members:
                for task in inst["tasks"]:
                    steps.setdefault(task["id"], {"id": task["id"], "intent": task.get("intent"),
                                                  "completion": task.get("completion"), "short": task.get("short")})
            ordered = sorted(steps.values(), key=lambda s: natural_key(s["id"]))
            out.append({"key": f"{group}-{number}", "group": group, "shared": True,
                        "instances": [inst["id"] for inst in group_members], "steps": ordered})
        if alone:
            width = max((len(inst["tasks"]) for inst in alone), default=0)
            out.append({"key": f"{group}-solo", "group": group, "shared": False,
                        "instances": [inst["id"] for inst in alone], "width": width, "steps": []})
    return out


# ---------- the other sources ----------

def queue_cutoff():
    text = ""
    try:
        text = open(path_of("protocol", "PROTOCOL.md"), encoding="utf-8").read()
    except OSError:
        pass
    match = re.search(r"(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})：Worker 从 1 个加到", text)
    stamp = f"{match.group(1)}T{match.group(2)}:00+08:00" if match else QUEUE_CUTOFF_DEFAULT
    return stamp, parse_ts(stamp)


def baseline_sha(instances, summary):
    counts = collections.Counter(inst["sha"] for inst in instances if inst.get("sha"))
    if counts:
        return counts.most_common(1)[0][0], "各实例的 metadata.json"
    try:
        text = open(path_of("BASELINE.md"), encoding="utf-8").read()
        match = re.search(r"\b([0-9a-f]{40})\b", text)
        if match:
            return match.group(1), "BASELINE.md"
    except OSError:
        pass
    return summary.get("sha"), "metrics.py"


def verification(summary):
    path = path_of("verification.json")
    data = metrics.load_json(path)
    if not isinstance(data, dict):
        return {"state": None, "checks": [], "shortfall": [], "checked_at": None, "stale": False, "minimum": None}
    checks = [{"check": c.get("check"), "label": check_label(c.get("check")), "pass": bool(c.get("pass")),
               "detail": c.get("detail")} for c in as_list(data.get("checks")) if isinstance(c, dict)]
    measured = data.get("measured") or {}
    pairs = [((measured.get("instances") or {}).get("total"), summary["instances"]["total"]),
             ((measured.get("tasks") or {}).get("valid"), summary["tasks"]["valid"]),
             ((measured.get("sequences") or {}).get("distinct_signatures"), summary["sequences"]["distinct_signatures"]),
             ((measured.get("findings") or {}).get("total"), summary["findings"]["total"]),
             ((measured.get("real_model") or {}).get("count"), summary["real_model"]["count"])]
    stale = any(old is not None and old != new for old, new in pairs)
    try:
        checked = iso(int(os.path.getmtime(path) * 1000))
    except OSError:
        checked = None
    return {"state": data.get("status"), "checks": checks, "shortfall": [c for c in checks if not c["pass"]],
            "checked_at": checked, "stale": stale, "minimum": data.get("minimum_valid_study_reached")}


def check_label(name):
    name = name or ""
    match = re.fullmatch(r"group_([A-E])_instances", name)
    if match:
        return f"{match.group(1)} 组（{GROUPS.get(match.group(1), '')}）实例数"
    return CHECK_NAMES.get(name, name)


def findings_data(instances):
    raw = metrics.load_json(path_of("findings.json"))
    present = isinstance(raw, dict) and isinstance(raw.get("findings"), list)
    group_of = {inst["id"]: inst["group"] for inst in instances}
    persona_of = {inst["id"]: inst["persona"] for inst in instances}
    out = []
    for item in (raw.get("findings") if present else []):
        if not isinstance(item, dict):
            continue
        affected = item.get("affected") if isinstance(item.get("affected"), dict) else {}
        sessions = [s for s in as_list(item.get("sessions")) if isinstance(s, str)]
        groups = [g for g in as_list(affected.get("groups")) if isinstance(g, str)]
        personas = [p for p in as_list(affected.get("personas")) if isinstance(p, str)]
        derived = False
        if not groups:
            groups = sorted({group_of[s] for s in sessions if s in group_of})
            derived = bool(groups)
        if not personas:
            personas = sorted({persona_of[s] for s in sessions if persona_of.get(s)})
        reproduction = item.get("reproduction") if isinstance(item.get("reproduction"), dict) else {}
        attempts = []
        for attempt in as_list(reproduction.get("attempts")):
            if isinstance(attempt, dict):
                attempts.append({"by": attempt.get("by"), "session": attempt.get("session"),
                                 "result": attempt.get("result"), "note": attempt.get("note"),
                                 "evidence": evidence_list(attempt.get("evidence"), None)})
        cause = item.get("possible_cause")
        if isinstance(cause, str):
            cause = {"text": cause, "verified": None}
        elif not isinstance(cause, dict):
            cause = None
        occurrences = item.get("occurrences") if isinstance(item.get("occurrences"), dict) else {}
        brief = item.get("brief") if isinstance(item.get("brief"), dict) else {}
        short = lambda key, fallback: brief.get(key) or fallback
        full_record = item.get("full_record") if isinstance(item.get("full_record"), str) else None
        out.append({
            "summary": brief.get("summary"), "who": short("who", affected.get("text")),
            "strength": brief.get("evidence_strength"), "caveats": short("caveats", item.get("limits")),
            "design": short("design", item.get("design_intent")), "decision": short("decision", item.get("author_decision")),
            "severity_note": item.get("severity_note"),
            "known": (lambda k: (k.get("label", "").replace("产品仓库里", "") + "。" + (k.get("plain") or k.get("note", ""))
                                 + (" 主要的记录：" + "、".join((f"ADR {int(r['number']):04d}" if str(r.get("kind", "")).lower() == "adr" else f"#{r['number']}") for r in k["refs"][:4]) + "。" if k.get("refs") else "")
                                 + " 文字检索，不是证明；逐条依据见完整记录。")
                      if isinstance(k, dict) and k.get("label") else None)(item.get("known")),
            "full_record": evidence_item(full_record, None) if full_record and os.path.exists(path_of(*full_record.split("/"))) else None,
            "id": item.get("id"), "title": item.get("title"), "category": item.get("category"),
            "severity": item.get("severity"), "confidence": item.get("confidence"),
            "groups": groups, "groups_derived": derived, "personas": personas, "goal": None,
            "preconditions": None if brief else item.get("preconditions"),
            "steps": [s for s in as_list(short("steps", item.get("steps"))) if s],
            "expected": short("expected", item.get("expected")), "actual": short("actual", item.get("actual")),
            "evidence": evidence_list(item.get("evidence"), None),
            "seen": occurrences.get("seen"), "attempts": occurrences.get("attempts"),
            "repro": reproduction.get("status") or "not_attempted", "repro_independent": reproduction.get("independent"),
            "repro_attempts": attempts, "workaround": short("workaround", item.get("workaround")),
            "cause": {"text": brief.get("cause"), "verified": None} if brief.get("cause") else cause,
            "acceptance": [s for s in as_list(short("acceptance", item.get("acceptance"))) if s],
            "regression": (item.get("regression") or "")[:200] if isinstance(item.get("regression"), str) else item.get("regression"),
            "regression_link": evidence_item(item.get("regression"), None) if isinstance(item.get("regression"), str) else None,
            "sessions": sessions, "rq": [q for q in as_list(item.get("research_question")) if q is not None],
        })
    questions = {}
    if present:
        named = raw.get("research_questions")
        if isinstance(named, dict):
            questions = {str(k): str(v) for k, v in named.items()}
        elif isinstance(named, list):
            for index, value in enumerate(named, start=1):
                if isinstance(value, dict):
                    questions[str(value.get("id", index))] = str(value.get("text") or value.get("title") or "")
                else:
                    questions[str(index)] = str(value)
    return present, out, questions


def sequences_data(summary):
    rows = []
    for path in sorted(glob.glob(path_of("regression", "sequences", "seq-*.json"))):
        data = metrics.load_json(path)
        if not isinstance(data, dict):
            continue
        start, end = parse_ts(data.get("started_at")), parse_ts(data.get("ended_at"))
        duration = data.get("duration_ms")
        if duration is None and isinstance(data.get("duration"), (int, float)):
            duration = data["duration"]
        if duration is None and start is not None and end is not None:
            duration = end - start
        ops = data.get("ops")
        fault = data.get("injected_fault")
        if isinstance(fault, dict):
            fault = fault.get("kind")
        failures = []
        for failure in as_list(data.get("failures")):
            if isinstance(failure, dict) and failure.get("invariant"):
                name = str(failure["invariant"])
                text = SEQ_INVARIANTS.get(name, name)
                if failure.get("chapter"):
                    text += "（" + str(failure["chapter"]) + "）"
                if failure.get("at_op") is not None:
                    text += f"，在第 {failure['at_op']} 个操作之后"
            else:
                text = failure if isinstance(failure, str) else json.dumps(failure, ensure_ascii=False)
            failures.append(text[:300])
        rel = os.path.relpath(path, study()).replace(os.sep, "/")
        rows.append({"id": data.get("id"), "signature": data.get("signature"), "result": data.get("result"),
                     "kind": data.get("kind") or data.get("profile"), "seed": data.get("seed"),
                     "link": data.get("link"), "fault": fault,
                     "ops": len(ops) if isinstance(ops, list) else ops, "duration_ms": duration,
                     "blocked": data.get("blocked_reason"), "failures": failures[:5],
                     "file": evidence_item(rel, None)})
    selfcheck = metrics.load_json(path_of("regression", "selfcheck.json"))
    check = None
    if isinstance(selfcheck, dict):
        cases = [c for c in as_list(selfcheck.get("cases")) if isinstance(c, dict)]
        check = {"cases": len(cases), "ok": sum(1 for c in cases if c.get("ok")),
                 "all": selfcheck.get("detected_all_planted_failures", selfcheck.get("all_ok")),
                 "note": selfcheck.get("note")}
    return {"rows": rows, "counts": summary["sequences"], "selfcheck": check}


def controls_data(summary):
    files = []
    for path in sorted(glob.glob(path_of("evidence", "controls", "*.json"))):
        rel = os.path.relpath(path, study()).replace(os.sep, "/")
        entry = {"name": os.path.splitext(os.path.basename(path))[0], "file": evidence_item(rel, None), "data": None}
        try:
            if os.path.getsize(path) <= 300 * 1024:
                entry["data"] = metrics.load_json(path)
        except OSError:
            pass
        files.append(entry)
    counted = set(summary["real_model"]["multi_turn_experiments"])
    sessions = []
    for directory in sorted(glob.glob(path_of("sessions", "CTL-*"))):
        if not os.path.isdir(directory):
            continue
        name = os.path.basename(directory)
        result = metrics.load_json(os.path.join(directory, "result.json"), {}) or {}
        trace = metrics.load_lines(os.path.join(directory, "trace.jsonl"))
        real = [t for t in trace if any((u or {}).get("kind") == "reported" for u in t.get("usage", []))]
        match = re.match(r"CTL-([A-Za-z]+)", name)
        kind = (result.get("experiment") if isinstance(result, dict) else None) or (match.group(1).lower() if match else "")
        notes = result.get("notes") if isinstance(result, dict) else None
        if not isinstance(result, dict):
            result = {}
        phases = [metrics.load_json(p) for p in sorted(glob.glob(os.path.join(directory, "phase*.json")))]
        phases = [p for p in phases if isinstance(p, dict)]
        arm = result.get("arm")
        repetition = result.get("repetition")
        for phase in phases:
            arm = phase.get("arm") if arm is None else arm
            repetition = phase.get("repetition") if repetition is None else repetition
        asked, _ = assistant_requests(name, metrics.load_lines(os.path.join(directory, "net.jsonl")), trace, 0)
        sessions.append({"id": name, "kind": CONTROL_KINDS.get(str(kind).lower(), str(kind)),
                         "arm": arm, "repetition": repetition, "phases": len(phases), "asked": len(asked),
                         "has_result": bool(result), "real_runs": len(real), "counted": name in counted,
                         "notes": notes if isinstance(notes, str) else None,
                         "stance": result.get("neutral_answer_stance")})
    return {"files": files, "sessions": sessions}


def latency_data(summary):
    rows = metrics.load_lines(path_of("metrics", "latency.jsonl"))
    kinds = []
    for kind, stats in (summary.get("latency") or {}).items():
        values = [r["ms"] for r in rows if r.get("kind") == kind and isinstance(r.get("ms"), (int, float))]
        kinds.append({"kind": kind, "name": LATENCY_KINDS.get(kind, kind), "n": stats.get("n"),
                      "median_ms": stats.get("median_ms"), "p90_ms": stats.get("p90_ms"),
                      "max_ms": max(values) if values else None})
    return {"kinds": kinds, "rows": len(rows)}


# ---------- assembly ----------

def build():
    summary = metrics.summary()
    brief = {k: v for k, v in summary.items() if k != "sessions"}
    measured = {r["session"]: r for r in summary.get("sessions", [])}
    personas = metrics.load_json(path_of("personas", "personas.json"), {}) or {}
    if not isinstance(personas, dict):
        personas = {}
    planned = metrics.load_json(path_of("personas", "instances.json"), {}) or {}
    if not isinstance(planned, dict):
        planned = {}
    names = {pid: (p.get("name") if isinstance(p, dict) else None) for pid, p in personas.items()}
    cutoff_text, cutoff_ms = queue_cutoff()
    ids = sorted(set(planned) | set(measured), key=natural_key)
    instances = [instance_record(iid, planned.get(iid), names, measured.get(iid), cutoff_ms) for iid in ids]
    sha, sha_source = baseline_sha(instances, summary)
    present, findings, questions = findings_data(instances)
    targets = {"instances": FULL.get("instances"), "personas": FULL.get("personas"), "valid_tasks": FULL.get("valid_tasks"),
               "real_multi_turn": FULL.get("real_multi_turn"), "sequences": FULL.get("sequences"),
               "by_group": FULL.get("by_group") or {}}
    high = summary["findings"]["p0_p1"]
    coverage = [
        {"key": "instances", "label": "完成的作者实例", "value": summary["instances"]["total"], "target": targets["instances"],
         "note": "交回结果的实例；一个实例是一位画像作者、一部独立作品"},
        {"key": "personas", "label": "覆盖的作者画像", "value": summary["instances"]["personas"], "target": targets["personas"],
         "note": "至少有一个完成实例的画像"},
        {"key": "valid_tasks", "label": "有效任务", "value": summary["tasks"]["valid"], "target": targets["valid_tasks"],
         "note": "有意图、有完成标准、有起止标记且其间至少两次真实操作"},
        {"key": "real_multi_turn", "label": "真实模型多轮实验", "value": summary["real_model"]["count"],
         "target": targets["real_multi_turn"], "note": "至少三次由服务端报告用量的助手请求"},
        {"key": "sequences", "label": "去重的操作序列", "value": summary["sequences"]["distinct_signatures"],
         "target": targets["sequences"], "note": "固定种子的编辑操作序列，按操作特征去重"},
        {"key": "p0p1", "label": "P0/P1 已做独立复现", "value": summary["findings"]["p0_p1_with_independent_reproduction_attempt"],
         "target": high, "note": "最严重两级的发现中，已由另一位复现者独立尝试的数量",
         "empty": "暂无 P0/P1 发现" if not high else None},
    ]
    counted_valid = sum(1 for inst in instances for task in inst["tasks"] if task["valid"])
    now = datetime.datetime.now(datetime.timezone.utc)
    categories = {code: {"name": name, "desc": desc} for code, (name, desc) in CATEGORIES.items()}
    data = {
        "generated_at": now.isoformat().replace("+00:00", "Z"), "sha": sha, "sha_source": sha_source,
        "status": verification(summary), "targets": targets, "coverage": coverage, "summary": brief,
        "consistent": counted_valid == summary["tasks"]["valid"],
        "groups": {g: {"name": GROUPS[g], "planned": sum(1 for i in instances if i["group"] == g and i["planned"])}
                   for g in GROUPS},
        "personas": {pid: p for pid, p in personas.items() if isinstance(p, dict)},
        "instances": instances, "journeys": journeys_of(instances),
        "findings_present": present, "findings": findings, "research_questions": questions,
        "queue_cutoff": iso(cutoff_ms), "queue_cutoff_source": cutoff_text,
        "latency": latency_data(summary), "sequences": sequences_data(summary), "controls": controls_data(summary),
        "labels": {"outcomes": OUTCOMES, "outcome_order": OUTCOME_ORDER, "verdicts": VERDICTS, "categories": categories,
                   "category_order": list(CATEGORIES), "severities": SEVERITIES, "repro": REPRO, "modes": MODES,
                   "seq_results": SEQ_RESULTS, "seq_profiles": SEQ_PROFILES, "seq_faults": SEQ_FAULTS,
                   "seq_links": SEQ_LINKS},
    }
    return data


def embed(data):
    """The data as a JavaScript literal that is safe inside a script element."""
    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    return (text.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026").replace("'", "\\u0027")
            .replace("\u2028", "\\u2028").replace("\u2029", "\\u2029"))


def main(argv):
    out = None
    args = list(argv)
    while args:
        flag = args.pop(0)
        if flag == "--study" and args:
            metrics.STUDY = os.path.abspath(args.pop(0))
        elif flag == "--out" and args:
            out = os.path.abspath(args.pop(0))
        else:
            print(__doc__)
            return 2
    out = out or path_of("dashboard", "index.html")
    data = build()
    html = TEMPLATE.replace("/*__STUDY_DATA__*/null", embed(data)).replace("/*__DARK__*/", DARK_VARS)
    external = re.findall(r"(?:src|href)=[\"'](https?:)?//", html)
    if external:
        print(f"build-dashboard: {len(external)} external references in the page", file=sys.stderr)
        return 1
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as file:
        file.write(html)
    done = [i for i in data["instances"] if i["status"] == "done"]
    print(json.dumps({"written": out, "bytes": len(html.encode("utf-8")), "instances_done": len(done),
                      "instances_listed": len(data["instances"]), "valid_tasks": data["summary"]["tasks"]["valid"],
                      "findings": len(data["findings"]), "findings_file": data["findings_present"],
                      "candidates": sum(len(i["candidates"]) for i in data["instances"]),
                      "assistant_requests": sum(len(i["requests"]) for i in data["instances"]),
                      "sequences": len(data["sequences"]["rows"]), "status": data["status"]["state"],
                      "consistent_with_metrics": data["consistent"]}, ensure_ascii=False))
    return 0


DARK_VARS = """
  color-scheme: dark;
  --page:#0b0b0b; --surface:#191919; --surface2:#222222; --ink:#efefef; --ink2:#9c9c9c; --grid:#303030; --axis:#474747;
  --border:rgba(255,255,255,.10); --s1:#338ced; --s1-track:#0e3d7e; --demph:#666666; --none:#474747;
  --sev0:#cce3fd; --sev1:#6aabf1; --sev2:#257de0; --sev3:#1757ac; --good-ink:#53c556;
  --h1:#0e3d7e; --h2:#1b64be; --h3:#338ced; --h4:#84b9f3; --h5:#cce3fd;
  --h1-ink:#ffffff; --h2-ink:#ffffff; --h3-ink:#0b0b0b; --h4-ink:#0b0b0b; --h5-ink:#0b0b0b;
  --sev0-ink:#0b0b0b; --sev1-ink:#0b0b0b; --sev2-ink:#ffffff; --sev3-ink:#ffffff;
"""

TEMPLATE = r"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>StoryOS 模拟作者研究 01 · 结果看板</title>
<style>
:root{
  color-scheme: light;
  --page:#f9f9f9; --surface:#ffffff; --surface2:#f4f4f4; --ink:#191919; --ink2:#666666; --grid:#e7e7e7; --axis:#c2c2c2;
  --border:rgba(11,11,11,.10); --s1:#257de0; --s1-track:#cce3fd; --demph:#9c9c9c; --none:#c2c2c2;
  --good:#0aac23; --warn:#fbb315; --serious:#f18a59; --crit:#dc3c3d; --good-ink:#006c10;
  --sev0:#0e3d7e; --sev1:#1b64be; --sev2:#338ced; --sev3:#84b9f3;
  --sev0-ink:#ffffff; --sev1-ink:#ffffff; --sev2-ink:#ffffff; --sev3-ink:#0b0b0b;
  --h1:#cce3fd; --h2:#84b9f3; --h3:#338ced; --h4:#1b64be; --h5:#0e3d7e;
  --h1-ink:#0b0b0b; --h2-ink:#0b0b0b; --h3-ink:#ffffff; --h4-ink:#ffffff; --h5-ink:#ffffff;
}
@media (prefers-color-scheme: dark){ :root:where(:not([data-theme="light"])){ /*__DARK__*/ } }
:root[data-theme="dark"]{ /*__DARK__*/ }
*{box-sizing:border-box}
html{scroll-behavior:smooth; scroll-padding-top:120px}
body{margin:0; background:var(--page); color:var(--ink); font:14px/1.55 system-ui,-apple-system,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC","Source Han Sans SC",sans-serif; -webkit-text-size-adjust:100%}
.wrap{max-width:1360px; margin:0 auto; padding:0 24px}
h1{font-size:22px; margin:0; font-weight:650; letter-spacing:.01em}
h2{font-size:18px; margin:0 0 4px; font-weight:650}
h3{font-size:15px; margin:0 0 6px; font-weight:650}
h4{font-size:13px; margin:14px 0 4px; font-weight:650}
p{margin:0 0 8px}
a{color:inherit}
button,select,input{font:inherit; color:inherit}
.lead{color:var(--ink2); max-width:78em; margin-bottom:14px}
.muted{color:var(--ink2)}
.small{font-size:12px}
.num{font-variant-numeric:tabular-nums}
code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:12px}
.sr{position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap}
section{padding:28px 0 8px; border-top:1px solid var(--grid)}
section:first-of-type{border-top:0}
.card{background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:16px 18px; margin-bottom:14px}
.empty{background:var(--surface); border:1px dashed var(--axis); border-radius:10px; padding:18px; color:var(--ink2)}
.empty b{color:var(--ink)}
.ic{width:1em; height:1em; flex:none; fill:none; stroke:currentColor; stroke-width:2; stroke-linecap:round; stroke-linejoin:round}

/* header */
header.top{background:var(--surface); border-bottom:1px solid var(--border); padding:20px 0 16px}
.titlerow{display:flex; gap:12px 20px; align-items:center; flex-wrap:wrap}
.titlerow .grow{flex:1 1 320px; min-width:0}
.state{display:inline-flex; align-items:center; gap:8px; padding:6px 12px; border-radius:999px; border:1px solid var(--border); background:var(--surface2); font-weight:600}
.meta{display:flex; flex-wrap:wrap; gap:4px 20px; color:var(--ink2); font-size:12.5px; margin-top:8px}
.meta b{color:var(--ink); font-weight:600}
.kpis{display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:12px; margin-top:16px}
.kpi{border:1px solid var(--border); border-radius:10px; padding:12px 14px; background:var(--surface); min-width:0}
.kpi .lab{font-size:12.5px; color:var(--ink2)}
.kpi .val{font-size:26px; font-weight:650; line-height:1.2; margin-top:2px}
.kpi .val small{font-size:14px; font-weight:500; color:var(--ink2)}
.meter{height:8px; border-radius:4px; background:var(--s1-track); margin:8px 0 6px; overflow:hidden}
.meter i{display:block; height:100%; background:var(--s1); border-radius:4px}
.kpi .gap{display:flex; align-items:center; gap:5px; font-size:12px; color:var(--ink2)}
.kpi .gap.ok{color:var(--ink)}
.kpi .gap.ok .ic{color:var(--good-ink)}
details.short{margin-top:12px; font-size:13px}
details.short summary{cursor:pointer; color:var(--ink2)}
.checks{display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:4px 24px; margin:8px 0 0; padding:0; list-style:none}
.checks li{display:flex; gap:6px; align-items:baseline; min-width:0}
.checks li span.d{color:var(--ink2); overflow-wrap:anywhere}
nav.toc{display:flex; flex-wrap:wrap; gap:4px 14px; margin-top:14px; font-size:13px}
nav.toc a{color:var(--ink2); text-decoration:none; border-bottom:1px solid transparent}
nav.toc a:hover{color:var(--ink); border-color:var(--axis)}
.themebtn{border:1px solid var(--border); background:var(--surface); border-radius:8px; padding:5px 10px; cursor:pointer}

/* filters */
.filters{position:sticky; top:0; z-index:30; background:var(--page); border-bottom:1px solid var(--border)}
.filters .row{display:flex; flex-wrap:wrap; gap:8px 12px; align-items:center; padding:10px 0}
.filters label{display:inline-flex; align-items:center; gap:6px; font-size:12.5px; color:var(--ink2); white-space:nowrap}
.filters select,.filters input[type=search]{height:30px; border:1px solid var(--axis); border-radius:7px; background:var(--surface); padding:0 8px; width:128px; flex:0 1 auto}
.filters input[type=search]{width:150px}
.filters select.on{border-color:var(--ink); box-shadow:inset 0 0 0 1px var(--ink)}
.chips{display:inline-flex; gap:4px}
.chip{height:30px; min-width:34px; padding:0 9px; border:1px solid var(--axis); border-radius:7px; background:var(--surface); cursor:pointer}
.chip[aria-pressed=true]{background:var(--ink); color:var(--surface); border-color:var(--ink)}
.filters .reset{border:0; background:none; color:var(--ink2); text-decoration:underline; cursor:pointer; padding:0 4px}
.filters .scope{font-size:12px; color:var(--ink2); padding:0 0 8px}

/* status tiles and badges */
.tile{display:inline-grid; place-items:center; width:22px; height:22px; border-radius:5px; flex:none; font-size:14px; color:#fff; background:var(--none)}
.tile.sm{width:18px; height:18px; font-size:12px; border-radius:4px}
.t-success{background:var(--good)} .t-failed{background:var(--crit)} .t-abandoned{background:var(--serious)}
.t-partial{background:var(--warn); color:#0b0b0b}
.t-rescued{background:transparent; color:var(--good-ink); box-shadow:inset 0 0 0 2px var(--good)}
.t-none{background:transparent; color:var(--ink2); box-shadow:inset 0 0 0 1px var(--axis)}
.t-running{background:transparent; color:var(--ink2); box-shadow:inset 0 0 0 1px var(--axis)}
.badge{display:inline-flex; align-items:center; gap:6px; white-space:nowrap}
.legend{display:flex; flex-wrap:wrap; gap:6px 16px; font-size:12.5px; color:var(--ink2); margin:0 0 10px}
.legend .badge{color:var(--ink2)}
.tag{display:inline-block; padding:1px 7px; border-radius:999px; border:1px solid var(--axis); font-size:12px; white-space:nowrap}
.tag.strong{border-color:var(--ink); font-weight:600}
.sev{display:inline-flex; align-items:center; gap:5px; font-weight:650; white-space:nowrap}
.sev i{width:10px; height:10px; border-radius:2px; display:inline-block}
.sv-P0{background:var(--sev0)} .sv-P1{background:var(--sev1)} .sv-P2{background:var(--sev2)} .sv-P3{background:var(--sev3)} .sv-x{background:var(--none)}

/* segmented bars */
.seg{display:flex; gap:2px; height:8px; min-width:60px; border-radius:4px; overflow:hidden; background:transparent}
.seg.nodata{background:var(--grid)}
.seg i{display:block; height:100%; min-width:3px}
.seg i.t-rescued{background:var(--good); opacity:.45; box-shadow:none}
.seg i:hover,.seg i:focus-visible{filter:brightness(1.12); outline:none}
.sevbar{display:flex; gap:2px; height:14px; align-items:stretch}
.sevbar i{display:block; border-radius:0}
.sevbar i:last-child{border-radius:0 4px 4px 0}

/* tables */
.scroll{overflow-x:auto; -webkit-overflow-scrolling:touch}
table{border-collapse:collapse; width:100%}
th,td{text-align:left; padding:7px 10px; border-bottom:1px solid var(--grid); vertical-align:middle}
thead th{font-size:12px; font-weight:600; color:var(--ink2); white-space:nowrap; border-bottom:1px solid var(--axis)}
td.n,th.n{text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap}
tbody tr:last-child td, tbody tr:last-child th{border-bottom:0}
tbody th{font-weight:600; white-space:nowrap}
.scroll>table:not(.jm){min-width:700px}
.zero{color:var(--axis)}
td.barcell{min-width:160px; width:24%}
.pname{font-weight:600}
.pnote{font-size:12px; color:var(--ink2); max-width:34em; min-width:200px; white-space:normal}
.linkbtn{border:0; background:none; padding:0; cursor:pointer; text-decoration:underline; text-decoration-color:var(--axis); text-underline-offset:3px; text-align:left}
.linkbtn:hover{text-decoration-color:var(--ink)}
.stepchip{border:1px solid var(--axis); background:var(--surface); border-radius:6px; padding:1px 7px; margin:1px 4px 1px 0; cursor:pointer; font-size:12px; white-space:nowrap; display:inline-flex; gap:5px; align-items:center}

/* journey matrix */
.jhead{display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 12px; margin-bottom:2px}
.jgoal{color:var(--ink2); font-size:12.5px; margin-bottom:10px; max-width:80em}
table.jm{width:auto; min-width:0}
table.jm th, table.jm td{padding:5px 6px; text-align:center}
table.jm thead th{vertical-align:bottom; white-space:normal; border-bottom:1px solid var(--axis)}
table.jm th.who{text-align:left; min-width:190px; max-width:240px; position:sticky; left:0; background:var(--surface); z-index:1; font-weight:500}
.stepbtn{display:flex; flex-direction:column; align-items:center; gap:1px; width:92px; border:1px solid transparent; background:none; border-radius:7px; padding:4px 3px; cursor:pointer; color:var(--ink)}
.stepbtn:hover{border-color:var(--axis)}
.stepbtn[aria-pressed=true]{border-color:var(--ink); background:var(--surface2)}
.stepbtn .sid{font-weight:650; font-size:13px}
.stepbtn .sname{font-size:11.5px; color:var(--ink2); line-height:1.3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; min-height:2.6em}
.stuck{display:inline-flex; align-items:center; gap:3px; font-size:11px; font-weight:650; color:var(--ink); border:1px solid var(--crit); border-radius:999px; padding:0 6px; margin-bottom:2px}
.stuck .ic{color:var(--crit)}
.stuck.ph{visibility:hidden}
tr.sum td{background:var(--surface2); border-bottom:1px solid var(--axis)}
tr.sum th{background:var(--surface2) !important; border-bottom:1px solid var(--axis); font-size:12px; color:var(--ink2)}
.sumfig{font-weight:650; font-variant-numeric:tabular-nums}
.sumfig small{font-weight:500; color:var(--ink2); font-size:11.5px}
tr.sum .seg{margin:3px auto 0; width:72px; min-width:0}
.cellbtn{border:0; background:none; padding:3px; border-radius:7px; cursor:pointer; display:inline-flex; flex-direction:column; align-items:center; gap:1px; color:var(--ink2); font-size:11px}
.cellbtn:hover,.cellbtn:focus-visible{background:var(--surface2); outline:1px solid var(--axis)}
.cellbtn.sel{outline:2px solid var(--ink)}
.cellbtn.inv .tile{opacity:.55}
tr.dim{opacity:.38}
.whoid{font-weight:650; margin-right:6px}
.stepdetail{margin-top:12px; border:1px solid var(--axis); border-radius:10px; padding:14px 16px; background:var(--surface2)}
.stepdetail h3{display:flex; gap:8px; align-items:baseline; flex-wrap:wrap}
.sdrow{display:grid; grid-template-columns:210px minmax(0,1fr); gap:6px 16px; padding:10px 0; border-top:1px solid var(--grid)}
.sdrow .side{display:flex; flex-direction:column; gap:4px; align-items:flex-start}
.closebtn{margin-left:auto; border:1px solid var(--axis); background:var(--surface); border-radius:7px; padding:2px 10px; cursor:pointer; font-weight:500; font-size:13px}

/* evidence */
.evs{display:flex; flex-wrap:wrap; gap:5px 6px; margin-top:4px}
a.ev{display:inline-flex; align-items:center; gap:5px; max-width:100%; padding:2px 8px; border:1px solid var(--axis); border-radius:6px; font-size:12px; text-decoration:none; background:var(--surface); overflow-wrap:anywhere}
a.ev:hover{border-color:var(--ink)}
td>a.ev{white-space:nowrap; overflow-wrap:normal}
td .why{min-width:220px; white-space:normal}
a.ev.missing{border-style:dashed; color:var(--ink2)}
.thumbs{display:flex; flex-wrap:wrap; gap:8px; margin-top:8px}
a.thumb{display:block; width:148px; border:1px solid var(--border); border-radius:6px; overflow:hidden; text-decoration:none; background:var(--surface)}
a.thumb img{display:block; width:100%; aspect-ratio:16/10; object-fit:cover; object-position:top left; background:var(--grid)}
a.thumb span{display:block; font-size:11px; color:var(--ink2); padding:2px 6px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
dialog#lightbox{border:1px solid var(--border); border-radius:10px; padding:0; max-width:min(96vw,1500px); background:var(--surface); color:var(--ink)}
dialog#lightbox::backdrop{background:rgba(0,0,0,.6)}
dialog#lightbox .bar{display:flex; gap:12px; align-items:center; padding:8px 12px; border-bottom:1px solid var(--grid); font-size:13px}
dialog#lightbox img{display:block; max-width:100%; max-height:82vh; margin:0 auto}
dialog#lightbox .cap{flex:1; min-width:0; overflow-wrap:anywhere}

/* findings */
.fgrid{display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:14px}
details.finding{background:var(--surface); border:1px solid var(--border); border-radius:10px; margin-bottom:8px}
details.finding>summary{list-style:none; cursor:pointer; padding:10px 14px; display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:4px 12px; align-items:baseline}
details.finding>summary::-webkit-details-marker{display:none}
details.finding[open]>summary{border-bottom:1px solid var(--grid)}
.ftitle{font-weight:600; overflow-wrap:anywhere}
.fmeta{grid-column:2 / -1; display:flex; flex-wrap:wrap; gap:4px 12px; font-size:12.5px; color:var(--ink2)}
.fbody{padding:12px 14px 14px; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:4px 28px}
.fbody .full{grid-column:1 / -1}
.fbody ol,.fbody ul{margin:2px 0 6px; padding-left:20px}
.cand{border:1px solid var(--axis); border-radius:999px; padding:0 8px; font-size:12px; white-space:nowrap}
.countline{font-size:13px; color:var(--ink2); margin:0 0 10px}
.countline b{color:var(--ink)}

/* instance */
.picker{display:flex; flex-wrap:wrap; gap:6px; margin-bottom:14px}
.pick{display:inline-flex; align-items:center; gap:6px; border:1px solid var(--axis); background:var(--surface); border-radius:8px; padding:4px 9px; cursor:pointer; font-size:12.5px}
.pick b{font-weight:650}
.pick[aria-pressed=true]{border-color:var(--ink); box-shadow:inset 0 0 0 1px var(--ink)}
.pick.dim{opacity:.4}
.pick .st{color:var(--ink2)}
.tiles{display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:10px; margin:12px 0}
.stat{border:1px solid var(--border); border-radius:8px; padding:9px 12px; background:var(--surface)}
.stat .lab{font-size:12px; color:var(--ink2)}
.stat .val{font-size:20px; font-weight:650; line-height:1.25}
.stat .val small{font-size:12.5px; font-weight:500; color:var(--ink2)}
.stat .sub{font-size:11.5px; color:var(--ink2)}
.gantt{margin:6px 0 4px}
.grow2{display:grid; grid-template-columns:250px minmax(0,1fr) 92px; gap:10px; align-items:center; min-height:26px}
.grow2 .gl{display:flex; align-items:center; gap:6px; font-size:12.5px; white-space:nowrap; overflow:hidden; min-width:0}
.grow2 .gl .gname{overflow:hidden; text-overflow:ellipsis; min-width:0}
.grow2 .gt{position:relative; height:22px; border-left:1px solid var(--axis)}
.grow2 .gt::before{content:""; position:absolute; left:0; right:0; top:50%; border-top:1px solid var(--grid)}
.gbar{position:absolute; top:4px; height:10px; min-width:3px; border-radius:3px}
.gbar.t-rescued{background:var(--good); opacity:.45; box-shadow:none}
.gbar.t-none,.gbar.t-running{background:var(--none); box-shadow:none}
.gwait{position:absolute; top:16px; height:3px; min-width:2px; background:var(--ink); border-radius:2px}
.grow2 .gd{font-size:12px; color:var(--ink2); text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap}
.gaxis{display:grid; grid-template-columns:250px minmax(0,1fr) 92px; gap:10px; font-size:11.5px; color:var(--ink2)}
.gaxis .ticks{display:flex; justify-content:space-between; border-top:1px solid var(--axis); padding-top:2px; font-variant-numeric:tabular-nums}
.task{border-top:1px solid var(--grid); padding:12px 0; display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:6px 28px}
.task .thead{grid-column:1 / -1; display:flex; flex-wrap:wrap; gap:4px 12px; align-items:baseline}
.task .tid{font-weight:650}
.task .tfacts{color:var(--ink2); font-size:12.5px; margin-left:auto; white-space:nowrap}
.task .full{grid-column:1 / -1}
.say{font-size:13px}
.say .who{font-size:12px; color:var(--ink2); display:flex; align-items:center; gap:8px; margin-bottom:2px; flex-wrap:wrap}
.clamp{display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden}
.more{border:0; background:none; padding:0; color:var(--ink2); text-decoration:underline; cursor:pointer; font-size:12px}
details.fold{margin-top:10px}
details.fold>summary{cursor:pointer; font-weight:600}
details.fold ul{margin:6px 0 0; padding-left:20px}
details.fold li{margin-bottom:6px}

/* histogram */
.hist{display:grid; grid-template-columns:34px minmax(0,1fr); gap:0 6px; margin-top:6px}
.hist .yax{position:relative; height:180px; font-size:11.5px; color:var(--ink2); font-variant-numeric:tabular-nums}
.hist .yax span{position:absolute; right:0; transform:translateY(50%)}
.hist .plot{position:relative; height:180px; border-bottom:1px solid var(--axis)}
.hist .gl{position:absolute; left:0; right:0; border-top:1px solid var(--grid)}
.hist .cols{position:absolute; inset:0; display:flex}
.hist .col{flex:1 1 0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:2px; min-width:0; cursor:default; outline:none}
.hist .col:hover .hb,.hist .col:focus-visible .hb{filter:brightness(1.12)}
.hist .hb{width:min(24px,60%); min-height:2px}
.hist .hb.a{background:var(--s1)} .hist .hb.b{background:var(--demph)}
.hist .hb.topmost{border-radius:4px 4px 0 0}
.hist .cap{font-size:12px; font-variant-numeric:tabular-nums; line-height:1.2}
.hist .xax{grid-column:2; display:flex; font-size:11.5px; color:var(--ink2); padding-top:4px}
.hist .xax span{flex:1 1 0; text-align:center; min-width:0}
.hist .xt{grid-column:2; text-align:center; font-size:12px; color:var(--ink2); padding-top:2px}
.key{display:inline-flex; align-items:center; gap:6px}
.key i{width:12px; height:12px; border-radius:2px; display:inline-block}
.tabletoggle{border:1px solid var(--axis); background:var(--surface); border-radius:7px; padding:2px 10px; cursor:pointer; font-size:12.5px}
.cardhead{display:flex; flex-wrap:wrap; gap:6px 12px; align-items:baseline; margin-bottom:6px}
.cardhead .sp{margin-left:auto}
.note{border-left:3px solid var(--axis); padding:6px 12px; color:var(--ink2); font-size:13px; margin:8px 0 12px; background:var(--surface2); border-radius:0 6px 6px 0}
.note b{color:var(--ink)}
.heat td{padding:3px; border-bottom:0; text-align:center}
.heat th{border-bottom:0}
.heat thead th{white-space:normal; text-align:center; font-size:11.5px; vertical-align:bottom; max-width:64px; min-width:54px; line-height:1.25}
.hc{display:grid; place-items:center; width:100%; min-width:44px; height:28px; border-radius:4px; border:0; font:inherit; font-variant-numeric:tabular-nums; cursor:pointer; font-weight:600}
.hc.z{background:transparent; color:var(--axis); cursor:default; font-weight:400}
.hc.b1{background:var(--h1); color:var(--h1-ink)} .hc.b2{background:var(--h2); color:var(--h2-ink)} .hc.b3{background:var(--h3); color:var(--h3-ink)}
.hc.b4{background:var(--h4); color:var(--h4-ink)} .hc.b5{background:var(--h5); color:var(--h5-ink)}
.hc:not(.z):hover,.hc:not(.z):focus-visible{outline:2px solid var(--ink); outline-offset:1px}
.scale{display:inline-flex; align-items:center; gap:4px; font-size:12px; color:var(--ink2)}
.scale i{width:18px; height:10px; display:inline-block; border-radius:2px}
dl.kv{display:grid; grid-template-columns:max-content minmax(0,1fr); gap:3px 14px; margin:6px 0}
dl.kv dt{color:var(--ink2); font-size:12.5px}
dl.kv dd{margin:0; overflow-wrap:anywhere}
.gloss{display:grid; grid-template-columns:repeat(auto-fit,minmax(330px,1fr)); gap:14px}
.gloss dl{margin:0; display:grid; grid-template-columns:max-content minmax(0,1fr); gap:6px 12px; align-items:baseline}
.gloss dd{margin:0; color:var(--ink2)}
#tip{position:fixed; z-index:60; pointer-events:none; background:var(--ink); color:var(--surface); border-radius:7px; padding:6px 10px; font-size:12.5px; line-height:1.45; max-width:340px; box-shadow:0 4px 14px rgba(0,0,0,.25)}
#tip b{display:block; font-size:13.5px}
footer{color:var(--ink2); font-size:12px; padding:24px 0 40px}
:focus-visible{outline:2px solid var(--s1); outline-offset:2px}
@media (forced-colors: active){ .tile,.seg i,.sevbar i,.gbar,.hist .hb,.hc,.meter i,.sev i,.key i,.scale i{forced-color-adjust:none} }
@media (max-width:1100px){ .kpis{grid-template-columns:repeat(3,minmax(0,1fr))} .fgrid{grid-template-columns:minmax(0,1fr)} }
@media (max-width:720px){
  .wrap{padding:0 14px}
  html{scroll-padding-top:70px}
  .kpis{grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px}
  .kpi .val{font-size:22px}
  .filters{position:static}
  .filters .row{flex-wrap:nowrap; overflow-x:auto; padding-bottom:8px}
  .filters .scope{white-space:normal}
  .fbody,.task{grid-template-columns:minmax(0,1fr)}
  .sdrow{grid-template-columns:minmax(0,1fr)}
  .grow2,.gaxis{grid-template-columns:92px minmax(0,1fr) 62px; gap:6px}
  .grow2 .gl .gname{display:none}
  details.finding>summary{grid-template-columns:auto minmax(0,1fr)}
  details.finding>summary .fright{grid-column:1 / -1}
  table.jm th.who{min-width:118px; max-width:130px}
  .stepbtn{width:74px}
  .card{padding:12px 12px}
  .task .tfacts{margin-left:0; white-space:normal}
}
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<symbol id="i-check" viewBox="0 0 16 16"><path d="M3.5 8.6l3 3 6-7.2"/></symbol>
<symbol id="i-x" viewBox="0 0 16 16"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></symbol>
<symbol id="i-slash" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5"/><path d="M4.6 11.4l6.8-6.8"/></symbol>
<symbol id="i-half" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5"/><path d="M8 3a5 5 0 0 0 0 10z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-ring" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5"/><circle cx="8" cy="8" r="1.8"/></symbol>
<symbol id="i-dash" viewBox="0 0 16 16"><path d="M4.5 8h7"/></symbol>
<symbol id="i-dot" viewBox="0 0 16 16"><circle cx="8" cy="8" r="2" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-warn" viewBox="0 0 16 16"><path d="M8 2.8l5.6 10H2.4z"/><path d="M8 6.8v2.8M8 11.4v.1"/></symbol>
<symbol id="i-img" viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="9" rx="1.5"/><path d="M3 11l3-3 2.5 2.5L10.5 8.5 13 11"/></symbol>
<symbol id="i-file" viewBox="0 0 16 16"><path d="M4.5 2.5h5l2.5 2.5v8.5h-7.5z"/><path d="M6.5 8h3.5M6.5 10.5h3.5"/></symbol>
</defs></svg>

<header class="top"><div class="wrap" id="head"></div></header>
<div class="filters" id="filters"><div class="wrap"><div class="row" id="filter-row" role="group" aria-label="筛选"></div><div class="scope" id="filter-scope"></div></div></div>
<main class="wrap">
<section id="sec-groups"><h2>分组概览</h2><p class="lead">五组作者各自做完了多少个实例，他们的有效任务最后落在哪种结果上。条形是每组内部的占比，右侧是个数。</p><div class="body"></div></section>
<section id="sec-journey"><h2>旅程与卡点</h2><p class="lead">每组按任务顺序排开：一行是一位作者，一列是一步。先看顶上一行“成功人数”，再顺着红色的格子往下看是谁卡住了。点某一步的标题或某个格子，会在表格下面列出这一步每位作者的结果和证据。</p><div class="body"></div></section>
<section id="sec-personas"><h2>画像关联</h2><p class="lead">同一类作者在不同组里的任务结果放在一行，看哪类作者更容易卡住、卡在哪一步；下面的矩阵再看哪类作者遇到哪类问题。</p><div class="body"></div></section>
<section id="sec-findings"><h2>发现</h2><p class="lead">去重、定级之后的问题清单。展开一条可以看复现步骤、预期与实际、复现记录、绕行办法、验收标准和证据。</p><div class="body"></div></section>
<section id="sec-instances"><h2>实例明细</h2><p class="lead">选一位作者，看他每个任务用了多久、自己怎么说、独立复核者怎么判，以及当时的截图。</p><div class="body"></div></section>
<section id="sec-wait"><h2>助手等待时间</h2><p class="lead">作者发出一条消息到写作助手回复完成，页面一共等了多久。</p><div class="body"></div></section>
<section id="sec-seq"><h2>操作序列</h2><p class="lead">用固定的随机种子自动回放的编辑操作（打字、换段、删除、刷新等），每条序列结束后核对正文是否与预期逐字一致。</p><div class="body"></div></section>
<section id="sec-controls"><h2>对照实验</h2><p class="lead">三项用真实模型做的对照：助手是否记得已否决的方案（记忆）、能否让两个互斥设想并存（分支）、试写时会不会泄露作者交代要保密的真相（悬念）。</p><div class="body"></div></section>
<section id="sec-gloss"><h2>说明</h2><p class="lead">页面上每个标签的含义，以及数字是怎么数出来的。</p><div class="body"></div></section>
<footer id="foot"></footer>
</main>
<div id="tip" role="tooltip" hidden></div>
<dialog id="lightbox" aria-label="证据预览"><div class="bar"><span class="cap" id="lb-cap"></span><a id="lb-open" target="_blank" rel="noopener">在新标签页打开原图</a><button type="button" class="closebtn" id="lb-close">关闭</button></div><img id="lb-img" alt=""></dialog>

<script>const STUDY_DATA = /*__STUDY_DATA__*/null;</script>
<script>
(function(){
'use strict';
const D = STUDY_DATA; window.STUDY_DATA = D;
const L = D.labels, OUT = L.outcomes, ORDER = L.outcome_order, VER = L.verdicts, CAT = L.categories;
const $ = (s, r) => (r || document).querySelector(s);
const byId = {}; D.instances.forEach(i => { byId[i.id] = i; });
const S = {groups:new Set(), persona:'', sev:'', cat:'', repro:'', rq:'', q:'', queued:true, inst:null, step:null, histTable:false};

/* ---------- helpers ---------- */
function h(tag, attrs){
  const e = document.createElement(tag);
  if (attrs) for (const k in attrs){
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'on') { for (const ev in v) e.addEventListener(ev, v[ev]); }
    else if (k === 'tip') e.dataset.tip = Array.isArray(v) ? v.filter(x => x != null && x !== '').join('\n') : v;
    else if (k === 'style') e.style.cssText = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) add(e, arguments[i]);
  return e;
}
function add(e, kid){
  if (kid == null || kid === false) return;
  if (Array.isArray(kid)) { kid.forEach(k => add(e, k)); return; }
  e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
}
function icon(name){ const s = document.createElement('span'); s.style.display = 'contents'; s.innerHTML = '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><use href="#i-' + String(name).replace(/[^a-z]/g, '') + '"/></svg>'; return s.firstChild; }
function tile(kind, small){ const o = OUT[kind] || OUT.none; return h('span', {class:'tile t-' + (OUT[kind] ? kind : 'none') + (small ? ' sm' : '')}, icon(o.icon)); }
function badge(kind, text){ const o = OUT[kind] || OUT.none; return h('span', {class:'badge'}, tile(kind, true), text || o.name); }
function vbadge(v){ const o = VER[v] || VER.none; return h('span', {class:'badge'}, h('span', {class:'tile sm t-' + o.tone}, icon(o.icon)), o.name); }
function sevBadge(s, guess){ const known = L.severities[s]; return h('span', {class:'sev', tip: known ? [s, known] : null}, h('i', {class: known ? 'sv-' + s : 'sv-x'}), known ? s : (s === '—' ? '不定级' : '未定级'), guess ? h('span', {class:'muted small', style:'font-weight:500'}, '（初估）') : null); }
function catName(c){ return CAT[c] ? CAT[c].name : (c || '未分类'); }
function sum(a){ let t = 0; for (const x of a) t += (x || 0); return t; }
function pct(n, d){ return d ? Math.round(n * 100 / d) : 0; }
function clear(e){ while (e.firstChild) e.removeChild(e.firstChild); return e; }
function bj(isoText){ if (!isoText) return null; const t = Date.parse(isoText); if (isNaN(t)) return null; return new Date(t + 8 * 3600 * 1000); }
function p2(n){ return (n < 10 ? '0' : '') + n; }
function clock(isoText, sec){ const d = bj(isoText); if (!d) return '—'; return p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) + (sec ? ':' + p2(d.getUTCSeconds()) : ''); }
function dateTime(isoText){ const d = bj(isoText); if (!d) return '—'; return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); }
function dur(ms){ if (ms == null) return '—'; const s = Math.round(ms / 1000); if (s < 60) return s + ' 秒'; const m = Math.floor(s / 60); return m + ' 分 ' + (s % 60) + ' 秒'; }
function msText(ms){ if (ms == null) return '—'; return ms >= 1000 ? (Math.round(ms / 100) / 10) + ' 秒' : (Math.round(ms * 10) / 10) + ' 毫秒'; }
function pctl(vals, p){ if (!vals.length) return null; const v = vals.slice().sort((a, b) => a - b); return v[Math.min(v.length - 1, Math.round(p * (v.length - 1)))]; }
function personaName(pid){ const p = D.personas[pid]; return p && p.name ? p.name : (pid || '未知画像'); }
function groupName(g){ return g + ' 组 · ' + ((D.groups[g] || {}).name || ''); }
function natural(a, b){ return String(a).localeCompare(String(b), 'zh', {numeric:true}); }
function emptyBox(title, text){ return h('div', {class:'empty'}, h('b', null, title), text ? ' ' + text : null); }

/* ---------- filters ---------- */
function instPass(i){ return (!S.groups.size || S.groups.has(i.group)) && (!S.persona || i.persona === S.persona); }
function findingFilterOn(){ return !!(S.sev || S.cat || S.repro || S.rq || S.q); }
function textHit(t){ return !S.q || String(t || '').toLowerCase().indexOf(S.q.toLowerCase()) >= 0; }
function findingPass(f){
  if (S.groups.size && !f.groups.some(g => S.groups.has(g))) return false;
  if (S.persona && f.personas.indexOf(S.persona) < 0) return false;
  if (S.sev && f.severity !== S.sev) return false;
  if (S.cat && f.category !== S.cat) return false;
  if (S.repro && (L.repro[f.repro] || f.repro) !== S.repro) return false;
  if (S.rq && f.rq.map(String).indexOf(S.rq) < 0) return false;
  return textHit((f.id || '') + ' ' + (f.title || ''));
}
function candPass(c){
  if (S.groups.size && !S.groups.has(c.group)) return false;
  if (S.persona && c.persona !== S.persona) return false;
  if (S.sev && c.severity !== S.sev) return false;
  if (S.cat && c.category !== S.cat) return false;
  if (S.repro || S.rq) return false;
  return textHit(c.title);
}
function allCandidates(){ const out = []; D.instances.forEach(i => i.candidates.forEach(c => out.push(c))); return out; }
function shownIssues(){ return D.findings_present ? {formal:true, items:D.findings.filter(findingPass)} : {formal:false, items:allCandidates().filter(candPass)}; }
function relatedSessions(){
  if (!findingFilterOn()) return null;
  const set = new Set(); const src = shownIssues();
  src.items.forEach(x => { if (src.formal) (x.sessions || []).forEach(s => set.add(s)); else set.add(x.session); });
  return set;
}
function setFilter(patch){ Object.assign(S, patch); syncControls(); render(); }
let controls = {};
function buildFilters(){
  const row = clear($('#filter-row'));
  const chips = h('span', {class:'chips', role:'group', 'aria-label':'组别'});
  controls.groups = {};
  Object.keys(D.groups).forEach(g => {
    const b = h('button', {type:'button', class:'chip', 'aria-pressed':'false', 'data-filter-group':g, tip:[groupName(g), '只看这一组；再点一次取消，可多选'],
      on:{click(){ if (S.groups.has(g)) S.groups.delete(g); else S.groups.add(g); syncControls(); render(); }}}, g);
    controls.groups[g] = b; chips.append(b);
  });
  row.append(h('label', null, '组别', chips));
  const sel = (key, name, options) => {
    const s = h('select', {'aria-label':name, 'data-filter':key, tip:[name, '当前：全部'], on:{change(){ const p = {}; p[key] = s.value; setFilter(p); }}}, h('option', {value:''}, '全部' + name));
    options.forEach(o => s.append(h('option', {value:o[0]}, o[1])));
    controls[key] = s; row.append(s);
  };
  sel('persona', '画像', Object.keys(D.personas).sort(natural).map(p => [p, personaName(p) + '（' + p + '）']));
  sel('sev', '严重度', Object.keys(L.severities).map(s => [s, s + ' ' + L.severities[s]]));
  sel('cat', '问题分类', L.category_order.map(c => [c, CAT[c].name]));
  const reproNames = []; Object.keys(L.repro).forEach(k => { if (reproNames.indexOf(L.repro[k]) < 0) reproNames.push(L.repro[k]); });
  sel('repro', '复现状态', reproNames.map(n => [n, n]));
  const rqs = new Set(); D.findings.forEach(f => f.rq.forEach(q => rqs.add(String(q))));
  Object.keys(D.research_questions || {}).forEach(q => rqs.add(q));
  sel('rq', '研究问题', Array.from(rqs).sort(natural).map(q => [q, '问题 ' + q + (D.research_questions[q] ? '：' + D.research_questions[q] : '')]));
  const q = h('input', {type:'search', placeholder:'搜索发现标题', 'aria-label':'搜索发现标题', on:{input(){ S.q = q.value.trim(); render(); }}});
  controls.q = q; row.append(q);
  const cb = h('input', {type:'checkbox', checked:true, on:{change(){ S.queued = cb.checked; render(); }}});
  controls.queued = cb;
  row.append(h('label', {tip:['含排队的请求', '北京时间 ' + clock(D.queue_cutoff) + ' 之前后台只有一个处理进程，多位作者同时提问会排队。取消勾选即从等待时间里去掉这些请求。']}, cb, '含排队时段的助手请求'));
  row.append(h('button', {type:'button', class:'reset', on:{click(){ S.groups.clear(); setFilter({persona:'', sev:'', cat:'', repro:'', rq:'', q:'', queued:true}); }}}, '重置'));
  $('#filter-scope').textContent = '组别、画像作用于下面所有视图；严重度、问题分类、复现、研究问题和搜索作用于“发现”与“画像 × 问题分类”，并把与这些发现有关的作者实例在旅程和实例列表里突出显示（其余变淡）。顶部的覆盖数字不随筛选变化。';
}
function syncControls(){
  for (const g in controls.groups) controls.groups[g].setAttribute('aria-pressed', S.groups.has(g) ? 'true' : 'false');
  ['persona', 'sev', 'cat', 'repro', 'rq'].forEach(k => { if (controls[k].value !== S[k]) controls[k].value = S[k]; controls[k].classList.toggle('on', !!S[k]); controls[k].dataset.tip = controls[k].getAttribute('aria-label') + '\n当前：' + (S[k] ? controls[k].options[controls[k].selectedIndex].textContent : '全部'); });
  if (controls.q.value.trim() !== S.q) controls.q.value = S.q;
  controls.queued.checked = S.queued;
}

/* ---------- evidence ---------- */
function evLink(e, ctx){
  const label = (e.s && e.s !== ctx ? e.s + ' · ' : '') + e.l + (e.x ? '' : '（文件缺失）');
  const a = h('a', {class:'ev' + (e.x ? '' : ' missing'), href:e.h, target:'_blank', rel:'noopener', 'data-evidence':e.p, 'data-img': e.i ? '1' : null, 'data-exists': e.x ? '1' : '0', tip:[e.i ? '点开在页内预览' : '在新标签页打开文件', e.p]}, icon(e.i ? 'img' : 'file'), label);
  return a;
}
function evList(list, ctx){ if (!list || !list.length) return null; return h('div', {class:'evs'}, list.map(e => evLink(e, ctx))); }
function thumbs(list, ctx){
  const imgs = (list || []).filter(e => e.i && e.x); if (!imgs.length) return null;
  return h('div', {class:'thumbs'}, imgs.map(e => h('a', {class:'thumb', href:e.h, 'data-evidence':e.p, 'data-img':'1', 'data-exists':'1', target:'_blank', rel:'noopener'},
    h('img', {src:e.h, loading:'lazy', alt:(e.s && e.s !== ctx ? e.s + ' ' : '') + e.l}), h('span', null, e.l.replace(/^截图 /, '')))));
}
document.addEventListener('click', ev => {
  const a = ev.target.closest && ev.target.closest('a[data-img]');
  if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  const box = $('#lightbox'); if (!box.showModal) return;
  ev.preventDefault();
  $('#lb-img').src = a.getAttribute('href'); $('#lb-img').alt = a.dataset.evidence;
  $('#lb-cap').textContent = a.dataset.evidence; $('#lb-open').href = a.getAttribute('href');
  box.showModal();
});
$('#lb-close').addEventListener('click', () => $('#lightbox').close());
$('#lightbox').addEventListener('click', ev => { if (ev.target === $('#lightbox')) $('#lightbox').close(); });

/* ---------- tooltip ---------- */
const tipBox = $('#tip');
function showTip(el, x, y){
  const lines = (el.dataset.tip || '').split('\n'); if (!lines[0]) return;
  clear(tipBox); tipBox.append(h('b', null, lines[0])); lines.slice(1).forEach(t => tipBox.append(h('div', null, t)));
  tipBox.hidden = false;
  const r = tipBox.getBoundingClientRect(); const W = window.innerWidth, H = window.innerHeight;
  let left = x + 14, top = y + 16;
  if (left + r.width > W - 8) left = Math.max(8, x - r.width - 10);
  if (top + r.height > H - 8) top = Math.max(8, y - r.height - 12);
  tipBox.style.left = left + 'px'; tipBox.style.top = top + 'px';
}
document.addEventListener('pointermove', ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el) showTip(el, ev.clientX, ev.clientY); else tipBox.hidden = true; });
document.addEventListener('pointerleave', () => { tipBox.hidden = true; });
document.addEventListener('focusin', ev => { const el = ev.target.closest && ev.target.closest('[data-tip]'); if (el){ const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.bottom); } });
document.addEventListener('focusout', () => { tipBox.hidden = true; });
window.addEventListener('scroll', () => { tipBox.hidden = true; }, {passive:true});

/* ---------- shared pieces ---------- */
function countOutcomes(tasks){ const c = {}; ORDER.forEach(k => c[k] = 0); tasks.forEach(t => { if (t.valid && c[t.outcome] != null) c[t.outcome]++; }); c.total = sum(ORDER.map(k => c[k])); return c; }
function segbar(c, unit){
  const bar = h('div', {class:'seg' + (c.total ? '' : ' nodata'), role:'img', 'aria-label': c.total ? ORDER.filter(k => c[k]).map(k => OUT[k].name + ' ' + c[k]).join('，') : '没有数据'});
  ORDER.forEach(k => { if (c[k]) bar.append(h('i', {class:'t-' + k, style:'flex:' + c[k] + ' 0 0', tabindex:'0', tip:[c[k] + ' ' + (unit || '个任务'), OUT[k].name + ' · 占 ' + pct(c[k], c.total) + '%']})); });
  return bar;
}
function outcomeLegend(extra){ return h('div', {class:'legend'}, ORDER.map(k => badge(k)), extra || null); }
function numCell(n){ return h('td', {class:'n' + (n ? '' : ' zero')}, n == null ? '—' : n); }
function longText(text, lines){
  if (!text) return null;
  const p = h('div', {class:'clamp'}, text); if (lines) p.style.webkitLineClamp = lines;
  const wrap = h('div', null, p);
  if (text.length > 150){ const b = h('button', {type:'button', class:'more', on:{click(){ const open = p.classList.toggle('clamp'); b.textContent = open ? '展开全文' : '收起'; }}}, '展开全文'); wrap.append(b); }
  return wrap;
}
function goInstance(id, taskId){ S.inst = id; renderInstances(); const el = taskId ? document.getElementById('task-' + id + '-' + taskId) : null; (el || $('#sec-instances')).scrollIntoView({behavior:'smooth', block:'start'}); }
function goStep(group, journeyKey, stepKey, inst){ S.step = {journey:journeyKey, step:stepKey, inst:inst || null}; renderJourney(); const el = document.getElementById('stepdetail'); if (el) el.scrollIntoView({behavior:'smooth', block:'nearest'}); }

/* ---------- header ---------- */
function renderHead(){
  const head = clear($('#head')); const st = D.status;
  const stateName = st.state === 'COMPLETE' ? '研究已完成：全部达标（COMPLETE）' : st.state === 'PARTIAL' ? '研究进行中：尚未全部达标（PARTIAL）' : '尚未运行核验';
  const stateTile = st.state === 'COMPLETE' ? 'success' : st.state === 'PARTIAL' ? 'partial' : 'none';
  const themeBtn = h('button', {type:'button', class:'themebtn', on:{click(){ const order = ['', 'light', 'dark']; const cur = document.documentElement.dataset.theme || ''; const next = order[(order.indexOf(cur) + 1) % 3]; if (next) document.documentElement.dataset.theme = next; else delete document.documentElement.dataset.theme; themeBtn.textContent = '外观：' + ({'':'跟随系统', light:'浅色', dark:'深色'})[next]; }}}, '外观：跟随系统');
  head.append(h('div', {class:'titlerow'},
    h('div', {class:'grow'}, h('h1', null, 'StoryOS 模拟作者研究 01'), h('div', {class:'muted'}, '多位模拟作者在真实浏览器里使用写作软件：谁在哪一步卡住、问题多严重、证据在哪。模拟作者不代表真实留存或购买意愿。')),
    h('span', {class:'state', id:'study-state', 'data-state':st.state || ''}, h('span', {class:'tile sm t-' + stateTile}, icon(OUT[stateTile].icon)), stateName),
    themeBtn));
  const meta = h('div', {class:'meta'},
    h('span', null, '页面生成于 ', h('b', null, dateTime(D.generated_at)), '（北京时间）'),
    h('span', {tip:['被测版本', D.sha || '未知', '来源：' + (D.sha_source || '')]}, '被测版本 ', h('b', {class:'mono'}, D.sha ? D.sha.slice(0, 10) : '未知')),
    st.checked_at ? h('span', null, '达标核验于 ', h('b', null, dateTime(st.checked_at))) : h('span', null, '还没有核验结果文件'),
    st.minimum != null ? h('span', null, '最低有效规模：', h('b', null, st.minimum ? '已达到' : '未达到')) : null);
  head.append(meta);
  if (st.stale) head.append(h('div', {class:'note', style:'margin-top:10px'}, h('b', null, '核验结果比数据旧。'), ' 上次核验之后又有新的记录交回；下面的覆盖数字是本页生成时重新数的，以它为准。重新运行核验脚本可更新状态。'));
  const kpis = h('div', {class:'kpis'});
  D.coverage.forEach(c => {
    const has = c.target != null && c.target > 0; const reached = has && c.value >= c.target;
    const box = h('div', {class:'kpi', 'data-cov':c.key, tip:[c.label, c.note]},
      h('div', {class:'lab'}, c.label),
      h('div', {class:'val'}, h('span', {id:'cov-' + c.key + '-value'}, c.value), has ? h('small', null, ' / ' + c.target) : null),
      h('div', {class:'meter', role:'img', 'aria-label':c.label + ' ' + c.value + (has ? ' / ' + c.target : '')}, h('i', {style:'width:' + (has ? Math.min(100, c.value * 100 / c.target) : 0) + '%'})),
      c.empty && !has ? h('div', {class:'gap'}, c.empty)
        : reached ? h('div', {class:'gap ok'}, icon('check'), '已达目标')
        : has ? h('div', {class:'gap'}, '还差 ' + (c.target - c.value)) : h('div', {class:'gap'}, '没有目标值'));
    kpis.append(box);
  });
  head.append(kpis);
  if (!D.consistent) head.append(h('div', {class:'note'}, h('b', null, '口径提示：'), ' 本页逐任务相加的有效任务数与统计脚本的总数不一致，请以统计脚本为准并检查记录。'));
  if (st.checks.length){
    const det = h('details', {class:'short'}, h('summary', null, '核验共 ' + st.checks.length + ' 项，未通过 ' + st.shortfall.length + ' 项' + (st.shortfall.length ? '（点开看差在哪）' : '')));
    const ul = h('ul', {class:'checks'});
    st.checks.slice().sort((a, b) => a.pass - b.pass).forEach(c => ul.append(h('li', null, h('span', {class:'tile sm t-' + (c.pass ? 'success' : 'failed')}, icon(c.pass ? 'check' : 'x')), h('span', null, c.label, '：', h('span', {class:'d'}, c.detail || (c.pass ? '通过' : '未通过'))))));
    det.append(ul); head.append(det);
  }
  head.append(h('nav', {class:'toc', 'aria-label':'本页内容'}, [['sec-groups', '分组概览'], ['sec-journey', '旅程与卡点'], ['sec-personas', '画像关联'], ['sec-findings', '发现'], ['sec-instances', '实例明细'], ['sec-wait', '助手等待时间'], ['sec-seq', '操作序列'], ['sec-controls', '对照实验'], ['sec-gloss', '说明']].map(x => h('a', {href:'#' + x[0]}, x[1]))));
}

/* ---------- groups ---------- */
function renderGroups(){
  const body = clear($('#sec-groups .body'));
  const groups = Object.keys(D.groups).filter(g => !S.groups.size || S.groups.has(g));
  const table = h('table', null, h('thead', null, h('tr', null,
    h('th', null, '组别'), h('th', {class:'n'}, '完成实例'), h('th', {class:'n'}, '进行中'), h('th', {class:'n'}, '有效任务'), h('th', null, '结果构成'),
    ORDER.map(k => h('th', {class:'n'}, OUT[k].name)), h('th', {class:'n', tip:['自主成功率', '成功的有效任务 ÷ 全部有效任务；救援后成功不算在内']}, '自主成功率'))));
  const tb = h('tbody');
  groups.forEach(g => {
    const all = D.instances.filter(i => i.group === g && (!S.persona || i.persona === S.persona));
    const done = all.filter(i => i.status === 'done'), running = all.filter(i => i.status === 'running');
    const c = countOutcomes(done.flatMap(i => i.tasks));
    const planned = S.persona ? all.filter(i => i.planned).length : ((D.targets.by_group || {})[g] || D.groups[g].planned);
    tb.append(h('tr', {'data-group-row':g},
      h('th', null, h('button', {type:'button', class:'linkbtn', on:{click(){ document.getElementById('journey-' + g) && document.getElementById('journey-' + g).scrollIntoView({behavior:'smooth'}); }}}, groupName(g))),
      h('td', {class:'n'}, done.length, h('span', {class:'muted'}, ' / ' + planned)),
      numCell(running.length), numCell(c.total), h('td', {class:'barcell'}, segbar(c)),
      ORDER.map(k => numCell(c[k])),
      h('td', {class:'n'}, c.total ? pct(c.success, c.total) + '%' : '—')));
  });
  table.append(tb);
  body.append(h('div', {class:'card'}, outcomeLegend(), h('div', {class:'scroll'}, table),
    h('p', {class:'muted small', style:'margin:10px 0 0'}, '只有交回结果的实例计入；“进行中”的实例已经开始操作但还没有交结果。完成实例的分母是任务书给每组定的数量。')));
}

/* ---------- journey ---------- */
function taskOf(inst, id){ return inst.tasks.find(t => t.id === id) || null; }
function cellKind(inst, t){ if (!t) return null; if (inst.status !== 'done') return (t.mark || t.start) ? 'running' : 'none'; return t.outcome || 'none'; }
function cellTip(inst, t, kind){
  const lines = [OUT[kind].name, inst.id + ' · ' + personaName(inst.persona), t.id + '：' + (t.intent || '')];
  if (inst.status === 'done'){ if (t.duration_ms != null) lines.push('用时 ' + dur(t.duration_ms) + ' · ' + t.actions + ' 次操作'); if (!t.valid && t.outcome) lines.push('操作不足两次或缺少起止标记，不计入有效任务'); lines.push('复核：' + (VER[t.verdict] || VER.none).name); }
  else if (t.mark) lines.push('作者在浏览器里标记为“' + ({success:'成功', failed:'失败', abandoned:'放弃', partial:'部分', start:'已开始'}[t.mark] || t.mark) + '”，结果尚未交回');
  return lines;
}
function renderJourney(){
  const body = clear($('#sec-journey .body'));
  const related = relatedSessions();
  body.append(outcomeLegend([badge('running'), badge('none'), h('span', {class:'badge'}, h('span', {class:'stuck'}, icon('warn'), '多数卡住'), '这一步有一半以上的作者失败或放弃')]));
  let any = false;
  Object.keys(D.groups).filter(g => !S.groups.size || S.groups.has(g)).forEach(g => {
    const journeys = D.journeys.filter(j => j.group === g);
    const card = h('div', {class:'card', id:'journey-' + g});
    const members = D.instances.filter(i => i.group === g && instPass(i));
    card.append(h('div', {class:'jhead'}, h('h3', null, groupName(g)), h('span', {class:'muted small'}, members.filter(i => i.status === 'done').length + ' 位已交结果 · ' + members.filter(i => i.status === 'running').length + ' 位进行中 · ' + members.filter(i => i.status === 'planned').length + ' 位未开始')));
    const goals = Array.from(new Set(members.map(i => i.goal).filter(Boolean)));
    if (goals.length === 1) card.append(h('div', {class:'jgoal'}, '作者的目标：' + goals[0]));
    let shown = 0;
    journeys.forEach(j => {
      const rows = j.instances.map(id => byId[id]).filter(i => i && instPass(i));
      if (!rows.length) return; shown++;
      const multi = journeys.filter(x => x.shared).length > 1 || (j.shared && journeys.some(x => !x.shared));
      if (j.shared && multi) card.append(h('h4', null, '同一套任务的 ' + rows.length + ' 位作者'));
      if (!j.shared) card.append(h('h4', null, journeys.some(x => x.shared) ? '任务各不相同的作者（每行按自己的顺序）' : '这一组每位作者的任务各不相同，每行按自己的顺序排列'));
      const table = h('table', {class:'jm'}); const thead = h('thead'), tb = h('tbody');
      const hr = h('tr', null, h('th', {class:'who'}, '作者'));
      if (j.shared){
        const sumRow = h('tr', {class:'sum'}, h('th', {class:'who'}, '成功人数 / 做了这一步的人数'));
        j.steps.forEach(s => {
          const cells = rows.map(i => ({i:i, t:taskOf(i, s.id)})).filter(x => x.t && x.i.status === 'done' && x.t.valid && OUT[x.t.outcome]);
          const c = {}; ORDER.forEach(k => c[k] = 0); cells.forEach(x => c[x.t.outcome]++); c.total = cells.length;
          const stuck = c.total > 0 && (c.failed + c.abandoned) * 2 >= c.total;
          const pressed = S.step && S.step.journey === j.key && S.step.step === s.id;
          hr.append(h('th', null, h('button', {type:'button', class:'stepbtn', 'aria-pressed':pressed ? 'true' : 'false', 'data-step':j.key + ':' + s.id, tip:[s.id + ' · ' + s.short, s.intent, '做成的标准：' + (s.completion || '—'), '点击列出每位作者的结果和证据'],
            on:{click(){ if (pressed) { S.step = null; renderJourney(); } else goStep(g, j.key, s.id); }}},
            h('span', {class:'stuck' + (stuck ? '' : ' ph')}, icon('warn'), '多数卡住'), h('span', {class:'sid'}, s.id), h('span', {class:'sname'}, s.short))));
          sumRow.append(h('td', null, c.total ? [h('div', {class:'sumfig'}, c.success, h('small', null, ' / ' + c.total)), segbar(c, '位作者')] : h('span', {class:'zero'}, '—')));
        });
        thead.append(hr); tb.append(sumRow);
      } else {
        for (let n = 1; n <= j.width; n++) hr.append(h('th', {class:'small'}, '第 ' + n + ' 步'));
        thead.append(hr);
      }
      rows.forEach(i => {
        const tr = h('tr', {class: related && !related.has(i.id) ? 'dim' : null, 'data-inst-row':i.id},
          h('th', {class:'who'}, h('button', {type:'button', class:'linkbtn', tip:[i.id + ' · ' + personaName(i.persona), '点击查看这位作者的明细'], on:{click(){ goInstance(i.id); }}}, h('span', {class:'whoid'}, i.id), personaName(i.persona))));
        const cols = j.shared ? j.steps.map(s => taskOf(i, s.id)) : i.tasks.concat(new Array(Math.max(0, j.width - i.tasks.length)).fill(null));
        cols.forEach(t => {
          if (!t){ tr.append(h('td', null, '')); return; }
          const kind = cellKind(i, t);
          const sel = S.step && S.step.journey === j.key && S.step.step === (j.shared ? t.id : i.id + ':' + t.id);
          tr.append(h('td', null, h('button', {type:'button', class:'cellbtn' + (sel && (!S.step.inst || S.step.inst === i.id) ? ' sel' : '') + (i.status === 'done' && t.outcome && !t.valid ? ' inv' : ''), tip:cellTip(i, t, kind), 'aria-label':i.id + ' ' + t.id + ' ' + OUT[kind].name,
            on:{click(){ goStep(g, j.key, j.shared ? t.id : i.id + ':' + t.id, i.id); }}}, tile(kind), j.shared ? null : h('span', null, t.id))));
        });
        tb.append(tr);
      });
      table.append(thead, tb);
      card.append(h('div', {class:'scroll'}, table));
      if (S.step && S.step.journey === j.key) card.append(stepDetail(j, rows));
    });
    if (!shown) card.append(h('p', {class:'muted'}, '当前筛选下这一组没有作者实例。'));
    body.append(card); any = true;
  });
  if (!any) body.append(emptyBox('没有可显示的组。', '请调整上方的组别筛选。'));
}
function stepDetail(j, rows){
  const box = h('div', {class:'stepdetail', id:'stepdetail'});
  let pairs, title, intent, completion;
  if (j.shared){
    const s = j.steps.find(x => x.id === S.step.step); if (!s) return box;
    pairs = rows.map(i => ({i:i, t:taskOf(i, s.id)})).filter(x => x.t);
    title = s.id + ' · ' + s.short; intent = s.intent; completion = s.completion;
  } else {
    const parts = S.step.step.split(':'); const i = byId[parts[0]]; const t = i ? taskOf(i, parts[1]) : null; if (!t) return box;
    pairs = [{i:i, t:t}]; title = i.id + ' 的 ' + t.id + ' · ' + t.short; intent = t.intent; completion = t.completion;
  }
  box.append(h('h3', null, title, h('span', {class:'muted small', style:'font-weight:500'}, pairs.length + ' 位作者'), h('button', {type:'button', class:'closebtn', on:{click(){ S.step = null; renderJourney(); }}}, '收起')));
  box.append(h('dl', {class:'kv'}, h('dt', null, '作者想做的事'), h('dd', null, intent || '—'), h('dt', null, '做成的标准'), h('dd', null, completion || '—')));
  const rank = {failed:0, abandoned:1, partial:2, rescued:3, success:4};
  pairs.sort((a, b) => (rank[a.t.outcome] == null ? 9 : rank[a.t.outcome]) - (rank[b.t.outcome] == null ? 9 : rank[b.t.outcome]) || natural(a.i.id, b.i.id));
  pairs.forEach(x => {
    const kind = cellKind(x.i, x.t);
    box.append(h('div', {class:'sdrow', style: S.step.inst === x.i.id ? 'box-shadow:inset 3px 0 0 var(--ink); padding-left:10px' : null},
      h('div', {class:'side'}, h('b', null, x.i.id + ' · ' + personaName(x.i.persona)), badge(kind), x.i.status === 'done' ? vbadge(x.t.verdict) : null,
        h('span', {class:'muted small'}, x.t.duration_ms != null ? '用时 ' + dur(x.t.duration_ms) + ' · ' + x.t.actions + ' 次操作' : '还没有起止记录'),
        h('button', {type:'button', class:'linkbtn small', on:{click(){ goInstance(x.i.id, x.t.id); }}}, '看这位作者的全程')),
      h('div', null,
        x.t.stop ? h('div', null, h('span', {class:'muted'}, '停下的原因：'), x.t.stop) : null,
        x.t.feedback ? h('div', {class:'say'}, h('div', {class:'who'}, '作者在屏幕上看到的'), longText(x.t.feedback, 3)) : (x.i.status === 'done' ? null : h('div', {class:'muted'}, '结果尚未交回。')),
        evList(x.t.evidence.concat(x.t.shots), x.i.id))));
  });
  return box;
}

/* ---------- personas ---------- */
function renderPersonas(){
  const body = clear($('#sec-personas .body'));
  const ids = Object.keys(D.personas).sort(natural).filter(p => !S.persona || p === S.persona);
  D.instances.forEach(i => { if (i.persona && ids.indexOf(i.persona) < 0 && (!S.persona || i.persona === S.persona)) ids.push(i.persona); });
  const table = h('table', null, h('thead', null, h('tr', null, h('th', null, '作者画像'), h('th', null, '所在组'), h('th', {class:'n'}, '完成实例'), h('th', {class:'n'}, '有效任务'), h('th', null, '结果构成'), ORDER.map(k => h('th', {class:'n'}, OUT[k].name)), h('th', null, '卡住的步骤（失败或放弃）'))));
  const tb = h('tbody'); let rowsShown = 0;
  ids.forEach(pid => {
    const insts = D.instances.filter(i => i.persona === pid && (!S.groups.size || S.groups.has(i.group)));
    if (!insts.length && S.groups.size) return;
    rowsShown++;
    const done = insts.filter(i => i.status === 'done'); const c = countOutcomes(done.flatMap(i => i.tasks));
    const stuck = [];
    done.forEach(i => i.tasks.forEach(t => { if (t.valid && (t.outcome === 'failed' || t.outcome === 'abandoned')) stuck.push({i:i, t:t}); }));
    const p = D.personas[pid] || {};
    const groups = Array.from(new Set(insts.map(i => i.group))).sort();
    tb.append(h('tr', {'data-persona-row':pid},
      h('th', null, h('div', {class:'pname'}, personaName(pid), h('span', {class:'muted small', style:'font-weight:400'}, '  ' + pid)), p.ai_attitude ? h('div', {class:'pnote', style:'font-weight:400'}, '对助手的态度：' + p.ai_attitude) : null),
      h('td', {style:'white-space:nowrap'}, groups.length ? groups.map(g => h('span', {class:'tag', style:'margin-right:3px', tip:[groupName(g)]}, g)) : h('span', {class:'zero'}, '—')),
      h('td', {class:'n'}, done.length, h('span', {class:'muted'}, ' / ' + insts.length)), numCell(c.total), h('td', {class:'barcell'}, segbar(c)),
      ORDER.map(k => numCell(c[k])),
      h('td', null, stuck.length ? stuck.map(x => h('button', {type:'button', class:'stepchip', tip:[OUT[x.t.outcome].name, x.i.id + ' ' + x.t.id + '：' + (x.t.intent || ''), '点击查看这一步'], on:{click(){ jumpToStep(x.i, x.t); }}}, tile(x.t.outcome, true), x.i.id + ' ' + x.t.id)) : h('span', {class:'zero'}, c.total ? '没有' : '—'))));
  });
  table.append(tb);
  body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '画像 × 任务结果')), outcomeLegend(), rowsShown ? h('div', {class:'scroll'}, table) : h('p', {class:'muted'}, '当前筛选下没有画像。')));

  const src = shownIssues();
  const cats = L.category_order.filter(c => src.items.some(x => x.category === c));
  src.items.forEach(x => { if (x.category && cats.indexOf(x.category) < 0) cats.push(x.category); });
  const card = h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '画像 × 问题分类'), src.formal ? null : h('span', {class:'cand'}, '候选，未定级、未去重'),
    h('span', {class:'scale sp'}, '少', h('i', {style:'background:var(--h1)'}), h('i', {style:'background:var(--h2)'}), h('i', {style:'background:var(--h3)'}), h('i', {style:'background:var(--h4)'}), h('i', {style:'background:var(--h5)'}), '多')));
  card.append(h('p', {class:'muted small'}, src.formal ? '格子里是影响到这类作者的发现条数。点一个格子，即按这个画像和分类筛选整页。' : '正式的发现清单还没有生成。这里先用各实例复核记录里的候选问题，按提出它的作者画像计数；同一个问题在多位作者那里出现会重复计数。点一个格子，即按这个画像和分类筛选整页。'));
  if (!src.items.length || !cats.length) card.append(h('p', {class:'muted'}, '当前筛选下没有可计数的问题。'));
  else {
    const count = (pid, cat) => src.items.filter(x => x.category === cat && (src.formal ? x.personas.indexOf(pid) >= 0 : x.persona === pid)).length;
    const pids = ids.filter(pid => cats.some(c => count(pid, c)));
    let max = 0; pids.forEach(pid => cats.forEach(c => { max = Math.max(max, count(pid, c)); }));
    const t = h('table', {class:'heat'}, h('thead', null, h('tr', null, h('th', null, ''), cats.map(c => h('th', {tip:[catName(c), CAT[c] ? CAT[c].desc : '']}, catName(c))), h('th', {class:'n'}, '合计'))));
    const b = h('tbody');
    pids.forEach(pid => {
      let total = 0;
      const tr = h('tr', null, h('th', {style:'font-weight:500; white-space:nowrap'}, personaName(pid)));
      cats.forEach(c => { const n = count(pid, c); total += n; const bin = n ? Math.max(1, Math.ceil(n * 5 / max)) : 0;
        tr.append(h('td', null, n ? h('button', {type:'button', class:'hc b' + bin, tip:[n + ' 条', personaName(pid) + ' × ' + catName(c), '点击按此筛选'], on:{click(){ setFilter({persona:pid, cat:c}); $('#sec-findings').scrollIntoView({behavior:'smooth'}); }}}, n) : h('span', {class:'hc z'}, '·'))); });
      tr.append(h('td', {class:'n'}, total)); b.append(tr);
    });
    t.append(b); card.append(h('div', {class:'scroll'}, t));
  }
  body.append(card);
}
function jumpToStep(inst, task){
  const j = D.journeys.find(x => x.instances.indexOf(inst.id) >= 0); if (!j) return;
  S.step = {journey:j.key, step:j.shared ? task.id : inst.id + ':' + task.id, inst:inst.id};
  renderJourney(); const el = document.getElementById('stepdetail'); if (el) el.scrollIntoView({behavior:'smooth', block:'center'});
}

/* ---------- findings ---------- */
function renderFindings(){
  const body = clear($('#sec-findings .body'));
  const src = shownIssues(); const items = src.items;
  const totalAll = src.formal ? D.findings.length : allCandidates().length;
  if (!src.formal) body.append(h('div', {class:'empty', id:'findings-empty', style:'margin-bottom:14px'}, h('b', null, '正式的发现清单还没有生成。'), ' 去重、定级和复现完成后，这里会列出每条发现的步骤、预期与实际、复现记录和验收标准。在此之前，下面先展示各实例独立复核者记下的候选问题：', h('b', null, '候选，未定级、未去重'), '，严重度只是复核者的初步估计，同一问题会在多位作者名下重复出现。'));
  else if (!D.findings.length) body.append(h('div', {class:'empty', id:'findings-empty', style:'margin-bottom:14px'}, h('b', null, '发现清单是空的。'), ' 清单文件已生成，但里面还没有条目。'));
  const sevOrder = Object.keys(L.severities).concat(['']);
  const sevKey = x => L.severities[x.severity] ? x.severity : '';
  if (items.length){
    const cats = []; items.forEach(x => { const c = x.category || ''; if (cats.indexOf(c) < 0) cats.push(c); });
    const rows = cats.map(c => { const r = {cat:c, total:0}; sevOrder.forEach(s => r[s] = 0); items.forEach(x => { if ((x.category || '') === c){ r[sevKey(x)]++; r.total++; } }); return r; }).sort((a, b) => b.total - a.total);
    const max = Math.max.apply(null, rows.map(r => r.total));
    const hasUnrated = rows.some(r => r['']);
    const t = h('table', null, h('thead', null, h('tr', null, h('th', null, '问题分类'), h('th', null, '条数（按严重度分段）'), Object.keys(L.severities).map(s => h('th', {class:'n', tip:[s, L.severities[s]]}, s)), hasUnrated ? h('th', {class:'n'}, '未定级') : null, h('th', {class:'n'}, '合计'))));
    const b = h('tbody');
    rows.forEach(r => {
      const bar = h('div', {class:'sevbar', style:'width:' + Math.max(4, r.total * 100 / max) + '%', role:'img', 'aria-label':catName(r.cat) + ' ' + r.total + ' 条'});
      sevOrder.forEach(s => { if (r[s]) bar.append(h('i', {class:s ? 'sv-' + s : 'sv-x', style:'flex:' + r[s] + ' 0 0', tabindex:'0', tip:[r[s] + ' 条', catName(r.cat) + ' · ' + (s || '未定级')]})); });
      b.append(h('tr', null, h('th', {tip:[catName(r.cat), CAT[r.cat] ? CAT[r.cat].desc : '']}, h('button', {type:'button', class:'linkbtn', on:{click(){ setFilter({cat: S.cat === r.cat ? '' : r.cat}); }}}, catName(r.cat))), h('td', {class:'barcell', style:'width:36%'}, bar), Object.keys(L.severities).map(s => numCell(r[s])), hasUnrated ? numCell(r['']) : null, h('td', {class:'n'}, r.total)));
    });
    t.append(b);
    body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '问题分类 × 严重度'), src.formal ? null : h('span', {class:'cand'}, '候选，未定级、未去重'),
      h('span', {class:'legend sp', style:'margin:0'}, Object.keys(L.severities).map(s => h('span', {class:'sev', style:'font-weight:500', tip:[s, L.severities[s]]}, h('i', {class:'sv-' + s}), s)), hasUnrated ? h('span', {class:'sev', style:'font-weight:500'}, h('i', {class:'sv-x'}), '未定级') : null)),
      h('div', {class:'scroll'}, t), h('p', {class:'muted small', style:'margin:8px 0 0'}, '颜色越深越严重。点分类名称可按该分类筛选。')));
  }
  body.append(h('p', {class:'countline'}, src.formal ? '发现 ' : '候选问题 ', h('b', {id:'finding-count', 'data-count':items.length}, items.length), ' 条', items.length !== totalAll ? '（共 ' + totalAll + ' 条，已筛选）' : '', (S.repro || S.rq) && !src.formal ? '。候选问题没有复现状态和研究问题编号，所以这两项筛选下没有结果。' : ''));
  const list = h('div', {id:'finding-list', 'data-count':items.length});
  const sorted = items.slice().sort((a, b) => sevOrder.indexOf(sevKey(a)) - sevOrder.indexOf(sevKey(b)) || (b.seen || 0) - (a.seen || 0) || natural(a.id || a.session, b.id || b.session));
  const CAP = 30; const showAll = S.listAll || sorted.length <= CAP;
  (showAll ? sorted : sorted.slice(0, CAP)).forEach(x => list.append(src.formal ? findingCard(x) : candidateCard(x)));
  if (!showAll) list.append(h('button', {type:'button', class:'tabletoggle', id:'finding-more', on:{click(){ S.listAll = true; renderFindings(); }}}, '显示其余 ' + (sorted.length - CAP) + ' 条'));
  if (!items.length && totalAll) list.append(h('p', {class:'muted'}, '当前筛选下没有条目。'));
  body.append(list);
}
function lazyThumbs(det, holder, list, ctx){ let done = false; det.addEventListener('toggle', () => { if (det.open && !done){ done = true; const t = thumbs(list.slice(0, 12), ctx); if (t) holder.append(t); } }); }
function field(title, content, full){ if (content == null || content === '' || (Array.isArray(content) && !content.length)) return null; return h('div', {class: full ? 'full' : null}, h('h4', null, title), typeof content === 'string' ? h('div', null, content) : content); }
function findingCard(f){
  const repro = L.repro[f.repro] || f.repro || '尚未尝试复现';
  const det = h('details', {class:'finding', 'data-finding':f.id});
  det.append(h('summary', null, sevBadge(f.severity), h('span', {class:'ftitle'}, h('span', {class:'muted', style:'font-weight:500'}, (f.id || '') + '  '), f.title || '（无标题）'),
    h('span', {class:'fright num'}, f.seen != null ? ['出现在 ', h('b', null, f.seen), f.attempts != null ? ' / ' + f.attempts + ' 个作者会话' : ' 个作者会话'] : null),
    h('span', {class:'fmeta'}, h('span', {class:'tag', tip:[catName(f.category), CAT[f.category] ? CAT[f.category].desc : '']}, catName(f.category)),
      h('span', null, '复现：' + repro + (f.repro_independent ? '（独立）' : '')), f.confidence ? h('span', null, '证据可信度：' + f.confidence) : null,
      f.groups.length ? h('span', null, '组别：' + f.groups.join('、')) : null, f.personas.length ? h('span', null, '画像：' + f.personas.map(personaName).join('、')) : null,
      f.rq.length ? h('span', null, '研究问题 ' + f.rq.join('、')) : null)));
  const bodyEl = h('div', {class:'fbody'});
  const olist = arr => h('ol', null, arr.map(s => h('li', null, s)));
  add(bodyEl, [
    field('概要', f.summary, true),
    field('谁会遇到', f.who, true),
    field('前提', f.preconditions, true),
    field('步骤', f.steps.length ? olist(f.steps) : null, true),
    field('预期', f.expected), field('实际', f.actual),
    field('证据口径', f.strength || (f.seen != null ? (f.attempts != null ? f.attempts + ' 个作者会话里有 ' + f.seen + ' 个出现' : f.seen + ' 个作者会话出现') : null), true),
    field('限制', f.caveats, true),
    field('绕行办法', f.workaround),
    field('是否有意设计', f.design),
    field('定级备注', f.severity_note, true),
    field('产品仓库里是否已知', f.known, true),
    field('等作者决定', f.decision, true),
    field('可能原因', f.cause && f.cause.text ? f.cause.text + (f.cause.verified === true ? '（已核实）' : f.cause.verified === false ? '（推测，未核实）' : '') : null, true),
    field('复现记录', f.repro_attempts.length ? h('ul', null, f.repro_attempts.map(a => h('li', null, (a.by ? a.by + '：' : '') + (a.result || '') + (a.session ? '（记录 ' + a.session + '）' : ''), a.note ? h('div', {class:'muted'}, a.note) : null, evList(a.evidence, null)))) : h('span', {class:'muted'}, repro + '，还没有复现记录。'), true),
    field('验收标准', f.acceptance.length ? h('ul', null, f.acceptance.map(s => h('li', null, s))) : null, true),
    field('对应的回归用例', f.regression_link ? evList([f.regression_link], null) : f.regression, true),
    field('完整记录', f.full_record ? evList([f.full_record], null) : null, true),
    field('出现在这些作者实例', f.sessions.length ? h('div', {class:'evs'}, f.sessions.map(s => byId[s] ? h('button', {type:'button', class:'stepchip', on:{click(){ goInstance(s); }}}, s + ' · ' + personaName(byId[s].persona)) : h('span', {class:'tag'}, s))) : null, true)]);
  const evBox = h('div', {class:'full'}, h('h4', null, '证据'), f.evidence.length ? evList(f.evidence, null) : h('span', {class:'muted'}, '没有列出证据。'));
  bodyEl.append(evBox); det.append(bodyEl); lazyThumbs(det, evBox, f.evidence, null);
  return det;
}
function candidateCard(c){
  const det = h('details', {class:'finding', 'data-candidate':c.session});
  det.append(h('summary', null, sevBadge(c.severity, true), h('span', {class:'ftitle'}, c.title || '（无标题）'), h('span', {class:'fright'}, h('span', {class:'cand'}, '候选，未定级')),
    h('span', {class:'fmeta'}, h('span', {class:'tag', tip:[catName(c.category), CAT[c.category] ? CAT[c.category].desc : '']}, catName(c.category)), h('span', null, '来自 ' + c.session + ' · ' + personaName(c.persona)), h('span', null, groupName(c.group)))));
  const bodyEl = h('div', {class:'fbody'});
  add(bodyEl, [field('发生了什么', c.what, true), field('作者的预期', c.expected), field('会不会是测试造成的假象', c.risk),
    h('div', {class:'full'}, h('button', {type:'button', class:'linkbtn small', on:{click(){ goInstance(c.session); }}}, '看 ' + c.session + ' 的全程'))]);
  const evBox = h('div', {class:'full'}, h('h4', null, '证据'), c.evidence.length ? evList(c.evidence, null) : h('span', {class:'muted'}, '没有列出证据。'));
  bodyEl.append(evBox); det.append(bodyEl); lazyThumbs(det, evBox, c.evidence, null);
  return det;
}

/* ---------- instances ---------- */
function renderInstances(){
  const body = clear($('#sec-instances .body'));
  const list = D.instances.filter(instPass); const related = relatedSessions();
  const picker = h('div', {class:'picker', id:'instance-list', 'data-count':list.length, role:'group', 'aria-label':'作者实例'});
  if (!list.length){ body.append(picker, emptyBox('当前筛选下没有作者实例。', '请调整上方的组别或画像。')); return; }
  if (!S.inst || !list.some(i => i.id === S.inst)) S.inst = (list.find(i => i.status === 'done' && (!related || related.has(i.id))) || list.find(i => i.status === 'done') || list[0]).id;
  list.forEach(i => {
    const c = countOutcomes(i.tasks);
    const st = i.status === 'done' ? c.success + '/' + c.total + ' 成功' : i.status === 'running' ? '进行中' : '未开始';
    picker.append(h('button', {type:'button', class:'pick' + (related && !related.has(i.id) ? ' dim' : ''), 'aria-pressed': i.id === S.inst ? 'true' : 'false', 'data-inst':i.id, tip:[i.id + ' · ' + personaName(i.persona), groupName(i.group), st],
      on:{click(){ S.inst = i.id; renderInstances(); }}}, h('b', null, i.id), personaName(i.persona), h('span', {class:'st'}, st)));
  });
  body.append(h('p', {class:'countline'}, '作者实例 ', h('b', {id:'instance-count'}, list.length), ' 个', list.length !== D.instances.length ? '（共 ' + D.instances.length + ' 个，已筛选）' : '', related ? '；与当前筛选出的发现无关的实例已变淡' : ''), picker);
  body.append(instancePanel(byId[S.inst]));
}
function stat(label, value, unit, sub){ return h('div', {class:'stat'}, h('div', {class:'lab'}, label), h('div', {class:'val'}, value, unit ? h('small', null, ' ' + unit) : null), sub ? h('div', {class:'sub'}, sub) : null); }
function instancePanel(i){
  const card = h('div', {class:'card', id:'instance-panel', 'data-inst':i.id});
  const p = D.personas[i.persona] || {};
  card.append(h('div', {class:'cardhead'}, h('h3', null, i.id + ' · ' + personaName(i.persona)), h('span', {class:'tag'}, groupName(i.group)), i.mode ? h('span', {class:'tag'}, L.modes[i.mode] || i.mode) : null,
    h('span', {class:'tag strong'}, i.status === 'done' ? '已交结果' : i.status === 'running' ? '进行中，结果未交回' : '尚未开始')));
  card.append(h('dl', {class:'kv'},
    i.goal ? [h('dt', null, '目标'), h('dd', null, i.goal)] : null,
    i.seed ? [h('dt', null, '手里的素材'), h('dd', null, i.seed)] : null,
    p.experience ? [h('dt', null, '这类作者'), h('dd', null, p.experience + '；' + (p.ai_attitude || ''))] : null,
    (i.abandon || p.abandon) ? [h('dt', null, '什么时候会放弃'), h('dd', null, i.abandon || p.abandon)] : null));
  if (i.status === 'planned'){ card.append(emptyBox('这个实例还没有开始。', '开始之后这里会出现任务时间线和截图。')); return card; }
  const c = countOutcomes(i.tasks); const reqs = i.requests; const waits = reqs.map(r => r.wait_ms).filter(v => v != null);
  const tiles = h('div', {class:'tiles'},
    stat('有效任务', i.status === 'done' ? c.total : '—', i.status === 'done' ? '个' : '', i.status === 'done' ? '其中成功 ' + c.success + ' 个' : '结果交回后计数'),
    stat('浏览器操作', i.actions, '次', '看屏幕、截图、等待不算'),
    stat('向助手提问', reqs.length, '次', i.rejected_sends.length ? '另有 ' + i.rejected_sends.length + ' 次发送被拒' : (i.real_model_runs ? i.real_model_runs + ' 次有服务端用量记录' : '')),
    stat('等助手回复合计', waits.length ? dur(sum(waits)) : '—', '', waits.length ? '最长一次 ' + dur(Math.max.apply(null, waits)) : ''),
    i.first_prose_actions != null ? stat('写下第一段', '第 ' + i.first_prose_actions, '个操作', '作者自述') : null,
    i.first_help_request_actions != null ? stat('第一次求助', '第 ' + i.first_help_request_actions, '个操作', '作者自述') : null,
    stat('截图', i.shot_count, '张'));
  card.append(tiles);
  card.append(gantt(i));
  i.tasks.forEach(t => card.append(taskBlock(i, t)));
  const fold = (title, n, content) => n ? h('details', {class:'fold'}, h('summary', null, title + '（' + n + '）'), content) : null;
  const noteList = arr => h('ul', null, arr.map(f => h('li', null, f.what || '', f.where ? h('div', {class:'muted small'}, '位置：' + f.where) : null, f.expected ? h('div', {class:'muted small'}, '预期：' + f.expected) : null, f.actual ? h('div', {class:'muted small'}, '实际：' + f.actual) : null, evList(f.evidence, i.id))));
  add(card, [fold('作者记下的不顺手之处', i.frictions.length, noteList(i.frictions)),
    fold('与作者预期不符之处', i.mismatches.length, noteList(i.mismatches)),
    fold('顺利的地方（作者自述）', i.worked_well.length, h('ul', null, i.worked_well.map(w => h('li', null, w)))),
    fold('顺利的地方（复核者确认）', i.review_worked_well.length, h('ul', null, i.review_worked_well.map(w => h('li', null, w)))),
    fold('作者做的取舍', i.edit_decisions.length, h('ul', null, i.edit_decisions.map(w => h('li', null, w)))),
    fold('向助手的每次提问', reqs.length, requestTable(reqs, false))]);
  return card;
}
function gantt(i){
  const spans = i.tasks.filter(t => t.start); if (!spans.length) return h('p', {class:'muted'}, '还没有任务起止记录。');
  const t0 = Math.min.apply(null, spans.map(t => Date.parse(t.start)));
  const ends = spans.map(t => Date.parse(t.end || t.start)).concat(i.requests.map(r => r.sent_at && r.wait_ms != null ? Date.parse(r.sent_at) + r.wait_ms : 0));
  const t1 = Math.max(Math.max.apply(null, ends), t0 + 1000); const span = t1 - t0;
  const pos = ms => Math.max(0, Math.min(100, (ms - t0) * 100 / span));
  const box = h('div', {class:'gantt', role:'img', 'aria-label':'任务时间线，明细见下方各任务'});
  box.append(h('div', {class:'cardhead', style:'margin:8px 0 2px'}, h('h4', {style:'margin:0'}, '任务时间线'), h('span', {class:'legend sp', style:'margin:0'}, h('span', {class:'key'}, h('i', {style:'background:var(--good); height:8px; width:18px'}), '任务用时，颜色与图标表示结果'), h('span', {class:'key'}, h('i', {style:'background:var(--ink); height:3px; width:18px'}), '其中在等助手回复'))));
  i.tasks.forEach(t => {
    const kind = i.status === 'done' ? (t.outcome || 'none') : (t.start ? 'running' : 'none');
    const track = h('div', {class:'gt'});
    if (t.start){
      const a = Date.parse(t.start), b = t.end ? Date.parse(t.end) : t1;
      track.append(h('div', {class:'gbar t-' + kind, style:'left:' + pos(a) + '%; width:' + Math.max(0.4, pos(b) - pos(a)) + '%', tabindex:'0', tip:[t.duration_ms != null ? dur(t.duration_ms) : '还没结束', t.id + ' · ' + OUT[kind].name, clock(t.start, true) + ' – ' + (t.end ? clock(t.end, true) : ''), t.actions + ' 次操作' + (t.requests ? ' · 向助手提问 ' + t.requests + ' 次，共等 ' + dur(t.wait_ms) : '')]}));
      i.requests.forEach(r => { if (r.task === t.id && r.sent_at && r.wait_ms != null){ const s = Date.parse(r.sent_at); track.append(h('div', {class:'gwait', style:'left:' + pos(s) + '%; width:' + Math.max(0.3, pos(s + r.wait_ms) - pos(s)) + '%', tip:[dur(r.wait_ms), '等助手回复', clock(r.sent_at, true) + ' 发出' + (r.before_cutoff ? ' · 含排队' : '')]})); } });
    }
    box.append(h('div', {class:'grow2'}, h('div', {class:'gl'}, tile(kind, true), h('b', null, t.id), h('span', {class:'gname muted'}, t.short)), track, h('div', {class:'gd'}, t.duration_ms != null ? dur(t.duration_ms) : '—')));
  });
  box.append(h('div', {class:'gaxis'}, h('span', null, ''), h('div', {class:'ticks'}, h('span', null, clock(new Date(t0).toISOString(), true)), h('span', null, clock(new Date(t0 + span / 2).toISOString(), true)), h('span', null, clock(new Date(t1).toISOString(), true))), h('span', {style:'text-align:right'}, '北京时间')));
  return box;
}
function taskBlock(i, t){
  const kind = i.status === 'done' ? (t.outcome || 'none') : (t.start ? 'running' : 'none');
  const facts = [];
  if (t.duration_ms != null) facts.push('用时 ' + dur(t.duration_ms));
  if (t.start) facts.push(t.actions + ' 次操作' + (t.errors ? '（' + t.errors + ' 次没点上或报错）' : ''));
  if (t.requests) facts.push('向助手提问 ' + t.requests + ' 次，共等 ' + dur(t.wait_ms));
  if (t.misoperations) facts.push('作者自报误操作 ' + t.misoperations + ' 次');
  const block = h('div', {class:'task', id:'task-' + i.id + '-' + t.id},
    h('div', {class:'thead'}, tile(kind, true), h('span', {class:'tid'}, t.id + ' · ' + t.short), i.status === 'done' && t.outcome && !t.valid ? h('span', {class:'tag', tip:['不计入有效任务', '其间真实操作不足两次，或缺少起止标记，或任务未在任务单里定义']}, '不计入有效任务') : null, h('span', {class:'tfacts'}, facts.join(' · '))),
    h('div', {class:'full muted small'}, t.intent ? '想做的事：' + t.intent : null, t.completion ? h('div', null, '做成的标准：' + t.completion) : null),
    h('div', {class:'say'}, h('div', {class:'who'}, '作者自述', badge(kind)), t.stop ? h('div', null, h('span', {class:'muted'}, '停下的原因：'), t.stop) : null, longText(t.what, 4) || (i.status === 'done' ? h('span', {class:'muted'}, '没有自述。') : h('span', {class:'muted'}, '结果尚未交回。')), t.feedback ? h('div', {style:'margin-top:6px'}, h('div', {class:'who'}, '屏幕上看到的'), longText(t.feedback, 4)) : null),
    h('div', {class:'say'}, h('div', {class:'who'}, '独立复核', vbadge(t.verdict)), longText(t.verdict_note, 6) || h('span', {class:'muted'}, i.reviewed ? '复核记录里没有这一步。' : '这个实例还没有独立复核。')));
  const ev = t.evidence.concat(t.shots);
  if (ev.length) block.append(h('div', {class:'full'}, evList(ev.filter(e => !(e.i && e.x)), i.id), thumbs(ev, i.id)));
  return block;
}
function requestTable(reqs, withInst){
  const t = h('table', null, h('thead', null, h('tr', null, withInst ? h('th', null, '作者实例') : null, h('th', null, '任务'), h('th', null, '发出时间'), h('th', {class:'n'}, '页面等待'), h('th', {class:'n', tip:['其中排队', '请求创建到模型开始处理之间的时间，由服务端记录里的编号时间推算']}, '其中排队'), h('th', {class:'n'}, '模型处理'), h('th', {class:'n', tip:['模型读入 / 写出量', '服务端报告的 token 数']}, '读入 / 写出'), h('th', null, '结果'))));
  const b = h('tbody');
  reqs.forEach(r => b.append(h('tr', null, withInst ? h('td', null, h('button', {type:'button', class:'linkbtn', on:{click(){ goInstance(r.session, r.task); }}}, r.session)) : null, h('td', null, r.task || '—'),
    h('td', {class:'num'}, clock(r.sent_at, true), r.before_cutoff ? h('span', {class:'tag', style:'margin-left:6px', tip:['含排队', '发出时后台只有一个处理进程，属于测试限制']}, '含排队') : null),
    h('td', {class:'n'}, dur(r.wait_ms)), h('td', {class:'n'}, r.queue_ms != null ? dur(r.queue_ms) : '—'), h('td', {class:'n'}, r.model_ms != null ? dur(r.model_ms) : '—'),
    h('td', {class:'n'}, r.in_tokens != null ? r.in_tokens.toLocaleString('en-US') + ' / ' + (r.out_tokens || 0).toLocaleString('en-US') : '—'),
    h('td', null, r.cancelled || r.state === 'cancelled' ? '作者取消' : r.state === 'completed' ? '已回复' : r.state ? r.state : (r.wait_ms != null ? '已结束（无服务端记录）' : '—')))));
  t.append(b); return h('div', {class:'scroll'}, t);
}

/* ---------- waiting time ---------- */
const BINS = [0, 15, 30, 45, 60, 90, 120, 180, Infinity];
function renderWait(){
  const body = clear($('#sec-wait .body'));
  const all = D.instances.filter(instPass).flatMap(i => i.requests.map(r => Object.assign({group:i.group}, r))).filter(r => r.wait_ms != null);
  const after = all.filter(r => !r.before_cutoff), before = all.filter(r => r.before_cutoff);
  body.append(h('div', {class:'note'}, h('b', null, '测试限制：'), ' 北京时间 ' + clock(D.queue_cutoff) + ' 之前，后台只有一个处理进程，多位作者同时提问会互相排队；这段时间的等待不能当作一位作者单独使用时的速度。图中把它们用灰色分开显示，取消上方“含排队时段的助手请求”即可去掉。之后的请求也可能有少量排队，逐条的排队时间见下方表格。'));
  if (!all.length){ body.append(emptyBox('当前筛选下还没有助手请求的记录。', '作者向写作助手提问之后，这里会出现等待时间的分布。')); renderLatencyTable(body); return; }
  const shown = S.queued ? all : after; const vals = shown.map(r => r.wait_ms);
  const med = pctl(vals, 0.5), p90 = pctl(vals, 0.9);
  body.append(h('div', {class:'tiles'},
    stat('计入的请求', shown.length, '次', S.queued ? '其中 ' + before.length + ' 次含排队' : '已去掉 ' + before.length + ' 次含排队的请求'),
    stat('等待的中位数', vals.length ? dur(med) : '—', '', '一半的请求在这个时间内回复完'),
    stat('九成请求不超过', vals.length ? dur(p90) : '—'),
    stat('最长一次', vals.length ? dur(Math.max.apply(null, vals)) : '—'),
    stat('不含排队时段的中位数', after.length ? dur(pctl(after.map(r => r.wait_ms), 0.5)) : '—', '', after.length + ' 次请求')));
  const bins = []; for (let k = 0; k < BINS.length - 1; k++) bins.push({lo:BINS[k], hi:BINS[k + 1], a:0, b:0});
  shown.forEach(r => { const s = r.wait_ms / 1000; const bin = bins.find(x => s >= x.lo && s < x.hi) || bins[bins.length - 1]; if (r.before_cutoff) bin.b++; else bin.a++; });
  const label = x => x.hi === Infinity ? x.lo + '+' : x.lo + '–' + x.hi;
  const max = Math.max(1, Math.max.apply(null, bins.map(x => x.a + x.b)));
  const step = max <= 4 ? 1 : max <= 10 ? 2 : max <= 20 ? 5 : max <= 50 ? 10 : Math.ceil(max / 5 / 10) * 10; const top = Math.ceil(max / step) * step;
  const card = h('div', {class:'card'});
  const toggle = h('button', {type:'button', class:'tabletoggle sp', 'aria-pressed':S.histTable ? 'true' : 'false', on:{click(){ S.histTable = !S.histTable; renderWait(); }}}, S.histTable ? '看图' : '看表格');
  card.append(h('div', {class:'cardhead'}, h('h3', null, '等待时间分布'), h('span', {class:'legend', style:'margin:0'}, h('span', {class:'key'}, h('i', {style:'background:var(--s1)'}), clock(D.queue_cutoff) + ' 之后发出'), S.queued ? h('span', {class:'key'}, h('i', {style:'background:var(--demph)'}), clock(D.queue_cutoff) + ' 之前发出（含排队）') : null), toggle));
  if (S.histTable){
    const t = h('table', null, h('thead', null, h('tr', null, h('th', null, '等待时间（秒）'), h('th', {class:'n'}, clock(D.queue_cutoff) + ' 之后'), S.queued ? h('th', {class:'n'}, clock(D.queue_cutoff) + ' 之前（含排队）') : null, h('th', {class:'n'}, '合计'))));
    const b = h('tbody'); bins.forEach(x => b.append(h('tr', null, h('th', null, label(x)), numCell(x.a), S.queued ? numCell(x.b) : null, numCell(x.a + x.b)))); t.append(b); card.append(h('div', {class:'scroll'}, t));
  } else {
    const hist = h('div', {class:'hist', role:'img', 'aria-label':'等待时间分布，数值见“看表格”'});
    const yax = h('div', {class:'yax'}), plot = h('div', {class:'plot'});
    for (let v = 0; v <= top; v += step){ const y = v * 100 / top; yax.append(h('span', {style:'bottom:' + y + '%'}, v)); if (v) plot.append(h('div', {class:'gl', style:'bottom:' + y + '%'})); }
    const cols = h('div', {class:'cols'});
    bins.forEach(x => { const n = x.a + x.b;
      const col = h('div', {class:'col', tabindex:'0', tip:[n + ' 次请求', '等待 ' + label(x) + ' 秒', clock(D.queue_cutoff) + ' 之后：' + x.a + ' 次', S.queued ? clock(D.queue_cutoff) + ' 之前（含排队）：' + x.b + ' 次' : null]});
      if (n) col.append(h('div', {class:'cap'}, n));
      if (x.b) col.append(h('div', {class:'hb b' + ' topmost', style:'height:' + (x.b * 100 / top) + '%'}));
      if (x.a) col.append(h('div', {class:'hb a' + (x.b ? '' : ' topmost'), style:'height:' + (x.a * 100 / top) + '%'}));
      cols.append(col); });
    plot.append(cols); hist.append(yax, plot);
    hist.append(h('div', {class:'xax'}, bins.map(x => h('span', null, label(x)))), h('div', {class:'xt'}, '页面等待时间（秒）；纵轴是请求次数'));
    card.append(hist);
  }
  card.append(h('details', {class:'fold'}, h('summary', null, '逐条请求（' + shown.length + '）'), requestTable(shown.slice().sort((a, b) => (a.sent_at || '').localeCompare(b.sent_at || '')), true)));
  body.append(card);
  renderLatencyTable(body);
}
function renderLatencyTable(body){
  const k = D.latency.kinds;
  if (!k.length){ body.append(emptyBox('页面响应速度的专门测量还没有数据。', '操作序列回放时会单独测量打字、保存、打开页面的用时（单用户，不受排队影响）。')); return; }
  const t = h('table', null, h('thead', null, h('tr', null, h('th', null, '测量项（操作序列回放时单独测量，单用户）'), h('th', {class:'n'}, '次数'), h('th', {class:'n'}, '中位数'), h('th', {class:'n'}, '九成不超过'), h('th', {class:'n'}, '最长'))));
  const b = h('tbody'); k.forEach(x => b.append(h('tr', null, h('th', null, x.name), numCell(x.n), h('td', {class:'n'}, msText(x.median_ms)), h('td', {class:'n'}, msText(x.p90_ms)), h('td', {class:'n'}, msText(x.max_ms))))); t.append(b);
  body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '页面响应速度'), h('span', {class:'muted small'}, '共 ' + D.latency.rows + ' 次测量；不随上方筛选变化')), h('div', {class:'scroll'}, t)));
}

/* ---------- sequences ---------- */
function renderSeq(){
  const body = clear($('#sec-seq .body')); const q = D.sequences; const rows = q.rows;
  if (!rows.length){ body.append(emptyBox('还没有操作序列的结果。', '序列回放完成后，这里会显示通过与不通过的数量和每条序列。')); return; }
  const R = L.seq_results; const counts = {}; Object.keys(R).forEach(k => counts[k] = 0); let other = 0;
  rows.forEach(r => { if (counts[r.result] != null) counts[r.result]++; else other++; });
  const target = D.targets.sequences;
  body.append(h('div', {class:'tiles'},
    stat('序列文件', rows.length, '条'), stat('去重后', q.counts.distinct_signatures, target ? '/ ' + target : '条', '操作特征相同的只算一条'),
    Object.keys(R).map(k => stat(R[k].name, counts[k], '条')), other ? stat('还没有结果', other, '条') : null,
    q.selfcheck ? stat('检查器自检', q.selfcheck.ok + ' / ' + q.selfcheck.cases, '', q.selfcheck.all ? '故意埋的错都被查出' : '有埋的错没被查出') : null));
  const bar = h('div', {class:'seg', style:'height:8px; max-width:520px', role:'img', 'aria-label':Object.keys(R).map(k => R[k].name + ' ' + counts[k]).join('，')});
  Object.keys(R).forEach(k => { if (counts[k]) bar.append(h('i', {class:'t-' + R[k].tone, style:'flex:' + counts[k] + ' 0 0', tabindex:'0', tip:[counts[k] + ' 条', R[k].name + ' · 占 ' + pct(counts[k], rows.length) + '%']})); });
  const t = h('table', null, h('thead', null, h('tr', null, h('th', null, '序列'), h('th', null, '回放脚本'), h('th', {class:'n'}, '随机种子'), h('th', {class:'n'}, '操作数'), h('th', null, '是否调用助手'), h('th', null, '注入的故障'), h('th', null, '结果'), h('th', {class:'n'}, '用时'), h('th', null, '记录'))));
  const b = h('tbody');
  const bad = rows.filter(r => r.result !== 'pass');
  bad.concat(rows.filter(r => r.result === 'pass')).forEach(r => { const res = R[r.result];
    b.append(h('tr', null, h('th', {class:'mono', tip:['操作特征', r.signature || '—']}, r.id || '—'), h('td', {class: L.seq_profiles[r.kind] ? null : 'mono'}, L.seq_profiles[r.kind] || r.kind || '—'), numCell(r.seed), numCell(r.ops), h('td', null, L.seq_links[r.link] || r.link || '—'), h('td', null, L.seq_faults[r.fault] || r.fault || '—'),
      h('td', null, res ? h('span', {class:'badge'}, h('span', {class:'tile sm t-' + res.tone}, icon(res.icon)), res.name) : (r.result || '还没有结果'), r.blocked ? h('div', {class:'muted small why'}, r.blocked) : null, r.failures.length ? h('div', {class:'muted small why'}, r.failures[0] + (r.failures.length > 1 ? '（另有 ' + (r.failures.length - 1) + ' 处）' : '')) : null),
      h('td', {class:'n'}, r.duration_ms != null ? dur(r.duration_ms) : '—'), h('td', null, r.file ? evLink(r.file, null) : '—'))); });
  t.append(b);
  body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '结果汇总'), h('span', {class:'legend sp', style:'margin:0'}, Object.keys(R).map(k => h('span', {class:'badge'}, h('span', {class:'tile sm t-' + R[k].tone}, icon(R[k].icon)), R[k].name)))), bar,
    h('details', {class:'fold', open: rows.length <= 20 || bad.length > 0}, h('summary', null, '每条序列（' + rows.length + '）' + (bad.length ? '，没有通过的 ' + bad.length + ' 条排在最前' : '')), h('div', {class:'scroll'}, t)), h('p', {class:'muted small', style:'margin:8px 0 0'}, '操作序列不随上方筛选变化。')));
}

/* ---------- controls ---------- */
const KEYS = {experiment:'实验', kind:'实验', arm:'分组', repetition:'第几次', repetitions:'重复次数', result:'结果', results:'结果', verdict:'判定', summary:'小结', conclusion:'结论', notes:'备注', note:'备注', steps:'步骤', step:'步骤', session:'记录', sessions:'记录', question:'问题', expected:'预期', observed:'实际', actual:'实际', evidence:'证据', arms:'各分组', name:'名称', title:'标题', description:'说明', count:'次数', total:'合计', pass:'通过', passed:'通过', failed:'未通过', sent:'作者发出的话', reply:'助手的回复', answer:'助手的回答', stance:'助手的立场', hypothesis:'假设', method:'做法', limitations:'限制', generated_at:'生成时间', sha:'被测版本'};
function keyName(k){ return KEYS[k] || k; }
function scalar(v){ return v === true ? '是' : v === false ? '否' : v == null ? '—' : String(v); }
function renderValue(v, depth){
  if (v == null || typeof v !== 'object') return h('span', null, scalar(v));
  if (Array.isArray(v)){
    if (!v.length) return h('span', {class:'muted'}, '（空）');
    if (v.every(x => x == null || typeof x !== 'object')) return h('span', null, v.map(scalar).join('、'));
    if (v.every(x => x && typeof x === 'object' && !Array.isArray(x)) && depth < 3){
      const keys = []; v.forEach(o => Object.keys(o).forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); }));
      const t = h('table', null, h('thead', null, h('tr', null, keys.map(k => h('th', null, keyName(k)))))); const b = h('tbody');
      v.forEach(o => b.append(h('tr', null, keys.map(k => h('td', null, renderValue(o[k], depth + 1)))))); t.append(b); return h('div', {class:'scroll'}, t);
    }
    return h('ul', null, v.map(x => h('li', null, renderValue(x, depth + 1))));
  }
  const dl = h('dl', {class:'kv'}); Object.keys(v).forEach(k => dl.append(h('dt', null, keyName(k)), h('dd', null, renderValue(v[k], depth + 1)))); return dl;
}
function renderControls(){
  const body = clear($('#sec-controls .body')); const c = D.controls;
  if (!c.files.length && !c.sessions.length){ body.append(emptyBox('三项对照实验还没有数据。', '实验结束并汇总后，这里会显示每项的结论和各次运行。')); return; }
  if (!c.files.length) body.append(h('div', {class:'empty', id:'controls-empty', style:'margin-bottom:14px'}, h('b', null, '对照实验的汇总结论还没有生成。'), ' 下面先列出已经开始的各次运行。'));
  c.files.forEach(f => body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '汇总：' + f.name), f.file ? h('span', {class:'sp'}, evLink(f.file, null)) : null), f.data != null ? renderValue(f.data, 0) : h('p', {class:'muted'}, '文件较大或无法读取，请直接打开。'))));
  if (c.sessions.length){
    const t = h('table', null, h('thead', null, h('tr', null, h('th', null, '运行'), h('th', null, '实验'), h('th', null, '分组'), h('th', {class:'n'}, '第几次'), h('th', {class:'n'}, '已向助手提问'), h('th', {class:'n', tip:['有服务端用量记录', '由服务端报告了模型用量的助手请求数；达到三次才算一次多轮实验']}, '其中有服务端用量记录'), h('th', null, '状态'), h('th', null, '备注'))));
    const b = h('tbody');
    c.sessions.forEach(s => b.append(h('tr', null, h('th', {class:'mono'}, s.id), h('td', {style:'white-space:nowrap'}, s.kind || '—'), h('td', {style:'white-space:nowrap'}, s.arm == null ? '—' : s.arm), h('td', {class:'n'}, s.repetition == null ? '—' : s.repetition), numCell(s.asked), numCell(s.real_runs),
      h('td', {style:'white-space:nowrap'}, s.counted ? h('span', {class:'badge'}, h('span', {class:'tile sm t-success'}, icon('check')), '计入多轮实验') : s.has_result ? '有结果，未计入' : '进行中'), h('td', {class:'small'}, s.notes || (s.stance ? '助手的立场：' + s.stance : '')))));
    t.append(b); body.append(h('div', {class:'card'}, h('div', {class:'cardhead'}, h('h3', null, '各次运行'), h('span', {class:'muted small'}, '不随上方筛选变化')), h('div', {class:'scroll'}, t)));
  }
}

/* ---------- glossary ---------- */
function renderGloss(){
  const body = clear($('#sec-gloss .body')); const grid = h('div', {class:'gloss'});
  const block = (title, rows) => h('div', {class:'card', style:'margin:0'}, h('h3', null, title), h('dl', null, rows));
  grid.append(block('任务结果', ORDER.concat(['running', 'none']).map(k => [h('dt', null, badge(k)), h('dd', null, OUT[k].desc)])));
  grid.append(block('独立复核的判定', Object.keys(VER).map(k => [h('dt', null, vbadge(k)), h('dd', null, VER[k].desc)])));
  grid.append(block('严重度', Object.keys(L.severities).map(s => [h('dt', null, sevBadge(s)), h('dd', null, L.severities[s])])));
  grid.append(block('问题分类', L.category_order.map(c => [h('dt', null, h('span', {class:'tag'}, CAT[c].name)), h('dd', null, CAT[c].desc)])));
  grid.append(block('五个组', Object.keys(D.groups).map(g => [h('dt', null, h('b', null, g + ' 组')), h('dd', null, D.groups[g].name + '，计划 ' + ((D.targets.by_group || {})[g] || D.groups[g].planned) + ' 个实例')])));
  grid.append(block('数字怎么数', [
    [h('dt', null, '有效任务'), h('dd', null, '任务单里写明了作者意图和完成标准；浏览器记录里有这一步的开始和结束标记，其间至少两次真实操作（看屏幕、截图、等待不算）；作者交回了结果。失败和放弃也算，没做和只点一下不算。')],
    [h('dt', null, '旅程'), h('dd', null, '同一组里任务编号和意图都相同的作者排在同一张表里；任务各不相同的作者单独成表。')],
    [h('dt', null, '页面等待'), h('dd', null, '从作者发出消息到页面收到完整回复的时间，取自浏览器的请求记录。“其中排队”由服务端记录的编号时间推算。')],
    [h('dt', null, '时间'), h('dd', null, '全部按北京时间显示。“第二天回来”是关掉浏览器再打开来模拟的，不是真的隔了一天。')],
    [h('dt', null, '数据来源'), h('dd', null, '所有数字都由生成脚本从原始记录重新计算后写进本页，没有手填的数字。证据链接是相对路径，需要与研究目录放在一起才能打开。')]]));
  body.append(grid);
  const unfinished = (D.summary.instances.started_without_result || []);
  $('#foot').textContent = '生成于 ' + dateTime(D.generated_at) + '（北京时间）。' + (unfinished.length ? '已开始但尚未交回结果的实例：' + unfinished.join('、') + '。' : '') + '模拟作者不代表真实读者或市场。';
}

function render(){ renderGroups(); renderJourney(); renderPersonas(); renderFindings(); renderInstances(); renderWait(); }
renderHead(); buildFilters(); render(); renderSeq(); renderControls(); renderGloss();
})();
</script>
</body>
</html>
"""


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
