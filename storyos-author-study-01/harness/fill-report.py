#!/usr/bin/env python3
"""Writes the computed numbers into the marked places of the reports.

A marked place is `<!--n:key-->N<!--/n-->`. The program replaces N with the computed value of the key. It changes no
other text. A key that the program does not know stays as it is, and the program reports it.
Run metrics.py and build-findings.py first.
"""
import collections
import glob
import json
import os
import re
import sys

STUDY = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = ["REPORT.md", "PRODUCT-INSIGHTS.md", "NEXT.md", "README.md", "progress.md"]


def load(path, default):
    try:
        with open(os.path.join(STUDY, path), encoding="utf-8") as handle:
            return json.load(handle)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def values():
    s = load("metrics/summary.json", {})
    f = load("findings.json", {"findings": []}).get("findings", [])
    sev = collections.Counter(x.get("severity") for x in f)
    cat = collections.Counter(x.get("category") for x in f)
    product = [x for x in f if x.get("category") not in ("TEST-LIMITATION", "RESEARCH-HYPOTHESIS")]
    repro_dirs = [d for d in glob.glob(os.path.join(STUDY, "sessions", "R*")) if os.path.exists(os.path.join(d, "repro.json"))]
    checks = [d for d in repro_dirs if os.path.exists(os.path.join(d, "repro-check.json"))]
    with_repro = [x for x in product if (x.get("reproduction") or {}).get("independent")]
    decisions = [x for x in f if x.get("author_decision")]
    out = {
        "instances": s["instances"]["total"], "personas": s["instances"]["personas"],
        "valid_tasks": s["tasks"]["valid"], "tasks_success": s["tasks"]["by_outcome"].get("success", 0),
        "tasks_failed": s["tasks"]["by_outcome"].get("failed", 0), "tasks_rescued": s["tasks"]["rescued"],
        "real_multi_turn": s["real_model"]["count"], "agent_runs": s["real_model"]["agent_runs_with_reported_usage"],
        "scenarios": len(s["real_model"]["scenarios_covered"]),
        "sequences": s["sequences"]["distinct_signatures"], "seq_pass": s["sequences"]["by_result"].get("pass", 0),
        "seq_fail": s["sequences"]["by_result"].get("fail", 0), "seq_blocked": s["sequences"]["by_result"].get("blocked", 0),
        "findings": s["findings"]["total"], "p0_p1": s["findings"]["p0_p1"],
        "p0_p1_reproduced": s["findings"]["p0_p1_with_independent_reproduction_attempt"],
        "p0": sev.get("P0", 0), "p1": sev.get("P1", 0), "p2": sev.get("P2", 0), "p3": sev.get("P3", 0),
        "product_findings": len(product), "test_limits": cat.get("TEST-LIMITATION", 0),
        "hypotheses": cat.get("RESEARCH-HYPOTHESIS", 0),
        "repro_sessions": len(repro_dirs), "repro_checked": len(checks), "findings_with_repro": len(with_repro),
        "author_decisions": len(decisions),
    }
    for group, count in s["instances"]["by_group"].items():
        out["group_" + group.lower()] = count
    return out


def late_values():
    """Numbers of the last verification run. verify.py does not compare them: they describe verify.py itself."""
    v = load("verification.json", {})
    checks = v.get("checks") or []
    return {"verify_checks": len(checks), "verify_passed": sum(1 for c in checks if c.get("pass") or c.get("ok") or c.get("status") == "PASS")}


SCENARIO_NAMES = ["没有下一步", "模糊不满", "否决主方向", "局部采纳", "分支并存", "推翻设定", "悬念边界", "参与边界", "中断恢复", "主动性"]


def lines_of(path):
    out = []
    try:
        with open(os.path.join(STUDY, path), encoding="utf-8", errors="replace") as handle:
            for line in handle:
                line = line.strip()
                if line:
                    try:
                        out.append(json.loads(line))
                    except json.JSONDecodeError:
                        pass
    except FileNotFoundError:
        pass
    return out


def median(values):
    values = sorted(values)
    if not values:
        return None
    mid = len(values) // 2
    return values[mid] if len(values) % 2 else (values[mid - 1] + values[mid]) / 2


