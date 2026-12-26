// F-01: node reopen-undo.mjs <user> <label> <mode: paste-reopen|no-reopen|type-reload>
import fs from 'node:fs';
import { user, sleep, stamp } from '../../lib-f01-f07.mjs';
const [u, label, mode] = process.argv.slice(2);
const DIR = '/home/user/storyos-recheck/results/F-01'; const out = { label, mode, steps: [] };
const { browser, context } = await user(+u); let a = await context();
const C1 = '雾从河面上来。\n摆渡的人没有点灯。\n她在岸边等了一刻钟。'; const C2 = '第二天集市很早就散了。\n卖盐的人留下一只空筐。\n筐底写着一个地名。';
const rec = async (name, extra) => { const s = await a.read(); out.steps.push({ name, title: s.title, chapters: s.chapters, text: s.paras?.join('⏎'), count: s.count, status: s.status, notices: s.notices, ...extra }); return s; };
const paste = async (t) => { await a.page.evaluate((v) => navigator.clipboard.writeText(v), t); await a.page.keyboard.press('Control+v'); };
const menu = async () => { await a.page.getByRole('button', { name: '更多' }).first().click(); await sleep(300); const rows = await a.page.getByRole('menuitem').evaluateAll((e) => e.map((x) => [x.textContent, x.disabled || x.getAttribute('aria-disabled') === 'true' || x.hasAttribute('data-disabled')])); await a.page.keyboard.press('Escape'); await sleep(200); return rows; };
const put = async (t) => { await a.caret(-1); if (mode === 'type-reload') await a.type(t, 150); else await paste(t); await sleep(2500); };
const undo = async (n) => { // samples the notices during 2 s after the key
  const w = a.watch(20); await a.page.keyboard.press('Control+z'); await sleep(2000); const log = await w.stop(); await rec(`Ctrl+Z ${n}`, { seen: [...new Set(log.flatMap((e) => [e.status, e.notices]).filter(Boolean))], undoing_ms: (() => { const i = log.findIndex((e) => e.status === '正在撤销…'); return i < 0 ? 0 : (log[i + 1]?.ms ?? 2000) - log[i].ms; })() }); };
try {
  await a.newProject(`M-F01-${label}-${stamp()}`); const url = a.url;
  await put(C1); await rec('chapter 1 written');
  await a.page.getByRole('button', { name: '新建' }).first().click(); await a.page.getByRole('menuitem', { name: '创建章' }).click(); await sleep(400); await a.page.keyboard.type('第二章'); await a.page.keyboard.press('Enter');
  await a.page.waitForFunction(() => document.querySelector('.editor-panel h2')?.textContent === '第二章', null, { timeout: 10000 }); await a.ready(); await sleep(500);
  await put(C2); await rec('chapter 2 written', { server: await a.server() });
  if (mode === 'paste-reopen') { await a.c.close(); a = await context(); await a.open(url); }
  if (mode === 'type-reload') { await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(800); }
  await rec('before the first undo'); await a.page.screenshot({ path: `${DIR}/${label}-1-before-undo.png` });
  let n = 0; let gone = false;
  for (; n < 40;) { n += 1; await undo(n); const s = await a.read(); if (!gone && !s.chapters.includes('第二章')) { gone = true; out.chapter_gone_at_press = n; await a.page.screenshot({ path: `${DIR}/${label}-2-chapter-gone.png` }); break; } }
  out.menu_after_gone = await menu();
  await a.page.keyboard.press('Control+Shift+z'); await sleep(1500); await rec('Ctrl+Shift+Z'); await a.page.keyboard.press('Control+y'); await sleep(1500); await rec('Ctrl+Y');
  out.chapter_back_after_redo = (await a.read()).chapters.includes('第二章');
  n += 1; await undo(n); await a.page.keyboard.press('Control+Shift+z'); await sleep(1200); await rec('one more undo, then Ctrl+Shift+Z'); out.menu_at_end = await menu();
  await a.page.reload({ waitUntil: 'commit' }); await a.ready(); await sleep(800); await rec('after a reload'); await a.page.screenshot({ path: `${DIR}/${label}-3-after-reload.png` });
  out.words_of_a_way_back = await a.page.evaluate(() => (document.body.innerText.match(/回收站|历史版本|恢复/g) ?? []));
} catch (e) { out.error = String(e.message).split('\n')[0]; await a.page.screenshot({ path: `${DIR}/${label}-error.png` }).catch(() => {}); }
fs.writeFileSync(`${DIR}/${label}.json`, JSON.stringify(out, null, 1)); await browser.close();
const { steps, ...rest } = out; console.log(JSON.stringify(rest)); for (const s of steps) console.log('  ', s.name, '|', s.title, s.chapters.join(','), '|', s.text, '|', s.count, s.status, s.notices.join('/'), s.seen?.join('/') ?? '', s.undoing_ms ?? '');
