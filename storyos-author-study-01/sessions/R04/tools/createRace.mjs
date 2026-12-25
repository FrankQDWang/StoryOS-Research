// No fault at all. The message is typed first; a chapter is created; Send is clicked <gap> ms after the Enter key that
// confirms the chapter title (a page timer does the click). usage: node createRace.mjs <label> <gapMs>
import fs from 'node:fs';
import { send, cmd, sleep, state, record, stamp, load } from './lib.mjs';
const [label, gap = '40'] = process.argv.slice(2);
const H = "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')";
await cmd('clearfaults', { quiet: true });
await cmd('home', { quiet: true, note: `${label}：回首页` });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, quiet: true, note: `${label}：新建作品` });
await cmd('click', { role: 'button', name: '创建项目', quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。', delay: 5, quiet: true, note: `${label}：先在助手输入框里打好消息` });
await cmd('click', { role: 'button', name: '新建', exact: true, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', quiet: true }); await sleep(300);
await cmd('type', { value: '渡口', quiet: true });
await cmd('eval', { script: `(() => { window.__cr = {}; const panel = document.querySelector('[aria-label="写作助手对话"]');
  document.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || window.__cr.t_enter) return; window.__cr.t_enter = performance.now();
    setTimeout(() => { const b = [...panel.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.innerText).trim() === '发送'); window.__cr.t_click = performance.now(); window.__cr.btn = !!b; window.__cr.heading = [...document.querySelectorAll('h2')].map((h) => h.innerText).join('|'); if (b) b.click(); }, ${Number(gap)}); }, true); return 'armed'; })()`, quiet: true, note: `${label}：回车确认章标题后 ${gap} 毫秒点发送` });
await cmd('press', { key: 'Enter', quiet: true, note: `${label}：回车确认章标题（新建空章“渡口”）` });
await sleep(1500);
const s = await state();
const cr = JSON.parse((await cmd('eval', { script: 'JSON.stringify(window.__cr)', quiet: true })).value);
const out = { label, probe: 'create-chapter-then-send-no-fault', gap_ms: Number(gap), cr, rejected: s.rejected, alerts: s.alerts, box_after: s.box, heading: (await cmd('eval', { script: H, quiet: true })).value, load: load(), ts: stamp() };
out.shot = (await cmd('shot', { name: `${label}-after`, note: `${label}：发送后 1.5 秒的画面` })).screenshot;
if (s.rejected) { const r = await send(`${label}-原样重发`, '', { pretyped: true }); out.resend = { rejected: r.rejected, busy_ms: r.busy_ms, first_reply_ms: r.first_reply_ms, done_ms: r.done_ms, alerts: (r.reject_state ?? r.final)?.alerts, shot: (await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` })).screenshot }; }
else { for (let i = 0; i < 200; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(400); } }
const rows = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l));
out.net = rows.filter((d) => d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)).map((d) => `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1').slice(16)} ${d.status ?? ''} ${d.ms ?? ''}`);
const cs = (await cmd('eval', { script: `(async () => { const pid = location.pathname.split('/')[2]; const t = await (await fetch('/api/v1/projects/' + pid + '/conversations')).json(); if (!t.conversations.length) return 'no conversation'; const d = await (await fetch('/api/v1/projects/' + pid + '/conversations/' + t.conversations[0].conversation_id)).json(); return d.runs.map((r) => r.chapter_id.slice(-4)).join(','); })()`, quiet: true })).value;
out.run_chapters = cs;
out.chapter_ids = [...new Set(rows.filter((d) => /chapters\/[0-9a-f-]+$/.test(d.path || '')).map((d) => d.path.slice(-4)))];
record('race.jsonl', out); console.log(JSON.stringify(out));
