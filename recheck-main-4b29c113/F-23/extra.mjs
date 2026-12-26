// F-23 on main: the control for the scroll position (from the top), the selection float over text, and triple clicks after a search jump.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder('results/F-23/extra.jsonl'); const s = await open('F-23', 19);
const long = (k) => Array.from({ length: 45 }, (_, i) => `第${k}章的第${i + 1}行，河水慢慢涨过石阶，船夫把灯挂在船头，岸上的人都在等雨停。${k === '二' && i === 20 ? '铜哨子掉进水里。' : ''}`).join('\n');
const view = () => s.page.evaluate(() => { const h = document.querySelector('.editor-panel h2'); const b = h.getBoundingClientRect(); let e = h.parentElement; while (e && e.scrollHeight <= e.clientHeight + 2) e = e.parentElement; return { heading: h.textContent, heading_in_view: b.bottom > 0 && b.top < innerHeight, scroll_top: Math.round(e?.scrollTop ?? -1) }; });
const wheel = async (dy) => { await s.page.mouse.move(700, 500); await s.page.mouse.wheel(0, dy); await sleep(600); };
const go = async (name) => { await s.page.locator('button[data-chapter-title]', { hasText: name }).click(); await s.ready(name); await sleep(900); };
try {
  await s.project(`复查F23-补充-${Date.now() % 100000}`); await s.clickBody(); await s.clipPlain(long('一')); await s.key('Control+v'); await s.settle();
  await s.newChapter('第二章'); await s.clickBody(); await s.clipPlain(long('二')); await s.key('Control+v'); await s.settle();
  await wheel(20000); await go('第一章'); out.add('from-end', await view()); await wheel(-20000); out.add('chapter-1-top', await view()); await go('第二章'); out.add('from-top', await view());
  await wheel(400); await go('第一章'); out.add('from-400', await view());
  await wheel(-20000); const p = s.page.locator('[data-manuscript-editor] > *').nth(2); const b = await p.boundingBox(); await s.page.mouse.click(b.x + 200, b.y + 12, { clickCount: 3 }); await sleep(600); await s.shot('4b-selection-float-over-text');
  out.add('float-over-text', { covered_paragraphs: await s.page.evaluate(() => { const input = [...document.querySelectorAll('textarea,input')].find((e) => /让助手怎么改这段/.test(e.placeholder)); let f = input; while (f && getComputedStyle(f).position !== 'absolute' && getComputedStyle(f).position !== 'fixed') f = f.parentElement; const r = f.getBoundingClientRect(); return [...document.querySelectorAll('[data-manuscript-editor] > *')].filter((e) => { const q = document.createRange(); q.selectNodeContents(e); return [...q.getClientRects()].some((x) => x.right > r.left && x.left < r.right && x.bottom > r.top && x.top < r.bottom); }).length; }) });
  // A search jump to the other chapter, then a triple click at once.
  await s.key('Escape');
  for (const t of [1, 2]) {
    await go('第一章'); await s.page.getByRole('button', { name: '搜索稿件' }).click(); await sleep(300); await s.ime('铜哨子', { gap: 100 }); await sleep(1500);
    const hit = s.page.getByText(/铜哨子/).first(); await hit.click(); await s.ready('第二章'); await sleep(300);
    const q = s.page.locator('[data-manuscript-editor] > *', { hasText: '铜哨子' }); const c = await q.boundingBox(); await s.page.mouse.click(c.x + 300, c.y + 12, { clickCount: 3, delay: 30 }); await sleep(500);
    const r = await s.read(); out.add(`search-jump-triple-click-${t}`, { whole: r.selection.replace(/\n+$/, '') === await q.textContent(), selection: r.selection.slice(0, 80) });
    await s.key('Escape'); const x = s.page.getByRole('button', { name: /关闭搜索|清除|取消/ }); if (await x.count()) await x.first().click(); await sleep(400);
  }
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); await s.shot('tool-error-extra').catch(() => {}); } finally { await s.close(); }
