// F-03: a message to 写作助手 waits for a save, and the author loads the page again. node assistant-reload.mjs <user> <label>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label] = process.argv.slice(2); const DIR = '/home/user/storyos-recheck/results/F-03'; const out = { label, steps: [] };
const { browser, context } = await user(+u); const a = await context(); let base = Date.now();
const rec = async (name) => { const s = await a.read(); out.steps.push({ s: (Date.now() - base) / 1000, name, text: s.paras?.join('⏎'), status: s.status, message_on_page: (await a.page.locator('body').innerText()).includes('请只回答一个字'), field: await a.page.getByLabel('给写作助手的消息').inputValue().catch(() => null), runs: a.net.filter((e) => /agent-runs$/.test(e.p) && e.m === 'POST').length }); };
try {
  await a.newProject(`M-F03-${label}-${stamp()}`); await a.caret(-1); await a.ime('陈禾把湿透的草帽挂在门后的铁钉上。'); await sleep(2500);
  base = Date.now(); const f = await a.fault(/author-edits$/, 'status'); await a.ime('井边没有人。'); await sleep(3000);
  await a.page.getByLabel('给写作助手的消息').fill('请只回答一个字：好'); await a.page.getByRole('button', { name: '发送' }).click(); await sleep(3000); await rec('message sent during the wait');
  let dialog = false; a.page.on('dialog', (d) => { dialog = true; d.accept(); });
  await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(3000); out.dialog_at_reload = dialog; await rec('after a reload, fault still on'); await a.page.screenshot({ path: `${DIR}/${label}-after-reload.png` });
  await f.clear(); await sleep(9000); await rec('9 s after the fault end');
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out, null, 1));
