#!/usr/bin/env node
// One attempt of the R17 reproduction. It sends the same JSON commands as a.mjs to the browser daemon of the session.
// Usage: node run_attempt.mjs --id A01 --title 标题 --text texts/B.txt [--max 300] --mode ime|type
//        [--delay 500 --letter 100 --chunk 2] --wait 2000 --close reopen|reload|none
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const opt = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) opt[argv[i].slice(2)] = argv[i + 1];
const { port } = JSON.parse(fs.readFileSync(path.join(here, 'daemon.json'), 'utf8'));
const send = async (cmd, args = {}) => {
  const response = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify({ cmd, ...args }) });
  return response.json();
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms)));
const load = () => Number(fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0]);
const iso = (t) => new Date(t).toISOString();
const lastSeq = () => fs.readFileSync(path.join(here, 'events.jsonl'), 'utf8').split('\n').filter(Boolean).length;

const PROBE = `(() => { const st = document.querySelector('.editor-status'); const s = st && st.querySelector('small');
  const n = document.querySelector('.manuscript-notice'); const ed = document.querySelector('[data-manuscript-editor]');
  const stat = document.querySelector('[data-manuscript-statistics]');
  return { status: st ? st.innerText : null, small: s ? s.innerText : null,
    save: s ? Object.fromEntries([...s.attributes].filter((a) => a.name.startsWith('data-')).map((a) => [a.name, a.value])) : null,
    smallVisible: s ? (() => { const r = s.getBoundingClientRect(); const c = getComputedStyle(s); return { w: Math.round(r.width), h: Math.round(r.height), opacity: c.opacity, visibility: c.visibility }; })() : null,
    notice: n ? n.innerText : null,
    noticeRect: n && n.innerText ? (() => { const r = n.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), inViewport: r.bottom > 0 && r.top < innerHeight && r.height > 0 }; })() : null,
    alerts: [...document.querySelectorAll('[role=alert],[role=alertdialog],[role=dialog],.editor-announcement')].map((e) => e.innerText.slice(0, 200)).filter(Boolean),
    statChars: stat ? stat.getAttribute('data-statistics-chapter-characters') : null, statLag: stat ? stat.getAttribute('data-statistics-lag') : null,
    len: ed ? [...ed.querySelectorAll('p')].map((p) => p.textContent).join('').length : null }; })()`;
const READ = `(() => { const ed = document.querySelector('[data-manuscript-editor]'); return ed ? [...ed.querySelectorAll('p')].map((p) => p.textContent) : null; })()`;

const id = opt.id;
const title = opt.title;
let original = opt.text.split(',').map((f) => fs.readFileSync(path.join(here, f), 'utf8').replace(/\n$/, '')).join('\n');
if (opt.max) {
  // Cut at the end of a sentence at or before the limit, so that the text ends with a full stop.
  const limit = Number(opt.max);
  let cut = limit;
  while (cut > 0 && !/[。？！”]/.test(original[cut - 1])) cut -= 1;
  original = original.slice(0, cut).replace(/\n$/, '');
}
const flat = original.replace(/\n/g, '');
const waitMs = Number(opt.wait ?? 2000);
const closeKind = opt.close ?? 'reopen';
const mode = opt.mode ?? 'ime';
const gap = Number(opt.delay ?? (mode === 'ime' ? 300 : 45));
const result = { id, title, mode, delay: gap, letter: opt.letter ? Number(opt.letter) : undefined, chunk: opt.chunk ? Number(opt.chunk) : undefined,
  wait_ms: waitMs, close: closeKind, text_file: opt.text, original_chars: flat.length, original_paragraphs: original.split('\n').length };

while (load() > 5) { console.log('load', load(), 'waiting'); await sleep(15000); }
result.load_before = load();
result.seq_first = lastSeq() + 1;

