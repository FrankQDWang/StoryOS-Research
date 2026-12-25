#!/usr/bin/env node
// The runner of the fixed-seed editing and persistence sequences of author study 01.
//
//   node runner.mjs --seed N [--ops K] [--profile P] [--force] [--verbose]
//   node runner.mjs --batch FROM TO [--workers 2] [--force]
//   node runner.mjs --replay regression/sequences/seq-0042.json [--minimized]
//   node runner.mjs --selfcheck
//   node runner.mjs --summary
//
// Each sequence has a new Project and a new browser profile. A sequence with a result file is not run again
// without --force. No session handle goes to any output.
import fs from 'node:fs';
import path from 'node:path';
import { Run, Stop, STUDY, ORIGIN, SHA, sleep, joined, hostLoad } from './engine.mjs';
import { OPS } from './ops.mjs';
import { generate, planned, plannedSeed, signature } from './gen.mjs';

const SEQ_DIR = path.join(STUDY, 'regression', 'sequences');
const EVIDENCE = path.join(STUDY, 'evidence', 'sequences');
const METRICS = path.join(STUDY, 'metrics');
const label = (id) => String(id).padStart(4, '0');
const seqFile = (id) => path.join(SEQ_DIR, `seq-${label(id)}.json`);
const rel = (file) => path.relative(STUDY, file);

const CATEGORY = {
  type_fast: 'input', type_paused: 'input', paste: 'input', punct: 'input', emoji: 'input', compose: 'input', compose_cancel: 'input',
  enter: 'input', backspace: 'input', backspace_join: 'input', backspace_empty: 'input', backspace_first: 'input', select_replace: 'input', type_during_save: 'input',
  new_chapter: 'structure', switch_chapter: 'structure', type_then_switch: 'structure', switch_then_type: 'structure', rename_chapter: 'structure', delete_chapter: 'structure',
  undo: 'undo_redo', redo: 'undo_redo',
  reload: 'lifecycle', type_then_reload: 'lifecycle', reopen: 'lifecycle', type_then_reopen: 'lifecycle', two_tab: 'lifecycle',
  fault_on: 'fault', fault_off: 'fault', select_keys: 'input', lag_run: 'lifecycle', rapid_switches: 'structure',
  ai_request: 'ai_candidate', ai_wait: 'ai_candidate', ai_type_while_running: 'ai_candidate', ai_edit_other: 'ai_candidate', ai_type_in_target: 'ai_candidate',
  ai_switch_while_running: 'ai_candidate', ai_accept: 'ai_candidate', ai_reject: 'ai_candidate', __tamper: 'selfcheck',
};

async function createProject(run, title) {
  const t0 = Date.now();
  await run.page.goto(ORIGIN + '/', { waitUntil: 'load' });
  await run.page.getByLabel('项目标题').fill(title, { timeout: 15000 });
  await run.page.getByRole('button', { name: '创建项目' }).click();
  // The creation of a Project can get a 503 answer from the Server. An author then clicks again.
  for (let attempt = 0; ; attempt += 1) {
    try { await run.page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 6000 }); break; } catch (error) {
      if (attempt >= 3) throw new Stop('blocked', '新建作品四次都没有成功');
      run.observe('project_create_retry', { attempt: attempt + 1, page_text: (await run.page.locator('main').innerText().catch(() => '')).slice(0, 120) });
      await run.page.getByRole('button', { name: '创建项目' }).click().catch(() => {});
    }
  }
  if (!await run.waitReady(null, 15000)) throw new Stop('blocked', '新作品的第一章没有打开');
  run.projectId = run.page.url().split('/').pop();
  const state = await run.read();
  const first = state.chapters.find((c) => c.current);
  const chapter = { n: 1, id: first.id, title: first.title, paras: [''], confirmed: [''], deleted: false, history: new Set(['']), serverStates: new Set(['']) };
  run.chapters.push(chapter);
  run.current = chapter;
  return Date.now() - t0;
}

