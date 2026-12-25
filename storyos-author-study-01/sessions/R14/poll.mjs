#!/usr/bin/env node
// Sends one message to the writing assistant (or presses a named button), and reads the assistant panel each 2 seconds.
// Usage: node poll.mjs <name> [--msg text | --button name | --none] [--stop-at seconds] [--timeout seconds]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const a = path.resolve(here, '../../harness/a.mjs');
const argv = process.argv.slice(2);
const name = argv[0];
const opt = {};
for (let i = 1; i < argv.length; i += 1) {
  if (argv[i] === '--none') { opt.none = true; continue; }
  opt[argv[i].slice(2)] = argv[i + 1]; i += 1;
}
const out = path.join(here, 'polls', `${name}.jsonl`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const run = (...args) => {
  try { return JSON.parse(execFileSync('node', [a, 'R14', ...args], { encoding: 'utf8' }).split('\n')[0]); }
  catch (error) { return { ok: false, error: String(error.stdout ?? error.message).slice(0, 300) }; }
};
const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0];
const write = (record) => fs.appendFileSync(out, JSON.stringify(record) + '\n');

const READ = `(() => { const p = document.querySelector('#writing-assistant-panel'); const c = p.querySelector('.assistant-conversation');
  return { now: Date.now(), dispatch: p.dataset.assistantDispatch, run: p.dataset.assistantRunId, request: p.dataset.assistantRequestId,
    availability: p.dataset.assistantAvailability, text: c ? c.innerText : null,
    buttons: [...p.querySelectorAll('button')].map((b) => (b.getAttribute('aria-label') || b.innerText).trim()).filter(Boolean),
    count: (document.body.innerText.match(/本章 [\\d,]+ 字/) || [null])[0] }; })()`;
const OBSERVE = `(() => { const p = document.querySelector('#writing-assistant-panel'); window.__r14 = [];
  let last = null; const rec = () => { const c = p.querySelector('.assistant-conversation'); const t = c ? c.innerText : '';
    const key = p.dataset.assistantDispatch + '|' + t; if (key === last) return; last = key;
    window.__r14.push({ t: Date.now(), dispatch: p.dataset.assistantDispatch, len: t.length, tail: t.slice(-60) }); };
  if (window.__r14obs) window.__r14obs.disconnect();
  window.__r14obs = new MutationObserver(rec); window.__r14obs.observe(p, { subtree: true, childList: true, characterData: true, attributes: true }); rec(); return true; })()`;

run('eval', '--script', OBSERVE, '-m', `[${name}] 装页面变化记录器`);
write({ kind: 'start', name, opt, load: load(), wall: new Date().toISOString() });
if (opt.msg) {
  run('fill', '--role', 'textbox', '--name', '给写作助手的消息', '--value', opt.msg, '-m', `[${name}] 填消息`);
}
const before = run('eval', '--script', READ, '-m', `[${name}] 发送前读助手栏`);
write({ kind: 'before', s: 0, ...before.value });
let sent;
if (opt.msg) sent = run('click', '--role', 'button', '--name', '发送', '--quiet', '-m', `[${name}] 点发送`);
else if (opt.button) sent = run('click', '--role', 'button', '--name', opt.button, '--quiet', '-m', `[${name}] 点${opt.button}`);
const t0 = Date.now();
write({ kind: 'sent', t0, ok: sent?.ok, error: sent?.error, load: load() });
const timeout = Number(opt.timeout ?? 600) * 1000;
const stopAt = opt['stop-at'] ? Number(opt['stop-at']) * 1000 : null;
let stopped = false;
let quiet = 0;
let lastText = before.value?.text ?? '';
let tick = 0;
while (Date.now() - t0 < timeout) {
  const due = t0 + tick * 2000;
  const waitMs = due - Date.now();
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  tick += 1;
  if (stopAt !== null && !stopped && Date.now() - t0 >= stopAt) {
    const r = run('click', '--role', 'button', '--name', '停止', '--quiet', '-m', `[${name}] ${opt['stop-at']} 秒时点停止`);
    stopped = true;
    write({ kind: 'stop-click', s: (Date.now() - t0) / 1000, ok: r.ok, error: r.error });
  }
  const r = run('eval', '--script', READ, '-m', `[${name}] 轮询 ${tick}`);
  const v = r.value ?? {};
  const s = Math.round((Date.now() - t0) / 100) / 10;
  const changed = v.text !== lastText;
  write({ kind: 'poll', s, changed, load: tick % 5 === 0 ? load() : undefined, dispatch: v.dispatch, run: v.run, request: v.request,
    len: v.text?.length, buttons: v.buttons, count: v.count, text: changed ? v.text : undefined, error: r.error });
  lastText = v.text;
  const busy = v.dispatch !== 'idle' || /正在处理/.test(v.text ?? '') || (v.buttons ?? []).includes('停止');
  quiet = busy || changed ? 0 : quiet + 1;
  if (quiet >= 4 && s > 6) break;
}
const obs = run('eval', '--script', `window.__r14.map((e) => ({ s: Math.round((e.t - ${t0}) / 100) / 10, dispatch: e.dispatch, len: e.len, tail: e.tail }))`, '-m', `[${name}] 取页面变化记录`);
write({ kind: 'observer', entries: obs.value });
write({ kind: 'end', s: (Date.now() - t0) / 1000, load: load(), wall: new Date().toISOString() });
const entries = obs.value ?? [];
console.log(`${name}: ${entries.length} 次可见变化`);
for (const e of entries.slice(0, 12)) console.log(JSON.stringify(e));
if (entries.length > 24) console.log(`… ${entries.length - 24} more …`);
for (const e of entries.slice(Math.max(12, entries.length - 12))) console.log(JSON.stringify(e));
