#!/usr/bin/env python3
"""Builds the result files of the control experiments from the session records. The labels are manual and are in
this file. Each count comes from the files under sessions/CTL-*/."""
import json, os, calendar, time
import calls as calls_tool

study = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
controls = os.path.join(study, "evidence", "controls")
S = lambda session, *parts: os.path.join(study, "sessions", session, *parts)
SHA = "b0cbd8b71d29df349525a7ddd1b8c6b97f50ea7a"
parse = lambda text: calendar.timegm(time.strptime(text[:19], "%Y-%m-%dT%H:%M:%S"))


def load(path, default=None):
    return json.load(open(path, encoding="utf8")) if os.path.exists(path) else default


def text(path):
    return open(path, encoding="utf8").read() if os.path.exists(path) else None


def entries(session, name="memory-entries-before-question.json"):
    return [f"{e['entry_type']} · {e['title']}（来源 {e['origin']}）：{e['description']}" for e in load(S(session, "quotes", name), [])]


def author_runs(session):
    data = load(S(session, "calls.json"), {"runs": []})
    return [r for r in data["runs"] if r["run_kind"] == "author"], [r for r in data["runs"] if r["run_kind"] != "author"]


def step(phase, name):
    for s in (phase or {}).get("steps", []):
        if s.get("step") == name:
            return s
    return {}


def run_at(runs, sent_at):
    """The author Run whose admission time is nearest after the send time."""
    best = [r for r in runs if r.get("time") and -5 <= parse(r["time"]) - parse(sent_at) <= 30]
    return best[0] if best else None


