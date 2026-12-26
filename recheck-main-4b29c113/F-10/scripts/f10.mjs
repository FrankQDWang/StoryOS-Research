// F-10: the assistant panel after a reload, in a new tab, and in a new browser context.
import fs from 'node:fs';
import { session, sleep } from './lib.mjs';
const [name, title, viaHome] = process.argv.slice(2);
const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}-f10.jsonl`);
const reads = (from) => fs.readFileSync(`/home/user/storyos-recheck/sessions/${name}/net.jsonl`, 'utf8').split('\n').slice(from).filter((l) => l.includes('/conversations') || l.includes('/agent-runs/')).map((l) => { const j = JSON.parse(l); return `${j.method} ${j.path.replace(/[0-9a-f-]{36}/g, 'ID')} ${j.status}`; });
const lines = () => fs.readFileSync(`/home/user/storyos-recheck/sessions/${name}/net.jsonl`, 'utf8').split('\n').length - 1;
const look = async (label) => { const x = await s.state(); return s.log(label, { conversation: x.panel.conversation.slice(0, 160), conversation_length: x.panel.conversation.length, panel_text: x.panel.text.slice(0, 120), buttons: x.panel.buttons, shot: await s.shot(label) }); };
const enter = async () => { if (viaHome) { await s.cmd('home'); await s.cmd('click', { role: 'button', name: title }); } for (let i = 0; i < 40; i += 1) { if (await s.ev(`!!document.querySelector('#writing-assistant-panel')`)) break; await sleep(250); } };
await look('f10-0-before');
let n = lines(); await s.cmd('reload'); await sleep(6000); await look('f10-1-reload-same-tab'); s.log('requests after the reload', { reads: reads(n) });
n = lines(); await s.cmd('newtab', { last: true }); await enter(); await sleep(12000); await look('f10-2-new-tab'); s.log('requests in the new tab in 12 s', { reads: reads(n) });
await s.cmd('hover', { role: 'button', name: '历史对话' }); await sleep(900); s.log('hover on the clock', { tip: await s.ev(`[...document.querySelectorAll('[role=tooltip], .tooltip, [data-tip]')].map((e) => e.innerText)`), shot: await s.shot('f10-3-hover-clock') });
await s.cmd('click', { role: 'button', name: '历史对话' }); await sleep(1200); const list = (await s.cmd('snap')).snapshot; s.log('history open', { rows: list.split('\n').filter((l) => /menuitem|option|请直接在正文/.test(l)).map((l) => l.trim().slice(0, 140)), shot: await s.shot('f10-4-history') });
const row = await s.cmd('click', { role: 'menuitem', name: '请直接在正文里改第三段', soft: true }); if (!row.ok) await s.cmd('click', { text: '请直接在正文里改第三段', nth: 0 }); await sleep(2500); await look('f10-5-found-again');
n = lines(); await s.cmd('reopen', { last: !viaHome }); if (viaHome) { await s.cmd('click', { role: 'button', name: title }); } for (let i = 0; i < 40; i += 1) { if (await s.ev(`!!document.querySelector('#writing-assistant-panel')`)) break; await sleep(250); } await sleep(12000); await look('f10-6-new-browser-context'); s.log('requests in the new context in 12 s', { reads: reads(n) });