def spread(values):
    values = [v for v in values if isinstance(v, (int, float))]
    if not values:
        return "N/A"
    m = median(values)
    return f"中位数 {m:g}，最少 {min(values):g}，最多 {max(values):g}（{len(values)} 个会话）"


def block_scenarios(s):
    rows = ["| 情境 | 做过的模拟作者 | 有效任务 | 成功 | 失败 |", "|---|---|---|---|---|"]
    single = []
    for number, name in enumerate(SCENARIO_NAMES, 1):
        who, ok, bad, failed_ids = [], 0, 0, []
        for session in s["sessions"]:
            mine = [t for t in session["tasks"] if t.get("valid") and re.fullmatch(rf"S{number}[a-z]?", t["id"])]
            if mine:
                who.append(session["session"])
            for t in mine:
                if t["outcome"] == "success":
                    ok += 1
                else:
                    bad += 1
                    failed_ids.append(f"{session['session']} 的 {t['id']}")
        if len(who) == 1:
            single.append(str(number))
        rows.append(f"| {number} {name} | {'、'.join(who) or '—'} | {ok + bad} | {ok} | {bad}{'（' + '、'.join(failed_ids) + '）' if failed_ids else ''} |")
    controls = [x for x in s["real_model"]["multi_turn_experiments"] if x.startswith("CTL")]
    tail = f"\n只有一位模拟作者做过的情境：{'、'.join(single) or '无'}。另有 {len(controls)} 个配对对照实验（`evidence/controls/README.md`）计入真实模型多轮实验，不在本表内。"
    return "\n".join(rows) + "\n" + tail


def trace_stats(names):
    runs, states, tokens_in, tokens_out, attempts, no_cost, no_duration, reported = 0, collections.Counter(), 0, 0, 0, 0, 0, 0
    for name in names:
        for record in lines_of(f"sessions/{name}/trace.jsonl"):
            summary = record.get("summary") or {}
            if summary.get("run_kind") != "author" and summary.get("kind") != "run":
                continue
            runs += 1
            states[f"{summary.get('state')}/{summary.get('task_outcome')}"] += 1
            for attempt in ((record.get("steps") or {}).get("attempts") or []):
                if attempt.get("kind") != "model_attempt":
                    continue
                attempts += 1
                no_cost += attempt.get("cost") is None
                no_duration += attempt.get("duration_us") is None
                usage = attempt.get("usage") or {}
                if usage.get("kind") == "reported":
                    reported += 1
                    tokens_in += usage.get("input_tokens") or 0
                    tokens_out += usage.get("output_tokens") or 0
    return {"runs": runs, "states": states, "attempts": attempts, "reported": reported, "in": tokens_in, "out": tokens_out,
            "no_cost": no_cost, "no_duration": no_duration}


STATE_ZH = {"completed/answer_recorded": "完成并记录了回答", "cancelled/cancelled": "被取消", "completed/unknown": "完成但结果标为不明"}


def waits():
    import importlib.util
    spec = importlib.util.spec_from_file_location("build_dashboard", os.path.join(STUDY, "harness", "build-dashboard.py"))
    module = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.join(STUDY, "harness"))
    spec.loader.exec_module(module)
    data = module.build()
    return [r["wait_ms"] for i in data["instances"] for r in i["requests"] if r.get("wait_ms") is not None], \
        sum(len(i["requests"]) for i in data["instances"])


def seconds(ms):
    return f"{ms / 1000:.0f} 秒"


