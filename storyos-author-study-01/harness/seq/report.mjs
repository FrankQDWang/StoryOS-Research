#!/usr/bin/env node
// Writes regression/RESULTS.md from the sequence files and the summary. Usage: node harness/seq/report.mjs
import fs from 'node:fs';
import path from 'node:path';
import { STUDY } from './engine.mjs';
import { summarize } from './runner.mjs';

const dir = path.join(STUDY, 'regression', 'sequences');
const seqs = fs.readdirSync(dir).filter((f) => /^seq-\d{4}\.json$/.test(f)).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const summary = summarize();
const out = [];
const row = (cells) => out.push(`| ${cells.map((c) => String(c ?? '—').replace(/\|/g, '｜').replace(/\n/g, ' ')).join(' | ')} |`);
const head = (cells) => { row(cells); row(cells.map(() => '---')); };
const verdict = (s) => (s.result === 'pass' ? '通过' : s.result === 'fail' ? `失败 ${s.failures[0].invariant}${s.flaky ? '（不稳定）' : ''}` : s.result === 'blocked' ? '阻塞' : '超时');
const byProfile = (re) => seqs.filter((s) => re.test(s.profile));

out.push('# 序列结果（由 `node harness/seq/report.mjs` 生成）', '');
out.push(`生成时间 ${summary.generated_at}，被测版本 \`${summary.sha}\`。`, '');
out.push(`共 ${summary.total_sequences} 条序列，${summary.distinct_signatures} 个不同签名（目标 100，差额 ${summary.shortfall}）。结果：${Object.entries(summary.results).map(([k, v]) => `${k} ${v}`).join('，')}。`, '');
out.push('## 按类别', '');
head(['类别', '条数', '通过', '失败', '阻塞', '超时']);
const groups = {};
for (const s of seqs) { const g = s.profile.replace(/_v\d$/, '').replace(/^(lag|selkeys|enterundo|fault|ai|ratelimit)_.*$/, '$1'); (groups[g] ??= []).push(s); }
for (const [g, list] of Object.entries(groups)) row([g, list.length, ...['pass', 'fail', 'blocked', 'timeout'].map((r) => list.filter((s) => s.result === r).length)]);

out.push('', '## 失败清单', '');
head(['序列', '类别', '注入', '不变量', '现象', '稳定复现', '最小步数', '复跑命令']);
for (const f of summary.failures) row([f.id, f.profile, f.injected_fault, f.invariant, f.description, seqs.find((s) => s.id === f.id).flaky ? '否' : '是', f.minimized_ops, `\`${f.rerun}\``]);
if (summary.blocked.length) {
  out.push('', '## 阻塞与超时', '');
  head(['序列', '类别', '结果', '原因']);
  for (const b of summary.blocked) row([b.id, b.profile, b.result, b.reason]);
}

out.push('', '## 保存请求异常：同一组操作，只换注入', '');
head(['基础种子', '对照', '延迟 3–8 秒', '中断连接', '503', '响应丢失', '离线再恢复']);
const faults = byProfile(/^fault_/);
for (const seed of [...new Set(faults.map((s) => s.seed))].sort()) {
  row([seed, ...['control', 'delay', 'abort', 'status503', 'drop', 'offline'].map((k) => { const s = faults.find((x) => x.seed === seed && x.profile === `fault_${k}`); return s ? `${s.id.slice(4)} ${verdict(s)}` : '未跑'; })]);
}

out.push('', '## 保存落后于输入（间隔 × 长度 × 并发 × 离开方式）', '');
out.push('每条序列：新作品里一次连续输入，每约 100 字回车分段，最后一次按键后页面静止 8 秒，然后离开并重开。“末键→末次保存成功”是最后一次按键到最后一个成功保存响应的毫秒数（负数表示最后一次成功保存早于最后一次按键，之后再没有成功的保存）。', '');
head(['序列', '间隔', '字数', '并发作者', '离开方式', '实测 ms/字', '保存请求', '503', '末键→末次保存成功', '静止后落定', '停止输入提示', '离开确认框', '重开后少字', '服务端一致', '结果', '负载']);
for (const s of byProfile(/^lag_/)) {
  const lag = s.observations.find((o) => o.kind === 'lag') ?? s.failures[0]?.lag;
  if (!lag) { row([s.id.slice(4), s.type_delay_ms, '', '', s.profile, '', '', '', '', '', '', '', '', '', verdict(s) + (s.blocked_reason ? `：${s.blocked_reason}` : ''), s.host_load?.start]); continue; }
  row([s.id.slice(4), `${lag.type_delay_ms}ms`, lag.typed_chars, lag.concurrent_other_author ? '有' : '无', { reload: '刷新', same: '同环境重开', fresh: '全新环境' }[lag.leave], lag.real_ms_per_char, lag.save_requests, lag.status_503,
    lag.last_key_to_last_save_ok_ms, lag.settled_after_last_key_ms === null ? '未落定' : `${lag.settled_after_last_key_ms}ms`, lag.stop_input_notice ? '有' : '无', lag.beforeunload_dialog ? '有' : '无', lag.lost_chars_after_reopen, lag.server_equals_expected ? '是' : '否', verdict(s), `${s.host_load?.start}→${s.host_load?.end}`]);
}

