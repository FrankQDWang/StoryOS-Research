// F-19 on main 4b29c113, with the two chapters of session E04 (the texts here are new). No model request.
import * as L from '../F-21/lib.mjs';
import fs from 'node:fs';
const OUT = '/home/user/storyos-recheck/results/F-19'; const TRIES = Number(process.argv[2] ?? 3); const FIRST = Number(process.argv[3] ?? 1);
const s = await L.openSession(26);
const say = (n, item, data) => { fs.appendFileSync(`${OUT}/tries.jsonl`, JSON.stringify({ n, item, at: L.iso(), ...data }) + '\n'); console.log(n, item, JSON.stringify(data).slice(0, 1600)); };
const shot = (name) => s.page.screenshot({ path: `${OUT}/shots/${name}.png` }).catch(() => {});
const fast = { letter: 45, gap: 120 }; const human = { letter: 100, gap: 300 };
const step = async (n, item, f) => { try { await f(); } catch (e) { say(n, item, { tool_error: String(e).slice(0, 300) }); await shot(`${n}-${item}-toolerror`); } };
const leaves = () => s.page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 || ['P', 'BUTTON'].includes(e.tagName)).map((e) => (e.innerText ?? '').trim()).filter(Boolean));
async function newWords(before, ms) { const seen = {}; const t0 = Date.now(); while (Date.now() - t0 < ms) { for (const w of await leaves()) if (!before.has(w) && !(w in seen)) seen[w] = Date.now() - t0; await L.sleep(200); } return seen; }
/** Selects the `k`-th `word` of the open chapter with a mouse drag, as a hand does. */
async function selectWord(word, k = 0) {
  const box = await s.page.evaluate(([w, n]) => { const ed = document.querySelector('[data-manuscript-editor]') ?? document.querySelector('.ProseMirror'); let c = 0; for (const p of ed.querySelectorAll(':scope > p')) { const walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let t; while ((t = walk.nextNode())) { let i = -1; while ((i = t.data.indexOf(w, i + 1)) >= 0) if (c++ === n) { const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + w.length); const b = r.getBoundingClientRect(); return { x: b.left, y: b.top + b.height / 2, w: b.width }; } } } return null; }, [word, k]);
  if (!box) throw new Error('no word ' + word); const m = s.page.mouse; await m.move(box.x + 1, box.y); await m.down(); for (let i = 1; i <= 6; i += 1) { await m.move(box.x + 1 + (box.w - 2) * i / 6, box.y); await L.sleep(30); } await m.up(); await L.sleep(200); return s.page.evaluate(() => getSelection().toString());
}
const list = () => s.page.evaluate(() => ({ query: document.querySelector('input[name=manuscript-search-query]')?.value, status: document.querySelector('.tree-search-matches [role=status]')?.innerText ?? null, rows: [...document.querySelectorAll('[data-search-match]')].map((e) => e.innerText.trim()), other: [...document.querySelectorAll('.tree-search-matches button, .tree-search-matches [role=button]')].map((e) => e.innerText) }));
const searches = (from) => s.net.filter((x) => x.t >= from && /search/.test(x.p)).length;
const A = ['县里的告示说，限十五天内自行拆除旧码头。', '老周算了算，十五天，倒排下来一天也不能歇。'];
const B = ['阿禾把十五天排成了一张表：前三天写信，中间七天找人，最后五天收尾。', '老周说，期限从送达那天算，十五天，今天已经过去一天，你还剩十四天。', '她拿起铅笔，把“十五天”后面的数字改成了十四。'];
const NEW = ['阿禾把三十天排成了一张表：前五天写信，中间十五天找人，最后十天收尾。', '老周说，期限从送达那天算，三十天，今天已经过去一天，你还剩二十九天。', '她拿起铅笔，把“三十天”后面的数字改成了二十九。'];

