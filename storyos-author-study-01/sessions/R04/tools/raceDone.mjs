// Path A with the second message typed while the first reply is still in work. The click on Send comes <delay> ms
// after the first reply shows (a page observer does the click, as a finger that is already on the button).
// usage: node raceA.mjs <label> <delayMs> [fresh|reuse]
import fs from 'node:fs';
import { cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, delayArg = '0', mode = 'fresh'] = process.argv.slice(2);
const log = (o) => console.log(JSON.stringify(o));
if (mode === 'fresh') {
  await cmd('home', { note: `${label}：回首页`, quiet: true });
  await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, note: `${label}：新建作品`, quiet: true });
  await cmd('click', { role: 'button', name: '创建项目', note: `${label}：创建项目`, quiet: true });
  await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
  await sleep(800);
  await cmd('click', { role: 'button', name: '新建', exact: true, note: `${label}：点新建`, quiet: true });
  await cmd('click', { role: 'menuitem', name: '创建章', note: `${label}：创建章`, quiet: true });
  await sleep(300);
  await cmd('type', { value: '渡口', note: `${label}：章标题`, quiet: true });
  await cmd('press', { key: 'Enter', note: `${label}：确认章标题`, quiet: true });
  await sleep(1200);
}
const netBefore = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').length;
const msg1 = process.env.MSG1 ?? '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。';
const msg2 = process.env.MSG2 ?? '再用一句话说说，船为什么迟到比较合理？不要改稿件。';
const out = { label, delay_ms: Number(delayArg), load_before: load(), ts: stamp() };
await cmd('click', { label: '给写作助手的消息', quiet: true });
await cmd('type', { value: msg1, delay: 10, quiet: true, note: `${label}：输入第一条` });
await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：发送第一条` });
await sleep(700);
await cmd('click', { label: '给写作助手的消息', quiet: true, note: `${label}：第一条还在处理时点输入框` });
await cmd('type', { value: msg2, delay: 10, quiet: true, note: `${label}：第一条还在处理时输入第二条` });
const pre = await state();
out.buttons_while_busy = pre.buttons.slice(-3);
out.busy_when_typed = pre.panel.includes('正在处理');
const script = `(() => {
  const panel = document.querySelector('[aria-label="写作助手对话"]');
  window.__race = { armed: performance.now(), delay: ${Number(delayArg)} };
  const fire = () => {
    const btn = [...panel.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') || b.innerText).trim() === '发送');
    window.__race.clicked = performance.now(); window.__race.btn = !!btn; window.__race.disabled = btn ? btn.disabled : null;
    window.__race.panel_at_click = panel.innerText.slice(-120);
    if (btn) btn.click();
  };
  const obs = new MutationObserver(() => {
    const done = [...panel.querySelectorAll('button')].some((b) => (b.getAttribute('aria-label') || b.innerText).trim() === '重新生成');
    if (!done) return;
    obs.disconnect(); window.__race.seen = performance.now();
    if (window.__race.delay === 0) fire(); else setTimeout(fire, window.__race.delay);
  });
  obs.observe(panel, { childList: true, subtree: true, characterData: true });
  return 'armed';
})()`;
out.armed = (await cmd('eval', { script, note: `${label}：回复一结束（出现“重新生成”）就点发送（延迟 ${delayArg} 毫秒）`, quiet: true })).value;
let race; const t0 = Date.now();
while (Date.now() - t0 < 200000) { race = (await cmd('eval', { script: 'JSON.stringify(window.__race)', quiet: true })).value; if (JSON.parse(race).clicked) break; await sleep(200); }
out.race = JSON.parse(race);
await sleep(1200);
const s1 = await state();
out.rejected = s1.rejected; out.alerts = s1.alerts; out.box_after = s1.box; out.panel_tail = s1.panel.slice(-220);
const shot = await cmd('shot', { name: `${label}-after-click`, note: `${label}：点发送后 1.2 秒的画面` });
out.shot = shot.screenshot;
// wait for the end of any run
for (let i = 0; i < 400; i += 1) { const t = await state(); if (!(t.panel.includes('正在处理') || t.buttons.some((b) => b.startsWith('停止')))) break; await sleep(500); }
await sleep(1500);
const s2 = await state();
out.final_panel_tail = s2.panel.slice(-260); out.final_box = s2.box; out.final_alerts = s2.alerts;
out.net = fs.readFileSync(new URL('../net.jsonl', import.meta.url), 'utf8').split('\n').slice(netBefore - 1).filter(Boolean).map((l) => JSON.parse(l))
  .filter((d) => d.method && d.method !== 'GET' && !/anti-forgery/.test(d.path)).map((d) => `${d.ts.slice(11, 23)} ${d.method} ${d.path.replace(/[0-9a-f]{8}-[0-9a-f-]{23}([0-9a-f]{4})/g, '…$1')} ${d.status}`);
out.load_after = load();
record('race.jsonl', out);
log(out);
if (out.rejected) {
  await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：原样重发` });
  const t1 = Date.now(); let ok = null; let first = null;
  while (Date.now() - t1 < 120000) { const t = await state(); if (t.rejected && Date.now() - t1 > 1500 && !t.panel.includes('正在处理')) { /* still shown */ }
    if (t.panel.includes('正在处理') && first === null) first = Date.now() - t1;
    if (first !== null && !t.panel.includes('正在处理')) { ok = Date.now() - t1; break; } await sleep(200); }
  const s3 = await state();
  const shot2 = await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` });
  const res = { label, resend: true, busy_ms: first, reply_ms: ok, rejected_again: s3.rejected, box: s3.box, panel_tail: s3.panel.slice(-200), shot: shot2.screenshot };
  record('race.jsonl', res); log(res);
}
