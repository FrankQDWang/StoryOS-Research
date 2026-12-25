// Diagnostic: the same project in two tabs. An action in tab 1 makes tab 0 stale; then a message is sent from tab 0.
// usage: node twoTab.mjs <label> <action: type|message|chapter|accept>
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, action = 'type'] = process.argv.slice(2);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
const t = await cmd('newtab', { quiet: true, note: `${label}：同一作品开第二个标签页` });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(1500);
if (action === 'type') {
  await cmd('eval', { script: `(() => { const e = [...document.querySelectorAll('[contenteditable="true"]')].filter((x) => !x.closest('[aria-label="写作助手对话"]')); const t = e[e.length - 1]; t.focus(); const r = document.createRange(); r.selectNodeContents(t); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return 'ok'; })()`, quiet: true });
  await cmd('type', { value: '第二个标签页里写的一句话。', delay: 30, quiet: true, note: `${label}：在第二个标签页的正文里打字` });
  await sleep(4000);
} else if (action === 'message') {
  await cmd('click', { role: 'button', name: '历史对话', quiet: true }); await sleep(400);
  await cmd('click', { role: 'menuitemradio', nth: 0, quiet: true, note: `${label}：第二个标签页回到同一个旧对话` }); await sleep(800);
  const m = await send(`${label}-第二标签页先发一条`, '用一句话写渡口的雾，不要改稿件。');
  console.log(JSON.stringify({ step: 'tab1-message', rejected: m.rejected, done_ms: m.done_ms }));
} else if (action === 'chapter') {
  await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
  await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
  await cmd('type', { value: '对岸', quiet: true });
  await cmd('press', { key: 'Enter', quiet: true, note: `${label}：第二个标签页新建一章` }); await sleep(1500);
}
if (action === 'switch') { await cmd('click', { role: 'button', name: process.env.OTHER ?? '第一章', exact: true, quiet: true, note: `${label}：第二个标签页只切到另一章` }); await sleep(1500); }
if (action === 'chapterback') {
  await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
  await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
  await cmd('type', { value: '对岸', quiet: true });
  await cmd('press', { key: 'Enter', quiet: true, note: `${label}：第二个标签页新建一章` }); await sleep(1500);
  await cmd('click', { role: 'button', name: process.env.BACK ?? '渡口', exact: true, quiet: true, note: `${label}：第二个标签页再切回原来那一章` }); await sleep(1500);
}
await cmd('tab', { index: 0, quiet: true, note: `${label}：回到第一个标签页（未刷新）` });
await sleep(500);
const m2 = await send(`${label}-第一标签页发送`, '用一句话写渡口的风，不要改稿件。');
const shot = await cmd('shot', { name: `${label}-tab0-send`, note: `${label}：第一个标签页发送后的画面` });
const net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.console_error).map((d) => d.console_error ? `console: ${d.console_error.slice(0, 160)}` : `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status ?? ''}`);
const st = m2.reject_state ?? m2.final;
const out = { label, probe: 'two-tabs', action, rejected: m2.rejected, rejected_ms: m2.rejected_ms, alerts: st?.alerts, box_after: st?.box, first_reply_ms: m2.first_reply_ms, shot: shot.screenshot, net, load: load(), ts: stamp() };
let resend = null;
if (m2.rejected) { await sleep(1500); const r = await send(`${label}-原样重发`, '', { pretyped: true }); const s2 = await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` }); resend = { rejected: r.rejected, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: s2.screenshot }; }
out.resend = resend;
out.net_after = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l)).filter((d) => d.method === 'POST' && /agent-runs$/.test(d.path)).map((d) => `${d.ts.slice(11, 23)} ${d.status}`);
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
