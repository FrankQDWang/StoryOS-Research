// F-27 on main: Ctrl+A in the manuscript, then a plain paste, a letter, a digit, a space, Enter, Ctrl+X; with controls.
import { open, recorder, sleep, same } from '../_lib-group2.mjs';
const out = recorder(`results/F-27/ctrl-a-${process.argv[3] ?? 'run'}.jsonl`);
const LONG = ['晒场上的渔网补了一半，梭子还插在网眼里。', '老秤的秤砣缺了一个角，称出来的分量照旧算数。', '码头的石阶一共二十一级。'];
const PASTE = '粘贴的第一段。\n粘贴的第二段。';
const s = await open('F-27', Number(process.argv[2] ?? 13));
let n = 0;
const fresh = async (paras, name) => {
  n += 1; await s.project(`复查F27-${name}-${n}-${Date.now() % 100000}`); await s.clickBody();
  if (paras.length) { await s.ime(paras.join('\n'), { gap: 120, letter: 40 }); await s.settle(); }
};
const act = async (name, select, keys) => {
  await select(); const sel = await s.read(); const e0 = s.errors.length; const r0 = s.requests.length;
  await s.key(keys); await sleep(1300); const settled = await s.settle();
  const after = await s.read();
  const row = { keys, selected_chars: sel.selection.length, anchor: sel.anchor, head: sel.head, focus_before: sel.focus, changed: !same(sel.paras, after.paras), after: after.paras, count: [sel.count, after.count], still_selected: after.selection.length, message: [after.notice, after.announcement, ...after.alerts].filter(Boolean), saves: s.requests.slice(r0).filter((r) => r.path.endsWith('/author-edits')).length, errors: s.errors.slice(e0).map((e) => e.text.slice(0, 120)), settled };
  out.add(name, row); return after;
};
const ctrlA = () => s.key('Control+a');
const shiftAll = async () => { await s.key('Control+Home'); await s.key('Control+Shift+End'); };
try {
  for (const t of [1, 2]) {
    await fresh(LONG, '三段粘贴'); await s.clipPlain(PASTE); await s.clickBody(1);
    await act(`three-paragraphs-ctrl-a-paste-${t}`, ctrlA, 'Control+v');
    if (t === 1) await s.shot('1-ctrl-a-then-ctrl-v-nothing');
    if (t === 1) { await s.key('Backspace'); await sleep(300); out.add('control-backspace-clears', { paras: (await s.read()).paras }); await act('control-paste-after-backspace', async () => {}, 'Control+v'); }
    else await act('control-shift-end-paste', shiftAll, 'Control+v');
  }
  await fresh(['只有一段的短文。'], '一段粘贴'); await s.clipPlain(PASTE); await s.clickBody();
  await act('one-paragraph-ctrl-a-paste', ctrlA, 'Control+v');
  await fresh([], '空白粘贴'); await s.clipPlain(PASTE); await s.clickBody();
  await act('empty-chapter-ctrl-a-paste', ctrlA, 'Control+v');
  await fresh(LONG, '按键'); await s.clickBody(1);
  for (const [name, k] of [['letter', 'a'], ['digit', '7'], ['space', 'Space'], ['enter', 'Enter']]) await act(`ctrl-a-${name}`, async () => { await s.clickBody(1); await ctrlA(); }, k);
  await s.clipPlain('剪贴板旧内容'); await act('ctrl-a-cut', async () => { await s.clickBody(1); await ctrlA(); }, 'Control+x');
  out.add('clipboard-after-cut', { clip: await s.clipRead() }); await s.shot('2-ctrl-a-then-ctrl-x-text-stays');
  await act('ctrl-z-after-cut', async () => {}, 'Control+z');
  await fresh(LONG, '对照键'); await act('control-shift-end-letter', shiftAll, 'a');
  await s.key('Control+z'); await sleep(600); out.add('control-undo-letter', { paras: (await s.read()).paras });
  await act('control-shift-end-cut', shiftAll, 'Control+x');
  await fresh(LONG, '输入法'); await s.clickBody(1); await ctrlA(); await s.ime('新的开头'); await s.settle(); out.add('ctrl-a-ime', { paras: (await s.read()).paras });
} catch (e) { out.add('tool-error', { text: String(e).slice(0, 400) }); await s.shot('tool-error').catch(() => {}); } finally { await s.close(); }
