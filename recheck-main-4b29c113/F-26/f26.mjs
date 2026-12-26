// F-26 on main 4b29c113: ten small points of the directory. A headed Chromium in a virtual display, so that a browser
// hint and a download are real. Real key events; Chinese letters by a simulated composition. A new project for each try.
import * as L from '../F-21/lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-26'; const TRIES = Number(process.argv[2] ?? 3); const FIRST = Number(process.argv[3] ?? 1);
const s = await L.openSession(25, { browser: await L.launch({ headless: false }) });
const say = (n, item, data) => { fs.appendFileSync(`${OUT}/tries.jsonl`, JSON.stringify({ n, item, at: L.iso(), ...data }) + '\n'); console.log(n, item, JSON.stringify(data).slice(0, 900)); };
const shot = (name) => s.page.screenshot({ path: `${OUT}/shots/${name}.png` }).catch(() => {});
const human = { letter: 100, gap: 300 };
const bodyText = () => s.page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').trim());
const ONLY = process.env.ONLY?.split(',');
const step = async (n, item, f) => { if (ONLY && !ONLY.includes(item.split('-')[0])) return; try { await f(); } catch (e) { say(n, item, { tool_error: String(e).slice(0, 300) }); await shot(`${n}-${item}-toolerror`); await s.page.keyboard.press('Escape').catch(() => {}); } };
/** The visible text of the page for `ms`, each new text part with its first time. */
async function newWords(before, ms) { const seen = {}; const t0 = Date.now(); while (Date.now() - t0 < ms) { const now = await s.page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 || ['P', 'BUTTON'].includes(e.tagName)).map((e) => (e.innerText ?? '').trim()).filter(Boolean)); for (const w of now) if (!before.has(w) && !(w in seen)) seen[w] = Date.now() - t0; await L.sleep(120); } return seen; }
const words = async () => new Set(await s.page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 || ['P', 'BUTTON'].includes(e.tagName)).map((e) => (e.innerText ?? '').trim()).filter(Boolean)));

