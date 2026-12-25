// Engineer probe with latency only (no false status, no dropped request): after the creation of a chapter the
// "set current chapter" request is slow, and the request of the second message is slow too, so that it reaches the
// server after the chapter switch. usage: node latency.mjs <label> <putHoldMs> <msg2AtMs|-> <postHoldMs> [skipMsg1]
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, putHold = '25000', msg2At = '20000', postHold = '7000', skipMsg1 = ''] = process.argv.slice(2);
const H = "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|') + ' / 目录选中：' + ([...document.querySelectorAll('[aria-label=\"稿件目录\"] [aria-current], [aria-label=\"稿件目录\"] [aria-selected=\"true\"]')].map(e=>e.innerText.trim()).join('|') || '?')";
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('clearfaults', { quiet: true });
await cmd('fault', { kind: 'delay', ms: Number(putHold), method: 'PUT', path: 'current-chapter$', times: 1, quiet: true, note: `${label}：把“设为当前章”的请求压 ${putHold} 毫秒（只加延迟）` });
await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
await cmd('type', { value: '渡口', quiet: true });
await cmd('press', { key: 'Enter', quiet: true, note: `${label}：新建空章“渡口”` });
const tCreate = Date.now();
await sleep(600);
const out = { label, probe: 'latency-only', put_hold_ms: Number(putHold), post_hold_ms: Number(postHold), load_before: load(), ts: stamp() };
out.view_after_create = (await cmd('eval', { script: H, quiet: true })).value;
out.shot_after_create = (await cmd('shot', { name: `${label}-after-create`, note: `${label}：新建章后 0.6 秒的画面` })).screenshot;
if (!skipMsg1) {
  const m1 = await send(`${label}-msg1`, '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。', { delay: 5 });
  out.msg1 = { sent_after_create_ms: Date.parse(m1.ts_send) - tCreate, rejected: m1.rejected, busy_ms: m1.busy_ms, first_reply_ms: m1.first_reply_ms, done_ms: m1.done_ms, reply_tail: m1.final?.panel.slice(-120) };
  out.view_after_msg1 = (await cmd('eval', { script: H, quiet: true })).value;
  out.shot_after_msg1 = (await cmd('shot', { name: `${label}-after-msg1`, note: `${label}：第一条有回复后的画面` })).screenshot;
}
await cmd('fault', { kind: 'delay', ms: Number(postHold), method: 'POST', path: 'agent-runs$', times: 1, quiet: true, note: `${label}：把下一条消息的发送请求压 ${postHold} 毫秒（只加延迟）` });
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: '再用一句话说说，船为什么迟到比较合理？不要改稿件。', delay: 5, quiet: true, note: `${label}：输入第二条` });
if (msg2At !== '-') await sleep(Math.max(0, Number(msg2At) - (Date.now() - tCreate)));
out.view_before_msg2 = (await cmd('eval', { script: H, quiet: true })).value;
const m2 = await send(`${label}-msg2`, '', { pretyped: true, limit: Number(postHold) + 120000 });
const st = m2.reject_state ?? m2.final;
out.msg2 = { sent_after_create_ms: Date.parse(m2.ts_send) - tCreate, rejected: m2.rejected, rejected_ms: m2.rejected_ms, busy_ms: m2.busy_ms, first_reply_ms: m2.first_reply_ms, done_ms: m2.done_ms, alerts: st?.alerts, box_after: st?.box };
out.view_after_msg2 = (await cmd('eval', { script: H, quiet: true })).value;
out.shot_msg2 = (await cmd('shot', { name: `${label}-msg2`, note: `${label}：第二条发送后的画面` })).screenshot;
const resend = [];
if (m2.rejected) {
  for (let i = 0; i < 3; i += 1) {
    await sleep(i === 0 ? 1500 : 4000);
    const r = await send(`${label}-原样重发${i + 1}`, '', { pretyped: true });
    const s2 = await cmd('shot', { name: `${label}-resend${i + 1}`, note: `${label}：第 ${i + 1} 次原样重发后的画面` });
    resend.push({ n: i + 1, rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: s2.screenshot });
    if (!r.rejected) break;
  }
} 
out.resend = resend;
await cmd('clearfaults', { quiet: true });
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 120)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.failure ?? ''} ${d.ms ?? ''}`);
out.load_after = load();
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
