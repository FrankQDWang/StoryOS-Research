// Engineer probe: the send request is held back <holdMs> on the way to the server. Does the server still accept it?
import fs from 'node:fs';
import { cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, holdArg, pathRe = 'agent-runs$', method = 'POST'] = process.argv.slice(2);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('clearfaults', { quiet: true });
await cmd('fault', { kind: 'delay', ms: Number(holdArg), method, path: pathRe, times: 1, quiet: true, note: `${label}：把 ${method} ${pathRe} 压 ${holdArg} 毫秒` });
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: `用一句话写渡口的一种气味（${label}），不要改稿件。`, delay: 5, quiet: true });
await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：发送` });
const t0 = Date.now(); const seen = []; let lastKey = ''; let busySeen = false;
while (Date.now() - t0 < Number(holdArg) + 90000) {
  const s = await state();
  const busy = s.panel.includes('正在处理') || s.buttons.some((b) => b.startsWith('停止'));
  const key = JSON.stringify([s.rejected, s.alerts, !!s.box, busy]);
  if (key !== lastKey) { lastKey = key; seen.push({ t: Date.now() - t0, rejected: s.rejected, alerts: s.alerts, box_kept: !!s.box, busy }); }
  if (s.rejected) { const sh = await cmd('shot', { name: `${label}-rejected` }); seen[seen.length - 1].shot = sh.screenshot; break; }
  if (Date.now() - t0 > Number(holdArg) + 1500 && !busy && s.alerts.length === 0) break;
  if (Date.now() - t0 > Number(holdArg) + 8000 && !busy) break;
  await sleep(300);
}
await cmd('clearfaults', { quiet: true });
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET') || d.fault || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''} ${d.ms ?? ''}`);
const out = { label, probe: 'hold-request', hold_ms: Number(holdArg), path: pathRe, ts: stamp(), load: load(), seen, net };
record('race.jsonl', out); console.log(JSON.stringify(out));
