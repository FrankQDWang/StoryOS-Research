// F-28 on main: copy two typed paragraphs in the product with Ctrl+C, then Ctrl+V at three places; controls after it.
import { open, recorder, sleep, same, brief, filled } from '../_lib-group2.mjs';
const out = recorder('results/F-28/product-copy.jsonl');
const T = ['甲段：渡口的木牌刷了新漆。', '乙段：摆渡人数了数缆绳。', '丙段：对岸的炊烟晚了一刻。'];
const s = await open('F-28', Number(process.argv[2] ?? 12));
const tryPaste = async (name, keys) => {
  const before = await s.read(); const e0 = s.errors.length;
  const clip = Object.keys(await s.clipRead()).sort();
  await s.key(keys); await sleep(1500); await s.settle();
  const after = await s.read();
  out.add(name, { keys, clip, had_focus: before.focus, changed: !same(before.paras, after.paras), before: before.paras, after: after.paras, count: [before.count, after.count], message: [after.notice, after.announcement, ...after.alerts].filter(Boolean), errors: s.errors.slice(e0).map((e) => e.text) });
  return after;
};
try {
  for (const n of [1, 2]) {
    await s.project(`复查F28-产品内复制-${n}-${Date.now() % 100000}`);
    await s.clickBody(); await s.ime(T.join('\n')); await s.settle();
    const ch1 = (await s.read()).chapter_id;
    out.add(`try${n}-typed`, brief(await s.read()));
    const select2 = async () => { await s.key('Control+Home'); await s.key('Shift+ArrowDown'); await s.key('Shift+End'); };
    await select2(); const sel = await s.read(); await s.key('Control+c'); await sleep(300);
    out.add(`try${n}-copy`, { selection: sel.selection, clip: Object.keys(await s.clipRead()) });
    // same chapter, end of paragraph 2
    await s.key('Control+Home'); await s.key('ArrowDown'); await s.key('End');
    await tryPaste(`try${n}-same-chapter-end-of-p2`, 'Control+v');
    if (n === 1) await s.shot('1-same-chapter-after-ctrl-v');
    // new empty chapter
    const ch2 = await s.newChapter('第二章'); await s.clickBody();
    await tryPaste(`try${n}-new-empty-chapter`, 'Control+v');
    if (n === 1) await s.shot('2-empty-chapter-after-ctrl-v');
    await tryPaste(`try${n}-new-empty-chapter-control`, 'Control+Shift+v');
    if (n === 1) await s.shot('3-empty-chapter-after-ctrl-shift-v');
    out.add(`try${n}-server`, { ch1: await s.server(ch1), ch2: await s.server(ch2) });
  }
  // Copy three paragraphs in another browser tab of a plain page (a real Ctrl+C), then Ctrl+V in the product.
  await s.project(`复查F28-别的页面复制-${Date.now() % 100000}`); await s.clickBody();
  const other = await s.context.newPage(); await other.goto('about:blank');
  await other.setContent('<h1>网页</h1><p>网页一段：码头的灯亮了。</p><p>网页二段：船还没有回来。</p><p>网页三段：风停在桅杆上。</p>');
  await other.bringToFront(); await other.keyboard.press('Control+a'); await other.keyboard.press('Control+c'); await sleep(300);
  await s.page.bringToFront(); await s.clickBody();
  await tryPaste('other-tab-ctrl-a-ctrl-c-3-paragraphs', 'Control+v');
  await tryPaste('other-tab-control', 'Control+Shift+v');
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
