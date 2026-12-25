// Engineer probe for path B with latency only: after the browser is opened again, one request of the project load is
// slow. The author goes to the old conversation and sends at once. usage: <label> <projectTitle> <method> <pathRegex> <holdMs>
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, title, method, pathRe, hold = '8000'] = process.argv.slice(2);
const H = "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')";
await cmd('reopen', { quiet: true, note: `${label}：关掉浏览器环境，重新打开` });
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('fault', { kind: 'delay', ms: Number(hold), method, path: pathRe, times: 1, quiet: true, note: `${label}：把 ${method} ${pathRe} 压 ${hold} 毫秒（只加延迟）` });
await cmd('click', { role: 'button', name: title, exact: true, quiet: true, note: `${label}：打开作品` });
const t0 = Date.now();
const out = { label, probe: 'reopen-with-slow-load', title, method, path: pathRe, hold_ms: Number(hold), ts: stamp(), load: load() };
const w = await cmd('waitfor', { label: '给写作助手的消息', timeout: 20000, quiet: true });
out.assistant_box_visible_after_ms = Date.now() - t0;
const h = await cmd('click', { role: 'button', name: '历史对话', quiet: true, note: `${label}：打开历史对话` });
await sleep(400);
const p = await cmd('click', { role: 'menuitemradio', nth: 0, quiet: true, note: `${label}：选旧对话` });
out.history_ok = [h.ok, p.ok, h.error, p.error];
await sleep(300);
out.view_at_send = (await cmd('eval', { script: H, quiet: true })).value;
const m = await send(`${label}-重开后第一条`, '我回来了。用一句话提醒我上次说到哪儿了，不要改稿件。', { delay: 0 });
const st = m.reject_state ?? m.final;
out.sent_after_open_ms = Date.parse(m.ts_send) - t0;
out.result = { send_ok: m.send_ok, send_error: m.send_error, rejected: m.rejected, rejected_ms: m.rejected_ms, never_busy: m.never_busy, busy_ms: m.busy_ms, first_reply_ms: m.first_reply_ms, alerts: st?.alerts, box_after: st?.box };
out.shot = (await cmd('shot', { name: `${label}-after-send`, note: `${label}：发送后的画面` })).screenshot;
if (m.rejected) { await sleep(Number(hold)); const r = await send(`${label}-原样重发`, '', { pretyped: true }); out.resend = { rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: (await cmd('shot', { name: `${label}-resend` })).screenshot }; }
else { for (let i = 0; i < 200; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(400); } }
await cmd('clearfaults', { quiet: true });
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault || d.console_error || d.ms > 1500 && !/watch/.test(d.path)).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 120)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.failure ?? ''} ${d.ms ?? ''}`);
record('race.jsonl', out); console.log(JSON.stringify(out));
