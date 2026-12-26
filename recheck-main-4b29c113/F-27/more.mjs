// F-27 on main, second tries: a fresh Project for each key. Also F-28 with one paragraph and with a selection.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder('results/F-27/keys-run2.jsonl'); const o28 = recorder('results/F-28/selection-and-single.jsonl');
const s = await open('F-27', 13); const T = ['晒场上的渔网补了一半。', '老秤的秤砣缺了一个角。', '码头的石阶一共二十一级。'];
const fresh = async (n) => { await s.project(`复查F27-二-${n}-${Date.now() % 100000}`); await s.clickBody(); await s.ime(T.join('\n'), { gap: 100, letter: 30 }); await s.settle(); await s.clickBody(1); };
try {
  for (const [n, k] of [['字母', 'b'], ['数字', '3'], ['空格', 'Space'], ['回车', 'Enter'], ['剪切', 'Control+x'], ['粘贴', 'Control+v']]) {
    await fresh(n); await s.clipPlain('外来一段。\n外来二段。'); await s.key('Control+a'); await sleep(k === 'Control+v' ? 3000 : 300); await s.key(k); await sleep(1200); const a = await s.read();
    out.add(n, { key: k, changed: !same(a.paras, T), still_selected: a.selection.length, message: [a.notice, a.announcement].filter(Boolean), clip: k === 'Control+x' ? (await s.clipRead())['text/plain'] : undefined, server: await s.server(a.chapter_id) });
    if (k === 'Control+v') { await s.page.reload(); await s.ready(); out.add('reload-after-paste', { paras: (await s.read()).paras }); }
  }
  const html = ['网页甲。', '网页乙。', '网页丙。'];
  await fresh('选区'); await s.key('Home'); await s.key('Shift+End'); await s.clipHtml(html.map((p) => `<p>${p}</p>`).join(''), html.join('\n\n')); await s.key('Control+v'); await sleep(1500);
  o28.add('three-html-paragraphs-on-a-selection', { changed: !same((await s.read()).paras, T), after: (await s.read()).paras, selection: (await s.read()).selection });
  await s.key('Control+End'); await s.clipHtml('<p>网页单段。</p>', '网页单段。'); await s.key('Control+v'); await sleep(1500); await s.settle();
  o28.add('one-html-paragraph-at-the-end', { after: (await s.read()).paras });
  await s.key('Control+Home'); await s.key('Shift+ArrowDown'); await s.key('Shift+End'); await s.key('Control+x'); await sleep(600); await s.key('Control+End'); await s.key('Control+v'); await sleep(1200); await s.settle();
  o28.add('cut-two-paragraphs-then-paste', { after: (await s.read()).paras });
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); } finally { await s.close(); }
