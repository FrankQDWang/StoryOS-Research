// The message is typed first. Then the author clicks another chapter in the list and clicks Send <gap> ms later.
// usage: node switchSend.mjs <label> <gapMs> <chapterName> [putDelayMs] [fresh]
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, gap = '0', chapter = '第一章', putDelay = '0', fresh = ''] = process.argv.slice(2);
if (fresh) {
  await cmd('home', { quiet: true, note: `${label}：回首页` });
  await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
  await cmd('click', { role: 'button', name: '创建项目', quiet: true });
  await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
  await sleep(800);
  await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
  await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
  await cmd('type', { value: '渡口', quiet: true });
  await cmd('press', { key: 'Enter', quiet: true, note: `${label}：新建空章“渡口”` }); await sleep(1200);
  const m = await send(`${label}-msg1`, '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。');
  console.log(JSON.stringify({ step: 'msg1', rejected: m.rejected, first_reply_ms: m.first_reply_ms, done_ms: m.done_ms }));
  await sleep(1500);
}
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('clearfaults', { quiet: true });
if (Number(putDelay) > 0) await cmd('fault', { kind: 'delay', ms: Number(putDelay), method: 'PUT', path: 'current-chapter$', times: 1, quiet: true, note: `${label}：把“切换当前章”的请求压 ${putDelay} 毫秒（模拟服务器慢）` });
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: `再用一句话说说船为什么迟到（${label}），不要改稿件。`, delay: 5, quiet: true, note: `${label}：先输入消息` });
const script = `(() => {
  const nav = document.querySelector('[aria-label="稿件目录"]');
  const ch = [...nav.querySelectorAll('button')].find((b) => b.innerText.trim() === ${JSON.stringify(chapter)});
  const panel = document.querySelector('[aria-label="写作助手对话"]');
  const sendBtn = () => [...panel.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.innerText).trim() === '发送');
  if (!ch) return 'no chapter button';
  window.__sw = { t_ch: performance.now() };
  ch.click();
  const fire = () => { const b = sendBtn(); window.__sw.t_send = performance.now(); window.__sw.heading = [...document.querySelectorAll('h2')].map((h) => h.innerText).join('|'); window.__sw.btn = !!b; if (b) b.click(); };
  if (${Number(gap)} === 0) fire(); else setTimeout(fire, ${Number(gap)});
  return 'armed';
})()`;
const armed = await cmd('eval', { script, quiet: true, note: `${label}：点目录里的“${chapter}”，${gap} 毫秒后点发送` });
await sleep(Number(gap) + 1200);
const sw = (await cmd('eval', { script: 'JSON.stringify(window.__sw)', quiet: true })).value;
const s1 = await state();
const shot = await cmd('shot', { name: `${label}-after-send`, note: `${label}：切章后发送的画面` });
const out = { label, probe: 'switch-chapter-then-send', chapter, gap_ms: Number(gap), put_delay_ms: Number(putDelay), armed: armed.value, sw: JSON.parse(sw), rejected: s1.rejected, alerts: s1.alerts, box_after: s1.box, shot: shot.screenshot, load: load(), ts: stamp() };
if (s1.rejected) {
  await sleep(Math.max(1500, Number(putDelay)));
  const r = await send(`${label}-原样重发`, '', { pretyped: true });
  const s2 = await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` });
  out.resend = { rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: (r.reject_state ?? r.final)?.alerts, box_after: (r.reject_state ?? r.final)?.box, shot: s2.screenshot };
} else {
  for (let i = 0; i < 300; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(400); }
}
await cmd('clearfaults', { quiet: true });
out.heading_end = (await cmd('eval', { script: "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')", quiet: true })).value;
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => (d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)) || d.fault).map((d) => `${d.ts.slice(11, 23)} ${d.fault ? 'FAULT ' + d.fault + ' ' : ''}${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.ms ?? ''}`);
record('race.jsonl', out); console.log(JSON.stringify(out, null, 1));
