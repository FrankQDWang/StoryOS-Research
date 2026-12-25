// Probe: close the browser while the assistant works, open a new one, and send in the empty conversation that the
// project shows first (no visit to the history).
import fs from 'node:fs';
import { send, cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, closeMs = '4000', target = 'blank'] = process.argv.slice(2);
const log = (o) => console.log(JSON.stringify(o));
const title = `复现R04-${label}`;
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: title, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: process.env.MSG1 ?? '请帮我把这一章的开头写出来，大约三百字：主角阿槿清晨在渡口等船。直接写进这一章。', delay: 10, quiet: true });
await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：发送第一条，${closeMs} 毫秒后关浏览器` });
await sleep(Number(closeMs));
await cmd('reopen', { quiet: true, note: `${label}：助手还在处理时关掉浏览器环境，重新打开` });
await cmd('click', { role: 'button', name: title, exact: true, quiet: true, note: `${label}：打开作品` });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(1000);
const s0 = await state();
log({ step: 'after-open', panel: s0.panel.slice(0, 200), buttons: s0.buttons });
await cmd('shot', { name: `${label}-after-open`, note: `${label}：重开后助手面板` });
const m = await send(`${label}-重开后在空白对话里发`, '用一句话告诉我，渡口清晨通常有什么声音？不要改稿件。', { delay: 5 });
const shot = await cmd('shot', { name: `${label}-send`, note: `${label}：发送后的画面` });
log({ step: 'send', rejected: m.rejected, rejected_ms: m.rejected_ms, busy_ms: m.busy_ms, never_busy: m.never_busy, first_reply_ms: m.first_reply_ms, done_ms: m.done_ms, alerts: m.final?.alerts, box_after: m.final?.box, panel_tail: m.final?.panel.slice(-200), shot: shot.screenshot, load: m.load_after });
let resend = [];
if (m.rejected) {
  for (let i = 0; i < 12; i += 1) {
    await sleep(i === 0 ? 1500 : 10000);
    const r = await send(`${label}-原样重发${i + 1}`, '', { pretyped: true });
    resend.push({ n: i + 1, at: stamp(), rejected: r.rejected, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: r.final?.alerts });
    log({ step: 'resend', ...resend[resend.length - 1] });
    if (!r.rejected) break;
  }
  await cmd('shot', { name: `${label}-resend-end`, note: `${label}：重发结束后的画面` });
}
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery|editor-sessions/.test(d.path)) || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''}`);
log({ step: 'net', net });
record('race.jsonl', { label, probe: 'close-during-run-then-send-in-blank', rejected: m.rejected, resend, net, ts: stamp() });