for (let n = FIRST; n < FIRST + TRIES; n += 1) {
  const P = `M-F26-${n}-${Date.now()}`; const { page } = s; const kb = () => s.page.keyboard;
  await L.newProject(s, P);
  await step(n, '2-empty-title', async () => {
    await s.page.locator('[data-add-chapter]').click(); await L.sleep(300); await s.page.getByRole('menuitem', { name: /^创建章/ }).click(); await L.sleep(400);
    const field = await s.page.locator('input[name="chapter-title"]').evaluate((e) => ({ placeholder: e.placeholder, required: e.required, valid: e.validity.valid, hint: e.validationMessage }));
    const before = await words(); const t0 = await bodyText(); await kb().press('Enter'); const seen = await newWords(before, 2500); const x = await L.read(s); await shot(`${n}-empty-title`);
    say(n, '2-empty-title', { field, new_words: seen, text_same: t0 === await bodyText(), chapters: x.chapters, focus: x.focus, alerts: x.alerts });
    await L.ime(s, '第二章', human); await kb().press('Enter'); const ok = await L.ready(s, '第二章'); say(n, '2-then-title', { created: ok });
  });
  await step(n, '8-empty-chapter', async () => {
    await L.sleep(500); const x = await L.read(s);
    const hint = await s.page.evaluate(() => { const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror'); const p = ed.querySelector('p'); const q = (e, w) => getComputedStyle(e, w).content; return { panel: document.querySelector('.editor-panel').innerText.trim().replace(/\s+/g, ' '), before: q(p, '::before'), after: q(p, '::after'), editor_before: q(ed, '::before'), attr: p.getAttribute('data-placeholder') ?? ed.getAttribute('data-placeholder') ?? ed.getAttribute('aria-placeholder') }; });
    await shot(`${n}-empty-chapter`); await L.ime(s, '灯灭了。', human); const y = await L.read(s); say(n, '8-empty-chapter', { focus: x.focus, hint, typed_goes_in: y.paras.join('') });
  });
  await step(n, '3-heading', async () => {
    const h = s.page.locator('.editor-panel h2'); const t0 = await bodyText(); const css = await h.evaluate((e) => ({ cursor: getComputedStyle(e).cursor, editable: e.isContentEditable, title: e.title, role: e.getAttribute('role') }));
    await h.click(); await L.sleep(1200); const one = await L.read(s); const same1 = t0 === await bodyText(); await h.dblclick(); await L.sleep(1200); const two = await L.read(s); const same2 = t0 === await bodyText(); await shot(`${n}-heading`);
    say(n, '3-heading', { css, after_click: { focus: one.focus, text_same: same1 }, after_double_click: { focus: two.focus, text_same: same2, input: two.input } });
  });
  await step(n, '1-rename', async () => {
    await L.saved(s); await L.menuPick(s, '第二章', '重命名'); await L.sleep(300); const field = (await L.read(s)).input; await shot(`${n}-rename-open`);
    await kb().type('ab', { delay: 150 }); await L.ime(s, '新名', human); const typed = (await L.read(s)).input; await kb().press('Enter'); await L.sleep(1000); const x = await L.read(s); await shot(`${n}-rename-done`);
    say(n, '1-rename', { field_at_open: field, field_after_letters: typed, chapters: x.chapters, heading: x.heading });
    await L.menuPick(s, x.heading, '重命名'); await kb().press('Control+a'); await L.ime(s, '第二章', human); await kb().press('Enter'); await L.sleep(800); say(n, '1-rename-with-select-all', { chapters: (await L.read(s)).chapters });
  });
  await step(n, '4-move', async () => {
    await L.nextMinute(500); await L.createChapter(s, '第三章', { typing: human }); await L.ready(s, '第三章'); let clicks = 0; const log = [];
    for (let i = 0; i < 2; i += 1) { await L.openMenu(s, '第三章'); clicks += 1; await s.page.getByRole('menuitem', { name: '上移', exact: true }).click(); clicks += 1; await L.sleep(900); log.push({ chapters: (await L.read(s)).chapters, menu_open: await s.page.locator('[data-tree-item-menu]').count() }); }
    await L.openMenu(s, '第三章'); const rows = await L.menuRows(s); await shot(`${n}-move-menu`); await kb().press('Escape'); await L.sleep(300);
    // A real mouse drag of the first row to the last row.
    const a = await s.page.locator('button[data-chapter-title][title="第三章"]').boundingBox(); const b = await s.page.locator('button[data-chapter-title][title="第二章"]').boundingBox(); const m = s.page.mouse;
    await m.move(a.x + 20, a.y + a.height / 2); await m.down(); for (let k = 1; k <= 12; k += 1) { await m.move(a.x + 20 + k, a.y + a.height / 2 + (b.y + b.height - a.y) * k / 12); await L.sleep(40); } await L.sleep(300); await shot(`${n}-drag`); await m.up(); await L.sleep(1200);
    const drag = await s.page.evaluate(() => ({ draggable: [...document.querySelectorAll('nav[aria-label="稿件目录"] *')].filter((e) => e.draggable || e.getAttribute('draggable') === 'true').length }));
    say(n, '4-move', { clicks_for_two_places: clicks, log, menu_rows: rows, after_drag: (await L.read(s)).chapters, draggable_elements: drag.draggable });
  });
  await step(n, '10-delete', async () => {
    const x0 = await L.read(s); if (x0.heading !== '第二章') { await L.goChapter(s, '第二章'); await L.ready(s, '第二章'); } const text = (await L.read(s)).paras; const before = await words();
    await L.menuPick(s, '第二章', '删除章节'); await L.sleep(400); await s.page.getByRole('button', { name: '确认删除此章节？' }).click(); const seen = await newWords(before, 7000); const x = await L.read(s); await shot(`${n}-delete`);
    await kb().press('Control+z'); await L.sleep(2000); const y = await L.read(s); say(n, '10-delete', { new_words_in_7s: seen, chapters: x.chapters, heading: x.heading, focus: x.focus, after_ctrl_z: { chapters: y.chapters, heading: y.heading, text_same: JSON.stringify(y.paras) === JSON.stringify(text) } });
  });
  await step(n, '7-export', async () => {
    await s.page.locator('[data-export-entry]').click(); await L.sleep(500); const before = await words(); const dl = s.page.waitForEvent('download', { timeout: 20000 }).catch(() => null); await s.page.locator('[data-export-start]').click(); const seen = await newWords(before, 10000); const d = await dl; await shot(`${n}-export-after`);
    say(n, '7-export', { new_words_in_10s: seen, dialog_open: await s.page.locator('.export-card').count(), download: d ? d.suggestedFilename() : null });
  });
  await step(n, '6-indent', async () => {
    await L.nextMinute(300); await L.goChapter(s, '第一章'); await L.ready(s, '第一章'); await L.clickBody(s); await L.ime(s, '海雾从堤外漫进来，她提着马灯往北走。', { letter: 40, gap: 120 }); await kb().press('Enter'); await kb().insertText('　'); await L.sleep(150); await kb().insertText('　'); await L.sleep(150); await L.ime(s, '石阶上的水还没有干，她数到第七级才停下。', { letter: 40, gap: 120 }); await L.sleep(500);
    const m = await s.page.evaluate(() => { const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror'); return [...ed.querySelectorAll(':scope > p')].map((p) => { const t = document.createTreeWalker(p, NodeFilter.SHOW_TEXT).nextNode(); const first = t.data.search(/[^　]/); const r = document.createRange(); r.setStart(t, first); r.setEnd(t, first + 1); const box = r.getBoundingClientRect(); const cs = getComputedStyle(p); return { text: p.textContent.slice(0, 8), font: cs.fontSize, indent: cs.textIndent, first_letter_in_letters: ((box.left - p.getBoundingClientRect().left) / parseFloat(cs.fontSize)).toFixed(2) }; }); });
    await shot(`${n}-indent`); say(n, '6-indent', { paragraphs: m });
  });
  await step(n, '5-reopen', async () => {
    // A long chapter, then four ways back to it.
    await L.clickBody(s); for (let i = 0; i < 26; i += 1) { await kb().press('Enter'); await kb().insertText(`第${i + 1}段：${L.TEXT.slice((i * 11) % 120, (i * 11) % 120 + 90)}`); await L.sleep(120); }
    await L.sleep(300); await L.ime(s, '这是最后写到的一句。', human); await L.saved(s); await L.sleep(500);
    const where = () => s.page.evaluate(() => { const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror'); const ps = [...ed.querySelectorAll(':scope > p')]; const vis = (e) => { const b = e.getBoundingClientRect(); return b.bottom > 60 && b.top < innerHeight - 20; }; const a = document.activeElement; const sel = getSelection(); let caret = null; if (sel.anchorNode && ed.contains(sel.anchorNode)) { const p = ps.findIndex((e) => e.contains(sel.anchorNode)); caret = { paragraph: p + 1, offset: sel.anchorOffset }; } return { chapter: document.querySelector('.editor-panel h2')?.textContent, paragraphs: ps.length, first_visible: ps.findIndex(vis) + 1, last_visible: ps.length - [...ps].reverse().findIndex(vis), end_visible: vis(ps.at(-1)), focus_in_text: ed.contains(a) || a === ed, caret }; });
    const rec = { before: await where() };
    if (!(await L.read(s)).chapters.includes('第二章')) { await L.createChapter(s, '第二章', { typing: human }); }
    else await L.goChapter(s, '第二章'); await L.ready(s, '第二章'); await L.goChapter(s, '第一章'); await L.ready(s, '第一章'); await L.sleep(1200); rec.chapter_away_and_back = await where();
    const back = async () => { await s.page.goto(L.ORIGIN + '/', { waitUntil: 'load' }); await s.page.locator('button[data-project-id]').filter({ hasText: P }).first().click({ timeout: 8000 }); await L.ready(s); await L.sleep(1500); return where(); };
    await L.clickBody(s); await L.sleep(300); await s.page.reload({ waitUntil: 'load' }); await L.ready(s); await L.sleep(1500); rec.reload = await where();
    await L.clickBody(s); await L.sleep(300); rec.home_and_back_same_browser = await back();
    await L.clickBody(s); await L.sleep(300); const old = s.page; s.page = await s.context.newPage(); s.cdp = await s.context.newCDPSession(s.page); await old.close(); rec.tab_closed_same_browser = await back(); await shot(`${n}-reopen-same-browser`);
    const url = s.page.url(); await s.newContext(); rec.new_browser_environment = await back(); await shot(`${n}-reopen-new-environment`); say(n, '5-reopen', { ...rec, same_project: url === s.page.url() });
  });
  await step(n, '9-switch-project', async () => {
    const t = s.page.locator('.project-heading [data-project-menu]'); let clicks = 0; await t.click(); clicks += 1; await L.sleep(700); const rows = await L.menuRows(s); await shot(`${n}-project-menu`); const other = s.page.locator('[data-project-choices] a[href^="/projects/"]').first();
    if (!await other.count()) { await kb().press('Escape'); await L.newProject(s, P + '-other'); await t.click(); clicks = 1; await L.sleep(700); }
    const name = (await s.page.locator('[data-project-choices] a[href^="/projects/"]').first().innerText()).trim(); await s.page.locator('[data-project-choices] a[href^="/projects/"]').first().click(); clicks += 1; await s.page.waitForLoadState('load'); await L.ready(s); say(n, '9-switch-project', { clicks, opened: (await s.page.locator('.project-heading h1').innerText()).trim() === name, rows: rows.slice(-3) });
  });
}
await s.browser.close(); console.log('all done');
