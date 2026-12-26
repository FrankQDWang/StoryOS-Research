// F-03: a message to 写作助手 during a wait for a save. The save requests fail for 25 s, then the network is normal.
// It also tries a new Chapter during the wait. node assistant-wait.mjs <user> <label>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label] = process.argv.slice(2); const DIR = '/home/user/storyos-recheck/results/F-03'; const out = { label, steps: [] };
const { browser, context } = await user(+u); const a = await context(); let base = Date.now();
const rec = async (name) => { const s = await a.read(); out.steps.push({ s: (Date.now() - base) / 1000, name, title: s.title, chapters: s.chapters, text: s.paras?.join('⏎'), status: s.status, editable: s.editable, notices: s.notices, panel: (await a.page.locator('body').innerText()).split('写作助手').slice(1).join('写作助手').slice(-400), field: await a.page.getByLabel('给写作助手的消息').inputValue().catch(() => null) }); };
try {
  await a.newProject(`M-F03-${label}-${stamp()}`); await a.caret(-1); await a.ime('陈禾把湿透的草帽挂在门后的铁钉上。'); await sleep(2500);
  base = Date.now(); const f = await a.fault(/author-edits$/, 'status'); await a.ime('井边没有人。'); await sleep(6000); await rec('wait');
  await a.page.getByLabel('给写作助手的消息').fill('请只回答一个字：好'); await a.page.getByRole('button', { name: '发送' }).click(); await sleep(2000); await rec('message sent during the wait'); out.runs_during_wait = a.net.filter((e) => /agent-runs$/.test(e.p)).length;
  await sleep(10000); await rec('12 s later'); await a.page.screenshot({ path: `${DIR}/${label}-1-message-waits.png` }); out.runs_before_fault_end = a.net.filter((e) => /agent-runs$/.test(e.p)).length;
  const c = Date.now(); await f.clear(); for (let i = 0; i < 60 && !a.net.some((e) => /agent-runs$/.test(e.p)); i += 1) await sleep(250);
  const run = a.net.find((e) => /agent-runs$/.test(e.p)); out.message_went_ms_after_fault_end = run ? run.t - c : null; out.message_status = run?.s ?? null; await sleep(15000); await rec('15 s after the fault end'); await a.page.screenshot({ path: `${DIR}/${label}-2-after.png` });
  // a new Chapter during a wait
  const f2 = await a.fault(/author-edits$/, 'status'); await a.caret(-1); await a.ime('风停了。'); await sleep(2000);
  await a.page.getByRole('button', { name: '新建' }).first().click(); await a.page.getByRole('menuitem', { name: '创建章' }).click(); await sleep(400); await a.page.keyboard.type('第二章'); await a.page.keyboard.press('Enter'); await sleep(5000); await rec('创建章 during a wait'); await a.page.screenshot({ path: `${DIR}/${label}-3-new-chapter.png` });
  await f2.clear(); await sleep(7000); await rec('7 s after the second fault end');
  const b = await context(); b.pid = a.pid; await b.open(a.url); await b.page.getByRole('button', { name: '第一章' }).first().click(); await sleep(1500); out.new_context_chapter_1 = (await b.read()).paras;
} catch (e) { out.error = String(e.message).split('\n')[0]; await a.page.screenshot({ path: `${DIR}/${label}-error.png` }).catch(() => {}); }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out, null, 0));
