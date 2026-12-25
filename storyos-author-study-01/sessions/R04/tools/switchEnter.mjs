// Engineer probe: a click on another chapter with a slow "set current chapter" request; the author presses Enter in the
// message box (or clicks Send if it is there) while the switch is in flight. usage: <label> <chapter> <putHold> <at> <postHold>
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, chapter = '第一章', putHold = '4000', at = '900', postHold = '5000'] = process.argv.slice(2);
const H = "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')";
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('clearfaults', { quiet: true });
await cmd('fill', { label: '给写作助手的消息', value: '', quiet: true });
await cmd('fault', { kind: 'delay', ms: Number(putHold), method: 'PUT', path: 'current-chapter$', times: 1, quiet: true, note: `${label}：把“设为当前章”压 ${putHold} 毫秒` });
await cmd('fault', { kind: 'delay', ms: Number(postHold), method: 'POST', path: 'agent-runs$', times: 1, quiet: true, note: `${label}：把发送请求压 ${postHold} 毫秒` });
const out = { label, probe: 'switch-by-click-then-enter', chapter, put_hold_ms: Number(putHold), post_hold_ms: Number(postHold), view_before: (await cmd('eval', { script: H, quiet: true })).value, ts: stamp(), load: load() };
await cmd('click', { role: 'button', name: chapter, exact: true, quiet: true, note: `${label}：点目录里的“${chapter}”` });
const t0 = Date.now();
await cmd('click', { label: '给写作助手的消息', quiet: true, note: `${label}：切章还没完成时点助手输入框` });
await cmd('type', { value: '用一句话说说这一章缺什么，不要改稿件。', delay: 5, quiet: true });
await sleep(Math.max(0, Number(at) - (Date.now() - t0)));
const s0 = await state();
out.view_at_send = (await cmd('eval', { script: H, quiet: true })).value;
out.buttons_at_send = s0.buttons.slice(-3);
out.sent_after_click_ms = Date.now() - t0;
const m = await send(`${label}-回车发送`, '', { pretyped: true, how: 'enter', limit: Number(postHold) + 60000 });
const st = m.reject_state ?? m.final;
out.result = { rejected: m.rejected, rejected_ms: m.rejected_ms, never_busy: m.never_busy, busy_ms: m.busy_ms, first_reply_ms: m.first_reply_ms, alerts: st?.alerts, box_after: st?.box };
out.shot = (await cmd('shot', { name: `${label}-after-enter`, note: `${label}：回车后的画面` })).screenshot;
out.view_after = (await cmd('eval', { script: H, quiet: true })).value;
if (m.rejected) { await sleep(1500); const r = await send(`${label}-原样重发`, '', { pretyped: true, how: 'enter' }); out.resend = { rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: (await cmd('shot', { name: `${label}-resend` })).screenshot }; }
await cmd('clearfaults', { quiet: true });
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 120)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.failure ?? ''} ${d.ms ?? ''}`);
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
