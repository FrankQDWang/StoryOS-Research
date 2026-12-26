// F-03: no save for more than 5 minutes. Each request that MODE names fails in the browser for FAULT_S seconds.
// (two cases at the same time in one browser) node fivemin2.mjs <user> <mode: save503|challenge503|offline> <faultSeconds> <reload 0|1> <assistant 0|1> <label>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
async function run(u, mode, faultS, reload, assistant, label, shared) {
const DIR = '/home/user/storyos-recheck/results/F-03';
const out = { label, mode, fault_seconds: +faultS, reload: reload === '1', steps: [] };
const { browser, context } = await user(+u, shared);
const save = () => fs.writeFileSync(`${DIR}/fivemin-${label}.json`, JSON.stringify(out, null, 1));
let base = Date.now();
const step = async (name, extra) => { const s = await a.read(); out.steps.push({ s: Math.round((Date.now() - base) / 100) / 10, name, text: s.paras?.join('⏎'), status: s.status, save_state: s.save_state, editable: s.editable, title: s.title, chapters: s.chapters, count: s.count, notices: s.notices, recovery: s.recovery, unsettled: s.unsettled, ...extra }); save(); return s; };
const a = await context();
try {
  await a.newProject(`M-F03-${label}-${stamp()}`);
  await a.caret(-1); await a.ime('陈禾把湿透的草帽挂在门后的铁钉上。'); await sleep(2500);
  await step('sentence 1 saved', { server: await a.server() });
  const w = a.watch(500);
  let f = null;
  base = Date.now();
  if (mode === 'offline') await a.c.setOffline(true);
  else f = await a.fault(mode === 'save503' ? /author-edits$/ : /anti-forgery-challenges$/, 'status');
  await a.ime('井边没有人'); await sleep(8000);
  await step('typed 5 characters, 8 s later'); await a.page.screenshot({ path: `${DIR}/${label}-1-wait-8s.png` });
  if (assistant === '1') {
    const box = a.page.getByLabel('给写作助手的消息'); await box.fill('请只回答一个字：好'); await a.page.getByRole('button', { name: '发送' }).click(); await sleep(3000);
    await step('assistant message sent during the wait', { panel: (await a.page.locator('body').innerText()).slice(-400) });
    await a.page.screenshot({ path: `${DIR}/${label}-2-assistant.png` });
    await a.caret(-1);
  }
  while (Date.now() - base < 120000) await sleep(500);
  await a.caret(-1); await a.ime('来打水。'); await step('typed more at 2 min');
  while (Date.now() - base < 290000) await sleep(500);
  await step('4 min 50 s');
  while (Date.now() - base < 312000) await sleep(500);
  await step('5 min 12 s'); await a.page.screenshot({ path: `${DIR}/${label}-3-after-5min.png` });
  await a.caret(-1); await a.ime('傍晚起了风。'); await sleep(6000);
  await step('typed 6 more after 5 min'); await a.page.screenshot({ path: `${DIR}/${label}-4-typed-after-5min.png` });
  if (reload === '1') { if (mode === 'offline') out.note = 'a reload is not possible offline'; else { await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(3000); await step('after a reload, fault still on'); await a.page.screenshot({ path: `${DIR}/${label}-5-reload.png` }); await a.caret(-1); await a.type('蓝布响。', 200); await sleep(3000); await step('typed 4 after the reload'); } }
  { const b = await context(); await b.open(a.url); const s = await b.read(); out.new_context_during_wait = s.paras; await b.c.close(); save(); }
  while (Date.now() - base < +faultS * 1000) await sleep(500);
  const before = await a.read(); const cleared = Date.now();
  if (f) { out.fault_hits = f.hits.length; out.fault_hit_times_s = f.hits.map((t) => Math.round((t - base) / 100) / 10).slice(0, 400); await f.clear(); } else await a.c.setOffline(false);
  let took = null; const want = JSON.stringify(before.paras);
  while (Date.now() - cleared < 40000) { const sv = await a.server().catch(() => null); if (JSON.stringify(sv) === want) { took = Date.now() - cleared; break; } await sleep(300); }
  out.full_text_on_server_ms_after_fault_end = took;
  await sleep(2000); await step('after the fault ended', { server: await a.server() }); await a.page.screenshot({ path: `${DIR}/${label}-6-after-fault.png` });
  if (assistant === '1') { await sleep(20000); await step('assistant 20 s later', { panel: (await a.page.locator('body').innerText()).slice(-500) }); await a.page.screenshot({ path: `${DIR}/${label}-7-assistant-after.png` }); }
  await a.caret(-1); await a.ime('又一句。'); await sleep(2500); await step('typed 4 at the end', { server: await a.server() });
  const b = await context(); await b.open(a.url); const s = await b.read(); out.new_context_at_end = s.paras; out.equal_at_end = JSON.stringify(s.paras) === JSON.stringify((await a.read()).paras);
  out.timeline = await w.stop(base); out.requests = a.kinds(base);
} catch (e) { out.error = String(e.message).split('\n')[0]; await a.page.screenshot({ path: `${DIR}/${label}-error.png` }).catch(() => {}); }
save(); console.log('done', label);
}
const { browser: one } = await user(3);
await Promise.all([run(3, 'offline', 345, '0', '0', 'offline-B', one), run(6, 'challenge503', 345, '1', '0', 'challenge503-C', one)]);
await one.close();
