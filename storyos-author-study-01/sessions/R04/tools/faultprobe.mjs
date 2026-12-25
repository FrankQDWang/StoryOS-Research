// Engineer probe: which failure of the send request shows which notice. Each fault applies to one request only.
import { cmd, sleep, state, record, stamp } from './lib.mjs';
const kinds = process.argv.slice(2);
for (const k of kinds) {
  const [kind, status] = k.split(':');
  await cmd('clearfaults', { quiet: true });
  await cmd('fault', { kind, status: status ? Number(status) : undefined, method: 'POST', path: 'agent-runs$', times: 1, note: `探针：对发送请求注入 ${k}（一次）`, quiet: true });
  await cmd('click', { label: '给写作助手的消息', quiet: true });
  await cmd('fill', { label: '给写作助手的消息', value: `探针消息 ${k}：只回复“收到”。不要改稿件。`, quiet: true, note: `探针 ${k}：填消息` });
  await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `探针 ${k}：点发送` });
  await sleep(2500);
  const s = await state();
  const shot = await cmd('shot', { name: `probe-${k.replace(':', '-')}` });
  const tail = s.panel.slice(-200);
  const out = { probe: k, ts: stamp(), rejected_text_present: s.rejected, box: s.box, alerts: s.alerts, panel_tail: tail, buttons: s.buttons.slice(-3), shot: shot.screenshot };
  record('probes.jsonl', out); console.log(JSON.stringify(out));
  // If the message went through after all (busy), wait for the end.
  for (let i = 0; i < 200; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(500); }
}
await cmd('clearfaults', { quiet: true });
