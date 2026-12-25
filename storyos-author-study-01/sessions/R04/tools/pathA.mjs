// Path A: new project, new empty chapter, message 1, wait, message 2 in the same conversation.
// usage: node pathA.mjs <label> <gap: pretype|number of ms> [chapterTitle|-] [how: button|enter] [pre: none|ch1msg]
import { send, cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, gapArg, chapterTitle = '渡口', how = 'button', pre = 'none'] = process.argv.slice(2);
const log = (o) => console.log(JSON.stringify(o));
await cmd('home', { note: `${label}：回首页`, quiet: true });
await cmd('fill', { label: '项目标题', value: `复现R04-${label}`, note: `${label}：新建作品`, quiet: true });
await cmd('click', { role: 'button', name: '创建项目', note: `${label}：创建项目`, quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
if (pre === 'ch1msg') {
  const m0 = await send(`${label}-msg0(第一章里)`, '先记一下：这本书的主角叫阿槿，是个摆渡人的女儿。只回复“记下了”即可，不要改稿件。', { how });
  log({ step: 'msg0', rejected: m0.rejected, first_reply_ms: m0.first_reply_ms, done_ms: m0.done_ms });
  await sleep(4000);
}
if (process.env.PRE_TEXT) {
  await cmd('eval', { script: `(() => { const e = [...document.querySelectorAll('[contenteditable="true"]')].filter((x) => !x.closest('[aria-label="写作助手对话"]')); const t = e[e.length - 1]; t.focus(); return e.length; })()`, quiet: true });
  await cmd('type', { value: process.env.PRE_TEXT, delay: 8, quiet: true, note: `${label}：先在第一章写一段正文` });
  await sleep(2500);
}
await cmd('click', { role: 'button', name: '新建', exact: true, note: `${label}：点新建`, quiet: true });
await cmd('click', { role: 'menuitem', name: '创建章', note: `${label}：创建章`, quiet: true });
await sleep(300);
if (chapterTitle !== '-') await cmd('type', { value: chapterTitle, note: `${label}：章标题`, quiet: true });
await cmd('press', { key: 'Enter', note: `${label}：确认章标题`, quiet: true });
await sleep(1200);
const head = (await cmd('eval', { script: "[...document.querySelectorAll('h2')].map(h=>h.innerText).join('|')", quiet: true })).value;
log({ step: 'chapter', heading: head, url: (await cmd('url')).url, load: load() });
const m1 = await send(`${label}-msg1`, process.env.MSG1 ?? '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。', { how });
log({ step: 'msg1', rejected: m1.rejected, busy_ms: m1.busy_ms, first_reply_ms: m1.first_reply_ms, done_ms: m1.done_ms, load: m1.load_after });
const text2 = process.env.MSG2 ?? '再用一句话说说，船为什么迟到比较合理？不要改稿件。';
let m2;
const tDone = Date.now();
if (gapArg === 'pretype') {
  // The text was typed while the first reply was not there yet is not possible here: msg1 is done. Type as fast as the tool can.
  await cmd('click', { label: '给写作助手的消息', quiet: true, note: `${label}：立刻点输入框` });
  await cmd('type', { value: text2, delay: 0, quiet: true, note: `${label}：立刻输入第二条` });
  m2 = await send(`${label}-msg2`, text2, { how, pretyped: true });
} else {
  await sleep(Number(gapArg));
  m2 = await send(`${label}-msg2`, text2, { how });
}
m2.gap_after_reply_ms = Date.parse(m2.ts_send) - tDone;
const shot = await cmd('shot', { name: `${label}-msg2`, note: `${label}：第二条发送后的画面` });
log({ step: 'msg2', gap_after_reply_ms: m2.gap_after_reply_ms, rejected: m2.rejected, rejected_ms: m2.rejected_ms, busy_ms: m2.busy_ms, first_reply_ms: m2.first_reply_ms, done_ms: m2.done_ms,
  box_after: m2.final?.box, alerts: m2.final?.alerts, shot: shot.screenshot, load: m2.load_after });
record('trials.jsonl', { label, summary: true, gap_after_reply_ms: m2.gap_after_reply_ms, msg1_rejected: m1.rejected, msg2_rejected: m2.rejected, ts: stamp() });
if (m2.rejected) {
  log({ step: 'reject_text', panel_tail: m2.reject_state.panel.slice(-300), alerts: m2.reject_state.alerts, box: m2.reject_state.box });
  await sleep(1500);
  const m3 = await send(`${label}-msg2-原样重发`, text2, { how, pretyped: true });
  const shot2 = await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` });
  log({ step: 'resend', rejected: m3.rejected, first_reply_ms: m3.first_reply_ms, done_ms: m3.done_ms, shot: shot2.screenshot });
}