for (let n = FIRST; n < FIRST + TRIES; n += 1) {
  await L.newProject(s, `M-F19-${n}-${Date.now()}`); const kb = s.page.keyboard;
  await L.clickBody(s); await L.ime(s, A.join('\n'), fast); await L.saved(s); await L.createChapter(s, '第二章', { typing: fast }); await L.ready(s, '第二章'); await L.ime(s, B.join('\n'), fast); await L.saved(s);
  await step(n, 'a-no-hint', async () => {
    await L.goChapter(s, '第一章'); await L.ready(s, '第一章'); const sel = []; for (let k = 0; k < 2; k += 1) { sel.push(await selectWord('十五天', 0)); await L.ime(s, '三十天', human); }
    await L.sleep(600); await s.page.mouse.click(720, 700); const before = new Set(await leaves()); const seen = await newWords(before, n === 1 ? 45000 : 20000); await L.saved(s); await shot(`${n}-after-change`);
    const x = await L.read(s); const panel = await s.page.evaluate(() => document.querySelector('[aria-label="写作助手对话"]')?.innerText.replace(/\s+/g, ' ').slice(0, 200)); say(n, 'a-no-hint', { selected: sel, chapter_1: x.paras, watched_s: n === 1 ? 45 : 20, new_words: seen, notice: x.notice, alerts: x.alerts, chapters: x.chapters, assistant_panel: panel });
  });
  await step(n, 'b-search', async () => {
    const from = Date.now(); await s.page.getByRole('button', { name: /搜索/ }).first().click(); await L.sleep(400); await L.ime(s, '十五天', human); await L.sleep(1500); const l = await list();
    const bar = await s.page.evaluate(() => { const f = document.querySelector('input[name=manuscript-search-query]'); let box = f.parentElement; while (box && box.querySelectorAll('button').length < 1) box = box.parentElement; return [...box.querySelectorAll('input,button')].map((e) => e.getAttribute('aria-label') ?? e.innerText); }); const replace = await s.page.evaluate(() => /替换/.test(document.body.innerText) || [...document.querySelectorAll('[aria-label]')].some((e) => /替换/.test(e.getAttribute('aria-label'))));
    await shot(`${n}-search`); say(n, 'b-search', { list: l, search_bar: bar, word_replace_on_page: replace, search_requests: searches(from) });
  });
  await step(n, 'c-stale-list', async () => {
    const from = Date.now(); await s.page.locator('[data-search-match]').first().click(); await L.ready(s, '第二章'); await L.sleep(500); const first = await s.page.evaluate(() => getSelection().toString()); const before = await list();
    for (let i = 0; i < 3; i += 1) { await s.page.locator('[data-manuscript-editor] > p, .ProseMirror > p').nth(i).click({ clickCount: 3 }); await L.sleep(250); await L.ime(s, NEW[i], fast); await L.sleep(300); }
    await L.saved(s); await L.sleep(2000); const x = await L.read(s); const soon = await list(); await shot(`${n}-stale-list`); await L.sleep(n === 1 ? 60000 : 15000); const later = await list();
    const real = x.paras.join('').split('十五天').length - 1;
    say(n, 'c-stale-list', { jump_selected: first, chapter_2: x.paras, real_matches_in_text_now: real, status_before: before.status, list_2s_after_save: soon, list_same_later: JSON.stringify(soon) === JSON.stringify(later), later_after_s: n === 1 ? 62 : 17, search_requests: searches(from), mark_of_old_result: /过期|过时|已改/.test(JSON.stringify(later)) });
    const f2 = Date.now(); await s.page.locator('[data-search-match]').nth(1).click(); await L.sleep(1000); const click = await s.page.evaluate(() => ({ selected: getSelection().toString(), offset: getSelection().anchorOffset, in: getSelection().anchorNode?.textContent?.slice(0, 12) }));
    await s.page.locator('input[name=manuscript-search-query]').focus(); await kb.press('Enter'); await L.sleep(1200); const enter = await list(); const r1 = searches(f2);
    await s.page.locator('input[name=manuscript-search-query]').focus(); await kb.press('End'); await kb.press('Backspace'); await L.sleep(150); await L.ime(s, '天', human); await L.sleep(1500); const again = await list(); await shot(`${n}-after-retype`);
    say(n, 'd-ways-to-refresh', { click_on_old_result: click, enter_on_same_word: { requests: r1, status: enter.status }, retype_last_letter: { requests: searches(f2) - r1, status: again.status, rows: again.rows } });
    await kb.press('Control+a'); await L.ime(s, '半个月', human); await L.sleep(1500); const none = await list(); say(n, 'e-literal-only', { list: none });
    await s.page.locator('[data-search-close]').click(); await L.sleep(300);
  });
}
await s.browser.close(); console.log('all done');
