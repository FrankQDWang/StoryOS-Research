// Path B: new project, message 1 and its reply, close the browser and open a new one, go back to the old conversation
// from the history, and send the first message there.
// usage: node pathB.mjs <label> <gapMs after the old conversation shows> [closeAt: done|running:<ms>] [reopen: home|last] [newChapter: yes|no]
import { send, cmd, sleep, state, load, record, stamp } from './lib.mjs';
const [label, gapArg = '0', closeAt = 'done', reopenMode = 'home', newChapter = 'yes'] = process.argv.slice(2);
const log = (o) => console.log(JSON.stringify(o));
const title = `复现R04-${label}`;
await cmd('home', { note: `${label}：回首页`, quiet: true });
await cmd('fill', { label: '项目标题', value: title, note: `${label}：新建作品`, quiet: true });
await cmd('click', { role: 'button', name: '创建项目', note: `${label}：创建项目`, quiet: true });
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(800);
if (newChapter === 'yes') {
  await cmd('click', { role: 'button', name: '新建', exact: true, note: `${label}：点新建`, quiet: true });
  await cmd('click', { role: 'menuitem', name: '创建章', note: `${label}：创建章`, quiet: true });
  await sleep(300);
  await cmd('type', { value: '渡口', note: `${label}：章标题`, quiet: true });
  await cmd('press', { key: 'Enter', note: `${label}：确认章标题`, quiet: true });
  await sleep(1200);
}
const msg1 = process.env.MSG1 ?? '这一章想写主角清晨在渡口等船。请用一句话给个开场建议，不要改稿件。';
if (closeAt === 'done') {
  const m1 = await send(`${label}-msg1`, msg1);
  log({ step: 'msg1', rejected: m1.rejected, first_reply_ms: m1.first_reply_ms, done_ms: m1.done_ms, load: m1.load_after });
  await sleep(Number(process.env.CLOSE_DELAY ?? 3000));
} else {
  const ms = Number(closeAt.split(':')[1]);
  await cmd('click', { label: '给写作助手的消息', quiet: true });
  await cmd('type', { value: msg1, delay: 10, quiet: true, note: `${label}：输入第一条` });
  await cmd('click', { role: 'button', name: '发送', exact: true, quiet: true, note: `${label}：发送第一条，${ms} 毫秒后关浏览器` });
  await sleep(ms);
  const s = await state();
  log({ step: 'msg1-running', panel_tail: s.panel.slice(-80), buttons: s.buttons.slice(-2) });
}
if (process.env.SWITCH_CH) { await cmd('click', { role: 'button', name: '第一章', exact: true, note: `${label}：关浏览器前切到第一章`, quiet: true }); await sleep(1500); }
const r = await cmd('reopen', { last: reopenMode === 'last', note: `${label}：关掉浏览器环境，重新打开（${reopenMode}）`, quiet: true });
log({ step: 'reopen', ...r, snapshot: undefined });
if (reopenMode !== 'last') {
  await cmd('click', { role: 'button', name: title, exact: true, note: `${label}：打开作品`, quiet: true });
}
await cmd('waitfor', { label: '给写作助手的消息', timeout: 15000, quiet: true });
await sleep(1000);
let s0 = await state();
log({ step: 'after-open', panel: s0.panel.slice(0, 200), buttons: s0.buttons });
await cmd('click', { role: 'button', name: '历史对话', note: `${label}：打开历史对话`, quiet: true });
await sleep(400);
const pick = await cmd('click', { role: 'menuitemradio', nth: 0, note: `${label}：选旧对话`, quiet: true });
const tPick = Date.now();
await sleep(300);
s0 = await state();
log({ step: 'old-conversation', pick_ok: pick.ok, pick_error: pick.error, panel_tail: s0.panel.slice(-160), buttons: s0.buttons });
await cmd('shot', { name: `${label}-old-conversation`, note: `${label}：回到旧对话后的画面` });
await sleep(Math.max(0, Number(gapArg) - 300));
const text2 = process.env.MSG2 ?? '我回来了。用一句话提醒我上次说到哪儿了，不要改稿件。';
const m2 = await send(`${label}-重开后第一条`, text2, { delay: gapArg === '0' ? 0 : 20 });
m2.gap_after_pick_ms = Date.parse(m2.ts_send) - tPick;
const shot = await cmd('shot', { name: `${label}-first-after-reopen`, note: `${label}：重开后第一条发送后的画面` });
log({ step: 'first-after-reopen', gap_after_pick_ms: m2.gap_after_pick_ms, send_ok: m2.send_ok, send_error: m2.send_error, rejected: m2.rejected, rejected_ms: m2.rejected_ms, busy_ms: m2.busy_ms, never_busy: m2.never_busy,
  first_reply_ms: m2.first_reply_ms, done_ms: m2.done_ms, box_after: m2.final?.box, alerts: m2.final?.alerts, panel_tail: m2.final?.panel.slice(-200), shot: shot.screenshot, load: m2.load_after });
record('trials.jsonl', { label, summary: true, path: 'B', gap_after_pick_ms: m2.gap_after_pick_ms, closeAt, reopenMode, rejected: m2.rejected, ts: stamp() });
if (m2.rejected) {
  await sleep(1500);
  const m3 = await send(`${label}-原样重发`, text2, { pretyped: true });
  const shot2 = await cmd('shot', { name: `${label}-resend`, note: `${label}：原样重发后的画面` });
  log({ step: 'resend', rejected: m3.rejected, first_reply_ms: m3.first_reply_ms, done_ms: m3.done_ms, shot: shot2.screenshot, alerts: m3.final?.alerts });
}
