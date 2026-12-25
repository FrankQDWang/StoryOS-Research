// Engineer probe: after the creation of a chapter, the answers that follow the "set current chapter" request are slow
// (latency only, no false status). The author sends a message in that interval.
// usage: node slowAfterPut.mjs <label> <pathRegex> <delayMs> <sendAfterMs> [withMsg0]
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, pathRe, delay = '5000', sendAfter = '1500', withMsg0 = ''] = process.argv.slice(2);
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
if (withMsg0) { const m0 = await send(`${label}-msg0`, '先用一句话说说“渡口”这个意象常见的写法，不要改稿件。'); console.log(JSON.stringify({ step: 'msg0', rejected: m0.rejected, done_ms: m0.done_ms })); await sleep(1500); }
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('clearfaults', { quiet: true });
await cmd('fault', { kind: 'delay', ms: Number(delay), method: 'GET', path: pathRe, times: 1, quiet: true, note: `${label}：把 GET ${pathRe} 压 ${delay} 毫秒（一次，只加延迟）` });
await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
await cmd('type', { value: '渡口', quiet: true });
await cmd('press', { key: 'Enter', quiet: true, note: `${label}：新建空章“渡口”` });
const tCreate = Date.now();
const H = "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')";
await sleep(500);
const head0 = (await cmd('eval', { script: H, quiet: true })).value;
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。', delay: 5, quiet: true, note: `${label}：输入消息` });
await sleep(Math.max(0, Number(sendAfter) - (Date.now() - tCreate)));
const s1 = await state();
const head1 = (await cmd('eval', { script: H, quiet: true })).value;
const shot0 = await cmd('shot', { name: `${label}-before-send`, note: `${label}：发送前的画面` });
const m = await send(`${label}-msg1`, '', { pretyped: true });
const st = m.reject_state ?? m.final;
const shot = await cmd('shot', { name: `${label}-after-send`, note: `${label}：发送后的画面` });
const out = { label, probe: 'slow-answers-after-create', path: pathRe, delay_ms: Number(delay), heading_500ms: head0, heading_before_send: head1, buttons_before_send: s1.buttons.slice(-3), sent_after_create_ms: Date.parse(m.ts_send) - tCreate,
  rejected: m.rejected, rejected_ms: m.rejected_ms, never_busy: m.never_busy, busy_ms: m.busy_ms, first_reply_ms: m.first_reply_ms, alerts: st?.alerts, box_after: st?.box, shot_before: shot0.screenshot, shot: shot.screenshot, load: load(), ts: stamp() };
const resend = [];
if (m.rejected) {
  for (let i = 0; i < 4; i += 1) {
    await sleep(i === 0 ? 1000 : 3000);
    const hd = (await cmd('eval', { script: H, quiet: true })).value;
    const r = await send(`${label}-原样重发${i + 1}`, '', { pretyped: true });
    const s2 = await cmd('shot', { name: `${label}-resend${i + 1}`, note: `${label}：第 ${i + 1} 次原样重发后的画面` });
    resend.push({ n: i + 1, after_create_ms: Date.parse(r.ts_send) - tCreate, heading: hd, rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: s2.screenshot });
    if (!r.rejected) break;
  }
} else { for (let i = 0; i < 300; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(400); } }
out.resend = resend;
out.heading_end = (await cmd('eval', { script: H, quiet: true })).value;
await cmd('clearfaults', { quiet: true });
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault || d.console_error || (d.ms > 1000 && !/watch/.test(d.path))).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 120)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.failure ?? ''} ${d.ms ?? ''}`);
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
