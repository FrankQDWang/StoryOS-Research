// The second message is typed, the candidate text is accepted, and Send is clicked right after. usage: <label> <gapMs> [accept|reject]
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, gap = '0', action = '接受'] = process.argv.slice(2);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: process.env.MSG2 ?? '很好，再接着写一百字左右，船终于来了。', delay: 5, quiet: true, note: `${label}：先输入第二条` });
const a = await cmd('click', { role: 'button', name: action, exact: true, quiet: true, note: `${label}：点“${action}”候选文字` });
if (Number(gap) > 0) await sleep(Number(gap));
const m = await send(`${label}-${action}后第二条`, '', { pretyped: true });
const shot = await cmd('shot', { name: `${label}-msg2`, note: `${label}：${action}后立刻发送的画面` });
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''}`);
const out = { label, action, action_ok: a.ok, gap_ms: Number(gap), rejected: m.rejected, rejected_ms: m.rejected_ms, busy_ms: m.busy_ms, first_reply_ms: m.first_reply_ms, done_ms: m.done_ms, alerts: m.final?.alerts ?? m.reject_state?.alerts, box_after: m.final?.box, shot: shot.screenshot, net, load: load(), ts: stamp() };
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
if (m.rejected) { await sleep(1500); const r = await send(`${label}-原样重发`, '', { pretyped: true }); const s2 = await cmd('shot', { name: `${label}-resend` }); console.log(JSON.stringify({ resend_rejected: r.rejected, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, shot: s2.screenshot })); record('race.jsonl', { label, resend: true, rejected: r.rejected, first_reply_ms: r.first_reply_ms }); }