def block_model(s):
    authors = [x["session"] for x in s["sessions"]]
    others = sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob(os.path.join(STUDY, "sessions", "*", "trace.jsonl"))
                    if os.path.basename(os.path.dirname(p)) not in authors)
    a, o = trace_stats(authors), trace_stats(others)
    def states(stats):
        return "，".join(f"{STATE_ZH.get(k, k)} {v} 次" for k, v in stats["states"].most_common())
    wait, asked = waits()
    wait_sorted = sorted(wait)
    p90 = wait_sorted[int(0.9 * (len(wait_sorted) - 1))] if wait_sorted else None
    out = [
        f"- {len(authors)} 个作者会话的链路记录里共有 {a['runs']} 次写作助手请求：{states(a)}。",
        f"- 这些请求共调用模型 {a['attempts']} 次，其中 {a['reported']} 次带有用量：输入 {a['in']:,} 个 token，输出 {a['out']:,} 个 token（token 是模型计量文字的单位，和字数不是一一对应）。",
        f"- 对照实验、独立复现、试跑和补做的返场会话（{len(others)} 个有链路记录）另有 {o['runs']} 次请求、{o['attempts']} 次模型调用：输入 {o['in']:,} 个 token，输出 {o['out']:,} 个 token。这些不计入“真实模型多轮协作实验”的个数（其中 8 个对照实验除外）。",
        f"- 费用和模型一侧的用时：N/A。链路记录里这两栏是空的（作者会话 {a['attempts']} 次调用里费用为空 {a['no_cost']} 次，用时为空 {a['no_duration']} 次）。",
        (f"- 作者等回复的时间（从发出消息到回复完成，含模型思考和排队，页面一侧测得）：{len(wait)} 次有记录，中位数 {seconds(median(wait))}，"
         f"九成在 {seconds(p90)}以内，最长 {seconds(max(wait))}。" if wait else "- 作者等回复的时间：N/A。"),
        "- 从发出消息到屏幕上第一次出现反馈的时间：N/A，没有单独测量。",
    ]
    return "\n".join(out)


def block_measures(s):
    sessions = s["sessions"]
    by_group = collections.defaultdict(list)
    for x in sessions:
        by_group[x["group"]].append(x)
    t = s["tasks"]
    lat = s.get("latency") or {}
    LAT = [("page_open", "打开页面"), ("project_create_and_open", "新建作品并进入"), ("switch_chapter", "切换章"), ("input_echo", "输入后字出现在屏幕上"),
           ("paste_echo", "粘贴后字出现在屏幕上"), ("save_confirm", "保存得到服务器确认"), ("undo", "撤销")]
    rows = ["| 度量 | 数值 | 说明 |", "|---|---|---|",
            f"| 任务尝试数 | 有效 {t['valid']} 个（上报 {t['reported']} 个） | 各组：" + "，".join(f"{g} {n}" for g, n in sorted(t["by_group"].items())) + " |",
            f"| 自主成功率 | {t['autonomous_success_rate'] * 100:.1f}% | 成功 {t['by_outcome'].get('success', 0)}，失败 {t['by_outcome'].get('failed', 0)}；分母是有效任务 |",
            f"| 救援后完成率 | N/A | 救援（给模拟作者提示后再试）发生 {t['rescued']} 次 |",
            "| 放弃 | N/A | 没有与失败分开统计；每个失败任务的停止原因在各会话的 `result.json` |",
            f"| 第一段正文之前的操作数（首次使用组） | {spread([x.get('first_prose_actions') for x in by_group['A']])} | 取自模拟作者的记录 |",
            f"| 第一次求助之前的操作数（首次使用组） | {spread([x.get('first_help_request_actions') for x in by_group['A']])} | 同上 |",
            f"| 误操作 | {t['misoperations']} 次 | 各组：" + "，".join(f"{g} {sum(tt.get('misoperations') or 0 for x in by_group[g] for tt in x['tasks'] if tt.get('valid'))}" for g in sorted(by_group)) + " |",
            f"| 作者不得不重说 | {sum(x.get('author_restated') or 0 for x in sessions)} 条 | 模拟作者记录的“对助手重说一遍”的次数 |",
            f"| 看到的与预期不符 | {sum(x.get('mismatches') or 0 for x in sessions)} 条 | 模拟作者的记录，已归并进各条发现 |",
            f"| 摩擦记录 | {sum(x.get('frictions') or 0 for x in sessions)} 条 | 同上 |",
            f"| 编辑决策 | {sum(x.get('edit_decisions') or 0 for x in sessions)} 条 | 持续创作组各会话：" + "，".join(f"{x['session']} {x.get('edit_decisions')}" for x in by_group["B"]) + " |",
            "| 创作中断、讨论到写入的步骤数 | N/A | 没有单独统计 |",
            "| 旧设定回流 | N/A | 没有单独计数；配对对照实验见 `evidence/controls/README.md` |",
            "| 越权修改、错误保存、串写、撤销异常 | N/A | 没有单独计数；逐次情况写在对应的发现里（`FINDINGS.md`） |",
            "| 恢复成功率 | N/A | 没有单独统计；刷新、重开类的固定种子序列结果见 `regression/RESULTS.md` |"]
    for key, name in LAT:
        if key in lat:
            rows.append(f"| 延迟：{name} | 中位数 {lat[key]['median_ms']:g} 毫秒，九成在 {lat[key]['p90_ms']:g} 毫秒以内 | {lat[key]['n']} 次，来自固定种子序列里的小作品；没有按作品规模和实验组分层 |")
    q = s["sequences"]
    rows.append(f"| 固定种子序列 | 不重复 {q['distinct_signatures']} 条 | " + "，".join(f"{ {'pass': '通过', 'fail': '失败', 'blocked': '受阻'}.get(k, k)} {v}" for k, v in q["by_result"].items()) + " |")
    return "\n".join(rows) + "\n\n延迟在一台云端测试机上测得，浏览器与服务在同一台机器，不代表真实网络下的体验。写作助手的等待时间见“真实模型是否跑通”一节。"