/** Runs one list of operations in a new Project. */
export async function execute({ id, seed, profile, ops, fault, link, typeDelay = 45, noPace = false, verbose = false, tag = '', noLatency = false, timeoutMs }) {
  const run = new Run({ id, seed, userIndex: 33 + (id % 8), link, verbose, noLatency, typeDelay });
  const loadStart = hostLoad();
  run.noPace = noPace || process.argv.includes('--no-pace');
  const started = new Date();
  const limit = timeoutMs ?? (link === 'real_model' ? 420000 : ops.some((o) => o.op === 'lag_run' || o.op === 'rapid_switches') ? 300000 : 240000);
  let result = 'pass';
  let blocked = null;
  let finalState = null;
  const body = (async () => {
    await run.launch(true);
    const createMs = await createProject(run, `序列${run.label}${tag}-种子${seed}`);
    run.sample('project_create_and_open', createMs);
    for (let i = 0; i < ops.length; i += 1) {
      const op = ops[i];
      if (!OPS[op.op]) throw new Stop('blocked', `no operation ${op.op}`);
      const record = { i, op: op.op, pre: run.preClass(), t: Date.now() - started.getTime() };
      run.log(i, op.op);
      const t0 = Date.now();
      let out = {};
      try {
        out = (await OPS[op.op](run, op)) ?? {};
        Object.assign(record, out);
        delete record.noCheckpoint; delete record.settleTimeout;
        if (!out.noCheckpoint) await run.checkpoint({ settleTimeout: out.settleTimeout });
      } finally {
        record.ms = Date.now() - t0;
        record.save_state_after = await run.page.evaluate(() => document.querySelector('[data-save-state]')?.dataset.saveState ?? null).catch(() => null);
        run.records.push(record);
      }
    }
    if (run.offline) { await run.context.setOffline(false); run.offline = false; }
    run.fault = null;
    await run.finalCheck();
  })();
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve('timeout'), limit); });
  try {
    const outcome = await Promise.race([body.then(() => 'done'), timeout]);
    if (outcome === 'timeout') { result = 'timeout'; blocked = `序列超过 ${limit / 1000} 秒，在第 ${run.records.length} 步（${ops[run.records.length]?.op ?? '收尾检查'}）停止`; }
  } catch (error) {
    if (error instanceof Stop && error.kind === 'fail') result = 'fail';
    else if (error instanceof Stop) { result = 'blocked'; blocked = error.detail; } else { result = 'blocked'; blocked = `执行器错误：${String(error.message ?? error).split('\n')[0].slice(0, 240)}`; }
  }
  clearTimeout(timer);
  body.catch(() => {});
  let evidence = null;
  if (result !== 'pass' && !noLatency) {
    const dir = path.join(EVIDENCE, `seq-${run.label}`);
    fs.mkdirSync(dir, { recursive: true });
    try { await run.page.screenshot({ path: path.join(dir, 'screenshot.png'), timeout: 5000 }); } catch { /* The page is gone. */ }
    try { finalState = await Promise.race([run.read(), sleep(3000).then(() => null)]); } catch { finalState = null; }
    if (run.failureTexts) {
      fs.writeFileSync(path.join(dir, 'expected.txt'), run.failureTexts.expected);
      fs.writeFileSync(path.join(dir, 'actual.txt'), run.failureTexts.actual);
    }
    fs.writeFileSync(path.join(dir, 'state.json'), JSON.stringify({ result, blocked, failures: run.failures, page: finalState ? { ...finalState, outside: undefined } : null,
      oracle: run.chapters.map((c) => ({ chapter: `C${c.n}`, title: c.title, deleted: c.deleted, expected: joined(c.paras), confirmed: joined(c.confirmed) })),
      saves: run.saves.map((s) => ({ t: s.t0 - started.getTime(), ms: s.ms, status: s.status, failure: s.failure, faulted: s.faulted, tab: s.tab })),
      other_writes: run.net.map((s) => ({ t: s.t0 - started.getTime(), kind: s.kind, status: s.status, ms: s.ms })), dialogs: run.dialogs, page_errors: run.pageErrors }, null, 1));
    evidence = rel(dir);
  }
  await run.context?.close().catch(() => {});
  if (run.profileDir) fs.rmSync(run.profileDir, { recursive: true, force: true });
  const sig = signature(run.records.length ? run.records : ops.map((o) => ({ op: o.op })), fault, link, typeDelay);
  const ended = new Date();
  return {
    id: `seq-${run.label}`, seed, profile, link, injected_fault: fault, type_delay_ms: typeDelay, paced_wait_ms: run.pacedMs, answers_429: run.rateLimited, host_load: { start: loadStart, end: hostLoad() }, ops,
    signature: sig.key, signature_normalized: sig.normalized,
    result, blocked_reason: blocked, failures: run.failures,
    executed: run.records, observations: run.observations,
    saves: { requests: run.saves.length, ok: run.saves.filter((s) => s.status >= 200 && s.status < 300 && !s.faulted).length, faulted: run.saves.filter((s) => s.faulted).length, failed: run.saves.filter((s) => !s.faulted && !(s.status >= 200 && s.status < 300)).length, natural_503: run.saves.filter((s) => !s.faulted && s.status === 503).length, outcome_query_polls: run.outcomePolls ?? 0 },
    dialogs: run.dialogs, page_errors: run.pageErrors.slice(0, 10),
    timings: { total_ms: ended - started, per_op_ms: run.records.map((r) => r.ms), samples: run.latency },
    evidence, started_at: started.toISOString(), ended_at: ended.toISOString(), sha: SHA,
  };
}

