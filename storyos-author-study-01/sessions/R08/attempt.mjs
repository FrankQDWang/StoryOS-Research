#!/usr/bin/env node
// One independent R08 attempt: new project, type one passage at a set speed, wait, leave, come back, compare.
// Usage: node attempt.mjs <nn> <delay-ms> <wait-s> <leave: reopen|reload|nav-reopen|blur-reopen> <text-file> [label]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = '/home/user/storyos-research/storyos-author-study-01';
const dir = path.join(root, 'sessions/R08');
const [nn, delayText, waitText, leave, textFile, startSecText = '', label = ''] = process.argv.slice(2);
const startSec = startSecText === '' || startSecText === '-' ? null : Number(startSecText);
// "c3x550" means: put 3 characters on the screen at one time (as a word commit of an input method), one group each 550 ms.
const chunkMode = /^c(\d+)x(\d+)$/.exec(delayText);
// "p300x2000" means: 300 ms each character, and a pause of 2000 ms after each sentence end.
const pauseMode = /^p(\d+)x(\d+)$/.exec(delayText);
const delay = chunkMode ? Number(chunkMode[2]) : pauseMode ? Number(pauseMode[1]) : Number(delayText);
const chunkSize = chunkMode ? Number(chunkMode[1]) : 1;
const waitS = Number(waitText);
const text = fs.readFileSync(path.join(dir, 'texts', textFile), 'utf8').replace(/\n$/, '');
const title = `复现R08-${nn}-${chunkMode || pauseMode ? delayText : 'd' + delay}-w${waitS}-${leave}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0];
const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);

function call(cmd, args = {}, note = '') {
  return new Promise((resolve) => {
    const argv = [path.join(root, 'harness/a.mjs'), 'R08', cmd];
    let stdin = null;
    for (const [k, v] of Object.entries(args)) {
      if (k === 'stdin') { stdin = v; argv.push('--stdin'); continue; }
      argv.push(`--${k}`); if (v !== true) argv.push(String(v));
    }
    if (note) argv.push('-m', `[${nn}] ${note}`);
    const child = spawn(process.execPath, argv, { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    if (stdin !== null) child.stdin.write(stdin);
    child.stdin.end();
    child.on('close', () => {
      const first = out.split('\n')[0];
      let json; try { json = JSON.parse(first); } catch { json = { ok: false, raw: out.slice(0, 500) }; }
      resolve(json);
    });
  });
}
const evalJs = async (script, note) => (await call('eval', { script }, note)).value;

const STATE = `(() => {
  const ed = document.querySelector('[data-manuscript-editor]');
  const main = document.querySelector('main') ?? document.body;
  const outside = [];
  const walk = (node) => { for (const child of node.children) { if (child === ed) continue; if (child.contains(ed)) walk(child); else { const t = child.innerText; if (t && t.trim()) outside.push(t.trim().replace(/\\s+/g, ' ')); } } };
  walk(main);
  const live = [...document.querySelectorAll('[role=status],[role=alert],[aria-live]')].map((n) => n.innerText.trim()).filter(Boolean);
  const paras = ed ? [...ed.querySelectorAll('p')].map((p) => p.innerText) : [];
  return { now: Date.now(), ed: ed ? ed.innerText : null, paras, outside: outside.join(' | '), live, r08: window.__r08 ?? null, title: document.title, dialogs: [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].map((n) => n.innerText.slice(0, 200)) };
})()`;

const record = { nn, title, delay_ms: delay, wait_s: waitS, leave, text_file: textFile, label, started: new Date().toISOString() };
// Load gate.
record.load_wait_s = 0;
while (Number(load()) >= 4 && record.load_wait_s < 600) { await sleep(10000); record.load_wait_s += 10; }
record.load_start = load();
const eventsBefore = lines(path.join(dir, 'events.jsonl')).length;
const netBefore = lines(path.join(dir, 'net.jsonl')).length;

await call('home', {}, '回首页');
await call('fill', { label: '项目标题', value: title }, '填作品标题');
await call('click', { role: 'button', name: '创建项目' }, '新建作品');
for (let i = 0; i < 40; i += 1) { if (await evalJs(`!!document.querySelector('[data-manuscript-editor] p')`)) break; await sleep(250); }
await sleep(1500);
await call('click', { role: 'paragraph' }, '点进正文第一段');
await evalJs(`(() => { window.__r08 = { last: 0, count: 0, first: 0 }; document.addEventListener('input', () => { const n = Date.now(); if (!window.__r08.first) window.__r08.first = n; window.__r08.last = n; window.__r08.count += 1; }, true); return document.activeElement && document.activeElement.className; })()`, '装一个只记录最后一次输入时刻的监听');

// Sample what the screen shows outside the editor while typing.
const seenOutside = new Map();
const statusTimeline = [];
let lastStatus = null;
let sampling = true;
let midShot = null;
const sampler = (async () => {
  let n = 0;
  while (sampling) {
    const s = await evalJs(STATE);
    if (s) {
      const key = s.outside.replace(/本章 [\d,]+ 字/, '本章 N 字');
      if (!seenOutside.has(key)) seenOutside.set(key, s.now);
      const m = s.outside.match(/本章 [\d,]+ 字/);
      const status = s.outside.replace(/^.*?\| 第一章 \| /, '').replace(/ \| 写作助手.*$/, '').replace(/本章 [\d,]+ 字/, '').trim() || '（无状态字）';
      if (status !== lastStatus) { statusTimeline.push({ t: s.now, status, count: m ? m[0] : null, ed_chars: (s.ed ?? '').replace(/\n/g, '').length }); lastStatus = status; }
    }
    n += 1;
    if (n === 12) midShot = (await call('shot', { name: `a${nn}-typing` }, '输入途中截图')).screenshot;
    await sleep(700);
  }
})();

if (startSec !== null) {
  // Start the typing at a set second of the clock minute.
  for (;;) { const sec = new Date().getSeconds() + new Date().getMilliseconds() / 1000; if (sec >= startSec && sec < startSec + 0.25) break; await sleep(100); }
}
const typeStart = Date.now();
record.type_start_clock = new Date(typeStart).toISOString().slice(11, 23);
let typed;
let lastChunkAt = 0;
if (pauseMode) {
  const sentences = text.match(/[^。？！]*[。？！]?/g).filter(Boolean);
  for (let i = 0; i < sentences.length; i += 1) {
    await call('type', { stdin: sentences[i], delay, quiet: true }, i === 0 ? `每字 ${delay} 毫秒，每句话后停 ${pauseMode[2]} 毫秒` : '');
    if (i < sentences.length - 1) await sleep(Number(pauseMode[2]));
  }
  typed = { ms: Date.now() - typeStart };
} else if (!chunkMode) typed = await call('type', { stdin: text, delay }, `连续输入 ${[...text].length} 字，每字 ${delay} 毫秒`);
else {
  const paragraphs = text.split('\n');
  for (let p = 0; p < paragraphs.length; p += 1) {
    const chars = [...paragraphs[p]];
    for (let i = 0; i < chars.length; i += chunkSize) {
      const t = Date.now();
      await call('paste', { value: chars.slice(i, i + chunkSize).join(''), quiet: true }, i === 0 && p === 0 ? `按词上屏：每次 ${chunkSize} 字，每 ${delay} 毫秒一次` : '');
      lastChunkAt = Date.now();
      await sleep(Math.max(0, delay - (Date.now() - t)));
    }
    if (p < paragraphs.length - 1) { await call('press', { key: 'Enter', quiet: true }); await sleep(delay); }
  }
  typed = { ms: Date.now() - typeStart };
}
const typeReturn = Date.now();
const pre = await evalJs(STATE, '离开前读屏幕状态');
const preShot = (await call('shot', { name: `a${nn}-typed` }, '输入刚结束的截图')).screenshot;
record.type_cmd_ms = typed.ms;
record.type_duration_s = pre?.r08?.last ? Number(((pre.r08.last - pre.r08.first) / 1000).toFixed(1)) : null;
record.input_events = pre?.r08?.count;
record.typed_chars_expected = [...text.replace(/\n/g, '')].length;
const lastInput = pre?.r08?.last || lastChunkAt || typeReturn;

// Wait until wait_s after the last keystroke.
const leaveAt = lastInput + waitS * 1000;
if (waitS >= 8) {
  await sleep(Math.max(0, leaveAt - Date.now() - 1500));
}
sampling = false;
await sampler;
const beforeUnloadProbe = await evalJs(`(() => { const e = document.createEvent('BeforeUnloadEvent'); e.initEvent('beforeunload', false, true); window.dispatchEvent(e); return { kind: e.constructor.name, defaultPrevented: e.defaultPrevented, returnValue: e.returnValue, onbeforeunload: typeof window.onbeforeunload }; })()`, '探测是否登记了离开确认');
const pre2 = await evalJs(STATE, '离开前最后一次读屏幕状态');
const leaveShot = (await call('shot', { name: `a${nn}-before-leave` }, '离开前截图')).screenshot;
await sleep(Math.max(0, leaveAt - Date.now() - 80));
record.load_leave = load();
const leaveStart = Date.now();
if (leave === 'nav-reopen') {
  // A real tab close fires pagehide. A context close of the tool may not. This variant leaves the page by a normal navigation first.
  await evalJs(`(() => { setTimeout(() => { location.href = 'about:blank'; }, 0); return true; })()`, '先正常离开页面（触发 pagehide），再关浏览器');
  await sleep(150);
}
if (leave === 'blur-reopen') {
  await evalJs(`(() => { document.activeElement && document.activeElement.blur(); return true; })()`, '先让正文失去焦点，再关浏览器');
}
let leaveResult;
if (leave === 'reload') leaveResult = await call('reload', {}, '同一浏览器里刷新');
else leaveResult = await call('reopen', {}, '关掉浏览器，开全新浏览器环境');
record.leave_after_last_key_ms = leaveStart - lastInput;
record.leave_result = { ok: leaveResult.ok, context: leaveResult.context, url: leaveResult.url };

if (leave !== 'reload') {
  const opened = await call('click', { role: 'button', name: title, exact: true }, '回来后打开这部作品');
  record.open_ok = opened.ok;
}
for (let i = 0; i < 40; i += 1) { if (await evalJs(`!!document.querySelector('[data-manuscript-editor] p')`)) break; await sleep(250); }
await sleep(2500);
const post = await evalJs(STATE, '回来后读全文和屏幕状态');
const postShot = (await call('shot', { name: `a${nn}-after-return` }, '回来后截图')).screenshot;
await sleep(8000);
const post2 = await evalJs(STATE, '回来 10 秒后再读一次');

const norm = (s) => [...(s ?? '').replace(/\n+/g, '')];
const exp = norm(text);
const before = norm(pre2?.ed);
const after = norm(post?.ed);
const after2 = norm(post2?.ed);
const common = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i += 1; return i; };
record.screen_chars_before_leave = before.length;
record.screen_matches_typed = before.join('') === exp.join('');
record.chars_after_return = after.length;
record.chars_after_return_10s = after2.length;
record.missing_chars = exp.length - after.length;
record.is_prefix = common(exp, after) === after.length;
record.first_diff_index = common(exp, after);
record.missing_tail = exp.slice(common(exp, after)).join('');
record.paragraphs = { typed: text.split('\n').length, before: pre2?.paras?.filter((p) => p.trim()).length, after: post?.paras?.filter((p) => p.trim()).length };
record.before_unload_probe = beforeUnloadProbe;
record.outside_texts_seen_while_typing = [...seenOutside.keys()];
record.status_timeline = statusTimeline.map((x) => ({ t_from_first_key_s: Number(((x.t - (pre?.r08?.first || typeStart)) / 1000).toFixed(1)), t_from_last_key_s: Number(((x.t - lastInput) / 1000).toFixed(1)), status: x.status, count: x.count, ed_chars: x.ed_chars }));
record.outside_just_after_typing = pre?.outside;
record.outside_before_leave = pre2?.outside;
record.outside_after_return = post?.outside;
record.dialogs_before_leave = pre2?.dialogs;
record.dialogs_after_return = post?.dialogs;
record.live_after_return = post?.live;

// The save requests that the browser sent, from the network record of this session.
const net = lines(path.join(dir, 'net.jsonl')).slice(netBefore).map((l) => JSON.parse(l));
const saves = net.filter((n) => n.method === 'POST' && /author-edits/.test(n.path ?? '') && n.ctx === (leave === 'reload' ? leaveResult.context ?? n.ctx : n.ctx));
const first = pre?.r08?.first || typeStart;
record.save_posts = saves.map((s) => ({ ctx: s.ctx, t_from_first_key_s: Number(((Date.parse(s.ts) - first) / 1000).toFixed(1)), t_from_last_key_s: Number(((Date.parse(s.ts) - lastInput) / 1000).toFixed(1)), status: s.status, failure: s.failure, ms: s.ms }));
const rel = (n) => ({ ctx: n.ctx, method: n.method, path: (n.path ?? '').replace(/\/api\/v1\/projects\/[0-9a-f-]+/, 'P'), status: n.status, failure: n.failure, t_from_first_key_s: Number(((Date.parse(n.ts) - first) / 1000).toFixed(1)), t_from_last_key_s: Number(((Date.parse(n.ts) - lastInput) / 1000).toFixed(1)) });
record.non_200 = net.filter((n) => n.method && n.status !== 200).map(rel);
record.requests_after_last_key_before_leave = net.filter((n) => n.method && Date.parse(n.ts) > lastInput && Date.parse(n.ts) < leaveStart).map(rel);
record.save_posts_ok = saves.filter((x) => x.status === 200 && Date.parse(x.ts) < leaveStart).length;
record.challenge_posts_before_leave = net.filter((n) => n.method === 'POST' && /anti-forgery/.test(n.path ?? '') && Date.parse(n.ts) < leaveStart).length;
record.non_200_clock = net.filter((n) => n.method && n.status !== 200).map((n) => n.ts.slice(11, 23));
record.last_key_clock = new Date(lastInput).toISOString().slice(11, 23);
record.leave_clock = new Date(leaveStart).toISOString().slice(11, 23);
record.save_posts_after_leave = saves.filter((x) => Date.parse(x.ts) > leaveStart).length;
record.url_after_leave_step = leaveResult.url;
record.console_or_page_errors = net.filter((n) => n.console_error || n.page_error).map((n) => n.console_error ?? n.page_error);
record.shots = { mid: midShot, typed: preShot, before_leave: leaveShot, after_return: postShot };
record.events_seq = [eventsBefore + 1, lines(path.join(dir, 'events.jsonl')).length];
record.load_end = load();
record.finished = new Date().toISOString();
fs.writeFileSync(path.join(dir, 'attempts', `${nn}.json`), JSON.stringify({ ...record, typed_text: text, text_before_leave: pre2?.ed, text_after_return: post?.ed }, null, 2));
const { save_posts, requests_after_last_key_before_leave, outside_texts_seen_while_typing, ...short } = record;
console.log(JSON.stringify({ ...short, save_posts_n: save_posts.length, last_save_post: save_posts.filter((x) => x.t_from_last_key_s < record.leave_after_last_key_ms / 1000).slice(-1), requests_after_last_key_before_leave_n: requests_after_last_key_before_leave.length, requests_after_last_key_tail: requests_after_last_key_before_leave.slice(-4) }));
