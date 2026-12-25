// Engineer probe: the second message is sent while the first is in work, and its request is held back <holdMs> on the
// way to the server (as on a slow line), so that it arrives after the first reply is complete.
import fs from 'node:fs';
import { cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, holdArg = '20000'] = process.argv.slice(2);
const log = (o) => console.log(JSON.stringify(o));
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', quiet: true });
await sleep(300);
await cmd('type', { value: '渡口', quiet: true });
await cmd('press', { key: 'Enter', quiet: true });
await sleep(1200);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('fault', { kind: 'delay', ms: Number(holdArg), method: 'POST', path: 'steering-inputs$', times: 1, quiet: true, note: `${label}：把“处理中追加消息”的请求在路上压 ${holdArg} 毫秒` });
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。', delay: 10, quiet: true });
await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：发送第一条` });
await sleep(700);
await cmd('click', { label: '给写作助手的消息', quiet: true });
const msg2 = '再用一句话说说，船为什么迟到比较合理？不要改稿件。';
await cmd('type', { value: msg2, delay: 10, quiet: true, note: `${label}：处理中输入第二条` });
await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：处理中发送第二条（请求被压住）` });
const t0 = Date.now(); const seen = []; let lastKey = '';
while (Date.now() - t0 < Number(holdArg) + 60000) {
  const s = await state();
  const key = JSON.stringify([s.rejected, s.alerts, s.box, s.buttons.slice(-2), s.panel.slice(-90)]);
  if (key !== lastKey) { lastKey = key; seen.push({ t: Date.now() - t0, rejected: s.rejected, alerts: s.alerts, box: s.box, buttons: s.buttons.slice(-2), tail: s.panel.slice(-90) });
    if (s.rejected) { const sh = await cmd('shot', { name: `${label}-rejected`, note: `${label}：出现提示时的画面` }); seen[seen.length - 1].shot = sh.screenshot; } }
  if (Date.now() - t0 > Number(holdArg) + 6000 && !s.panel.includes('正在处理')) break;
  await sleep(250);
}
await cmd('clearfaults', { quiet: true });
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''} ${d.ms ?? ''}`);
const out = { label, hold_ms: Number(holdArg), ts: stamp(), load: load(), seen, net };
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
