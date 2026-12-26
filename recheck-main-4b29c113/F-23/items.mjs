// F-23 on main: the small editor items that need no model.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const part = process.argv[2] ?? 'keys'; const user = Number(process.argv[3] ?? 16);
const out = recorder(`results/F-23/items-${part}.jsonl`);
const s = await open('F-23', user);
const T = ['第一段：渡口的木牌刷了新漆。', '第二段：摆渡人数了数缆绳。', '第三段：对岸的炊烟晚了一刻。'];
const state = async () => { const r = await s.read(); return { paras: r.paras, indents: r.indents, count: r.count, message: [r.notice, r.announcement, ...r.alerts].filter(Boolean) }; };
const fresh = async (name, t = T) => { await s.project(`复查F23-${name}-${Date.now() % 100000}`); await s.clickBody(); await s.ime(t.join('\n'), { gap: 120, letter: 40 }); await s.settle(); };
const writes = (r0) => s.requests.slice(r0).filter((r) => r.path.endsWith('/author-edits') && r.method === 'POST').length;
try {
  if (part === 'keys') {
    for (const t of [1, 2]) {
      await fresh(`退格${t}`);
      await s.clickBody(2); await s.key('Home'); out.add(`backspace-start-${t}`, await state());
      let r0 = s.requests.length; await s.key('Backspace'); await s.settle(); out.add(`backspace-1-${t}`, { ...(await state()), saves: writes(r0) });
      if (t === 1) { await s.shot('1-first-backspace-only-removes-indent'); await s.key('Control+z'); await s.settle(); out.add('undo-after-first-backspace', await state()); await s.key('Backspace'); await s.settle(); }
      await s.key('Backspace'); await s.settle(); out.add(`backspace-2-${t}`, await state());
      await fresh(`段落上移${t}`); await s.clickBody(1); r0 = s.requests.length; await s.key('Control+ArrowUp'); await sleep(300);
      out.add(`ctrl-up-${t}`, { ...(await state()), saves: writes(r0) }); if (t === 1) await s.shot('2-ctrl-up-moved-the-paragraph'); await s.settle();
      out.add(`ctrl-up-server-${t}`, { server: await s.server((await s.read()).chapter_id) });
      await s.key(t === 1 ? 'Control+z' : 'Control+ArrowDown'); await s.settle(); out.add(t === 1 ? 'ctrl-z-after-ctrl-up' : 'ctrl-down-after-ctrl-up', await state());
    }
  }
  if (part === 'more') {
    let r0; await fresh('更多菜单'); await s.clickBody(2); await s.key('End'); await s.keys('xyz', 150);
    await s.page.locator('[data-manuscript-more]').click(); await sleep(400);
    out.add('more-menu', { menu: await s.page.evaluate(() => [...document.querySelectorAll('[role=menu]')].map((e) => e.innerText)), platform: await s.page.evaluate(() => [navigator.platform, navigator.userAgent, navigator.userAgentData?.platform]) }); await s.shot('3-more-menu-shows-command-key');
    await s.key('Escape'); await s.clickBody(2); await s.key('Control+z'); await s.settle(); out.add('ctrl-z-undoes', await state());
    await s.key('Control+Shift+z'); await s.settle(); out.add('ctrl-shift-z-redoes', await state());
    // An empty paragraph in the middle: a click in it, then Backspace.
    await fresh('空段', ['第一段在这里。', '第二段在这里。']); await s.clickBody(0); await s.key('End'); await s.key('Enter'); await s.settle(); out.add('empty-middle-start', await state());
    await s.clickBody(1); const c = await s.read(); await s.key('End'); 
    await s.clickBody(2); await s.page.locator('[data-manuscript-editor] > *').nth(1).click(); const d = await s.read();
    r0 = s.requests.length; await s.key('Backspace'); await s.settle(); out.add('empty-middle-click-backspace-1', { caret_at: d.anchor, ...(await state()), saves: writes(r0) });
    await s.key('Backspace'); await s.settle(); out.add('empty-middle-backspace-2', await state());
  }
  if (part === 'mouse') {
    // Triple clicks at several places of a paragraph, then Backspace.
    let whole = 0, cleared = 0; const bad = [];
    await fresh('三击', ['第一段：渡口的木牌刷了新漆，上面的字还是旧的。', '第二段：摆渡人数了数缆绳，不多不少正好七圈。他把绳头压在石头底下。', '第三段：对岸的炊烟晚了一刻。']);
    const p = s.page.locator('[data-manuscript-editor] > *').nth(1); const base = (await s.read()).paras;
    for (let i = 0; i < 10; i += 1) {
      const box = await p.boundingBox(); await s.page.mouse.click(box.x + 50 + i * 45, box.y + box.height / 2, { clickCount: 3, delay: 30 }); await sleep(400);
      const r = await s.read(); const okSel = r.selection.replace(/\n+$/, '') === base[1]; if (okSel) whole += 1;
      await s.key('Backspace'); await sleep(400); const q = await s.read(); const okDel = q.paras.length === 3 && q.paras[0] === base[0] && q.paras[1] === '' && q.paras[2] === base[2]; if (okDel) cleared += 1;
      if (!okSel || !okDel) bad.push({ i, selection: r.selection, after: q.paras });
      await s.key('Control+z'); await sleep(500); const z = await s.read(); if (!same(z.paras, base)) { bad.push({ i, undo: z.paras }); break; }
    }
    out.add('triple-click-10', { whole_paragraph_selected: whole, whole_text_deleted: cleared, bad });
    await s.page.mouse.click(700, 260, { clickCount: 3 }); await sleep(500); await s.shot('4-selection-float');
    // The selection float: does it cover text?
    out.add('selection-float', { boxes: await s.page.evaluate(() => { const f = document.querySelector('[data-selection-toolbar],[data-selection-float],[role=toolbar]'); const g = f?.getBoundingClientRect(); return { found: f?.outerHTML.slice(0, 160), rect: g && [g.left, g.top, g.width, g.height].map(Math.round), paras: [...document.querySelectorAll('[data-manuscript-editor] > *')].map((e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); }) }; }) });
    // The scroll position at a change of the chapter.
    await s.project(`复查F23-切章位置-${Date.now() % 100000}`); const long = (k) => Array.from({ length: 45 }, (_, i) => `第${k}章的第${i + 1}行，河水慢慢涨过石阶，船夫把灯挂在船头，岸上的人都在等雨停。`).join('\n');
    await s.clickBody(); await s.clipPlain(long('一')); await s.key('Control+v'); await s.settle();
    await s.newChapter('第二章'); await s.clickBody(); await s.clipPlain(long('二')); await s.key('Control+v'); await s.settle();
    const view = () => s.page.evaluate(() => { const h = document.querySelector('.editor-panel h2'); const b = h.getBoundingClientRect(); let e = h.parentElement; while (e && e.scrollHeight <= e.clientHeight + 2) e = e.parentElement; const paras = [...document.querySelectorAll('[data-manuscript-editor] > *')]; const first = paras.findIndex((x) => x.getBoundingClientRect().bottom > 0); return { heading: h.textContent, heading_top: Math.round(b.top), heading_in_view: b.bottom > 0 && b.top < innerHeight, scroll_top: Math.round(e?.scrollTop ?? -1), scroll_max: e ? e.scrollHeight - e.clientHeight : null, first_visible_paragraph: first + 1 }; });
    const go = async (name) => { await s.page.locator('button[data-chapter-title]', { hasText: name }).click(); await s.ready(name); await sleep(900); };
    out.add('chapter-2-end', await view());
    await go('第一章'); out.add('switch-from-end-of-2-to-1', await view()); await s.shot('5-switch-to-chapter-1');
    await s.page.mouse.move(700, 500); await s.page.mouse.wheel(0, -20000); await sleep(500); await s.page.mouse.wheel(0, 700); await sleep(500); out.add('chapter-1-middle', await view());
    await go('第二章'); out.add('switch-from-middle-of-1-to-2', await view());
    await s.page.mouse.move(700, 500); await s.page.mouse.wheel(0, 20000); await sleep(500); out.add('chapter-2-end-again', await view());
    await go('第一章'); out.add('switch-from-end-of-2-to-1-again', await view());
    await s.page.mouse.wheel(0, -20000); await sleep(500); out.add('chapter-1-top', await view());
    await go('第二章'); out.add('switch-from-top-of-1-to-2', await view());
    // The delete of the current chapter: a request for the deleted chapter, 404.
    const r0 = s.requests.length; const e0 = s.errors.length;
    const row = s.page.locator('li', { has: s.page.locator('button[data-chapter-title]', { hasText: '第二章' }) }).last(); await row.hover(); await row.getByRole('button', { name: '章菜单' }).click(); await sleep(400);
    out.add('chapter-menu', { menu: await s.page.evaluate(() => [...document.querySelectorAll('[role=menu]')].map((e) => e.innerText)) });
    await s.page.getByRole('menuitem', { name: /删除/ }).click(); await sleep(500); const confirm = s.page.getByRole('button', { name: /^(删除|确认删除|删除章)/ }); if (await confirm.count()) await confirm.first().click(); await sleep(2500);
    out.add('delete-current-chapter', { requests: s.requests.slice(r0).map((r) => `${r.status ?? ''} ${r.method} ${r.path.replace(/01a2[0-9a-f-]{32}/g, (m) => m.slice(-4))}`), console: s.errors.slice(e0).map((e) => e.text.slice(0, 160)), heading: (await s.read()).heading, message: (await state()).message }); await s.shot('6-after-delete');
  }
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 500) }); await s.shot(`tool-error-${part}`).catch(() => {}); } finally { await s.close(); }
