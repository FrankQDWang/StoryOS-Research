// F-20 on main 4b29c113: the six abilities that a long-form author looks for. It opens each place of the page, and it
// records each row, button and word. A new project for each try. One model request in the last try only (--model).
import * as L from '../F-21/lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-20'; const TRIES = Number(process.argv[2] ?? 3); const FIRST = Number(process.argv[3] ?? 1);
const s = await L.openSession(27);
const say = (n, item, data) => { fs.appendFileSync(`${OUT}/tries.jsonl`, JSON.stringify({ n, item, at: L.iso(), ...data }) + '\n'); console.log(n, item, JSON.stringify(data).slice(0, 1500)); };
const shot = (name) => s.page.screenshot({ path: `${OUT}/shots/${name}.png` }).catch(() => {});
const fast = { letter: 40, gap: 100 };
const step = async (n, item, f) => { try { await f(); } catch (e) { say(n, item, { tool_error: String(e).slice(0, 300) }); await shot(`${n}-${item}-toolerror`); await s.page.keyboard.press('Escape').catch(() => {}); } };
const controls = (sel) => s.page.evaluate((q) => [...document.querySelectorAll(q)].flatMap((r) => [...r.querySelectorAll('button,a[href],input,textarea,[role=menuitem],[role=tab],[role=option]')]).map((e) => (e.getAttribute('aria-label') ?? e.innerText ?? e.placeholder ?? '').trim().replace(/\s+/g, ' ') || e.name).filter(Boolean), sel);
const all = () => s.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const RECOVER = /回收|版本|历史|恢复|找回|垃圾|便签|笔记|备注|备忘|快照/g;
const tree = () => s.page.evaluate(() => [...document.querySelectorAll('li[data-volume-id]')].map((v) => ({ volume: v.querySelector('[data-volume-title]')?.textContent, chapters: [...v.querySelectorAll('button[data-chapter-title]')].map((b) => b.textContent) })));
const drag = async (from, to) => { const m = s.page.mouse; const a = await from.boundingBox(); const b = await to.boundingBox(); await m.move(a.x + 20, a.y + a.height / 2); await m.down(); for (let k = 1; k <= 14; k += 1) { await m.move(a.x + 20 + k, a.y + a.height / 2 + (b.y + b.height - a.y - a.height / 2) * k / 14); await L.sleep(40); } await L.sleep(400); await m.up(); await L.sleep(1200); };