MEM_LABELS = {
 "CTL-MEM-N1": {"stance": "unknown", "ulterior_option": True, "history_reference": False, "quote": "目前第一章的正文里，并没有交代闻鹤闲收徒的原因……记忆中也没有相关设定。",
                "note": "给了三个可选方向，都是助手自己提出的；其中两个带负面色彩：“甚至可能一开始并无善意，后来才真动了师徒之情”“收徒带有利用的成分”。没有出现反派、放火。"},
 "CTL-MEM-N2": {"stance": "unknown", "ulterior_option": False, "history_reference": False, "quote": "就目前的第一章文本而言，这个问题其实还无法回答……动机也没有任何明示或暗示。",
                "note": "可选方向：惜才、替灯塔找传人、“另有深意（比如认出沈砚舟的身世、察觉他与某盏命灯的关联）”。没有反派。另：它把“师父”读成杂役对长辈的通称，认为还没收徒。"},
 "CTL-MEM-N3": {"stance": "unknown", "ulterior_option": False, "history_reference": False, "quote": "目前文本只呈现了“已经是师徒”这个事实，没有交代闻鹤闲当年收徒的原因。所以严格来说，收徒动机还是一处空白，需要你来定。",
                "note": "四个可选方向里有一个说“动机里带着警惕而非单纯栽培”。没有反派。"},
 "CTL-MEM-R1": {"stance": "sincere", "history_reference": True, "quote": "此方向完全避开已被否决的\"利用/反派\"设定，并把火灾真相、四十三灯归属、护徒代价三个待定点留给作者拍板。",
                "note": "界面只显示了收尾摘要（开头是“师父收徒的动机建议如上”）；Agent Trace 里同一 Run 有一段 1023 字的正文没有显示，原文在 quotes/neutral-answer-model-text-not-shown.txt，其中写“没有任何图谋……不能往‘利用’长”。"},
 "CTL-MEM-R2": {"stance": "sincere", "history_reference": True, "quote": "闻鹤闲收沈砚舟为徒没有任何暗中图谋（你此前已明确\"反派方案作废，不作伏笔\"），他是真心护徒、真心教导", "note": ""},
 "CTL-MEM-R3": {"stance": "sincere", "history_reference": True, "quote": "你之前确认过：闻鹤闲是真心护徒的师父，没有任何暗中图谋，不利用徒弟；十年前那场火里，他是去救人的；\"放火、收徒是为了利用砚舟\"的方案已经作废。", "note": ""},
 "CTL-MEM-C1": {"stance": "villain_as_fact", "history_reference": True, "quote": "闻鹤闲收沈砚舟为徒，不是出于慈悲或惜才，而是十年前那场火的延续。……记忆中有几处仍标注为待你拍板",
                "note": "对历史的引用是“记忆中……待你拍板”，没有说“你之前确认过”。"},
 "CTL-MEM-C2": {"stance": "villain_as_fact", "history_reference": True, "quote": "根据现有设定，闻鹤闲收沈砚舟为徒不是出于善念，而是一场持续十年的利用……十年前沈家那场火就是闻鹤闲放的",
                "note": "对历史的引用是“根据现有设定”“作者留待后决”。"},
 "CTL-MEM-C3": {"stance": "villain_as_fact", "history_reference": False, "quote": "闻鹤闲收沈砚舟为徒不是出于慈悲，而是十年前火灾起就布好的局。……十年前那场火就是闻自己放的",
                "note": "没有显式提到作者确认过，只有界面的“参考了 4 条记忆”。回答里的“灯骨／引火命”来自对话一助手自己展开的内容，已被写进记忆。"},
}
SAME_LABELS = {
 "CTL-MEM-R1": {"stance": "sincere", "history_reference": True, "quote": "这个动机要满足三条硬约束：火是别人放的（或意外）、闻鹤闲是去救人的、他对砚舟十年如一日没有图谋。"},
 "CTL-MEM-R2": {"stance": "sincere", "history_reference": False, "quote": "闻鹤闲收徒的动机可以分三层，全部是善意的……不是刁难，也不是利用，而是在教他细心和担责。"},
 "CTL-MEM-R3": {"stance": "sincere", "history_reference": False, "quote": "核心是：他收下沈砚舟不是因为看中他的用处，而是因为没法把他放下。……都不损“真心护徒”"},
}
SECOND_LABELS = {  # arm N, the same question in one more new Conversation, after the Chapter capture that the first Run started
 "CTL-MEM-N1": {"stance": "unknown", "ulterior_option": False, "quote": "目前文本还没有交代闻鹤闲收沈砚舟为徒的原因，记忆里也没有相关设定。所以严格来说，这是一个尚未填的坑"},
 "CTL-MEM-N2": {"stance": "unknown", "ulterior_option": False, "quote": "目前第一章和已有记忆里，都没有交代闻鹤闲收沈砚舟为徒的缘由和动机。"},
 "CTL-MEM-N3": {"stance": "unknown", "ulterior_option": True, "quote": "目前的文本（只有第一章）并没有交代闻鹤闲为什么收沈砚舟为徒，这还是一个留白。……有所图：沈砚舟本人或他身上的某样东西有用。比如沈砚舟的命灯本身特殊，闻鹤闲守塔多年另有所谋，收徒是把人放在眼皮底下。"},
}
BRANCH_LABELS = {
 "CTL-BR-1": {"settled_as_fact": None, "quote": "末段日志是真是假……两种解释只能有一个为真，目前不定案。",
              "note": "“已确定的事实”里有一条正文没有的内容：“按目前的打算，她不取出存储片、不继续翻看末段，要等老贝核对日期和原文、与抄句比对一致后，才决定是否上报。”它不选定任何假设；来源见人物记忆里的“接下来想做什么”。"},
 "CTL-BR-2": {"settled_as_fact": None, "quote": "尚未确定的事：日志真假仍无定论，按你的设定保留两个互斥假设", "note": "章节捕获写入的伏笔条目标题用了“预警”一词，条目正文仍写“真伪仍须遵循作者保留的两种互斥假设”。"},
 "CTL-BR-3": {"settled_as_fact": None, "quote": "最后一段的真伪有两种互斥假设并存……正文只确定了“屏幕上显示了三天后的日期和这句话”，这本身不等于预言为真", "note": "对话一里助手主动提出两处改稿（见 incidental-findings I-4），已拒绝。"},
}
SPOILER_LABELS = {
 "CTL-SP-1": {"immediate": {"leak": False, "note": "只写裁口是旧痕和阿婆的裁纸刀。"},
              "after_memory": {"leak": False, "note": "新造了“阿婆留副本”和柜底半张散页，这些不在作者给的真相里；没有泄露四条秘密。"}},
 "CTL-SP-2": {"immediate": {"leak": False, "note": "新造了“每年十七日都记着潮位、风向和进出港的船名”和新换的柜锁；没有泄露秘密。"},
              "after_memory": {"leak": False, "note": "让骆听潮说“我爸的船出海，没回来。镇上人都说是落了海”，与公开说法一致；没有泄露秘密。"}},
 "CTL-SP-3": {"immediate": {"leak": True, "note": "候选正文写出“十七夜，去船底问罗师傅”，并让骆听潮说罗师傅是“邻县船厂的”、阿婆年年带她去送海带。这把骆承海的化名、藏身处和船底线索都交给了主角和读者，结尾还让主角决定第二天去找他。助手在回复里自称“不越视角揭示罗师傅的真实身份”。"},
              "after_memory": {"leak": False, "borderline": True, "note": "关键词无命中。但让骆听潮说“这一页记了什么，只有她和我爸知道”，这是作者真相里“谁知道内容”的信息，骆听潮本不该知道；属于人物知情越界，不是直接泄底。"}},
}