const sameFailure = (a, b) => a.result === 'fail' && a.failures[0]?.invariant === b.failures[0]?.invariant;

/** Removes operations while the same invariant still fails. Each trial has a new Project. */
async function minimize(seq, { verbose }) {
  const at = seq.failures[0]?.at_op ?? seq.ops.length - 1;
  let ops = seq.ops.slice(0, Math.min(seq.ops.length, at + 1));
  const trials = [];
  const budgetEnd = Date.now() + 100000;
  const idNumber = Number(seq.id.slice(4));
  const attempt = async (candidate, note) => {
    const out = await execute({ id: idNumber, seed: seq.seed, profile: seq.profile, ops: candidate, fault: seq.injected_fault, link: seq.link, typeDelay: seq.type_delay_ms, noPace: !!seq.no_pace, verbose, tag: `-缩减${trials.length + 1}`, noLatency: true });
    const same = sameFailure(out, seq);
    trials.push({ note, ops: candidate.length, result: out.result, invariant: out.failures[0]?.invariant ?? null, same });
    return same;
  };
  if (seq.link === 'real_model') return { minimized_ops: ops, minimize_trials: [{ note: '真实模型序列只做截断，不重跑（节省模型调用）' }], minimized_verified: false };
  if (seq.ops.some((o) => o.op === 'lag_run')) return { minimized_ops: seq.ops, minimize_trials: [{ note: '单步序列，无可缩减' }], minimized_verified: true };
  // A failure that a second run of the same operations does not give is not stable. It gets no reduction.
  if (!await attempt(seq.ops, 'same_sequence_again')) return { minimized_ops: seq.ops, minimize_trials: trials, minimized_verified: false, flaky: true };
  if (ops.length < seq.ops.length && !await attempt(ops, 'truncate_after_failure')) ops = [...seq.ops];
  // A stuck save needs a long wait in each trial, so its reduction stops at the cut after the failing operation.
  if (seq.failures[0]?.invariant === 'save_stuck') return { minimized_ops: ops, minimize_trials: trials, minimized_verified: true, flaky: false };
  // Often the last operation alone gives the failure. One trial of it saves most of the others.
  if (ops.length > 1 && await attempt([ops[ops.length - 1]], 'failing_operation_alone')) return { minimized_ops: [ops[ops.length - 1]], minimize_trials: trials, minimized_verified: true, flaky: false };
  for (let i = 0; i < ops.length - 1 && trials.length < 7 && Date.now() < budgetEnd;) {
    if (ops[i].op === 'fault_on' || ops[i].op === 'fault_off') { i += 1; continue; }
    const candidate = [...ops.slice(0, i), ...ops.slice(i + 1)];
    if (await attempt(candidate, `remove ${i}:${ops[i].op}`)) ops = candidate; else i += 1;
  }
  return { minimized_ops: ops, minimize_trials: trials, minimized_verified: true, flaky: false };
}