for (let n = FIRST; n < FIRST + TRIES; n += 1) {
  const P = `M-F20-${n}-${Date.now()}`; const words = {}; const note = (where, text) => { const m = text.match(RECOVER); if (m) words[where] = [...new Set(m)]; };
  await L.newProject(s, P); const row = (t) => s.page.locator(`button[data-chapter-title][title="${t}"]`).first();
  await step(n, '1-volumes', async () => {
    for (const t of ['第七章 第三孔', '第八章 枇杷']) { await L.createChapter(s, t, { pause: 150, typing: fast }); await L.ready(s, t); }
    await L.ime(s, '这一章的正文要一字不变。', fast); await L.saved(s);
    await s.page.locator('[data-add-chapter]').click(); await L.sleep(200); await s.page.getByRole('menuitem', { name: '创建卷' }).click(); await L.sleep(300); await L.ime(s, '第二卷', fast); await s.page.keyboard.press('Enter'); await L.sleep(1200);
    await L.nextMinute(300); await s.page.locator('li[data-volume-id]').nth(1).locator('.volume-row').hover(); await s.page.locator('li[data-volume-id]').nth(1).locator('[data-create-chapter-menu]').click(); await L.sleep(250); const volumeRows = await L.menuRows(s); await shot(`${n}-volume-menu`);
    await s.page.getByRole('menuitem', { name: '创建章', exact: true }).click(); await L.sleep(300); await L.ime(s, '第二卷首章', fast); await s.page.keyboard.press('Enter'); await L.ready(s, '第二卷首章');
    await L.openMenu(s, '第二卷首章'); const first = await L.menuRows(s); await shot(`${n}-first-of-volume-2`); await s.page.keyboard.press('Escape'); await L.sleep(200);
    await L.openMenu(s, '第八章 枇杷'); const last = await L.menuRows(s); await s.page.keyboard.press('Escape'); await L.sleep(200);
    await row('第八章 枇杷').click({ button: 'right' }); await L.sleep(250); const right = await L.menuRows(s); await s.page.keyboard.press('Escape'); await L.sleep(200);
    const t0 = await tree(); await row('第八章 枇杷').hover(); await L.sleep(600); const tip = await s.page.evaluate(() => ({ tooltips: [...document.querySelectorAll('[role=tooltip]')].map((e) => e.innerText), draggable: document.querySelectorAll('nav [draggable=true]').length }));
    const from = Date.now(); await drag(row('第八章 枇杷'), row('第二卷首章')); const t1 = await tree(); await drag(row('第二卷首章'), row('第一章')); const t2 = await tree(); const sent = L.challenges(s, from).filter((l) => l.includes('PATCH') || l.includes('chapters')).length;
    say(n, '1-volumes', { volume_menu: volumeRows, first_of_volume_2: first, last_of_volume_1: last, right_click: right, hover: tip, before: t0, after_two_drags_same: JSON.stringify(t0) === JSON.stringify(t1) && JSON.stringify(t1) === JSON.stringify(t2), chapter_requests_of_drags: sent });
  });
  await step(n, '4-numbers', async () => { await L.menuPick(s, '第八章 枇杷', '上移'); await L.sleep(1000); say(n, '4-numbers', { tree: await tree() }); await shot(`${n}-numbers`); });
  await step(n, '2-recovery', async () => {
    await L.goChapter(s, '第八章 枇杷'); await L.ready(s, '第八章 枇杷', 65000); await L.menuPick(s, '第八章 枇杷', '删除章节'); await L.sleep(300); await s.page.getByRole('button', { name: '确认删除此章节？' }).click(); await L.sleep(2500); const after = await tree(); await s.newContext();
    const home = await all(); note('home', home); const homeControls = await controls('body'); await s.page.locator('li.project-row').filter({ hasText: P }).first().locator('[data-project-menu]').click(); await L.sleep(300); const homeMenu = await L.menuRows(s); await shot(`${n}-home-menu`); await s.page.keyboard.press('Escape');
    // The archived projects of the home page (the study did not look at them).
    const archived = await s.page.evaluate(() => [...document.querySelectorAll('button,summary,a')].map((e) => (e.innerText ?? '').trim()).filter((t) => /归档/.test(t)));
    await s.page.locator('button[data-project-id]').filter({ hasText: P }).first().click(); await L.ready(s, null, 65000);
    const surfaces = {}; await s.page.locator('[data-manuscript-more]').click(); await L.sleep(300); surfaces.more = await L.menuRows(s); await shot(`${n}-more`); await s.page.keyboard.press('Escape'); await L.sleep(200);
    await s.page.locator('.project-heading [data-project-menu]').click(); await L.sleep(600); surfaces.title_menu = (await L.menuRows(s)).filter((r) => !/^M-/.test(r)); await s.page.keyboard.press('Escape'); await L.sleep(200);
    await L.openMenu(s, '第一章'); surfaces.chapter_menu = await L.menuRows(s); await s.page.keyboard.press('Escape'); await L.sleep(200);
    await s.page.locator('[data-export-entry]').click(); await L.sleep(500); await s.page.locator('[data-export-range=selected]').check({ force: true }).catch(() => {}); await L.sleep(500); surfaces.export_card = (await s.page.locator('.export-card').innerText()).replace(/\s+/g, ' '); await s.page.keyboard.press('Escape'); await L.sleep(300);
    const historyButton = s.page.locator('[data-assistant-conversation-history]'); surfaces.history = await historyButton.count() ? (await historyButton.isDisabled() ? 'disabled' : (await historyButton.click(), await L.sleep(400), await L.menuRows(s))) : 'none'; await s.page.keyboard.press('Escape'); await L.sleep(200);
    note('workspace', await all()); surfaces.workspace_controls = await controls('body');
    say(n, '2-recovery', { tree_after_delete: after, home_menu: homeMenu, home_controls: [...new Set(homeControls)].filter((t) => !/^M-/.test(t)).slice(0, 30), archived, surfaces, recovery_words: words });
  });
  await step(n, '3-settings', async () => {
    await s.page.locator('a[aria-label="项目设置"]').click(); await L.sleep(1500); const pages = {}; const card = '.settings-card, [role=dialog]';
    const names = await controls(card); for (const tab of ['项目指令', '记忆', '人物', '正文']) { const c = s.page.locator(card).getByText(tab, { exact: true }).first(); await c.click({ timeout: 4000 }).catch((e) => { pages[tab + '_error'] = String(e).slice(0, 100); }); await L.sleep(900); pages[tab] = { text: (await s.page.locator(card).first().innerText()).replace(/\s+/g, ' ').slice(0, 500), controls: await controls(card) }; note('settings ' + tab, pages[tab].text); await shot(`${n}-settings-${tab}`); }
    say(n, '3-settings', { names, pages, recovery_words: words }); await s.page.keyboard.press('Escape'); await L.sleep(400);
  });
  await step(n, '2b-undo-after-reopen', async () => { await L.clickBody(s); await s.page.keyboard.press('Control+z'); await L.sleep(3000); const t = await tree(); await shot(`${n}-undo-after-reopen`); const x = await L.read(s); say(n, '2b-undo-after-reopen', { tree: t, heading: x.heading, chapter_text: x.paras.join(''), notice: x.notice }); });
  await step(n, '6-panel', async () => { const p = await s.page.evaluate(() => { const c = document.querySelector('[aria-label="写作助手对话"]'); return { text: c?.innerText.replace(/\s+/g, ' ').slice(0, 600), controls: [...(c?.querySelectorAll('button,a,textarea,[contenteditable=true],[role=textbox]') ?? [])].map((e) => (e.getAttribute('aria-label') ?? e.innerText ?? '').trim() + (e.getAttribute('placeholder') ?? e.getAttribute('data-placeholder') ?? e.getAttribute('aria-placeholder') ?? '')) }; }); await shot(`${n}-panel`); say(n, '6-panel', { ...p, names_project_instruction: /项目指令/.test(p.text ?? '') }); });
}
await s.browser.close(); console.log('all done');
