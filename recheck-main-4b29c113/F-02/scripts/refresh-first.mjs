// F-02 control: page B is refreshed before its input, and one try with a page event "visible again". node refresh-first.mjs <user> <label> <how: reload|visible>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label, how] = process.argv.slice(2); const DIR = '/home/user/storyos-recheck/results/F-02'; const out = { label, how };
const { browser, context } = await user(+u); const A = await context(); const B = await context();
try {
  await A.newProject(`M-F02-${label}-${stamp()}`); await A.caret(-1); await A.ime('雨停在天亮之前。\n沈砚把伞靠在门边。\n桌上的信还没有拆。', { gap: 250 }); await sleep(3000); await B.open(A.url);
  await A.caret(2); await A.ime('信封右下角有一枚淡蓝色的指印。', { gap: 250 }); await sleep(8000);
  if (how === 'reload') { await B.page.reload(); await B.ready(); await sleep(800); } else { await B.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }); await sleep(4000); }
  out.B_before_input = (await B.read()).paras; await B.caret(2); await B.ime('她没有急着去拆那封信。'); await sleep(4000); const s = await B.read(); out.caret_in_text = s.focus_in_editor; await B.page.reload(); await B.ready(); await sleep(800); out.after_reload = (await B.read()).paras;
} catch (e) { out.error = String(e.message).split('\n')[0]; }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close(); console.log(JSON.stringify(out));
