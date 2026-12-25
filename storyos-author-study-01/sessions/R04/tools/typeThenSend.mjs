// The message is typed first, then the author types in the chapter, and clicks Send <gap> ms after the last key.
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, gap = '0'] = process.argv.slice(2);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: process.env.MSG2 ?? '用一句话评价一下这一章现在的开头，不要改稿件。', delay: 5, quiet: true, note: `${label}：先输入助手消息` });
const ed = await cmd('eval', { script: `(() => { const e = [...document.querySelectorAll('[contenteditable="true"]')].filter((x) => !x.closest('[aria-label="写作助手对话"]')); const t = e[e.length - 1]; if (!t) return 'no editor'; t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return 'focused ' + e.length + ' ' + t.innerText.length; })()`, quiet: true, note: `${label}：光标放到正文末尾` });
await cmd('type', { value: '她听见了橹声，船从雾里慢慢出来。', delay: 30, quiet: true, note: `${label}：在正文里打一句话` });
if (Number(gap) > 0) await sleep(Number(gap));
const m = await send(`${label}-正文打字后${gap}ms发送`, '', { pretyped: true });
const shot = await cmd('shot', { name: `${label}-send`, note: `${label}：正文打字后发送的画面` });
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''}`);
const out = { label, probe: 'type-in-chapter-then-send', editor: ed.value, gap_ms: Number(gap), rejected: m.rejected, rejected_ms: m.rejected_ms, busy_ms: m.busy_ms, first_reply_ms: m.first_reply_ms, done_ms: m.done_ms, alerts: m.final?.alerts ?? m.reject_state?.alerts, box_after: (m.final ?? m.reject_state)?.box, shot: shot.screenshot, net, load: load(), ts: stamp() };
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
if (m.rejected) { await sleep(1500); const r = await send(`${label}-原样重发`, '', { pretyped: true }); const s2 = await cmd('shot', { name: `${label}-resend` }); const o = { label, resend: true, rejected: r.rejected, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, shot: s2.screenshot }; console.log(JSON.stringify(o)); record('race.jsonl', o); }