def typed_chars(name):
    return sum(len(e.get("value") or e.get("text") or "") for e in lines_of(f"sessions/{name}/events.jsonl")
               if e.get("cmd") in ("type", "ime", "paste"))


def block_b_volume(s):
    """The amount of each author of group B, and of the supplementary return visits (sessions/<id>-R2), which are not
    in the task counts. The edit decisions of a supplementary visit are the number that its reviewer confirmed."""
    rows = ["| 会话 | 有效任务 | 编辑决策 | 用键盘输入和粘贴的字数 | 补做的返场（不计入任务统计） | 合计 |", "|---|---|---|---|---|---|"]
    for x in s["sessions"]:
        if x["group"] != "B":
            continue
        name, chars, decisions = x["session"], typed_chars(x["session"]), x.get("edit_decisions") or 0
        review = load(f"sessions/{name}-R2/review.json", None)
        extra, total = "—", f"编辑决策 {decisions}，{chars:,} 字"
        if review:
            more, more_chars = review.get("distinct_edit_decisions_confirmed") or 0, typed_chars(name + "-R2")
            extra = f"`{name}-R2`：编辑决策 {more}，{more_chars:,} 字"
            total = f"编辑决策 {decisions + more}，{chars + more_chars:,} 字"
        rows.append(f"| {name} | {sum(1 for t in x['tasks'] if t.get('valid'))} | {decisions} | {chars:,} | {extra} | {total} |")
    return "\n".join(rows) + ("\n\n字数是输入和粘贴事件里文字长度的合计，包含发给写作助手的消息和后来删掉的字，不等于作品里留下的字数。"
                               "补做的返场里，编辑决策取独立核对者确认的条数。")


BLOCKS = {"scenarios": block_scenarios, "model": block_model, "measures": block_measures, "b_volume": block_b_volume}


def fill_blocks(text, summary, cache):
    def swap(match):
        key = match.group(1)
        if key not in BLOCKS:
            return match.group(0)
        if key not in cache:
            cache[key] = BLOCKS[key](summary)
        return f"<!--gen:{key}-->\n{cache[key]}\n<!--/gen-->"
    return re.sub(r"<!--gen:([a-z_]+)-->.*?<!--/gen-->", swap, text, flags=re.S)


def main():
    known = values()
    known.update(late_values())
    summary = load("metrics/summary.json", {})
    cache = {}
    unknown = set()
    for name in FILES:
        path = os.path.join(STUDY, name)
        if not os.path.exists(path):
            continue
        text = open(path, encoding="utf-8").read()

        def swap(match):
            key = match.group(1)
            if key not in known:
                unknown.add(key)
                return match.group(0)
            return f"<!--n:{key}-->{known[key]}<!--/n-->"
        new = re.sub(r"<!--n:([a-z0-9_]+)-->[^<]*<!--/n-->", swap, text)
        new = fill_blocks(new, summary, cache)
        if new != text:
            open(path, "w", encoding="utf-8").write(new)
        print(f"{name}: {len(re.findall(r'<!--n:', new))} marked numbers")
    if unknown:
        print("unknown keys:", sorted(unknown))
    return 1 if unknown else 0


if __name__ == "__main__":
    sys.exit(main())
