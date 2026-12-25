// Helper of the R04 reproduction. It sends the same JSON commands as a.mjs to the browser daemon of the session.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { port } = JSON.parse(fs.readFileSync(path.join(dir, 'daemon.json'), 'utf8'));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export async function cmd(name, args = {}) {
  const r = await fetch(`http://127.0.0.1:${port}/`, { method: 'POST', body: JSON.stringify({ cmd: name, ...args }) });
  return r.json();
}
export const load = () => fs.readFileSync('/proc/loadavg', 'utf8').split(' ')[0];
export const stamp = () => new Date().toISOString();
const STATE = `(() => {
  const panel = document.querySelector('[aria-label="写作助手对话"]');
  const box = panel && panel.querySelector('textarea, [contenteditable="true"], [role="textbox"]');
  const body = document.body.innerText;
  const names = [...(panel ? panel.querySelectorAll('button') : [])].map((b) => (b.getAttribute('aria-label') || b.innerText).trim() + (b.disabled ? '(禁用)' : ''));
  return { panel: panel ? panel.innerText : null, box: box ? (box.value ?? box.innerText) : null, buttons: names,
    rejected: body.includes('未被接收'), alerts: [...document.querySelectorAll('[role="alert"],[role="status"]')].map((e) => e.innerText).filter(Boolean) };
})()`;
export async function state() { return (await cmd('eval', { script: STATE, quiet: true })).value; }
export function record(file, obj) { fs.appendFileSync(path.join(dir, file), JSON.stringify(obj) + '\n'); }

// Types a message in the assistant box, sends it, and watches the panel. Returns the timing and the outcome.
export async function send(label, text, opts = {}) {
  const out = { label, text, load_before: load(), ts_type: stamp() };
  if (!opts.pretyped) {
    await cmd('click', { label: '给写作助手的消息', note: `${label}：点助手输入框`, quiet: true });
    await cmd('type', { value: text, delay: opts.delay ?? 20, note: `${label}：输入消息`, quiet: true });
  }
  const before = await state();
  out.box_before_send = before.box;
  out.panel_len_before = before.panel.length;
  const t0 = Date.now();
  out.ts_send = stamp();
  const how = opts.how ?? 'button';
  const r = how === 'enter' ? await cmd('press', { key: 'Enter', note: `${label}：按回车发送`, quiet: true })
    : await cmd('click', { role: 'button', name: '发送', exact: true, note: `${label}：点发送`, quiet: true });
  out.send_ok = r.ok; out.send_error = r.error;
  let sawBusy = false; let firstReply = null; let rejectedAt = null; let last = null;
  const limit = opts.limit ?? 240000;
  while (Date.now() - t0 < limit) {
    const s = await state();
    last = s;
    const t = Date.now() - t0;
    if (s.rejected && rejectedAt === null) { rejectedAt = t; out.rejected_ms = t; out.reject_state = s; break; }
    const busy = s.panel.includes('正在处理') || s.buttons.some((b) => b.startsWith('停止'));
    if (busy && !sawBusy) { sawBusy = true; out.busy_ms = t; }
    if (sawBusy && firstReply === null && !s.panel.includes('正在处理') && s.panel.length > before.panel.length + 5) { firstReply = t; out.first_reply_ms = t; }
    if (sawBusy && !busy) { out.done_ms = t; break; }
    if (!sawBusy && t > 15000) { out.never_busy = true; break; }
    await sleep(opts.poll ?? 150);
  }
  out.rejected = rejectedAt !== null;
  out.final = last;
  out.load_after = load();
  record('trials.jsonl', out);
  return out;
}
