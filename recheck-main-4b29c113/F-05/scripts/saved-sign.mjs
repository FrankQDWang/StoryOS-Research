// F-05: what shows that the text is saved? node saved-sign.mjs <user> <label>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-05'; const out = { label };
const { browser, context } = await user(+u); const a = await context();
try {
  await a.newProject(`M-F05-${label}-${stamp()}`); await a.caret(-1);
  const w = a.watch(50); const base = Date.now(); await a.ime('灯塔下的灰猫在等晚归的船，船一直没有来。', { gap: 250 }); const stop = Date.now() - base;
  await sleep(6000); out.stop_typing_ms = stop; out.timeline = await w.stop(base);
  const body = () => a.page.locator('body').innerText(); const t0 = await body(); out.saved_word_on_page = /已保存|保存于|已存/.test(t0); out.status_row = (await a.read()).status; out.count = (await a.read()).count; out.on_server = await a.server();
  await a.page.screenshot({ path: `${DIR}/${label}-1-idle.png` });
  const n0 = a.net.length; out.ctrl_s_default_prevented = null;
  await a.page.evaluate(() => { window.__s = null; window.addEventListener('keydown', (e) => { if (e.key === 's' && e.ctrlKey) setTimeout(() => { window.__s = e.defaultPrevented; }, 0); }); });
  await a.page.keyboard.press('Control+s'); await sleep(2000); out.ctrl_s_default_prevented = await a.page.evaluate(() => window.__s); out.ctrl_s_text_changed = (await body()) !== t0; out.ctrl_s_requests = a.net.length - n0;
  const c = a.page.getByText(/^本章 \d+ 字$/).first(); await c.hover(); await sleep(1200); out.hover_text_changed = (await body()) !== t0; out.count_title = await c.getAttribute('title');
  await a.page.getByRole('button', { name: '更多' }).first().click(); await sleep(400); out.more_menu = await a.page.getByRole('menuitem').allInnerTexts(); await a.page.screenshot({ path: `${DIR}/${label}-2-more-menu.png` }); await a.page.keyboard.press('Escape');
  await a.page.reload(); await a.ready(); await sleep(1000); out.after_reload = { text: (await a.read()).paras, saved_word: /已保存|保存于/.test(await body()) };
  // The sign during a slow save: each save is held for 8 s one time.
  const f = await a.fault(/author-edits$/, 'delay', { times: 1, ms: 8000 }); const w2 = a.watch(50); const b2 = Date.now(); await a.caret(-1); await a.ime('她数到七。', { gap: 250 }); await sleep(11000); out.slow_save_timeline = await w2.stop(b2); await f.clear(); out.saved_word_after_slow_save = /已保存|保存于/.test(await body());
  await a.page.goto('http://127.0.0.1:38100/'); await sleep(1500); out.home_has_time_or_saved = /已保存|修改于|分钟前|刚刚/.test(await body());
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out));