// A new work for each attempt.
await send('home', { note: `${id} 打开首页` });
await send('fill', { label: '项目标题', value: title, note: `${id} 填项目标题` });
const created = await send('click', { role: 'button', name: '创建项目', note: `${id} 创建项目` });
await sleep(2500);
result.project_path = (await send('url')).url;
if (!/\/projects\//.test(result.project_path)) { console.log('project not created', created); process.exit(1); }
const firstSnap = await send('snap', {});
const paragraphRef = (firstSnap.snapshot.match(/- paragraph \[ref=(e\d+)\]/) ?? [])[1];
const clicked = await send('click', { ref: paragraphRef, note: `${id} 点正文第一段` });
const focus = await send('eval', { script: `(() => { const ed = document.querySelector('[data-manuscript-editor]'); return { focused: document.activeElement === ed, paragraphs: ed.querySelectorAll('p').length }; })()`, note: `${id} 确认焦点在正文` });
result.focus = { clicked: clicked.ok, ...focus.value };
if (!focus.value.focused) { console.log('editor not focused', clicked); process.exit(1); }
const shotStart = await send('shot', { name: `${id}-start` });

// The input runs as one command. The page state is read every 5 seconds while it runs.
const probes = [];
const shots = [shotStart.screenshot];
if (opt.align !== undefined) { const target = Number(opt.align) * 1000; const nowMs = Date.now() % 60000; await sleep((target - nowMs + 60000) % 60000); }
const tStart = Date.now();
result.align = opt.align;
result.t_input_start = iso(tStart);
let running = true;
const inputArgs = mode === 'ime'
  ? { value: original, delay: gap, letter: Number(opt.letter ?? 80), ...(opt.chunk ? { chunk: Number(opt.chunk) } : {}), quiet: true, note: `${id} 输入法输入全文` }
  : { value: original, delay: gap, quiet: true, note: `${id} 逐字直接插入全文` };
const input = send(mode, inputArgs).then((r) => { running = false; return { r, t: Date.now() }; });
(async () => {
  let k = 0;
  while (running) {
    await sleep(5000);
    if (!running) break;
    const p = await send('eval', { script: PROBE, note: `${id} 输入中读状态` });
    probes.push({ t: iso(Date.now()), at_s: Math.round((Date.now() - tStart) / 1000), load: load(), ...p.value });
    k += 1;
    if (k % 2 === 0 && running) { const s = await send('shot', { name: `${id}-typing-${String(k * 5).padStart(3, '0')}s` }); shots.push(s.screenshot); }
  }
})();
const done = await input;
const tReturn = done.t;
// The last commit is before the last pause of the input command.
const tail = mode === 'ime' ? Math.round(gap / 2) : 0;
const tLast = tReturn - tail;
result.input_result = done.r;
result.t_input_end = iso(tLast);
result.input_seconds = Math.round((tLast - tStart) / 100) / 10;
result.chars_per_second = Math.round((flat.length / ((tLast - tStart) / 1000)) * 100) / 100;
result.commits_per_minute = done.r.commits ? Math.round(done.r.commits / ((tLast - tStart) / 60000)) : undefined;
const endProbe = await send('eval', { script: PROBE, note: `${id} 输入结束时读状态` });
const screen = await send('eval', { script: READ, note: `${id} 输入结束时读屏幕正文` });
const screenFlat = (screen.value ?? []).join('');
result.screen_at_end = { chars: screenFlat.length, equals_original: screenFlat === flat, paragraphs: (screen.value ?? []).filter((p) => p.length).length, probe: endProbe.value };
if (screenFlat !== flat) fs.writeFileSync(path.join(here, 'attempts', `${id}-screen.txt`), (screen.value ?? []).join('\n'));
const shotEnd = await send('shot', { name: `${id}-input-end` });
shots.push(shotEnd.screenshot);
result.load_at_end = load();

// Wait, read the status one last time, and close.
await sleep(tLast + waitMs - Date.now() - 60);
const preClose = await send('eval', { script: PROBE, note: `${id} 关闭前读状态` });
result.pre_close_probe = preClose.value;
const tClose = Date.now();
result.t_close = iso(tClose);
result.close_after_last_commit_ms = tClose - tLast;
let after;
if (closeKind === 'reopen') {
  result.close_result = await send('reopen', { quiet: true, note: `${id} 关掉浏览器，开全新浏览器环境` });
  await sleep(800);
  await send('click', { role: 'button', name: title, exact: true, note: `${id} 在首页点开作品` });
} else if (closeKind === 'home') {
  // The same browser context: the author leaves the work for the front page and opens the work again.
  result.close_result = await send('home', { quiet: true, note: `${id} 同一浏览器里回首页` });
  await sleep(800);
  await send('click', { role: 'button', name: title, exact: true, note: `${id} 在首页点开作品` });
} else if (closeKind === 'reload') {
  result.close_result = await send('reload', { quiet: true, note: `${id} 刷新页面` });
}
await sleep(2500);
after = await send('eval', { script: READ, note: `${id} 重开后读正文` });
const afterProbe = await send('eval', { script: PROBE, note: `${id} 重开后读状态` });
const snap = await send('snap', {});
fs.writeFileSync(path.join(here, 'attempts', `${id}-after-snapshot.txt`), snap.snapshot ?? '');
const shotAfter = await send('shot', { name: `${id}-after-${closeKind}` });
shots.push(shotAfter.screenshot);
await sleep(8000);
const after2 = await send('eval', { script: READ, note: `${id} 重开后 10 秒再读正文` });
const afterParas = after2.value ?? [];
const afterFlat = afterParas.join('');
fs.writeFileSync(path.join(here, 'attempts', `${id}-original.txt`), original);
fs.writeFileSync(path.join(here, 'attempts', `${id}-after.txt`), afterParas.join('\n'));
let common = 0;
while (common < flat.length && common < afterFlat.length && flat[common] === afterFlat[common]) common += 1;
result.after = { chars_first_read: (after.value ?? []).join('').length, chars: afterFlat.length, paragraphs: afterParas.filter((p) => p.length).length,
  equals_original: afterFlat === flat, is_prefix_of_original: flat.startsWith(afterFlat), common_prefix: common,
  missing_chars: flat.length - afterFlat.length, missing_tail: flat.startsWith(afterFlat) ? flat.slice(afterFlat.length).slice(0, 200) : undefined,
  last_30_after: afterFlat.slice(-30), probe: afterProbe.value };
result.seq_last = lastSeq();

// The save requests of the attempt, from the network log.
const net = fs.readFileSync(path.join(here, 'net.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const inWindow = net.filter((n) => Date.parse(n.ts) >= tStart - 500 && Date.parse(n.ts) <= tClose + 1500);
const saves = inWindow.filter((n) => n.path && n.path.includes('author-edits'));
const ok = saves.filter((n) => n.status >= 200 && n.status < 300);
const statusCount = {};
for (const n of saves) statusCount[n.status ?? `failed:${n.failure}`] = (statusCount[n.status ?? `failed:${n.failure}`] ?? 0) + 1;
const lastOk = ok.at(-1);
const gaps = ok.map((n, i) => (i ? Date.parse(n.ts) - Date.parse(ok[i - 1].ts) : 0)).slice(1);
result.net = { save_requests: saves.length, by_status: statusCount, methods: [...new Set(saves.map((n) => n.method))],
  any_429_or_503: inWindow.some((n) => n.status === 429 || n.status === 503),
  non_2xx_in_window: inWindow.filter((n) => n.status && n.status >= 400).map((n) => `${n.status} ${n.method} ${n.path.replace(/[0-9a-f-]{36}/g, ':id')}`),
  failures_in_window: inWindow.filter((n) => n.failure).map((n) => `${n.failure} ${n.method} ${n.path.replace(/[0-9a-f-]{36}/g, ':id')}`),
  console_errors: inWindow.filter((n) => n.console_error || n.page_error).map((n) => (n.console_error ?? n.page_error).slice(0, 160)).slice(0, 10),
  first_ok_save: ok[0]?.ts, last_ok_save: lastOk?.ts,
  last_ok_save_before_input_end_ms: lastOk ? tLast - Date.parse(lastOk.ts) : null,
  last_ok_save_before_close_ms: lastOk ? tClose - Date.parse(lastOk.ts) : null,
  max_gap_between_ok_saves_ms: gaps.length ? Math.max(...gaps) : null, median_save_ms: ok.length ? ok.map((n) => n.ms).sort((a, b) => a - b)[Math.floor(ok.length / 2)] : null,
  max_save_ms: ok.length ? Math.max(...ok.map((n) => n.ms)) : null };
const states = {};
for (const p of probes) { const k = `${p.save?.['data-save-state']}|左下角:${p.small}|顶部提示:${(p.notice ?? '').slice(0, 20)}|提示在可见区:${p.noticeRect ? p.noticeRect.inViewport : '-'}`; states[k] = (states[k] ?? 0) + 1; }
result.probe_summary = { count: probes.length, distinct_states: states, max_load: Math.max(result.load_before, ...probes.map((p) => p.load)),
  max_unsettled: Math.max(0, ...probes.map((p) => Number(p.save?.['data-unsettled-intent-count'] ?? 0))) };
result.shots = shots;
result.probes = probes;
fs.writeFileSync(path.join(here, 'attempts', `${id}.json`), JSON.stringify(result, null, 2));
const { probes: _p, ...brief } = result;
console.log(JSON.stringify(brief, null, 2));
