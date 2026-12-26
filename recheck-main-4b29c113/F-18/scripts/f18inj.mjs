// F-18 with one injected failure: each GET of the result of a request fails from before the send. The failure ends after the given time.
import { session, sleep } from './lib.mjs';
const [name, title, ms] = process.argv.slice(2); const s = session(name, `/tmp/claude-0/s/251886641984/scratchpad/out/${name}.jsonl`);
await s.project(title); await s.typeParas(['阿沅把旧地图摊在桌上，四个角用茶杯压住。', '窗外的雨停了，屋檐还在滴水。']); await s.saved(); await sleep(2000);
await s.cmd('fault', { kind: 'abort', method: 'GET', path: '/agent-runs/' }); await s.record();
await s.cmd('click', { role: 'textbox', name: '给写作助手的消息' }); await s.cmd('type', { value: '在这个网站里要怎么把一章移到另一卷？', delay: 60 });
const t0 = Date.now(); await s.cmd('click', { role: 'button', name: '发送', exact: true }); s.log('sent with the failure on', { t0 });
let last = '', shots = [5000, 60000, Number(ms) - 4000];
while (Date.now() - t0 < Number(ms)) { await sleep(2000); const x = await s.state(); const k = JSON.stringify([x.panel.conversation, x.panel.buttons, x.panel.dispatch]);
  if (k !== last) { last = k; s.log('panel', { s: (Date.now() - t0) / 1000, dispatch: x.panel.dispatch, conversation: x.panel.conversation, buttons: x.panel.buttons }); }
  if (shots.length && Date.now() - t0 > shots[0]) { shots.shift(); s.log('shot', { s: (Date.now() - t0) / 1000, file: await s.shot('f18-failure') }); } }
s.log('last look with the failure on', { s: (Date.now() - t0) / 1000, changed_since: 'see the last panel line' });
await s.cmd('clearfaults'); const t1 = Date.now(); s.log('failure off', { s: (t1 - t0) / 1000 });
for (let i = 0; i < 60; i += 1) { await sleep(1000); const x = await s.state(); if (!/正在处理|无法确认/.test(x.panel.conversation)) { s.log('answer after the failure', { s_after_end: (Date.now() - t1) / 1000, conversation: x.panel.conversation, buttons: x.panel.buttons, shot: await s.shot('f18-after-failure') }); break; } if (i === 59) s.log('NO ANSWER in 60 s after the failure', { conversation: x.panel.conversation }); }