out.push('', '## 选中后直接输入（选区方式 × 范围 × 动作）', '');
head(['序列', '选区方式', '范围', '动作', '选中字数', '跨段数', '浮层', '动作前焦点', '结果']);
for (const s of byProfile(/^selkeys_/)) {
  const o = s.observations.find((x) => x.kind === 'selection');
  row([s.id.slice(4), o?.method ?? s.profile, o?.span, o?.action, o?.selected_chars, o?.paragraphs_spanned, o?.card_before_action?.shown ? '出现' : '无', o?.focus_before_action, verdict(s)]);
}

out.push('', '## 回车拆段后撤销', '');
head(['序列', '变体', '执行的操作', '结果']);
for (const s of byProfile(/^enterundo_/)) row([s.id.slice(4), s.profile.replace('enterundo_', ''), s.executed.map((r) => `${r.op}${r.variant ? `(${r.variant})` : ''}`).join(' → '), verdict(s)]);

out.push('', '## 一分钟内超过 10 次切章', '');
head(['序列', '间隔', '切章次数', '成功打开', '第几次起被拒', '429 次数', '被拒时界面文字', '结果']);
for (const s of byProfile(/^ratelimit_/)) { const o = s.observations.find((x) => x.kind === 'rapid_switches'); row([s.id.slice(4), `${o?.interval_ms}ms`, o?.switches, o?.opened, o?.first_refused_at ?? '无', o?.answers_429, (o?.sign_on_refusal ?? []).join(' / ') || '无', verdict(s)]); }

out.push('', '## 真实模型候选', '');
head(['序列', '场景', '执行的操作', '首个可见反馈', '首个候选', '结束', '结果']);
for (const s of byProfile(/^ai_/)) {
  const get = (k) => s.timings.samples.find((x) => x.kind === k)?.ms;
  const sec = (v) => (v === undefined ? '—' : `${Math.round(v / 100) / 10}s`);
  row([s.id.slice(4), s.profile, s.executed.filter((r) => /^(ai_|undo|redo)/.test(r.op)).map((r) => `${r.op}${r.variant ? `(${r.variant})` : ''}`).join(' → '), get('ai_first_feedback') === undefined ? '—' : `${Math.round(get('ai_first_feedback'))}ms`, sec(get('ai_first_candidate')), sec(get('ai_done')), verdict(s) + (s.blocked_reason ? `：${s.blocked_reason.slice(0, 60)}` : '')]);
}

out.push('', '## 撤销的实测分组', '');
const undo = seqs.flatMap((s) => s.observations.filter((o) => o.kind === 'undo').map((o) => ({ ...o, seq: s.id })));
head(['按键时的情况', '次数', '其中第一次按键无效后重按成功']);
for (const how of [...new Set(undo.map((u) => u.how))].sort()) row([how, undo.filter((u) => u.how === how).length, undo.filter((u) => u.how === how && u.first_press_ignored).length]);
const grouping = seqs.flatMap((s) => s.observations.filter((o) => o.kind === 'undo_grouping' || o.kind === 'redo_grouping').map((o) => `${s.id}:${o.kind}:${o.how}:${o.actual}`));
out.push('', `分组与预测不同但仍是历史状态的观测 ${grouping.length} 次${grouping.length ? `：${grouping.slice(0, 12).join('，')}` : ''}。`);
const joins = seqs.flatMap((s) => s.observations.filter((o) => o.kind === 'backspace_join_presses'));
out.push('', `段首退格合并：${joins.length} 次观测，需要的按键次数分布 ${JSON.stringify(joins.reduce((a, j) => { a[j.presses] = (a[j.presses] ?? 0) + 1; return a; }, {}))}。`);

out.push('', '## 观测计数', '');
head(['观测', '次数']);
for (const [k, v] of Object.entries(summary.observation_counts)) row([k, v]);

out.push('', '## 延迟', '');
head(['kind', '样本数', '中位数 ms', 'P90 ms', '最大 ms']);
for (const [k, v] of Object.entries(summary.latency)) row([k, v.n, v.median_ms, v.p90_ms, v.max_ms]);
out.push('');
fs.writeFileSync(path.join(STUDY, 'regression', 'RESULTS.md'), out.join('\n'));
console.log(`wrote regression/RESULTS.md: ${seqs.length} sequences`);