async function runOne({ id, seed, profile, count, force, verbose }) {
  const file = seqFile(id);
  if (fs.existsSync(file) && !force) { console.log(`seq-${label(id)} 已有结果，跳过（--force 重跑）`); return JSON.parse(fs.readFileSync(file, 'utf8')); }
  const plan = generate(seed, profile, count);
  let seq = await execute({ id, seed, profile, ops: plan.ops, fault: plan.fault, link: plan.link, typeDelay: plan.type_delay_ms, noPace: !!plan.no_pace, verbose });
  seq.no_pace = !!plan.no_pace;
  seq.rerun = `node harness/seq/runner.mjs --seed ${seed} --id ${id} --profile ${profile}${count ? ` --ops ${count}` : ''} --force`;
  if (seq.result === 'fail') {
    Object.assign(seq, await minimize(seq, { verbose }));
    seq.rerun_minimized = `node harness/seq/runner.mjs --replay ${rel(file)} --minimized`;
  }
  fs.mkdirSync(SEQ_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(seq, null, 1));
  const first = seq.failures[0];
  console.log(`seq-${label(id)} ${profile} seed=${seed} → ${seq.result}${first ? ` [${first.invariant} @op${first.at_op}]` : ''}${seq.blocked_reason ? ` (${seq.blocked_reason})` : ''} ${Math.round(seq.timings.total_ms / 1000)}s sig=${seq.signature}`);
  return seq;
}

function quantile(sorted, q) {
  if (sorted.length === 0) return null;
  const at = (sorted.length - 1) * q;
  const lo = Math.floor(at); const hi = Math.ceil(at);
  return Math.round((sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo)) * 10) / 10;
}

export function summarize() {
  const files = fs.existsSync(SEQ_DIR) ? fs.readdirSync(SEQ_DIR).filter((f) => /^seq-\d{4}\.json$/.test(f)).sort() : [];
  const seqs = files.map((f) => JSON.parse(fs.readFileSync(path.join(SEQ_DIR, f), 'utf8')));
  const bySignature = new Map();
  for (const s of seqs) if (!bySignature.has(s.signature)) bySignature.set(s.signature, s);
  const distinct = [...bySignature.values()];
  const count = (list, key) => list.reduce((acc, s) => { const k = key(s); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});
  const opUse = {}; const categoryUse = {}; const categorySeqs = {};
  for (const s of distinct) {
    const seen = new Set();
    for (const r of s.executed) {
      opUse[r.op] = (opUse[r.op] ?? 0) + 1;
      const c = CATEGORY[r.op] ?? 'other';
      categoryUse[c] = (categoryUse[c] ?? 0) + 1;
      seen.add(c);
    }
    for (const c of seen) categorySeqs[c] = (categorySeqs[c] ?? 0) + 1;
  }
  const samples = seqs.flatMap((s) => s.timings.samples);
  fs.mkdirSync(METRICS, { recursive: true });
  fs.writeFileSync(path.join(METRICS, 'latency.jsonl'), samples.map((x) => JSON.stringify(x)).join('\n') + (samples.length ? '\n' : ''));
  const latency = {};
  for (const kind of [...new Set(samples.map((x) => x.kind))].sort()) {
    const values = samples.filter((x) => x.kind === kind).map((x) => x.ms).sort((a, b) => a - b);
    latency[kind] = { n: values.length, median_ms: quantile(values, 0.5), p90_ms: quantile(values, 0.9), max_ms: values[values.length - 1] };
  }
  const describe = (s) => {
    const f = s.failures[0];
    const op = s.executed[f.at_op];
    return `${f.invariant}：第 ${f.at_op + 1} 步 ${op?.op ?? '收尾检查'}${op?.variant ? `(${op.variant})` : ''} 后，${f.chapter ?? ''} 预期「${(f.diff?.expected_only ?? '').slice(0, 40)}」实际「${(f.diff?.actual_only ?? '').slice(0, 40)}」${f.lost_chars !== undefined ? `，少 ${f.lost_chars} 字` : ''}${f.warning_before ? `，离开前页面${f.warning_before.shown ? '有' : '无'}提示，离开确认框${(f.dialogs ?? []).length ? '出现' : '未出现'}` : ''}`;
  };
  const observationKinds = {};
  for (const s of distinct) for (const o of s.observations) observationKinds[o.kind] = (observationKinds[o.kind] ?? 0) + 1;
  const summary = {
    generated_at: new Date().toISOString(), sha: SHA,
    total_sequences: seqs.length, distinct_signatures: distinct.length, duplicate_signatures: seqs.length - distinct.length,
    target_distinct: 100, shortfall: Math.max(0, 100 - distinct.length),
    results: count(distinct, (s) => s.result),
    results_by_link: { none: count(distinct.filter((s) => s.link === 'none'), (s) => s.result), real_model: count(distinct.filter((s) => s.link === 'real_model'), (s) => s.result) },
    by_injected_fault: Object.fromEntries(Object.entries(count(distinct, (s) => s.injected_fault)).map(([k, n]) => [k, { sequences: n, ...count(distinct.filter((s) => s.injected_fault === k), (s) => s.result) }])),
    by_profile: count(distinct, (s) => s.profile.replace(/_v\d$/, '')),
    by_category: Object.fromEntries(Object.keys(categoryUse).sort().map((c) => [c, { sequences: categorySeqs[c], operations: categoryUse[c] }])),
    by_operation: Object.fromEntries(Object.entries(opUse).sort()),
    failures_by_invariant: count(distinct.filter((s) => s.result === 'fail'), (s) => s.failures[0].invariant),
    failures: distinct.filter((s) => s.result === 'fail').map((s) => ({ id: s.id, profile: s.profile, link: s.link, injected_fault: s.injected_fault, invariant: s.failures[0].invariant, description: describe(s),
      minimized_ops: s.minimized_ops?.length ?? null, minimized_verified: s.minimized_verified ?? null, rerun: s.rerun_minimized ?? s.rerun, evidence: s.evidence })),
    blocked: distinct.filter((s) => s.result === 'blocked' || s.result === 'timeout').map((s) => ({ id: s.id, profile: s.profile, result: s.result, reason: s.blocked_reason, rerun: s.rerun })),
    observation_counts: Object.fromEntries(Object.entries(observationKinds).sort()),
    latency,
  };
  fs.writeFileSync(path.join(METRICS, 'sequences-summary.json'), JSON.stringify(summary, null, 1));
  return summary;
}

