// F-23 item 7 (keyboard paths) and F-09 (a click on the answer text of the assistant, then letters). Live model requests: 3 planned, one for each round.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder('results/F-23/keyboard-run2.jsonl');
const s = await open('F-23', Number(process.argv[2] ?? 20));
const active = () => s.page.evaluate(() => { const a = document.activeElement; return { tag: a?.tagName, name: a?.getAttribute('aria-label') ?? (a?.tagName === 'BUTTON' || a?.tagName === 'A' ? a.textContent.slice(0, 24) : null), editor: a?.matches?.('[data-manuscript-editor]') ?? false, in_view: (() => { const b = a?.getBoundingClientRect(); return b ? b.top >= 0 && b.bottom <= innerHeight : null; })() }; });
const tabTo = async (key, match, max = 45) => { const path = []; for (let i = 1; i <= max; i += 1) { await s.key(key, 40); const a = await active(); path.push(a.editor ? '正文' : a.name ?? a.tag); if (match(a)) return { presses: i, path }; } return { presses: null, path }; };
const waitRun = async (limit = 80000) => { const t0 = Date.now(); let quiet = 0; while (Date.now() - t0 < limit) { const busy = await s.page.evaluate(() => /正在/.test(document.querySelector('[aria-label="写作助手对话"]')?.innerText ?? '') || [...document.querySelectorAll('button')].some((b) => (b.getAttribute('aria-label') ?? b.textContent) === '停止')); if (busy || Date.now() - t0 < 4000) quiet = 0; else quiet += 1; if (quiet > 6) return Date.now() - t0; await sleep(500); } return null; };
try {
  await s.project(`复查F23-键盘-${Date.now() % 100000}`); await s.clickBody();
  await s.ime('渡口的木牌刷了新漆，上面的字还是旧的，谁也没有去改它。\n摆渡人数了数缆绳，不多不少正好七圈，他把绳头压在石头底下。\n对岸的炊烟比昨天晚了一刻钟才升起来。', { gap: 80, letter: 25 }); await s.settle();
  out.add('body-to-new-button', await tabTo('Shift+Tab', (a) => a.name === '新建', 20));
  await s.clickBody(0); out.add('body-to-composer', await tabTo('Tab', (a) => a.name === '给写作助手的消息', 20));
  for (const [i, msg] of ['请把第二段改写得更短一点，直接给出修改建议。', '请把第三段改写得更有画面感，直接给出修改建议。', '请把第一段改写得更短一点，直接给出修改建议。'].entries()) {
    await s.page.locator('[aria-label="给写作助手的消息"]').focus(); await s.ime(msg, { gap: 60, letter: 20 }); await s.key('Enter');
    const ms = await waitRun(); const st = await s.read();
    const cards = await s.page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /^(接受|拒绝)$/.test(b.textContent.trim())).map((b) => b.textContent.trim()));
    out.add(`round-${i + 1}-done`, { waited_ms: ms, active: st.active, cards, reply: await s.page.evaluate(() => document.querySelector('[aria-label="写作助手对话"]')?.innerText.slice(-500)) });
    if (i === 0) await s.shot('7-candidate-after-round-1');
    if (i === 0) {
  // F-09: a click on the answer text, then letters.
  for (const t of [1, 2]) {
    await s.clickBody(0); await s.key('End'); const b0 = await s.read();
    const p = await s.page.evaluate(() => { const root = document.querySelector('[aria-label="写作助手对话"]'); const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const hits = []; while (w.nextNode()) { const r = document.createRange(); r.selectNodeContents(w.currentNode); const b = r.getBoundingClientRect(); if (w.currentNode.textContent.trim().length > 14 && !w.currentNode.parentElement.closest('button,a,textarea') && b.top > 50 && b.bottom < 770) hits.push({ x: b.left + 30, y: b.top + 8, text: w.currentNode.textContent.slice(0, 30) }); } return hits.at(-1); });
    if (!p) { out.add('F-09-click-answer', { note: 'no answer text in the view' }); break; }
    await s.page.mouse.click(p.x, p.y); await sleep(400); const b = await s.read(); await s.keys('qwe', 200); await sleep(600); const a = await s.read();
    out.add(`F-09-click-answer-then-type-${t}`, { clicked: p.text, active_before: b.active, changed: !same(a.paras, b0.paras), composer: await s.page.evaluate(() => document.querySelector('[aria-label="给写作助手的消息"]').value ?? document.querySelector('[aria-label="给写作助手的消息"]').textContent), message: [a.notice, a.announcement].filter(Boolean) });
    if (t === 1) await s.page.screenshot({ path: '../F-09/4-click-answer-then-type.png' });
  }
    }
    if (!cards.includes('接受')) continue;
    await s.page.locator('[aria-label="给写作助手的消息"]').focus();
    out.add(`round-${i + 1}-composer-to-accept`, await tabTo('Shift+Tab', (a) => a.name === '接受' || a.name === '拒绝', 45));
    if ((await active()).name === '拒绝') await s.key('Shift+Tab');
    out.add(`round-${i + 1}-before-enter`, await active());
    if (i === 2) {
      // F-23 item 8: one acceptance gets a 503 from this script, so the page shows 需要处理. Then a hover and a click on it.
      let left = 1; await s.page.route('**/acceptances', async (r) => { if (left > 0) { left -= 1; return r.fulfill({ status: 503, body: '' }); } return r.fallback(); });
    }
    const e0 = s.requests.length;
    await s.key('Enter'); await sleep(2500); const f = await active(); out.add(`round-${i + 1}-focus-after-accept`, { focus: f, paras: (await s.read()).paras, failed: s.requests.slice(e0).filter((r) => r.status).map((r) => r.status) });
    await s.key('Tab'); out.add(`round-${i + 1}-next-tab`, { focus: await active() });
    const retry = s.page.getByRole('button', { name: '重试接受' });
    if (await retry.count()) {
      const word = s.page.getByText('需要处理', { exact: true });
      if (await word.count()) {
        const grab = () => s.page.evaluate(() => document.querySelector('main').innerText);
        const t0 = await grab(); await word.first().hover(); await sleep(900); const t1 = await grab(); await word.first().click(); await sleep(900); const t2 = await grab();
        out.add('needs-attention-hover-click', { hover_changed: t0 !== t1, click_changed: t1 !== t2, element: await word.first().evaluate((e) => ({ html: e.outerHTML.slice(0, 200), cursor: getComputedStyle(e).cursor, title: e.closest('[title]')?.title ?? null })), text_near: await s.page.evaluate(() => document.querySelector('.editor-panel').innerText.split('\n').filter(Boolean).slice(-5)) }); await s.shot('8-needs-attention-after-click');
      }
      await retry.first().click(); await sleep(2500); out.add(`round-${i + 1}-after-retry`, { paras: (await s.read()).paras, focus: await active() });
    }
    await s.settle();
  }
  // Contents with the keyboard: Enter on a chapter, then Tab to the body.
  await s.newChapter('第二章'); await sleep(500);
  out.add('after-new-chapter', await active());
  const back = await tabTo('Shift+Tab', (a) => a.name === '第一章', 20); out.add('body-to-chapter-1', back);
  if (back.presses) { await s.key('Enter'); await s.ready('第一章'); await sleep(800); out.add('after-enter-on-chapter-1', await active()); const b1 = await s.read(); await s.keys('qwe', 150); out.add('type-after-enter-on-chapter', { changed: !same(b1.paras, (await s.read()).paras) }); out.add('contents-to-body', await tabTo('Tab', (a) => a.editor, 20)); }
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 500) }); await s.shot('tool-error-keyboard').catch(() => {}); } finally { await s.close(); }