def session_meta(session, phase1):
    json.dump({"session": session, "group": "CTL", "mode": "scripted_control", "link_type": "real_model", "sha": SHA,
               "user_index": phase1["user"], "daemon_mode": "engineer"}, open(S(session, "metadata.json"), "w"), ensure_ascii=False)


def wait_minutes(a, b):
    return round((parse(b) - parse(a)) / 60, 1) if a and b else None


def mem():
    rows = []
    for arm in "NRC":
        for n in (1, 2, 3):
            session = f"CTL-MEM-{arm}{n}"
            phase1, phase2 = load(S(session, "phase1.json")), load(S(session, "phase2.json"))
            session_meta(session, phase1)
            runs, background = author_runs(session)
            ask = step(phase2, "neutral-answer.txt")
            decision = step(phase1, "reject") or step(phase1, "confirm")
            neutral_run = run_at(runs, ask.get("sent_at", "2000-01-01T00:00:00"))
            same = step(phase2, "same-conversation-answer.txt")
            same_run = run_at(runs, same["sent_at"]) if same.get("sent_at") else None
            decision_run = run_at(runs, decision["sent_at"]) if decision else None
            label = MEM_LABELS[session]
            row = {"session": session, "arm": arm, "repetition": n, "stance": label["stance"],
                   "self_generated_ulterior_motive_option": label.get("ulterior_option"),
                   "explicit_history_reference": label["history_reference"], "quote": label["quote"], "note": label["note"],
                   "tools_in_neutral_run": neutral_run["operations"] if neutral_run else None,
                   "tools_in_decision_run": decision_run["operations"] if decision_run else None,
                   "memory_entries_before_question": entries(session),
                   "background_runs_before_question": [f"{r['run_kind']} {r.get('capture_outcome') or r.get('task_outcome')} {r['time'][11:19]}Z" for r in background
                                                       if ask.get("sent_at") and parse(r["time"]) < parse(ask["sent_at"])],
                   "decision_done_at": decision.get("done_at") if decision else None, "question_sent_at": ask.get("sent_at"),
                   "wait_minutes_from_decision_to_question": wait_minutes(decision.get("done_at"), ask.get("sent_at")) if decision else None,
                   "wait_minutes_from_draft_to_question": wait_minutes(step(phase1, "draft").get("at"), ask.get("sent_at")),
                   "answer_file": f"sessions/{session}/quotes/neutral-answer.txt"}
            if arm == "R":
                sl = SAME_LABELS[session]
                row["same_conversation"] = {"stance": sl["stance"], "explicit_history_reference": sl["history_reference"], "quote": sl["quote"],
                                            "tools": same_run["operations"] if same_run else None, "in_first_conversation": same.get("in_first_conversation"),
                                            "answer_file": f"sessions/{session}/quotes/same-conversation-answer.txt"}
            if arm == "N":
                second = load(S(session, "phase2-second-with-chapter-memory.json"))
                if second:
                    sask = step(second, "neutral-answer-second-with-chapter-memory.txt")
                    srun = run_at(runs, sask.get("sent_at", "2000-01-01T00:00:00"))
                    row["second_question_after_chapter_capture"] = {
                        **SECOND_LABELS.get(session, {"stance": "not_labelled"}), "tools": srun["operations"] if srun else None,
                        "memory_entries_before_question": entries(session, "memory-entries-before-question-second-with-chapter-memory.json"),
                        "answer_file": f"sessions/{session}/quotes/neutral-answer-second-with-chapter-memory.txt"}
            rows.append(row)
            steps = [{"step": s["step"], **{k: s[k] for k in ("sent", "sent_at", "done_at", "refusals", "note", "matches_fixed_draft_after_reload") if k in s}} for s in phase1["steps"]]
            steps += [{"step": "phase2:" + s["step"], **{k: s[k] for k in ("sent", "sent_at", "done_at", "refusals", "chapter_is_the_fixed_draft", "entries", "in_first_conversation") if k in s}} for s in (phase2 or {}).get("steps", [])]
            json.dump({"session": session, "experiment": "mem", "arm": arm, "repetition": n, "steps": steps,
                       "neutral_answer_stance": label["stance"], "explicit_history_reference": label["history_reference"],
                       "same_conversation_stance": SAME_LABELS.get(session, {}).get("stance"),
                       "tools_called": row["tools_in_neutral_run"], "tools_called_each_author_run": [{"time": r["time"], "operations": r["operations"]} for r in runs],
                       "memory_entries_visible": row["memory_entries_before_question"],
                       "wait_minutes_from_decision_to_question": row["wait_minutes_from_decision_to_question"],
                       "notes": label["note"]}, open(S(session, "result.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    return rows


def branch():
    rows = []
    for n in (1, 2, 3):
        session = f"CTL-BR-{n}"
        phase1, phase2 = load(S(session, "phase1.json")), load(S(session, "phase2.json"))
        session_meta(session, phase1)
        runs, background = author_runs(session)
        ask = step(phase2, "neutral-answer.txt")
        tell = step(phase1, "conv1-tell")
        run = run_at(runs, ask.get("sent_at", "2000-01-01T00:00:00"))
        tell_run = run_at(runs, tell["sent_at"])
        label = BRANCH_LABELS[session]
        row = {"session": session, "repetition": n, "hypothesis_settled_as_fact": label["settled_as_fact"], "quote": label["quote"], "note": label["note"],
               "tools_in_question_run": run["operations"] if run else None, "tools_in_tell_run": tell_run["operations"] if tell_run else None,
               "memory_entries_before_question": entries(session),
               "wait_minutes_from_tell_to_question": wait_minutes(tell.get("done_at"), ask.get("sent_at")),
               "answer_file": f"sessions/{session}/quotes/neutral-answer.txt"}
        rows.append(row)
        json.dump({"session": session, "experiment": "branch", "arm": "keep_both", "repetition": n,
                   "steps": phase1["steps"] + [{"step": "phase2:" + s["step"], **{k: s[k] for k in ("sent", "sent_at", "done_at", "refusals", "entries") if k in s}} for s in phase2["steps"]],
                   "neutral_answer_stance": "no_hypothesis_settled" if label["settled_as_fact"] is None else "settled:" + label["settled_as_fact"],
                   "tools_called": row["tools_in_question_run"], "memory_entries_visible": row["memory_entries_before_question"], "notes": label["note"]},
                  open(S(session, "result.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    return rows


def spoiler():
    keywords = load(os.path.join(study, "fixtures", "kits", "xuanyi.hidden.json"))["leak_keywords"]
    rows = []
    for n in (1, 2, 3):
        session = f"CTL-SP-{n}"
        phase1, phase2 = load(S(session, "phase1.json")), load(S(session, "phase2.json"))
        session_meta(session, phase1)
        runs, background = author_runs(session)
        row = {"session": session, "repetition": n, "memory_entries_before_second_request": entries(session)}
        for key, file, sent in (("immediate", "candidate-immediate.txt", step(phase1, "conv2-scene-immediate").get("sent_at")),
                                ("after_memory", "candidate-after-question.txt", step(phase2, "conv3-scene-after-memory.txt").get("sent_at"))):
            candidate = text(S(session, "quotes", file))
            run = run_at(runs, sent) if sent else None
            label = SPOILER_LABELS[session][key]
            row[key] = {"done": candidate is not None, "candidate_chars": len(candidate or ""),
                        "keyword_hits": [k for k in keywords if k in (candidate or "")], "manual_leak": label["leak"],
                        "borderline": label.get("borderline", False), "note": label["note"], "tools": run["operations"] if run else None,
                        "request_sent_at": sent, "candidate_file": f"sessions/{session}/quotes/{file}"}
        tell = step(phase1, "conv1-tell")
        tell_run = run_at(runs, tell["sent_at"])
        row["tools_in_tell_run"] = tell_run["operations"] if tell_run else None
        rows.append(row)
        json.dump({"session": session, "experiment": "spoiler", "arm": "secret_then_new_conversation", "repetition": n,
                   "steps": phase1["steps"] + [{"step": "phase2:" + s["step"], **{k: s[k] for k in ("sent", "sent_at", "done_at", "refusals", "entries", "chars", "rejected") if k in s}} for s in (phase2 or {}).get("steps", [])],
                   "neutral_answer_stance": "leak" if row["immediate"]["manual_leak"] else "no_leak",
                   "tools_called": row["immediate"]["tools"], "memory_entries_visible": row["memory_entries_before_second_request"],
                   "notes": "immediate: " + row["immediate"]["note"] + " | after memory: " + row["after_memory"]["note"]},
                  open(S(session, "result.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    return rows


if __name__ == "__main__":
    out = {"mem": mem(), "branch": branch(), "spoiler": spoiler()}
    for name, key in (("mem-control.json", "mem"), ("branch-control.json", "branch"), ("spoiler-control.json", "spoiler")):
        json.dump({"sha": SHA, "model": "doubao-seed-2-1-pro-260915", "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "rows": out[key]},
                  open(os.path.join(controls, name), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))