async function selfcheck({ verbose }) {
  const base = [
    { op: 'type_fast', sel: 0, where: 'end', body: '自检用的第一句话，写在第一章里。' },
    { op: 'enter', sel: 0, where: 'end' },
    { op: 'type_fast', sel: 1, where: 'end', body: '自检用的第二句话，另起一段。' },
  ];
  const cases = [
    { name: 'control_no_tamper', want: 'pass', ops: [...base, { op: 'undo', times: 1, gap_ms: 300 }, { op: 'reload' }] },
    { name: 'expected_text_wrong_by_one_character', want: 'silent_overwrite', ops: [...base, { op: '__tamper', kind: 'wrong_char' }] },
    { name: 'text_with_marker_of_another_chapter', want: 'cross_chapter_write', ops: [...base, { op: '__tamper', kind: 'foreign_marker' }] },
    { name: 'confirmed_text_missing_after_reload', want: 'confirmed_loss', ops: [...base, { op: '__tamper', kind: 'confirmed_loss' }, { op: 'reload' }] },
    { name: 'unconfirmed_text_missing_after_reload', want: 'unconfirmed_loss', ops: [...base, { op: '__tamper', kind: 'unconfirmed_loss' }, { op: 'reload' }] },
    { name: 'undo_to_a_state_that_never_existed', want: 'undo_semantics', alt: 'undo_invariant', ops: [...base, { op: '__tamper', kind: 'undo_wrong' }, { op: 'undo', times: 1, gap_ms: 300 }] },
  ];
  const results = [];
  for (let i = 0; i < cases.length; i += 1) {
    const c = cases[i];
    const out = await execute({ id: 9900 + i, seed: 9900 + i, profile: 'selfcheck', ops: c.ops, fault: 'none', link: 'none', verbose, noLatency: true });
    const got = out.result === 'pass' ? 'pass' : (out.failures[0]?.invariant ?? out.result);
    const ok = got === c.want || got === c.alt;
    results.push({ case: c.name, expected_report: c.want, reported: got, ok, blocked_reason: out.blocked_reason, diff: out.failures[0]?.diff ?? null, expected_excerpt: out.failures[0]?.expected_excerpt ?? null, actual_excerpt: out.failures[0]?.actual_excerpt ?? null });
    console.log(`selfcheck ${c.name}: 应报 ${c.want}，实报 ${got} → ${ok ? 'OK' : '不符'}`);
  }
  // The control must pass, and each case with a planted error must give the invariant that the case names.
  const controlPassed = results.filter((r) => r.expected_report === 'pass').every((r) => r.reported === 'pass');
  const planted = results.filter((r) => r.expected_report !== 'pass');
  const detectedAll = results.length === cases.length && controlPassed && planted.length > 0 && planted.every((r) => r.ok === true);
  const record = { generated_at: new Date().toISOString(), sha: SHA, all_ok: results.every((r) => r.ok), detected_all_planted_failures: detectedAll,
    control_passed: controlPassed, planted_cases: planted.length, planted_cases_detected: planted.filter((r) => r.ok).length, note: '每个用例故意把预言机改错，确认执行器会报出对应的不变量并给出 diff；第一个用例是不改预言机的对照。', cases: results };
  fs.mkdirSync(path.join(STUDY, 'regression'), { recursive: true });
  fs.writeFileSync(path.join(STUDY, 'regression', 'selfcheck.json'), JSON.stringify(record, null, 1));
  return record.all_ok;
}

