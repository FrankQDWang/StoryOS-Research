#!/usr/bin/env node
// R08 variant: hold Backspace to delete a long run, type one short sentence, leave after <wait-s>, come back in a fresh browser.
// Usage: node attempt-bs.mjs <nn> <wait-s> <backspace-count> <repeat-ms>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const root = '/home/user/storyos-research/storyos-author-study-01';
const dir = `${root}/sessions/R08`;
const [nn, waitText, countText, repeatText] = process.argv.slice(2);
const waitS = Number(waitText); const count = Number(countText); const repeat = Number(repeatText);
const title = `复现R08-${nn}-退格${count}-w${waitS}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0];
const lines = (f) => fs.readFileSync(f, 'utf8').split('\n').filter(Boolean);
function call(cmd, args = {}, note = '') {
  const argv = [`${root}/harness/a.mjs`, 'R08', cmd];
  let input;
  for (const [k, v] of Object.entries(args)) { if (k === 'stdin') { input = v; argv.push('--stdin'); continue; } argv.push(`--${k}`); if (v !== true) argv.push(String(v)); }
  if (note) argv.push('-m', `[${nn}] ${note}`);
  const out = spawnSync(process.execPath, argv, { input, encoding: 'utf8' }).stdout;
  try { return JSON.parse(out.split('\n')[0]); } catch { return { ok: false, raw: out.slice(0, 300) }; }
}
const READ = `(() => { const ed = document.querySelector('[data-manuscript-editor]'); const m = document.querySelector('main').innerText; return { now: Date.now(), ed: ed ? ed.innerText : null, status: (/保存中|未保存|失败|重试|离线/.exec(m) ?? ['（无状态字）'])[0], count: (/本章 [\\d,]+ 字/.exec(m) ?? [''])[0] }; })()`;
const rd = (note) => call('eval', { script: READ }, note).value;
const norm = (s) => (s ?? '').replace(/\n+/g, '');
const record = { nn, title, wait_s: waitS, backspace_count: count, repeat_ms: repeat, started: new Date().toISOString(), load_wait_s: 0 };
while (Number(load()) >= 4 && record.load_wait_s < 600) { await sleep(10000); record.load_wait_s += 10; }
record.load_start = load();
const ev0 = lines(`${dir}/events.jsonl`).length; const net0 = lines(`${dir}/net.jsonl`).length;
const text = fs.readFileSync(`${dir}/texts/p1.txt`, 'utf8');
call('home', {}, '回首页'); call('fill', { label: '项目标题', value: title }, '填标题'); call('click', { role: 'button', name: '创建项目' }, '新建作品');
await sleep(2500);
call('click', { role: 'paragraph' }, '点进正文');
call('paste', { stdin: text }, '一次贴入 203 字的原创文字');
await sleep(6000);
const base = rd('贴入并等 6 秒后的正文');
record.base_chars = norm(base.ed).length;
// Confirm from a second look that the pasted text is on the server: a reload must show it.
call('reload', {}, '刷新，确认贴入的文字已经存好'); await sleep(3000);
const base2 = rd('刷新后的正文'); record.base_chars_after_reload = norm(base2.ed).length;
call('click', { role: 'paragraph', nth: 2 }, '点进最后一段'); call('press', { key: 'Control+End' }, '光标到文末');
for (;;) { const sec = new Date().getSeconds(); if (sec >= 3 && sec < 4) break; await sleep(100); }
const t0 = Date.now(); record.backspace_start_clock = new Date(t0).toISOString().slice(11, 23);
call('press', { key: 'Backspace', times: count, delay: repeat, quiet: true }, `按住退格键：连续 ${count} 次，每次约 ${repeat} 毫秒`);
const t1 = Date.now(); record.backspace_ms = t1 - t0;
const tail = '老蔡没有回答。';
call('type', { value: tail, delay: 400, quiet: true }, '再打一句短话');
const t2 = Date.now();
const before = rd('离开前屏幕上的正文'); record.shot_before = call('shot', { name: `a${nn}-before-leave` }, '离开前截图').screenshot;
await sleep(Math.max(0, t2 + waitS * 1000 - Date.now() - 250));
const before2 = rd('离开前最后读一次');
record.load_leave = load();
const leaveAt = Date.now(); record.leave_after_last_key_ms = leaveAt - t2; record.leave_clock = new Date(leaveAt).toISOString().slice(11, 23);
call('reopen', {}, '关掉浏览器，开全新浏览器环境'); call('click', { role: 'button', name: title, exact: true }, '回来后打开作品');
await sleep(3500);
const after = rd('回来后的正文'); record.shot_after = call('shot', { name: `a${nn}-after-return` }, '回来后截图').screenshot;
const expected = norm(before2.ed);
record.screen_chars_before_leave = expected.length; record.status_before_leave = before2.status; record.status_just_after_typing = before.status;
record.screen_tail_before_leave = expected.slice(-40);
record.chars_after_return = norm(after.ed).length; record.tail_after_return = norm(after.ed).slice(-40);
record.same_as_screen = norm(after.ed) === expected;
record.new_sentence_present_after_return = norm(after.ed).includes(tail);
record.deleted_chars_that_came_back = norm(after.ed).length - (expected.length - (norm(after.ed).includes(tail) ? 0 : tail.length));
const net = lines(`${dir}/net.jsonl`).slice(net0).map((l) => JSON.parse(l));
record.non_200 = net.filter((n) => n.method && n.status !== 200 && Date.parse(n.ts) < leaveAt).map((n) => `${n.ts.slice(11, 23)} ${n.method} ${(n.path ?? '').split('/').pop()} ${n.status}`);
record.save_posts_ok_between_backspace_and_leave = net.filter((n) => n.method === 'POST' && /author-edits/.test(n.path ?? '') && n.status === 200 && Date.parse(n.ts) >= t0 && Date.parse(n.ts) < leaveAt).length;
record.events_seq = [ev0 + 1, lines(`${dir}/events.jsonl`).length]; record.load_end = load();
fs.writeFileSync(`${dir}/attempts/${nn}.json`, JSON.stringify({ ...record, text_before_leave: before2.ed, text_after_return: after.ed }, null, 2));
console.log(JSON.stringify(record));