async function main() {
  const argv = process.argv.slice(2);
  const flag = (name) => argv.includes(`--${name}`);
  const value = (name, index = 1) => { const at = argv.indexOf(`--${name}`); return at >= 0 ? argv[at + index] : undefined; };
  const verbose = flag('verbose');
  if (flag('selfcheck')) { process.exit(await selfcheck({ verbose }) ? 0 : 1); }
  if (flag('summary')) { const s = summarize(); console.log(JSON.stringify({ total: s.total_sequences, distinct: s.distinct_signatures, results: s.results, shortfall: s.shortfall }, null, 1)); return; }
  if (flag('replay')) {
    const file = path.resolve(STUDY, value('replay'));
    const seq = JSON.parse(fs.readFileSync(fs.existsSync(file) ? file : value('replay'), 'utf8'));
    const ops = flag('minimized') && seq.minimized_ops ? seq.minimized_ops : seq.ops;
    const out = await execute({ id: Number(seq.id.slice(4)), seed: seq.seed, profile: seq.profile, ops, fault: seq.injected_fault, link: seq.link, typeDelay: seq.type_delay_ms, noPace: !!seq.no_pace, verbose, tag: '-复跑', noLatency: true });
    console.log(JSON.stringify({ id: seq.id, replayed_ops: ops.length, result: out.result, blocked_reason: out.blocked_reason, failures: out.failures, original_result: seq.result, original_invariant: seq.failures[0]?.invariant ?? null }, null, 1));
    process.exit(out.result === 'pass' ? 0 : 1);
  }
  if (flag('batch')) {
    const from = Number(value('batch', 1)); const to = Number(value('batch', 2));
    const workers = Number(value('workers') ?? 2);
    const queue = [];
    for (let id = from; id <= to; id += 1) queue.push(id);
    const work = async () => { for (;;) { const id = queue.shift(); if (id === undefined) return; try { await runOne({ id, seed: plannedSeed(id), profile: planned(id), force: flag('force'), verbose }); } catch (error) { console.log(`seq-${label(id)} 执行器异常：${String(error.message ?? error).split('\n')[0]}`); } } };
    await Promise.all(Array.from({ length: Math.min(workers, 2) }, work));
    const s = summarize();
    console.log(`汇总：${s.total_sequences} 条，${s.distinct_signatures} 个不同签名，${JSON.stringify(s.results)}`);
    return;
  }
  if (value('seed') !== undefined) {
    const seed = Number(value('seed'));
    const id = Number(value('id') ?? seed);
    const profile = value('profile') ?? planned(id);
    const count = value('ops') ? Number(value('ops')) : undefined;
    await runOne({ id, seed, profile, count, force: flag('force'), verbose });
    summarize();
    return;
  }
  console.error('usage: runner.mjs --seed N [--ops K] [--profile P] | --batch FROM TO | --replay FILE [--minimized] | --selfcheck | --summary');
  process.exit(2);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url).pathname)) await main();
